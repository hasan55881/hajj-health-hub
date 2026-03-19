
ALTER TABLE public.referrals
  ADD CONSTRAINT referrals_patient_id_fkey FOREIGN KEY (patient_id) REFERENCES public.patients(id),
  ADD CONSTRAINT referrals_from_organization_id_fkey FOREIGN KEY (from_organization_id) REFERENCES public.organizations(id),
  ADD CONSTRAINT referrals_to_organization_id_fkey FOREIGN KEY (to_organization_id) REFERENCES public.organizations(id);
