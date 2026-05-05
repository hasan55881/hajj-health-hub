import React, { useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Stethoscope } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const LoginPage = () => {
  const { signIn, signUp } = useAuth();
  const { t, lang, setLang } = useLanguage();
  const { toast } = useToast();
  const [mode, setMode] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [loading, setLoading] = useState(false);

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

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await signUp(email, password, fullName);
      toast({
        title: lang === 'ar' ? 'تم إرسال طلب التسجيل' : 'Signup Request Sent',
        description:
          lang === 'ar'
            ? 'حسابك قيد المراجعة من قبل المدير. سيتم تفعيله قريباً.'
            : 'Your account is pending admin approval.',
      });
      setMode('login');
      setPassword('');
      setFullName('');
    } catch (error: any) {
      toast({
        title: lang === 'ar' ? 'خطأ في التسجيل' : 'Signup Error',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md space-y-6">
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
                ? lang === 'ar' ? 'تسجيل الدخول' : 'Login'
                : lang === 'ar' ? 'إنشاء حساب جديد' : 'Create Account'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <Tabs value={mode} onValueChange={(v) => setMode(v as any)} className="mb-4">
              <TabsList className="grid grid-cols-2 w-full">
                <TabsTrigger value="login">{lang === 'ar' ? 'دخول' : 'Login'}</TabsTrigger>
                <TabsTrigger value="signup">{lang === 'ar' ? 'تسجيل جديد' : 'Sign Up'}</TabsTrigger>
              </TabsList>

              <TabsContent value="login">
                <form onSubmit={handleLogin} className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="email">{t('email')}</Label>
                    <Input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required dir="ltr" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="password">{t('password')}</Label>
                    <Input id="password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required dir="ltr" />
                  </div>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? t('loading') : t('login')}
                  </Button>
                </form>
              </TabsContent>

              <TabsContent value="signup">
                <form onSubmit={handleSignup} className="space-y-4 mt-4">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">{lang === 'ar' ? 'الاسم الكامل' : 'Full Name'}</Label>
                    <Input id="fullName" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-email">{t('email')}</Label>
                    <Input id="signup-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required dir="ltr" />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="signup-password">{t('password')}</Label>
                    <Input id="signup-password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required dir="ltr" minLength={6} />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {lang === 'ar'
                      ? 'سيتم تفعيل حسابك بعد موافقة مدير النظام.'
                      : 'Your account will be activated after admin approval.'}
                  </p>
                  <Button type="submit" className="w-full" disabled={loading}>
                    {loading ? t('loading') : (lang === 'ar' ? 'إنشاء حساب' : 'Create Account')}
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
