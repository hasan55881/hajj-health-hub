DROP POLICY IF EXISTS "Staff can register patients for their org" ON public.patients;
DROP POLICY IF EXISTS "Staff can update patients in their org" ON public.patients;
CREATE POLICY "Reception can register patients for their org"
ON public.patients
FOR INSERT
TO authenticated
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND registered_by = auth.uid()
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'receptionist')
  )
);
CREATE POLICY "Reception can update patients in their org"
ON public.patients
FOR UPDATE
TO authenticated
USING (
  organization_id = public.get_user_organization(auth.uid())
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'receptionist')
  )
)
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'receptionist')
  )
);

DROP POLICY IF EXISTS "Staff can add visits for their org" ON public.visits;
DROP POLICY IF EXISTS "Staff can update visits in their org" ON public.visits;
CREATE POLICY "Reception can add visits for their org"
ON public.visits
FOR INSERT
TO authenticated
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND created_by = auth.uid()
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'receptionist')
  )
);
CREATE POLICY "Station staff can update visits in their org"
ON public.visits
FOR UPDATE
TO authenticated
USING (
  organization_id = public.get_user_organization(auth.uid())
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'receptionist')
    OR public.has_role(auth.uid(), 'nurse')
    OR public.has_role(auth.uid(), 'doctor')
    OR public.has_role(auth.uid(), 'pharmacist')
    OR public.has_role(auth.uid(), 'lab_tech')
    OR public.has_role(auth.uid(), 'radiology_tech')
  )
)
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'receptionist')
    OR public.has_role(auth.uid(), 'nurse')
    OR public.has_role(auth.uid(), 'doctor')
    OR public.has_role(auth.uid(), 'pharmacist')
    OR public.has_role(auth.uid(), 'lab_tech')
    OR public.has_role(auth.uid(), 'radiology_tech')
  )
);

DROP POLICY IF EXISTS "Staff can add vitals for their org" ON public.vital_signs;
CREATE POLICY "Nurses can add vitals for their org"
ON public.vital_signs
FOR INSERT
TO authenticated
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND recorded_by = auth.uid()
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'nurse')
    OR public.has_role(auth.uid(), 'doctor')
  )
);

DROP POLICY IF EXISTS "Staff can add diagnoses for their org" ON public.diagnoses;
DROP POLICY IF EXISTS "Staff can update diagnoses in their org" ON public.diagnoses;
CREATE POLICY "Doctors can add diagnoses for their org"
ON public.diagnoses
FOR INSERT
TO authenticated
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND diagnosed_by = auth.uid()
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'doctor')
  )
);
CREATE POLICY "Doctors can update diagnoses in their org"
ON public.diagnoses
FOR UPDATE
TO authenticated
USING (
  organization_id = public.get_user_organization(auth.uid())
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'doctor')
  )
)
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'doctor')
  )
);

DROP POLICY IF EXISTS "Staff can add prescriptions for their org" ON public.prescriptions;
DROP POLICY IF EXISTS "Staff can update prescriptions in their org" ON public.prescriptions;
CREATE POLICY "Doctors can add prescriptions for their org"
ON public.prescriptions
FOR INSERT
TO authenticated
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND prescribed_by = auth.uid()
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'doctor')
  )
);
CREATE POLICY "Doctors and pharmacists can update prescriptions in their org"
ON public.prescriptions
FOR UPDATE
TO authenticated
USING (
  organization_id = public.get_user_organization(auth.uid())
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'doctor')
    OR public.has_role(auth.uid(), 'pharmacist')
  )
)
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'doctor')
    OR public.has_role(auth.uid(), 'pharmacist')
  )
);

DROP POLICY IF EXISTS "Staff can add lab requests for their org" ON public.lab_requests;
DROP POLICY IF EXISTS "Staff can update lab requests in their org" ON public.lab_requests;
CREATE POLICY "Doctors can add lab requests for their org"
ON public.lab_requests
FOR INSERT
TO authenticated
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND requested_by = auth.uid()
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'doctor')
  )
);
CREATE POLICY "Lab staff can update lab requests in their org"
ON public.lab_requests
FOR UPDATE
TO authenticated
USING (
  organization_id = public.get_user_organization(auth.uid())
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'lab_tech')
  )
)
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'lab_tech')
  )
);

DROP POLICY IF EXISTS "Staff can add radiology requests for their org" ON public.radiology_requests;
DROP POLICY IF EXISTS "Staff can update radiology requests in their org" ON public.radiology_requests;
CREATE POLICY "Doctors can add radiology requests for their org"
ON public.radiology_requests
FOR INSERT
TO authenticated
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND requested_by = auth.uid()
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'doctor')
  )
);
CREATE POLICY "Radiology staff can update radiology requests in their org"
ON public.radiology_requests
FOR UPDATE
TO authenticated
USING (
  organization_id = public.get_user_organization(auth.uid())
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'radiology_tech')
  )
)
WITH CHECK (
  organization_id = public.get_user_organization(auth.uid())
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'radiology_tech')
  )
);

DROP POLICY IF EXISTS "Staff can create referrals from their org" ON public.referrals;
CREATE POLICY "Doctors can create referrals from their org"
ON public.referrals
FOR INSERT
TO authenticated
WITH CHECK (
  from_organization_id = public.get_user_organization(auth.uid())
  AND referred_by = auth.uid()
  AND (
    public.has_role(auth.uid(), 'admin')
    OR public.has_role(auth.uid(), 'facility_admin')
    OR public.has_role(auth.uid(), 'doctor')
  )
);