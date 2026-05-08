CREATE TABLE public.video_calls (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  room_id text NOT NULL UNIQUE,
  patient_id uuid NOT NULL,
  organization_id uuid NOT NULL,
  caller_id uuid NOT NULL,
  callee_user_id uuid NOT NULL,
  callee_doctor_id uuid,
  status text NOT NULL DEFAULT 'ringing',
  reason text,
  started_at timestamptz NOT NULL DEFAULT now(),
  answered_at timestamptz,
  ended_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX idx_video_calls_callee ON public.video_calls(callee_user_id, status);
CREATE INDEX idx_video_calls_caller ON public.video_calls(caller_id, status);
CREATE INDEX idx_video_calls_org ON public.video_calls(organization_id);

ALTER TABLE public.video_calls ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Org members can view video calls"
  ON public.video_calls FOR SELECT TO authenticated
  USING (
    organization_id = public.get_user_organization(auth.uid())
    OR caller_id = auth.uid()
    OR callee_user_id = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
  );

CREATE POLICY "Clinical staff can start calls"
  ON public.video_calls FOR INSERT TO authenticated
  WITH CHECK (
    organization_id = public.get_user_organization(auth.uid())
    AND caller_id = auth.uid()
    AND (
      public.has_role(auth.uid(), 'admin'::public.app_role)
      OR public.has_role(auth.uid(), 'facility_admin'::public.app_role)
      OR public.has_role(auth.uid(), 'nurse'::public.app_role)
      OR public.has_role(auth.uid(), 'doctor'::public.app_role)
    )
  );

CREATE POLICY "Participants can update call"
  ON public.video_calls FOR UPDATE TO authenticated
  USING (
    caller_id = auth.uid()
    OR callee_user_id = auth.uid()
    OR public.has_role(auth.uid(), 'admin'::public.app_role)
    OR (organization_id = public.get_user_organization(auth.uid())
        AND public.has_role(auth.uid(), 'facility_admin'::public.app_role))
  );

CREATE TRIGGER update_video_calls_updated_at
  BEFORE UPDATE ON public.video_calls
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

ALTER PUBLICATION supabase_realtime ADD TABLE public.video_calls;
ALTER TABLE public.video_calls REPLICA IDENTITY FULL;