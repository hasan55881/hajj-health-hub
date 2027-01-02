import { createClient } from 'npm:@supabase/supabase-js@2.98.0';
import { corsHeaders } from 'npm:@supabase/supabase-js@2.98.0/cors';
import { z } from 'npm:zod@3.25.76';
import { registerFacility, RegistrationError, validateDocument, MAX_DOCUMENT_BYTES } from './core.ts';

const schema = z.object({
  name_ar: z.string().trim().min(1).max(150),
  name_en: z.string().trim().max(150),
  type: z.enum(['hospital', 'clinic', 'health_center', 'medical_complex', 'pharmacy', 'laboratory']),
  phone: z.string().trim().max(30), location_ar: z.string().trim().max(300),
  unified_number: z.string().trim().max(50),
  full_name: z.string().trim().min(1).max(150),
  email: z.string().trim().toLowerCase().email().max(254),
  password: z.string().min(8).max(128),
}).strict();
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const check = (error: unknown) => { if (error) throw new Error('operation_failed'); };
Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return reply({ code: 'invalid_input' }, 405);
  // Public registration is intentionally reachable while signed out. It only creates a pending facility and its pending manager.
  try {
    if (!req.headers.get('content-type')?.includes('multipart/form-data')) return reply({ code: 'invalid_input' }, 400);
    const length = Number(req.headers.get('content-length'));
    if (length > 2 * MAX_DOCUMENT_BYTES + 64 * 1024) return reply({ code: 'invalid_document' }, 413);
    const form = await req.formData();
    if ([...form.keys()].some(k => !['payload', 'commercial_registry', 'health_license'].includes(k))) return reply({ code: 'invalid_input' }, 400);
    if (['payload', 'commercial_registry', 'health_license'].some(k => form.getAll(k).length > 1)) return reply({ code: 'invalid_input' }, 400);
    let raw: unknown;
    try { raw = JSON.parse(String(form.get('payload'))); } catch { return reply({ code: 'invalid_input' }, 400); }
    const parsed = schema.safeParse(raw);
    if (!parsed.success) return reply({ code: 'invalid_input' }, 400);
    const input = parsed.data;
    const documents: { kind: string; file: File; extension: string }[] = [];
    for (const kind of ['commercial_registry', 'health_license']) {
      const value = form.get(kind);
      if (value === null) continue;
      if (!(value instanceof File)) return reply({ code: 'invalid_document' }, 400);
      validateDocument(value);
      // Check file signatures as well as the browser-provided MIME type.
      const bytes = new Uint8Array(await value.slice(0, 16).arrayBuffer());
      const text = new TextDecoder().decode(bytes);
      const valid = value.type === 'application/pdf' ? text.startsWith('%PDF-')
        : value.type === 'image/png' ? bytes[0] === 137 && text.slice(1, 4) === 'PNG'
        : value.type === 'image/jpeg' ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
        : text.startsWith('RIFF') && text.slice(8, 12) === 'WEBP';
      if (!valid) return reply({ code: 'invalid_document' }, 400);
      documents.push({ kind, file: value, extension: { 'application/pdf': 'pdf', 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' }[value.type]! });
    }
    const url = Deno.env.get('SUPABASE_URL')!;
    const admin = createClient(url, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
    const signup = createClient(url, Deno.env.get('SUPABASE_ANON_KEY')!, { auth: { persistSession: false, autoRefreshToken: false } });
    const orgId = crypto.randomUUID();
    const paths: string[] = [];
    await registerFacility({
      createFacility: async () => {
        const { error } = await admin.from('organizations').insert({ id: orgId, name_ar: input.name_ar, name_en: input.name_en || input.name_ar, type: input.type, phone: input.phone || null, location_ar: input.location_ar || null, unified_number: input.unified_number || null, status: 'pending' });
        check(error);
      },
      uploadDocuments: async () => {
        const references: Record<string, string> = {};
        for (const document of documents) {
          const path = `${orgId}/${document.kind}.${document.extension}`;
          paths.push(path);
          const { error } = await admin.storage.from('facility-docs').upload(path, document.file, { contentType: document.file.type, upsert: false });
          check(error);
          references[`${document.kind}_url`] = path;
        }
        if (paths.length) { const { error } = await admin.from('organizations').update(references).eq('id', orgId); check(error); }
      },
      createAccount: async () => {
        const { data, error } = await signup.auth.signUp({ email: input.email, password: input.password, options: { emailRedirectTo: 'https://hajj-care-hub.lovable.app/login', data: { full_name: input.full_name } } });
        // Auth may return an obfuscated existing user. Never configure or delete that account.
        if (error || !data.user || !data.user.identities?.length) throw new RegistrationError('account_failed');
        return data.user.id;
      },
      configureAccount: async (userId, assignment) => {
        const { error: profileError } = await admin.from('profiles').update({ full_name: input.full_name, organization_id: orgId, status: assignment.status }).eq('user_id', userId).select('id').single();
        check(profileError);
        const { error: removeError } = await admin.from('user_roles').delete().eq('user_id', userId); check(removeError);
        const { error: roleError } = await admin.from('user_roles').insert({ user_id: userId, role: assignment.role }); check(roleError);
      },
      deleteAccount: async userId => { const { error } = await admin.auth.admin.deleteUser(userId); check(error); },
      deleteDocuments: async () => { if (paths.length) { const { error } = await admin.storage.from('facility-docs').remove(paths); check(error); } },
      deleteFacility: async () => { const { error } = await admin.from('organizations').delete().eq('id', orgId); check(error); },
    });
    return reply({ ok: true });
  } catch (error) {
    const code = error instanceof RegistrationError ? error.code : 'invalid_input';
    return reply({ code }, code === 'invalid_input' || code === 'invalid_document' ? 400 : code === 'review_required' ? 500 : 422);
  }
});
