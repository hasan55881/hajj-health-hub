import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Check, X, Building2, Users as UsersIcon } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { ROLE_LABEL, type AppRole } from '@/lib/roles';
import StaffExcelImport from '@/components/StaffExcelImport';

const STAFF_ROLES: AppRole[] = ['facility_admin', 'receptionist', 'nurse', 'doctor', 'pharmacist', 'lab_tech', 'radiology_tech'];

const UsersPage = () => {
  const { t, lang } = useLanguage();
  const { userRole, organizationId } = useAuth();
  const { toast } = useToast();
  const [pendingOrgs, setPendingOrgs] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', full_name: '', role: 'receptionist' as AppRole, specialty_ar: '', specialty_en: '' });

  const isSuperAdmin = userRole === 'admin';
  const isFacilityAdmin = userRole === 'facility_admin';

  useEffect(() => {
    if (isSuperAdmin) fetchPendingOrgs();
    if (isFacilityAdmin) fetchStaff();
  }, [userRole, organizationId]);

  const fetchPendingOrgs = async () => {
    const { data } = await supabase
      .from('organizations')
      .select('*')
      .eq('status', 'pending' as any);
    setPendingOrgs(data || []);
  };

  const fetchStaff = async () => {
    if (!organizationId) return;
    const { data: profs } = await supabase
      .from('profiles')
      .select('*')
      .eq('organization_id', organizationId);
    const ids = (profs || []).map((p: any) => p.user_id);
    let roles: any[] = [];
    if (ids.length) {
      const { data } = await supabase.from('user_roles').select('*').in('user_id', ids);
      roles = data || [];
    }
    setStaff((profs || []).map((p: any) => ({ ...p, role: roles.find((r) => r.user_id === p.user_id)?.role })));
  };

  const approveOrg = async (orgId: string) => {
    const { error } = await supabase.from('organizations').update({ status: 'approved' as any }).eq('id', orgId);
    if (error) return toast({ title: 'Error', description: error.message, variant: 'destructive' });
    toast({ title: lang === 'ar' ? 'تم تفعيل المنشأة' : 'Facility approved' });
    fetchPendingOrgs();
  };

  const rejectOrg = async (orgId: string) => {
    const { error } = await supabase.from('organizations').update({ status: 'rejected' as any }).eq('id', orgId);
    if (error) return toast({ title: 'Error', description: error.message, variant: 'destructive' });
    toast({ title: lang === 'ar' ? 'تم رفض المنشأة' : 'Facility rejected' });
    fetchPendingOrgs();
  };

  const openDocument = async (path: string) => {
    const { data, error } = await supabase.storage.from('facility-docs').createSignedUrl(path, 60);
    if (error || !data?.signedUrl) {
      toast({ title: lang === 'ar' ? 'تعذر فتح المستند' : 'Unable to open document', variant: 'destructive' });
      return;
    }
    window.open(data.signedUrl, '_blank', 'noopener,noreferrer');
  };

  const addStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!organizationId) return;
    try {
      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: { full_name: form.full_name, organization_id: organizationId, requested_role: form.role },
        },
      });
      if (error) throw error;
      // Auto-approve since facility admin is creating the account
      if (data.user) {
        await supabase.from('profiles').update({ status: 'approved' as any }).eq('user_id', data.user.id);
        // If doctor role, update the auto-created doctor record with specialty
        if (form.role === 'doctor' && (form.specialty_ar || form.specialty_en)) {
          await supabase.from('doctors').update({
            specialty_ar: form.specialty_ar,
            specialty_en: form.specialty_en,
            name_ar: form.full_name,
            name_en: form.full_name,
          }).eq('user_id', data.user.id);
        }
      }
      toast({ title: lang === 'ar' ? 'تمت إضافة الموظف' : 'Staff added' });
      setOpen(false);
      setForm({ email: '', password: '', full_name: '', role: 'receptionist', specialty_ar: '', specialty_en: '' });
      fetchStaff();
    } catch (err: any) {
      toast({ title: 'Error', description: err.message, variant: 'destructive' });
    }
  };

  const changeRole = async (userId: string, role: AppRole, fullName?: string) => {
    await supabase.from('user_roles').delete().eq('user_id', userId);
    const { error } = await supabase.from('user_roles').insert({ user_id: userId, role: role as any });
    if (error) return toast({ title: 'Error', description: error.message, variant: 'destructive' });
    // Trigger handles doctor record creation/deactivation, just refresh
    toast({ title: lang === 'ar' ? 'تم تحديث الصلاحية' : 'Role updated' });
    fetchStaff();
  };

  // ==== SUPER ADMIN VIEW ====
  if (isSuperAdmin) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Building2 className="w-6 h-6" />
            {lang === 'ar' ? 'طلبات تسجيل المنشآت' : 'Facility Registration Requests'}
          </h1>
          <p className="text-muted-foreground">
            {lang === 'ar' ? 'مراجعة وتفعيل المنشآت الصحية الجديدة' : 'Review and approve new facilities'}
          </p>
        </div>

        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-start p-3 font-medium">{lang === 'ar' ? 'الاسم' : 'Name'}</th>
                  <th className="text-start p-3 font-medium">{t('orgType')}</th>
                  <th className="text-start p-3 font-medium">{t('orgPhone')}</th>
                  <th className="text-start p-3 font-medium">{lang === 'ar' ? 'الرقم الموحد والمستندات' : 'Unified number and documents'}</th>
                  <th className="text-start p-3 font-medium">{lang === 'ar' ? 'إجراء' : 'Action'}</th>
                </tr>
              </thead>
              <tbody>
                {pendingOrgs.length === 0 && (
                  <tr><td colSpan={5} className="p-6 text-center text-muted-foreground">
                    {lang === 'ar' ? 'لا توجد طلبات معلقة' : 'No pending requests'}
                  </td></tr>
                )}
                {pendingOrgs.map((o) => (
                  <tr key={o.id} className="border-b last:border-0">
                    <td className="p-3 font-medium">{lang === 'ar' ? o.name_ar : o.name_en}</td>
                    <td className="p-3">{t(o.type)}</td>
                    <td className="p-3">{o.phone || '-'}</td>
                    <td className="p-3 space-y-2">
                      <p dir="ltr">{o.unified_number || '—'}</p>
                      {o.commercial_registry_url && <Button size="sm" variant="outline" onClick={() => openDocument(o.commercial_registry_url)}>{lang === 'ar' ? 'السجل التجاري' : 'Commercial registry'}</Button>}
                      {o.health_license_url && <Button size="sm" variant="outline" onClick={() => openDocument(o.health_license_url)}>{lang === 'ar' ? 'ترخيص الصحة' : 'Health license'}</Button>}
                    </td>
                    <td className="p-3">
                      <div className="flex gap-2">
                        <Button size="sm" onClick={() => approveOrg(o.id)}>
                          <Check className="w-3 h-3 me-1" />{lang === 'ar' ? 'موافقة' : 'Approve'}
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => rejectOrg(o.id)}>
                          <X className="w-3 h-3 me-1" />{lang === 'ar' ? 'رفض' : 'Reject'}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ==== FACILITY ADMIN VIEW ====
  if (isFacilityAdmin) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold flex items-center gap-2">
              <UsersIcon className="w-6 h-6" />
              {lang === 'ar' ? 'موظفو المنشأة' : 'Facility Staff'}
            </h1>
            <p className="text-muted-foreground">
              {lang === 'ar' ? `إجمالي: ${staff.length}` : `Total: ${staff.length}`}
            </p>
          </div>
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 me-2" />{lang === 'ar' ? 'إضافة موظف' : 'Add Staff'}</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>{lang === 'ar' ? 'إضافة موظف جديد' : 'Add New Staff'}</DialogTitle></DialogHeader>
              <form onSubmit={addStaff} className="space-y-4">
                <div className="space-y-2">
                  <Label>{t('fullName')}</Label>
                  <Input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })} required />
                </div>
                <div className="space-y-2">
                  <Label>{t('email')}</Label>
                  <Input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required dir="ltr" />
                </div>
                <div className="space-y-2">
                  <Label>{t('password')}</Label>
                  <Input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required dir="ltr" minLength={6} />
                </div>
                <div className="space-y-2">
                  <Label>{lang === 'ar' ? 'الصلاحية' : 'Role'}</Label>
                  <Select value={form.role} onValueChange={(v) => setForm({ ...form, role: v as AppRole })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {STAFF_ROLES.map((r) => (
                        <SelectItem key={r} value={r}>{ROLE_LABEL[r][lang]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {form.role === 'doctor' && (
                  <div className="grid grid-cols-2 gap-3 p-3 rounded-lg border bg-muted/30">
                    <div className="space-y-2 col-span-2 text-xs text-muted-foreground">
                      {lang === 'ar' ? 'سيُضاف الطبيب تلقائياً لقائمة الأطباء' : 'Doctor will be added automatically to the doctors list'}
                    </div>
                    <div className="space-y-2">
                      <Label>{lang === 'ar' ? 'التخصص (عربي)' : 'Specialty (AR)'}</Label>
                      <Input value={form.specialty_ar} onChange={(e) => setForm({ ...form, specialty_ar: e.target.value })} placeholder={lang === 'ar' ? 'مثال: باطنية' : ''} />
                    </div>
                    <div className="space-y-2">
                      <Label>{lang === 'ar' ? 'التخصص (إنجليزي)' : 'Specialty (EN)'}</Label>
                      <Input value={form.specialty_en} onChange={(e) => setForm({ ...form, specialty_en: e.target.value })} placeholder="e.g. Internal Medicine" dir="ltr" />
                    </div>
                  </div>
                )}
                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t('cancel')}</Button>
                  <Button type="submit">{t('save')}</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <StaffExcelImport onImported={fetchStaff} />

        <Card>
          <CardContent className="p-0">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-start p-3 font-medium">{t('fullName')}</th>
                  <th className="text-start p-3 font-medium">{lang === 'ar' ? 'الصلاحية' : 'Role'}</th>
                  <th className="text-start p-3 font-medium">{lang === 'ar' ? 'الحالة' : 'Status'}</th>
                </tr>
              </thead>
              <tbody>
                {staff.length === 0 && (
                  <tr><td colSpan={3} className="p-6 text-center text-muted-foreground">{t('noData')}</td></tr>
                )}
                {staff.map((u) => (
                  <tr key={u.id} className="border-b last:border-0">
                    <td className="p-3">{u.full_name}</td>
                    <td className="p-3">
                      <Select value={u.role || 'receptionist'} onValueChange={(v) => changeRole(u.user_id, v as AppRole)}>
                        <SelectTrigger className="w-44 h-8"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {STAFF_ROLES.map((r) => (
                            <SelectItem key={r} value={r}>{ROLE_LABEL[r][lang]}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </td>
                    <td className="p-3">
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        u.status === 'approved' ? 'bg-success/10 text-success' :
                        u.status === 'pending' ? 'bg-warning/10 text-warning' : 'bg-destructive/10 text-destructive'
                      }`}>
                        {u.status === 'approved' ? (lang === 'ar' ? 'مفعّل' : 'Active') :
                         u.status === 'pending' ? (lang === 'ar' ? 'قيد الانتظار' : 'Pending') :
                         (lang === 'ar' ? 'مرفوض' : 'Rejected')}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="text-center text-muted-foreground p-8">
      {lang === 'ar' ? 'لا تملك صلاحية الوصول لهذه الصفحة' : 'You do not have access to this page'}
    </div>
  );
};

export default UsersPage;
