
-- Allow signup of new organizations by anyone (they go to pending)
DROP POLICY IF EXISTS "Anyone can register a facility" ON public.organizations;
CREATE POLICY "Anyone can register a facility"
ON public.organizations FOR INSERT
TO anon, authenticated
WITH CHECK (status = 'pending');

-- Helper: is current user a facility admin of given org
CREATE OR REPLACE FUNCTION public.is_facility_admin_of(_org uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles ur
    JOIN public.profiles p ON p.user_id = ur.user_id
    WHERE ur.user_id = auth.uid()
      AND ur.role = 'facility_admin'
      AND p.organization_id = _org
  )
$$;

-- Facility admin manages profiles in their org
DROP POLICY IF EXISTS "Facility admin manages org profiles" ON public.profiles;
CREATE POLICY "Facility admin manages org profiles"
ON public.profiles FOR ALL
TO authenticated
USING (public.is_facility_admin_of(organization_id))
WITH CHECK (public.is_facility_admin_of(organization_id));

-- Facility admin manages roles of their org members
DROP POLICY IF EXISTS "Facility admin manages org roles" ON public.user_roles;
CREATE POLICY "Facility admin manages org roles"
ON public.user_roles FOR ALL
TO authenticated
USING (
  public.is_facility_admin_of(public.get_user_organization(user_id))
)
WITH CHECK (
  public.is_facility_admin_of(public.get_user_organization(user_id))
  AND role <> 'admin'
);

-- Allow facility admin to see org member profiles
DROP POLICY IF EXISTS "Facility admin views org profiles" ON public.profiles;
CREATE POLICY "Facility admin views org profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (public.is_facility_admin_of(organization_id));
