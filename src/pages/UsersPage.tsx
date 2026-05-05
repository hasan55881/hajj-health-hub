import React, { useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Check, X, Clock } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const UsersPage = () => {
  const { t, lang } = useLanguage();
  const { toast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [orgs, setOrgs] = useState<any[]>([]);

  useEffect(() => {
    fetchAll();
  }, []);

  const fetchAll = async () => {
    const [{ data: profs }, { data: roles }, { data: o }] = await Promise.all([
      supabase.from('profiles').select('*, organizations(name_ar, name_en)'),
      supabase.from('user_roles').select('*'),
      supabase.from('organizations').select('*'),
    ]);
    const merged = (profs || []).map((p: any) => ({
      ...p,
      role: roles?.find((r: any) => r.user_id === p.user_id)?.role || 'staff',
    }));
    setUsers(merged);
    setOrgs(o || []);
  };

  const updateStatus = async (userId: string, status: 'approved' | 'rejected') => {
    const { error } = await supabase.from('profiles').update({ status }).eq('user_id', userId);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }
    toast({
      title:
        status === 'approved'
          ? lang === 'ar' ? 'تم تفعيل الحساب' : 'Account approved'
          : lang === 'ar' ? 'تم رفض الحساب' : 'Account rejected',
    });
    fetchAll();
  };

  const updateRole = async (userId: string, role: 'admin' | 'staff') => {
    await supabase.from('user_roles').delete().eq('user_id', userId);
    const { error } = await supabase.from('user_roles').insert({ user_id: userId, role });
    if (error) toast({ title: 'Error', description: error.message, variant: 'destructive' });
    else {
      toast({ title: lang === 'ar' ? 'تم تحديث الصلاحية' : 'Role updated' });
      fetchAll();
    }
  };

  const updateOrg = async (userId: string, organization_id: string) => {
    const { error } = await supabase.from('profiles').update({ organization_id }).eq('user_id', userId);
    if (error) toast({ title: 'Error', description: error.message, variant: 'destructive' });
    else {
      toast({ title: lang === 'ar' ? 'تم تعيين الجهة' : 'Organization assigned' });
      fetchAll();
    }
  };

  const pending = users.filter((u) => u.status === 'pending');
  const approved = users.filter((u) => u.status === 'approved');
  const rejected = users.filter((u) => u.status === 'rejected');

  const renderTable = (list: any[], showApproveActions = false) => (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b bg-muted/50">
                <th className="text-start p-3 font-medium">{t('fullName')}</th>
                <th className="text-start p-3 font-medium">{t('userRole')}</th>
                <th className="text-start p-3 font-medium">{t('assignOrg')}</th>
                <th className="text-start p-3 font-medium">{lang === 'ar' ? 'إجراءات' : 'Actions'}</th>
              </tr>
            </thead>
            <tbody>
              {list.length === 0 && (
                <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">{t('noData')}</td></tr>
              )}
              {list.map((u: any) => (
                <tr key={u.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="p-3">{u.full_name}</td>
                  <td className="p-3">
                    {u.status === 'approved' ? (
                      <Select value={u.role} onValueChange={(v) => updateRole(u.user_id, v as any)}>
                        <SelectTrigger className="w-32 h-8"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="admin">{t('admin')}</SelectItem>
                          <SelectItem value="staff">{t('staff')}</SelectItem>
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="text-muted-foreground text-xs">-</span>
                    )}
                  </td>
                  <td className="p-3">
                    {u.status === 'approved' ? (
                      <Select value={u.organization_id || ''} onValueChange={(v) => updateOrg(u.user_id, v)}>
                        <SelectTrigger className="w-48 h-8">
                          <SelectValue placeholder={lang === 'ar' ? 'اختر الجهة' : 'Select org'} />
                        </SelectTrigger>
                        <SelectContent>
                          {orgs.map((org) => (
                            <SelectItem key={org.id} value={org.id}>
                              {lang === 'ar' ? org.name_ar : org.name_en}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    ) : (
                      <span className="text-muted-foreground text-xs">
                        {u.organizations ? (lang === 'ar' ? u.organizations.name_ar : u.organizations.name_en) : '-'}
                      </span>
                    )}
                  </td>
                  <td className="p-3">
                    <div className="flex gap-2">
                      {showApproveActions ? (
                        <>
                          <Button size="sm" onClick={() => updateStatus(u.user_id, 'approved')}>
                            <Check className="w-3 h-3 me-1" />{lang === 'ar' ? 'موافقة' : 'Approve'}
                          </Button>
                          <Button size="sm" variant="destructive" onClick={() => updateStatus(u.user_id, 'rejected')}>
                            <X className="w-3 h-3 me-1" />{lang === 'ar' ? 'رفض' : 'Reject'}
                          </Button>
                        </>
                      ) : u.status === 'rejected' ? (
                        <Button size="sm" onClick={() => updateStatus(u.user_id, 'approved')}>
                          <Check className="w-3 h-3 me-1" />{lang === 'ar' ? 'تفعيل' : 'Approve'}
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" onClick={() => updateStatus(u.user_id, 'rejected')}>
                          <X className="w-3 h-3 me-1" />{lang === 'ar' ? 'تعطيل' : 'Disable'}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{t('users')}</h1>
        <p className="text-muted-foreground">
          {lang === 'ar' ? 'إدارة طلبات التسجيل والمستخدمين' : 'Manage registrations and users'}
        </p>
      </div>

      <Tabs defaultValue="pending">
        <TabsList>
          <TabsTrigger value="pending" className="gap-2">
            <Clock className="w-4 h-4" />
            {lang === 'ar' ? 'بانتظار الموافقة' : 'Pending'} ({pending.length})
          </TabsTrigger>
          <TabsTrigger value="approved">
            {lang === 'ar' ? 'المفعّلون' : 'Approved'} ({approved.length})
          </TabsTrigger>
          <TabsTrigger value="rejected">
            {lang === 'ar' ? 'المرفوضون' : 'Rejected'} ({rejected.length})
          </TabsTrigger>
        </TabsList>
        <TabsContent value="pending" className="mt-4">{renderTable(pending, true)}</TabsContent>
        <TabsContent value="approved" className="mt-4">{renderTable(approved)}</TabsContent>
        <TabsContent value="rejected" className="mt-4">{renderTable(rejected)}</TabsContent>
      </Tabs>
    </div>
  );
};

export default UsersPage;
