
-- Create referrals table
CREATE TABLE public.referrals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  patient_id UUID NOT NULL,
  from_organization_id UUID NOT NULL,
  to_organization_id UUID NOT NULL,
  referred_by UUID NOT NULL,
  reason_ar TEXT NOT NULL,
  reason_en TEXT,
  priority TEXT NOT NULL DEFAULT 'routine',
  status TEXT NOT NULL DEFAULT 'pending',
  notes TEXT,
  response_notes TEXT,
  responded_by UUID,
  responded_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.referrals ENABLE ROW LEVEL SECURITY;

-- Admin full access
CREATE POLICY "Admins can manage all referrals" ON public.referrals
  FOR ALL TO authenticated
  USING (has_role(auth.uid(), 'admin'::app_role));

-- All authenticated can view referrals related to their org
CREATE POLICY "Staff can view referrals for their org" ON public.referrals
  FOR SELECT TO authenticated
  USING (from_organization_id = get_user_organization(auth.uid()) OR to_organization_id = get_user_organization(auth.uid()));

-- Staff can create referrals from their org
CREATE POLICY "Staff can create referrals from their org" ON public.referrals
  FOR INSERT TO authenticated
  WITH CHECK (from_organization_id = get_user_organization(auth.uid()) AND referred_by = auth.uid());

-- Staff can update referrals sent to their org (to respond)
CREATE POLICY "Staff can respond to referrals to their org" ON public.referrals
  FOR UPDATE TO authenticated
  USING (to_organization_id = get_user_organization(auth.uid()));

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.referrals;
