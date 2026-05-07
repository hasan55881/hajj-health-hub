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
      // 1. Create the organization (pending status). Generate ID client-side
      // because anon role cannot SELECT organizations back (RLS).
      const orgId = (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
        ? crypto.randomUUID()
        : URL.createObjectURL(new Blob()).slice(-36);

      // Upload documents (optional) to public bucket
      const uploadDoc = async (file: File | null, kind: string) => {
        if (!file) return null;
        const ext = file.name.split('.').pop() || 'pdf';
        const path = `${orgId}/${kind}-${Date.now()}.${ext}`;
        const { error } = await supabase.storage.from('facility-docs').upload(path, file, { upsert: false });
        if (error) throw error;
        const { data } = supabase.storage.from('facility-docs').getPublicUrl(path);
        return data.publicUrl;
      };
      const crUrl = await uploadDoc(crFile, 'cr');
      const licenseUrl = await uploadDoc(licenseFile, 'license');

      const { error: orgErr } = await supabase
        .from('organizations')
        .insert({
          id: orgId,
          name_ar: orgNameAr,
          name_en: orgNameEn || orgNameAr,
          type: orgType as any,
          phone: orgPhone,
          location_ar: orgLocAr,
          unified_number: orgUnifiedNumber || null,
          commercial_registry_url: crUrl,
          health_license_url: licenseUrl,
          status: 'pending' as any,
        });
      if (orgErr) throw orgErr;

      // 2. Create the facility admin user
      const redirectUrl = `${window.location.origin}/`;
      const { data: signUpData, error: signUpErr } = await supabase.auth.signUp({
        email: adminEmail,
        password: adminPassword,
        options: {
          emailRedirectTo: redirectUrl,
          data: { full_name: adminName, organization_id: orgId, requested_role: 'facility_admin' },
        },
      });
      if (signUpErr) throw signUpErr;

      // Sign out so they must wait for approval
      await supabase.auth.signOut();

      toast({
        title: lang === 'ar' ? 'تم إرسال طلب التسجيل' : 'Registration submitted',
        description:
          lang === 'ar'
            ? 'سيتم مراجعة منشأتك من قبل الإدارة العامة وتفعيلها قريباً.'
            : 'Your facility will be reviewed and activated soon.',
      });
      setMode('login');
    } catch (error: any) {
      toast({
        title: lang === 'ar' ? 'خطأ' : 'Error',
        description: error.message,
        variant: 'destructive',
      });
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
                    <Label>{t('email')}</Label>
                    <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required dir="ltr" />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('password')}</Label>
                    <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required dir="ltr" />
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
                      <Label>{lang === 'ar' ? 'الاسم (عربي)' : 'Name (Arabic)'}</Label>
                      <Input value={orgNameAr} onChange={(e) => setOrgNameAr(e.target.value)} required />
                    </div>
                    <div className="space-y-2">
                      <Label>{lang === 'ar' ? 'الاسم (إنجليزي)' : 'Name (English)'}</Label>
                      <Input value={orgNameEn} onChange={(e) => setOrgNameEn(e.target.value)} dir="ltr" />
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
                      <Label>{lang === 'ar' ? 'الهاتف' : 'Phone'}</Label>
                      <Input value={orgPhone} onChange={(e) => setOrgPhone(e.target.value)} dir="ltr" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>{lang === 'ar' ? 'الموقع' : 'Location'}</Label>
                    <Input value={orgLocAr} onChange={(e) => setOrgLocAr(e.target.value)} />
                  </div>
                  <div className="space-y-2">
                    <Label>{lang === 'ar' ? 'الرقم الموحد للمنشأة' : 'Unified Facility Number'}</Label>
                    <Input value={orgUnifiedNumber} onChange={(e) => setOrgUnifiedNumber(e.target.value)} dir="ltr" />
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    <div className="space-y-2">
                      <Label>{lang === 'ar' ? 'السجل التجاري (PDF/صورة)' : 'Commercial Registry (PDF/image)'}</Label>
                      <Input type="file" accept=".pdf,image/*" onChange={(e) => setCrFile(e.target.files?.[0] ?? null)} />
                    </div>
                    <div className="space-y-2">
                      <Label>{lang === 'ar' ? 'ترخيص وزارة الصحة (PDF/صورة)' : 'Health Ministry License (PDF/image)'}</Label>
                      <Input type="file" accept=".pdf,image/*" onChange={(e) => setLicenseFile(e.target.files?.[0] ?? null)} />
                    </div>
                  </div>

                  <div className="text-sm font-semibold text-muted-foreground pt-2">
                    {lang === 'ar' ? '۲. بيانات مدير المنشأة' : '2. Facility Admin Account'}
                  </div>
                  <div className="space-y-2">
                    <Label>{lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}</Label>
                    <Input value={adminName} onChange={(e) => setAdminName(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('email')}</Label>
                    <Input type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} required dir="ltr" />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('password')}</Label>
                    <Input type="password" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} required dir="ltr" minLength={6} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {lang === 'ar'
                      ? 'سيتم تفعيل المنشأة من قبل الإدارة العامة قبل تمكين الدخول.'
                      : 'Your facility will be activated by the super admin before login is enabled.'}
                  </p>
                  <Button type="submit" className="w-full" disabled={loading}>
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
