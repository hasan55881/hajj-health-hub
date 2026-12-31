import { createClient } from 'npm:@supabase/supabase-js@2.98.0';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.98.0/cors';
import { z } from 'npm:zod@3.25.76';
import { validateStaffRows } from '../_shared/staff-import.ts';

const bodySchema = z.object({ rows: z.array(z.unknown()).min(1).max(50) });
const reply = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return reply({ error: 'Method not allowed' }, 405);
  try {
    const authorization = req.headers.get('Authorization');
    if (!authorization?.startsWith('Bearer ')) return reply({ error: 'يلزم تسجيل الدخول / Sign in required' }, 401);
    const url = Deno.env.get('SUPABASE_URL')!;
    const caller = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: authorization } } });
    const { data: { user }, error: userError } = await caller.auth.getUser();
    if (userError || !user) return reply({ error: 'جلسة غير صالحة / Invalid session' }, 401);
    const [{ data: authorized, error: roleError }, { data: profile, error: profileError }] = await Promise.all([
      caller.rpc('has_role', { _user_id: user.id, _role: 'facility_admin' }),
      caller.from('profiles').select('organization_id,status').eq('user_id', user.id).single(),
    ]);
    if (roleError || profileError || !authorized || !profile?.organization_id || profile.status !== 'approved') return reply({ error: 'للمدير المفعّل فقط / Approved facility admins only' }, 403);
    const { data: organization, error: orgError } = await caller.from('organizations').select('status,is_active').eq('id', profile.organization_id).single();
    if (orgError || organization?.status !== 'approved' || !organization.is_active) return reply({ error: 'المنشأة غير مفعّلة / Facility is not active' }, 403);
    const parsed = bodySchema.safeParse(await req.json());
    if (!parsed.success) return reply({ error: 'ملف غير صالح / Invalid import' }, 400);
    const validated = validateStaffRows(parsed.data.rows);
    if (validated.errors.length) return reply({ error: validated.errors.join('\n') }, 400);
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
    const results = [];
    for (const row of validated.rows) {
      const { data, error } = await admin.auth.admin.inviteUserByEmail(row.email, {
        redirectTo: 'https://hajj-care-hub.lovable.app/accept-invite',
        data: { full_name: row.full_name, organization_id: profile.organization_id, requested_role: row.role },
      });
      if (error || !data.user) {
        results.push({ email: row.email, ok: false, message: 'تعذر إرسال الدعوة؛ تحقق من وجود الحساب أو حد إرسال البريد / Invite failed; check existing account or email rate limit.' });
        continue;
      }
      const id = data.user.id;
      const { error: pError } = await admin.from('profiles').upsert({ user_id: id, full_name: row.full_name, organization_id: profile.organization_id, status: 'approved' }, { onConflict: 'user_id' });
      let setupError = pError;
      if (!setupError) {
        const { error } = await admin.from('user_roles').delete().eq('user_id', id);
        setupError = error;
      }
      if (!setupError) {
        const { error } = await admin.from('user_roles').insert({ user_id: id, role: row.role });
        setupError = error;
      }
      if (!setupError && row.role === 'doctor') {
        const { error } = await admin.from('doctors').upsert({ user_id: id, organization_id: profile.organization_id, name_ar: row.full_name, name_en: row.full_name, specialty_ar: row.specialty_ar || '', specialty_en: row.specialty_en || '', is_active: true }, { onConflict: 'user_id' });
        setupError = error;
      }
      // Never leave a partially configured invitation with access to the facility.
      if (setupError) {
        const { error: cleanupError } = await admin.auth.admin.deleteUser(id);
        results.push({ email: row.email, ok: false, message: cleanupError ? 'تحتاج مراجعة الإدارة: تعذر إكمال الحساب وإلغاؤه / Admin review needed: account setup and cleanup failed.' : 'لم يكتمل إعداد الحساب؛ ألغيت الدعوة. أعد المحاولة / Setup failed; invitation cancelled. Retry.' });
      } else results.push({ email: row.email, ok: true, message: 'أرسلت الدعوة / Invitation sent' });
    }
    return reply({ results });
  } catch {
    return reply({ error: 'تعذر معالجة الطلب / Unable to process request' }, 500);
  }
});
