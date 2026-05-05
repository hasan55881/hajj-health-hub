
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  _org uuid := NULLIF(NEW.raw_user_meta_data->>'organization_id','')::uuid;
  _role text := NEW.raw_user_meta_data->>'requested_role';
BEGIN
  INSERT INTO public.profiles (user_id, full_name, organization_id, status)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    _org,
    'pending'
  );

  IF _role IN ('facility_admin','receptionist','nurse','doctor','pharmacist','lab_tech','radiology_tech','staff','admin') THEN
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, _role::public.app_role)
    ON CONFLICT DO NOTHING;
  ELSE
    INSERT INTO public.user_roles (user_id, role)
    VALUES (NEW.id, 'staff')
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$function$;

-- When org is approved, auto-approve its facility_admin
CREATE OR REPLACE FUNCTION public.on_org_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  IF NEW.status = 'approved' AND (OLD.status IS DISTINCT FROM NEW.status) THEN
    UPDATE public.profiles p
    SET status = 'approved'
    FROM public.user_roles ur
    WHERE p.user_id = ur.user_id
      AND ur.role = 'facility_admin'
      AND p.organization_id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_on_org_status_change ON public.organizations;
CREATE TRIGGER trg_on_org_status_change
AFTER UPDATE ON public.organizations
FOR EACH ROW EXECUTE FUNCTION public.on_org_status_change();
