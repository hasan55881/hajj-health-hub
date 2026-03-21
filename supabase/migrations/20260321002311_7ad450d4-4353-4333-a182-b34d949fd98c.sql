
CREATE POLICY "All authenticated can view organizations"
ON public.organizations
FOR SELECT
TO authenticated
USING (true);
