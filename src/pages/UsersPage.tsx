import React, { useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, UserPlus } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const UsersPage = () => {
  const { t, lang } = useLanguage();
  const { toast } = useToast();
  const [users, setUsers] = useState<any[]>([]);
  const [orgs, setOrgs] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ email: '', password: '', full_name: '', role: 'staff', organization_id: '' });

  useEffect(() => {
    fetchUsers();
    fetchOrgs();
  }, []);

  const fetchUsers = async () => {
    const { data } = await supabase.from('profiles').select('*, user_roles(role), organizations(name_ar, name_en)');
    setUsers(data || []);
  };

  const fetchOrgs = async () => {
    const { data } = await supabase.from('organizations').select('*');
    setOrgs(data || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Create user via auth
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: { data: { full_name: form.full_name } },
      });

      if (authError) throw authError;
      if (!authData.user) throw new Error('No user created');

      // Assign role
      const { error: roleError } = await supabase.from('user_roles').insert({
        user_id: authData.user.id,
        role: form.role as 'admin' | 'staff',
      });
      if (roleError) console.error('Role error:', roleError);

      // Update profile with org
      if (form.organization_id) {
        const { error: profileError } = await supabase.from('profiles')
          .update({ organization_id: form.organization_id, full_name: form.full_name })
          .eq('user_id', authData.user.id);
        if (profileError) console.error('Profile error:', profileError);
      }

      toast({ title: lang === 'ar' ? 'تم إضافة المستخدم بنجاح' : 'User added successfully' });
      setOpen(false);
      setForm({ email: '', password: '', full_name: '', role: 'staff', organization_id: '' });
      fetchUsers();
    } catch (error: any) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('users')}</h1>
          <p className="text-muted-foreground">{t('total')}: {users.length}</p>
        </div>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 me-2" />{t('addUser')}</Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader><DialogTitle>{t('addUser')}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>{t('fullName')}</Label>
                <Input value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} required />
              </div>
              <div className="space-y-2">
                <Label>{t('email')}</Label>
                <Input type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} required dir="ltr" />
              </div>
              <div className="space-y-2">
                <Label>{t('password')}</Label>
                <Input type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} required dir="ltr" minLength={6} />
              </div>
              <div className="space-y-2">
                <Label>{t('userRole')}</Label>
                <Select value={form.role} onValueChange={v => setForm({...form, role: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin">{t('admin')}</SelectItem>
                    <SelectItem value="staff">{t('staff')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t('assignOrg')}</Label>
                <Select value={form.organization_id} onValueChange={v => setForm({...form, organization_id: v})}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {orgs.map(org => (
                      <SelectItem key={org.id} value={org.id}>
                        {lang === 'ar' ? org.name_ar : org.name_en}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t('cancel')}</Button>
                <Button type="submit">{t('save')}</Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-start p-3 font-medium">{t('fullName')}</th>
                  <th className="text-start p-3 font-medium">{t('userRole')}</th>
                  <th className="text-start p-3 font-medium">{t('assignOrg')}</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user: any) => (
                  <tr key={user.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="p-3">{user.full_name}</td>
                    <td className="p-3">
                      <span className={`text-xs px-2 py-1 rounded-full ${
                        user.user_roles?.[0]?.role === 'admin' ? 'bg-primary/10 text-primary' : 'bg-info/10 text-info'
                      }`}>
                        {user.user_roles?.[0]?.role ? t(user.user_roles[0].role) : '-'}
                      </span>
                    </td>
                    <td className="p-3 text-muted-foreground">
                      {user.organizations ? (lang === 'ar' ? user.organizations.name_ar : user.organizations.name_en) : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default UsersPage;
