
-- Fix overly permissive notification insert policy
DROP POLICY "Authenticated can create notifications" ON public.notifications;
CREATE POLICY "Authenticated can create notifications" ON public.notifications
    FOR INSERT TO authenticated
    WITH CHECK (
        sender_organization_id = public.get_user_organization(auth.uid()) OR
        public.has_role(auth.uid(), 'admin')
    );
