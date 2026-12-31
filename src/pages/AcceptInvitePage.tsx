import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
// Auth initializes asynchronously and removes the fragment after consuming it.
const initialLinkType = window.location.pathname === '/accept-invite'
  ? new URLSearchParams(window.location.hash.slice(1)).get('type') : null;
export default function AcceptInvitePage() {
  const { lang } = useLanguage(); const ar = lang === 'ar'; const navigate = useNavigate();
  const location = useLocation();
  const [ready,setReady] = useState(false); const [checking,setChecking] = useState(true);
  const [password,setPassword] = useState(''); const [confirm,setConfirm] = useState('');
  const [error,setError] = useState(''); const [busy,setBusy] = useState(false);
  useEffect(() => {
    let alive = true;
    const verify = async () => {
      const query = new URLSearchParams(window.location.search);
      const hash = new URLSearchParams(location.hash.slice(1));
      const linkType = hash.get('type') || initialLinkType;
      let validLink = linkType === 'invite' || linkType === 'recovery';
      if (query.get('token_hash') && (query.get('type') === 'invite' || query.get('type') === 'recovery')) {
        const {error} = await supabase.auth.verifyOtp({ token_hash: query.get('token_hash')!, type: query.get('type') as 'invite' | 'recovery' });
        validLink = !error;
      }
      const { data, error } = await supabase.auth.getUser();
      if (alive) { setReady(validLink && !error && !!data.user); setChecking(false); }
      if (validLink && !error && data.user) window.history.replaceState({}, '', '/accept-invite');
    };
    verify(); return () => { alive = false; };
  }, [location.hash]);
  const submit = async (e: React.FormEvent) => {
    e.preventDefault(); setError('');
    if (password.length < 8 || password !== confirm) { setError(ar ? 'أدخل كلمة مرور من 8 أحرف على الأقل وتأكد من تطابقها.' : 'Use at least 8 characters and matching passwords.'); return; }
    setBusy(true);
    const {error} = await supabase.auth.updateUser({password});
    if (error) { setError(error.message); setBusy(false); return; }
    await supabase.auth.signOut(); navigate('/login', {replace:true});
  };
  return <div className="min-h-screen flex items-center justify-center p-4 bg-background"><Card className="w-full max-w-md"><CardHeader><CardTitle>{ar ? 'تعيين كلمة مرور حسابك' : 'Set your account password'}</CardTitle></CardHeader><CardContent>
    {checking ? <p role="status">{ar ? 'جارٍ التحقق من الدعوة…' : 'Checking invitation…'}</p> : !ready ? <div className="space-y-4"><p role="alert">{ar ? 'رابط الدعوة غير صالح أو منتهي. اطلب دعوة جديدة من مدير المنشأة.' : 'Invitation is invalid or expired. Ask your facility admin for a new invitation.'}</p><Button onClick={() => navigate('/login')}>{ar ? 'تسجيل الدخول' : 'Sign in'}</Button></div> : <form onSubmit={submit} className="space-y-4"><p className="text-sm text-muted-foreground">{ar ? 'اختر كلمة مرور خاصة بك ثم سجّل الدخول ببريدك.' : 'Choose your own password, then sign in with your email.'}</p><div className="space-y-2"><Label htmlFor="invite-password">{ar ? 'كلمة المرور الجديدة' : 'New password'}</Label><Input id="invite-password" type="password" autoComplete="new-password" minLength={8} required value={password} onChange={e=>setPassword(e.target.value)} /></div><div className="space-y-2"><Label htmlFor="invite-confirm">{ar ? 'تأكيد كلمة المرور' : 'Confirm password'}</Label><Input id="invite-confirm" type="password" autoComplete="new-password" required value={confirm} onChange={e=>setConfirm(e.target.value)} /></div>{error && <p role="alert" className="text-destructive text-sm">{error}</p>}<Button className="w-full" disabled={busy}>{ar ? 'حفظ كلمة المرور وتسجيل الدخول' : 'Save password and sign in'}</Button></form>}
  </CardContent></Card></div>;
}
