ALTER TABLE public.diagnoses ADD COLUMN IF NOT EXISTS case_type text DEFAULT 'other';
ALTER TABLE public.patients ADD COLUMN IF NOT EXISTS case_completed boolean DEFAULT false;