TRUNCATE TABLE
  public.video_calls,
  public.notifications,
  public.referrals,
  public.radiology_requests,
  public.lab_requests,
  public.prescriptions,
  public.diagnoses,
  public.vital_signs,
  public.visits,
  public.patients
RESTART IDENTITY CASCADE;