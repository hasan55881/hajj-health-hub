
-- Create visits table to track patient encounters across organizations
CREATE TABLE public.visits (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    organization_id UUID NOT NULL REFERENCES public.organizations(id),
    doctor_id UUID REFERENCES public.doctors(id),
    visit_type TEXT NOT NULL DEFAULT 'outpatient',
    chief_complaint_ar TEXT,
    chief_complaint_en TEXT,
    visit_notes TEXT,
    status TEXT NOT NULL DEFAULT 'active',
    created_by UUID NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Create prescriptions table
CREATE TABLE public.prescriptions (
    id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
    patient_id UUID NOT NULL REFERENCES public.patients(id) ON DELETE CASCADE,
    visit_id UUID REFERENCES public.visits(id),
    diagnosis_id UUID REFERENCES public.diagnoses(id),
    organization_id UUID NOT NULL REFERENCES public.organizations(id),
    doctor_id UUID REFERENCES public.doctors(id),
    prescribed_by UUID NOT NULL,
    drug_name_ar TEXT NOT NULL,
    drug_name_en TEXT,
    dosage TEXT NOT NULL,
    frequency TEXT NOT NULL,
    duration TEXT,
    route TEXT DEFAULT 'oral',
    quantity INTEGER,
    refills INTEGER DEFAULT 0,
    instructions TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Add visit_id to existing tables for linking
ALTER TABLE public.diagnoses ADD COLUMN IF NOT EXISTS visit_id UUID REFERENCES public.visits(id);
ALTER TABLE public.vital_signs ADD COLUMN IF NOT EXISTS visit_id UUID REFERENCES public.visits(id);
ALTER TABLE public.lab_requests ADD COLUMN IF NOT EXISTS visit_id UUID REFERENCES public.visits(id);
ALTER TABLE public.radiology_requests ADD COLUMN IF NOT EXISTS visit_id UUID REFERENCES public.visits(id);

-- Enable RLS
ALTER TABLE public.visits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.prescriptions ENABLE ROW LEVEL SECURITY;

-- Visits RLS
CREATE POLICY "Admins can manage all visits" ON public.visits FOR ALL USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "All authenticated can view visits" ON public.visits FOR SELECT USING (true);
CREATE POLICY "Staff can add visits for their org" ON public.visits FOR INSERT WITH CHECK (organization_id = get_user_organization(auth.uid()) AND created_by = auth.uid());
CREATE POLICY "Staff can update visits in their org" ON public.visits FOR UPDATE USING (organization_id = get_user_organization(auth.uid()));

-- Prescriptions RLS
CREATE POLICY "Admins can manage all prescriptions" ON public.prescriptions FOR ALL USING (has_role(auth.uid(), 'admin'));
CREATE POLICY "All authenticated can view prescriptions" ON public.prescriptions FOR SELECT USING (true);
CREATE POLICY "Staff can add prescriptions for their org" ON public.prescriptions FOR INSERT WITH CHECK (organization_id = get_user_organization(auth.uid()) AND prescribed_by = auth.uid());
CREATE POLICY "Staff can update prescriptions in their org" ON public.prescriptions FOR UPDATE USING (organization_id = get_user_organization(auth.uid()));

-- Enable realtime for visits
ALTER PUBLICATION supabase_realtime ADD TABLE public.visits;

-- Update trigger for updated_at
CREATE TRIGGER update_visits_updated_at BEFORE UPDATE ON public.visits FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_prescriptions_updated_at BEFORE UPDATE ON public.prescriptions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
