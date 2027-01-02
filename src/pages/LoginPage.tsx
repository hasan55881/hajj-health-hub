import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Stethoscope } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useMutation } from '@tanstack/react-query';

const LoginPage = () => {
  const { signIn } = useAuth();
  const { t, lang, setLang } = useLanguage();
  const { toast } = useToast();
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);

  // Login form
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  // Facility registration form
  const [orgNameAr, setOrgNameAr] = useState('');
  const [orgNameEn, setOrgNameEn] = useState('');
  const [orgType, setOrgType] = useState('hospital');
  const [orgPhone, setOrgPhone] = useState('');
  const [orgLocAr, setOrgLocAr] = useState('');
  const [orgUnifiedNumber, setOrgUnifiedNumber] = useState('');
  const [crFile, setCrFile] = useState<File | null>(null);
  const [licenseFile, setLicenseFile] = useState<File | null>(null);
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [registrationError, setRegistrationError] = useState('');
  const registration = useMutation({
    mutationFn: async (body: FormData) => {
      const { data, error } = await supabase.functions.invoke('register-facility', { body });
      let code = data?.code;
      if (error && 'context' in error && error.context instanceof Response) {
        try { code = (await error.context.json()).code; } catch { /* Fall back to connection error. */ }
      }
      if (error || !data?.ok) throw new Error(code || 'connection_failed');
    },
  });

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signIn(email, password);
    } catch (error: any) {
      toast({
        title: lang === 'ar' ? 'خطأ في تسجيل الدخول' : 'Login Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterFacility = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      setRegistrationError('');
      const body = new FormData();
      body.append('payload', JSON.stringify({
        name_ar: orgNameAr, name_en: orgNameEn, type: orgType, phone: orgPhone,
        location_ar: orgLocAr, unified_number: orgUnifiedNumber,
        full_name: adminName, email: adminEmail, password: adminPassword,
      }));
      if (crFile) body.append('commercial_registry', crFile);
      if (licenseFile) body.append('health_license', licenseFile);
      await registration.mutateAsync(body);

      toast({
        title: lang === 'ar' ? 'تم إرسال طلب التسجيل' : 'Registration submitted',
        description:
          lang === 'ar'
            ? 'تم إنشاء طلب المنشأة وحساب مديرها بانتظار موافقة الإدارة العامة. إذا وصلك بريد تأكيد، أكّد بريدك أيضًا.'
            : 'Your facility and manager account are pending central approval. If a confirmation email arrives, confirm your email too.',
      });
      setMode('login');
    } catch (error: any) {
      const messages: Record<string, [string, string]> = {
        invalid_input: ['تحقق من بيانات المنشأة والبريد والاسم؛ كلمة المرور من 8 إلى 128 حرفًا.', 'Check facility details, email and name; password must be 8–128 characters.'],
        invalid_document: ['اختر ملف PDF أو صورة JPG أو PNG أو WebP سليمة، بحجم لا يتجاوز 5 ميجابايت لكل مرفق.', 'Choose a valid PDF, JPG, PNG or WebP file, up to 5 MB per attachment.'],
        facility_failed: ['تعذر إنشاء طلب المنشأة. لم يكتمل التسجيل؛ أعد المحاولة.', 'Unable to create the facility request. Registration did not complete; retry.'],
        upload_failed: ['تعذر حفظ المرفقات. ألغي الطلب غير المكتمل؛ أعد المحاولة.', 'Unable to save attachments. The incomplete request was cancelled; retry.'],
        account_failed: ['تعذر إنشاء حساب المدير. تحقق من البريد وكلمة المرور؛ قد يكون البريد مستخدمًا أو خدمة التسجيل غير متاحة. ألغي الطلب غير المكتمل.', 'Unable to create the manager account. Check email and password; the email may already be used or registration unavailable. The incomplete request was cancelled.'],
        setup_failed: ['تعذر ربط حساب المدير بالمنشأة. ألغي الطلب غير المكتمل؛ أعد المحاولة.', 'Unable to link the manager account. The incomplete request was cancelled; retry.'],
        review_required: ['لم يكتمل التسجيل وتعذر إلغاء بعض أجزائه. راجع الإدارة العامة قبل إعادة التسجيل.', 'Registration did not complete and some parts could not be cancelled. Contact central administration before retrying.'],
        connection_failed: ['تعذر الاتصال أو تأكيد نتيجة التسجيل. راجع الإدارة العامة قبل تكرار الطلب إذا انقطع الاتصال بعد الإرسال.', 'Unable to connect or confirm registration. Check with central administration before repeating a request interrupted after submission.'],
      };
      const description = (messages[error.message] || messages.connection_failed)[lang === 'ar' ? 0 : 1];
      setRegistrationError(description);
      toast({ title: lang === 'ar' ? 'تعذر تسجيل المنشأة' : 'Facility registration failed', description, variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-xl space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4">
            <Stethoscope className="w-8 h-8 text-primary" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">{t('appName')}</h1>
          <p className="text-muted-foreground">{t('loginSubtitle')}</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>
              {mode === 'login'
                ? lang === 'ar' ? 'تسجيل الدخول' : 'Sign In'
                : lang === 'ar' ? 'تسجيل منشأة جديدة' : 'Register New Facility'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={mode} onValueChange={(v) => setMode(v as any)} className="mb-4">
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="login">{lang === 'ar' ? 'دخول' : 'Login'}</TabsTrigger>
                <TabsTrigger value="register">{lang === 'ar' ? 'تسجيل منشأة' : 'Register Facility'}</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-field-1">{t('email')}</Label>
                    <Input id="login-field-1" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required dir="ltr" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-field-2">{t('password')}</Label>
                    <Input id="login-field-2" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required dir="ltr" />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? t('loading') : t('login')}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="register">
                <form onSubmit={handleRegisterFacility} className="space-y-4 mt-4">
                  <div className="text-sm font-semibold text-muted-foreground">
                    {lang === 'ar' ? '۱. بيانات المنشأة الصحية' : '1. Facility Information'}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="login-field-3">{lang === 'ar' ? 'الاسم (عربي)' : 'Name (Arabic)'}</Label>
                      <Input id="login-field-3" value={orgNameAr} onChange={(e) => setOrgNameAr(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="login-field-4">{lang === 'ar' ? 'الاسم (إنجليزي)' : 'Name (English)'}</Label>
                      <Input id="login-field-4" value={orgNameEn} onChange={(e) => setOrgNameEn(e.target.value)} dir="ltr" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>{lang === 'ar' ? 'النوع' : 'Type'}</Label>
                      <Select value={orgType} onValueChange={setOrgType}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="hospital">{t('hospital')}</SelectItem>
                          <SelectItem value="clinic">{t('clinic')}</SelectItem>
                          <SelectItem value="health_center">{t('health_center')}</SelectItem>
                          <SelectItem value="medical_complex">{t('medical_complex')}</SelectItem>
                          <SelectItem value="pharmacy">{t('pharmacy')}</SelectItem>
                          <SelectItem value="laboratory">{t('laboratory')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="login-field-5">{lang === 'ar' ? 'الهاتف' : 'Phone'}</Label>
                      <Input id="login-field-5" value={orgPhone} onChange={(e) => setOrgPhone(e.target.value)} dir="ltr" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-field-6">{lang === 'ar' ? 'الموقع' : 'Location'}</Label>
                    <Input id="login-field-6" value={orgLocAr} onChange={(e) => setOrgLocAr(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-field-7">{lang === 'ar' ? 'الرقم الموحد للمنشأة' : 'Unified Facility Number'}</Label>
                    <Input id="login-field-7" value={orgUnifiedNumber} onChange={(e) => setOrgUnifiedNumber(e.target.value)} dir="ltr" />
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="login-field-8">{lang === 'ar' ? 'السجل التجاري (PDF/صورة)' : 'Commercial Registry (PDF/image)'}</Label>
                      <Input id="login-field-8" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => setCrFile(e.target.files?.[0] ?? null)} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="login-field-9">{lang === 'ar' ? 'ترخيص وزارة الصحة (PDF/صورة)' : 'Health Ministry License (PDF/image)'}</Label>
                      <Input id="login-field-9" type="file" accept=".pdf,.jpg,.jpeg,.png,.webp" onChange={(e) => setLicenseFile(e.target.files?.[0] ?? null)} />
                    </div>
                  </div>

                  <div className="text-sm font-semibold text-muted-foreground pt-2">
                    {lang === 'ar' ? '۲. بيانات مدير المنشأة' : '2. Facility Admin Account'}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-field-10">{lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}</Label>
                    <Input id="login-field-10" value={adminName} onChange={(e) => setAdminName(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-field-11">{t('email')}</Label>
                    <Input id="login-field-11" type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} required dir="ltr" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-field-12">{t('password')}</Label>
                    <Input id="login-field-12" type="password" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} required dir="ltr" minLength={8} maxLength={128} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {lang === 'ar'
                      ? 'سيتم تفعيل المنشأة من قبل الإدارة العامة قبل تمكين الدخول.'
                      : 'Your facility will be activated by the super admin before login is enabled.'}
                  </p>
                  <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'المرفقات اختيارية وخاصة؛ الحد 5 ميجابايت لكل ملف PDF أو JPG أو PNG أو WebP.' : 'Attachments are optional and private; up to 5 MB each, PDF, JPG, PNG or WebP.'}</p>
                  {registrationError && <p role="alert" className="text-sm text-destructive">{registrationError}</p>}
                  <Button type="submit" className="w-full" disabled={loading || registration.isPending}>
                    {loading ? t('loading') : (lang === 'ar' ? 'إرسال طلب التسجيل' : 'Submit Registration')}
                  </Button>
                </form>
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        <div className="text-center">
          <Button variant="ghost" size="sm" onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}>
            {t('language')}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
