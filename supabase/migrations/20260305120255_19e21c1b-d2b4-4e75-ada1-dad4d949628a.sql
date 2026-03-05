
-- Create enum types
CREATE TYPE public.app_role AS ENUM ('admin', 'staff');
CREATE TYPE public.organization_type AS ENUM ('hospital', 'clinic', 'pharmacy', 'laboratory', 'health_center', 'medical_complex');
CREATE TYPE public.gender AS ENUM ('male', 'female');
CREATE TYPE public.request_status AS ENUM ('pending', 'in_progress', 'completed', 'cancelled');
CREATE TYPE public.notification_type AS ENUM ('patient_transfer', 'lab_result', 'radiology_result', 'general');

-- Organizations table
CREATE TABLE public.organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name_ar TEXT NOT NULL,
    name_en TEXT NOT NULL,
    type organization_type NOT NULL,
    location_ar TEXT,
    location_en TEXT,
    phone TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Profiles table
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    organization_id UUID REFERENCES public.organizations(id),
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- User roles table
CREATE TABLE public.user_roles (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    role app_role NOT NULL,
    UNIQUE (user_id, role)
);

-- Doctors table
CREATE TABLE public.doctors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name_ar TEXT NOT NULL,
    name_en TEXT NOT NULL,
    specialty_ar TEXT NOT NULL,
    specialty_en TEXT NOT NULL,
    organization_id UUID REFERENCES public.organizations(id) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Patients table
CREATE TABLE public.patients (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    full_name TEXT NOT NULL,
    passport_number TEXT NOT NULL,
    nusk_number TEXT NOT NULL,
    nationality TEXT NOT NULL,
    age INTEGER NOT NULL,
    gender gender NOT NULL,
    phone TEXT,
    blood_type TEXT,
    allergies TEXT,
    chronic_diseases TEXT,
    registered_by UUID REFERENCES auth.users(id) NOT NULL,
    organization_id UUID REFERENCES public.organizations(id) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Vital signs table
CREATE TABLE public.vital_signs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE NOT NULL,
    temperature DECIMAL,
    blood_pressure_systolic INTEGER,
    blood_pressure_diastolic INTEGER,
    heart_rate INTEGER,
    respiratory_rate INTEGER,
    oxygen_saturation DECIMAL,
    weight DECIMAL,
    height DECIMAL,
    notes TEXT,
    recorded_by UUID REFERENCES auth.users(id) NOT NULL,
    organization_id UUID REFERENCES public.organizations(id) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Diagnoses table
CREATE TABLE public.diagnoses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE NOT NULL,
    diagnosis_ar TEXT NOT NULL,
    diagnosis_en TEXT,
    icd_code TEXT,
    severity TEXT DEFAULT 'moderate',
    treatment_plan TEXT,
    medications TEXT,
    doctor_id UUID REFERENCES public.doctors(id),
    diagnosed_by UUID REFERENCES auth.users(id) NOT NULL,
    organization_id UUID REFERENCES public.organizations(id) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Lab requests table
CREATE TABLE public.lab_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE NOT NULL,
    test_name_ar TEXT NOT NULL,
    test_name_en TEXT,
    status request_status DEFAULT 'pending',
    results TEXT,
    notes TEXT,
    requested_by UUID REFERENCES auth.users(id) NOT NULL,
    organization_id UUID REFERENCES public.organizations(id) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Radiology requests table
CREATE TABLE public.radiology_requests (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    patient_id UUID REFERENCES public.patients(id) ON DELETE CASCADE NOT NULL,
    scan_type_ar TEXT NOT NULL,
    scan_type_en TEXT,
    body_part_ar TEXT,
    body_part_en TEXT,
    status request_status DEFAULT 'pending',
    results TEXT,
    notes TEXT,
    requested_by UUID REFERENCES auth.users(id) NOT NULL,
    organization_id UUID REFERENCES public.organizations(id) NOT NULL,
    created_at TIMESTAMPTZ DEFAULT now(),
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- Notifications table
CREATE TABLE public.notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type notification_type NOT NULL,
    title_ar TEXT NOT NULL,
    title_en TEXT,
    message_ar TEXT NOT NULL,
    message_en TEXT,
    recipient_user_id UUID REFERENCES auth.users(id),
    recipient_organization_id UUID REFERENCES public.organizations(id),
    sender_organization_id UUID REFERENCES public.organizations(id),
    patient_id UUID REFERENCES public.patients(id),
    is_read BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.doctors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vital_signs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.diagnoses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lab_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.radiology_requests ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- Security definer function for role check
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT EXISTS (
        SELECT 1 FROM public.user_roles
        WHERE user_id = _user_id AND role = _role
    )
$$;

-- Get user organization
CREATE OR REPLACE FUNCTION public.get_user_organization(_user_id UUID)
RETURNS UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
    SELECT organization_id FROM public.profiles WHERE user_id = _user_id LIMIT 1
$$;

-- Organizations: admins see all, staff sees their own
CREATE POLICY "Admins can manage organizations" ON public.organizations
    FOR ALL TO authenticated
    USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Staff can view their organization" ON public.organizations
    FOR SELECT TO authenticated
    USING (id = public.get_user_organization(auth.uid()));

-- Profiles policies
CREATE POLICY "Users can view own profile" ON public.profiles
    FOR SELECT TO authenticated
    USING (user_id = auth.uid());

CREATE POLICY "Admins can manage profiles" ON public.profiles
    FOR ALL TO authenticated
    USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can update own profile" ON public.profiles
    FOR UPDATE TO authenticated
    USING (user_id = auth.uid());

-- User roles policies
CREATE POLICY "Admins can manage roles" ON public.user_roles
    FOR ALL TO authenticated
    USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Users can view own roles" ON public.user_roles
    FOR SELECT TO authenticated
    USING (user_id = auth.uid());

-- Doctors policies
CREATE POLICY "Admins can manage doctors" ON public.doctors
    FOR ALL TO authenticated
    USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Staff can view doctors in their org" ON public.doctors
    FOR SELECT TO authenticated
    USING (organization_id = public.get_user_organization(auth.uid()));

CREATE POLICY "Staff can manage doctors in their org" ON public.doctors
    FOR INSERT TO authenticated
    WITH CHECK (organization_id = public.get_user_organization(auth.uid()));

-- Patients: all authenticated can read (shared data), org-specific for write
CREATE POLICY "All authenticated can view patients" ON public.patients
    FOR SELECT TO authenticated
    USING (true);

CREATE POLICY "Staff can register patients for their org" ON public.patients
    FOR INSERT TO authenticated
    WITH CHECK (organization_id = public.get_user_organization(auth.uid()) AND registered_by = auth.uid());

CREATE POLICY "Staff can update patients in their org" ON public.patients
    FOR UPDATE TO authenticated
    USING (organization_id = public.get_user_organization(auth.uid()));

CREATE POLICY "Admins can manage all patients" ON public.patients
    FOR ALL TO authenticated
    USING (public.has_role(auth.uid(), 'admin'));

-- Vital signs policies
CREATE POLICY "All authenticated can view vitals" ON public.vital_signs
    FOR SELECT TO authenticated
    USING (true);

CREATE POLICY "Staff can add vitals for their org" ON public.vital_signs
    FOR INSERT TO authenticated
    WITH CHECK (organization_id = public.get_user_organization(auth.uid()) AND recorded_by = auth.uid());

CREATE POLICY "Admins can manage all vitals" ON public.vital_signs
    FOR ALL TO authenticated
    USING (public.has_role(auth.uid(), 'admin'));

-- Diagnoses policies
CREATE POLICY "All authenticated can view diagnoses" ON public.diagnoses
    FOR SELECT TO authenticated
    USING (true);

CREATE POLICY "Staff can add diagnoses for their org" ON public.diagnoses
    FOR INSERT TO authenticated
    WITH CHECK (organization_id = public.get_user_organization(auth.uid()) AND diagnosed_by = auth.uid());

CREATE POLICY "Staff can update diagnoses in their org" ON public.diagnoses
    FOR UPDATE TO authenticated
    USING (organization_id = public.get_user_organization(auth.uid()));

CREATE POLICY "Admins can manage all diagnoses" ON public.diagnoses
    FOR ALL TO authenticated
    USING (public.has_role(auth.uid(), 'admin'));

-- Lab requests policies
CREATE POLICY "All authenticated can view lab requests" ON public.lab_requests
    FOR SELECT TO authenticated
    USING (true);

CREATE POLICY "Staff can add lab requests for their org" ON public.lab_requests
    FOR INSERT TO authenticated
    WITH CHECK (organization_id = public.get_user_organization(auth.uid()) AND requested_by = auth.uid());

CREATE POLICY "Staff can update lab requests in their org" ON public.lab_requests
    FOR UPDATE TO authenticated
    USING (organization_id = public.get_user_organization(auth.uid()));

CREATE POLICY "Admins can manage all lab requests" ON public.lab_requests
    FOR ALL TO authenticated
    USING (public.has_role(auth.uid(), 'admin'));

-- Radiology requests policies
CREATE POLICY "All authenticated can view radiology requests" ON public.radiology_requests
    FOR SELECT TO authenticated
    USING (true);

CREATE POLICY "Staff can add radiology requests for their org" ON public.radiology_requests
    FOR INSERT TO authenticated
    WITH CHECK (organization_id = public.get_user_organization(auth.uid()) AND requested_by = auth.uid());

CREATE POLICY "Staff can update radiology requests in their org" ON public.radiology_requests
    FOR UPDATE TO authenticated
    USING (organization_id = public.get_user_organization(auth.uid()));

CREATE POLICY "Admins can manage all radiology requests" ON public.radiology_requests
    FOR ALL TO authenticated
    USING (public.has_role(auth.uid(), 'admin'));

-- Notifications policies
CREATE POLICY "Users can view their notifications" ON public.notifications
    FOR SELECT TO authenticated
    USING (
        recipient_user_id = auth.uid() OR
        recipient_organization_id = public.get_user_organization(auth.uid()) OR
        public.has_role(auth.uid(), 'admin')
    );

CREATE POLICY "Authenticated can create notifications" ON public.notifications
    FOR INSERT TO authenticated
    WITH CHECK (true);

CREATE POLICY "Users can update their notifications" ON public.notifications
    FOR UPDATE TO authenticated
    USING (recipient_user_id = auth.uid() OR recipient_organization_id = public.get_user_organization(auth.uid()));

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
    INSERT INTO public.profiles (user_id, full_name)
    VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email));
    RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Updated at trigger
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

CREATE TRIGGER update_organizations_updated_at BEFORE UPDATE ON public.organizations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_patients_updated_at BEFORE UPDATE ON public.patients FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_diagnoses_updated_at BEFORE UPDATE ON public.diagnoses FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_lab_requests_updated_at BEFORE UPDATE ON public.lab_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_radiology_requests_updated_at BEFORE UPDATE ON public.radiology_requests FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
