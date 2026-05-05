
-- 1. Extend app_role enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'facility_admin';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'receptionist';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'nurse';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'doctor';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'pharmacist';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'lab_tech';
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'radiology_tech';

-- 2. Add status to organizations
DO $$ BEGIN
  CREATE TYPE public.org_status AS ENUM ('pending', 'approved', 'rejected');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE public.organizations
  ADD COLUMN IF NOT EXISTS status public.org_status NOT NULL DEFAULT 'approved';

-- 3. Queue stage for visits
DO $$ BEGIN
  CREATE TYPE public.queue_stage AS ENUM ('reception','nurse','doctor','pharmacy','lab','radiology','completed');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

ALTER TABLE public.visits
  ADD COLUMN IF NOT EXISTS queue_stage public.queue_stage NOT NULL DEFAULT 'reception',
  ADD COLUMN IF NOT EXISTS queue_entered_at timestamptz NOT NULL DEFAULT now();
