
-- Link doctors to user accounts
ALTER TABLE public.doctors
  ADD COLUMN IF NOT EXISTS user_id uuid UNIQUE,
  ALTER COLUMN specialty_ar DROP NOT NULL,
  ALTER COLUMN specialty_en DROP NOT NULL;

-- When a user_roles row of type 'doctor' is added, ensure a doctors row exists
CREATE OR REPLACE FUNCTION public.sync_doctor_from_role()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _org uuid;
  _name text;
BEGIN
  IF NEW.role = 'doctor'::app_role THEN
    SELECT organization_id, full_name INTO _org, _name
    FROM public.profiles WHERE user_id = NEW.user_id;

    IF _org IS NOT NULL THEN
      INSERT INTO public.doctors (user_id, organization_id, name_ar, name_en, specialty_ar, specialty_en, is_active)
      VALUES (NEW.user_id, _org, COALESCE(_name, ''), COALESCE(_name, ''), '', '', true)
      ON CONFLICT (user_id) DO UPDATE
        SET organization_id = EXCLUDED.organization_id,
            is_active = true;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sync_doctor_on_role_insert ON public.user_roles;
CREATE TRIGGER trg_sync_doctor_on_role_insert
AFTER INSERT ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.sync_doctor_from_role();

-- When role removed (delete) and user no longer has doctor role, deactivate doctor row
CREATE OR REPLACE FUNCTION public.deactivate_doctor_on_role_remove()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF OLD.role = 'doctor'::app_role THEN
    IF NOT EXISTS (
      SELECT 1 FROM public.user_roles
      WHERE user_id = OLD.user_id AND role = 'doctor'::app_role
    ) THEN
      UPDATE public.doctors SET is_active = false WHERE user_id = OLD.user_id;
    END IF;
  END IF;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS trg_deactivate_doctor_on_role_delete ON public.user_roles;
CREATE TRIGGER trg_deactivate_doctor_on_role_delete
AFTER DELETE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.deactivate_doctor_on_role_remove();

-- Allow facility_admin / admin to update doctor records in their org (specialty edits)
DROP POLICY IF EXISTS "Facility admin can update doctors" ON public.doctors;
CREATE POLICY "Facility admin can update doctors"
  ON public.doctors FOR UPDATE
  TO authenticated
  USING (organization_id = get_user_organization(auth.uid())
         AND (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'facility_admin'::app_role)))
  WITH CHECK (organization_id = get_user_organization(auth.uid())
         AND (has_role(auth.uid(),'admin'::app_role) OR has_role(auth.uid(),'facility_admin'::app_role)));

-- Backfill: create doctor records for existing users with doctor role
INSERT INTO public.doctors (user_id, organization_id, name_ar, name_en, specialty_ar, specialty_en, is_active)
SELECT p.user_id, p.organization_id, COALESCE(p.full_name,''), COALESCE(p.full_name,''), '', '', true
FROM public.profiles p
JOIN public.user_roles ur ON ur.user_id = p.user_id
WHERE ur.role = 'doctor'::app_role
  AND p.organization_id IS NOT NULL
ON CONFLICT (user_id) DO NOTHING;
