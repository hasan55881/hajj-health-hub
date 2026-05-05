import React, { useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Stethoscope, UserCheck, Pencil } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';
import { useToast } from '@/hooks/use-toast';

const DoctorsPage = () => {
  const { t, lang } = useLanguage();
  const { userRole, organizationId } = useAuth();
  const { toast } = useToast();
  const [doctors, setDoctors] = useState<any[]>([]);
  const [orgs, setOrgs] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [form, setForm] = useState({ name_ar: '', name_en: '', specialty_ar: '', specialty_en: '', organization_id: '' });

  const isFacilityAdmin = userRole === 'facility_admin';
  const isSuperAdmin = userRole === 'admin';

  useEffect(() => {
    fetchDoctors();
    if (userRole === 'admin') fetchOrgs();
  }, [userRole]);

  const fetchDoctors = async () => {
    let query = supabase.from('doctors').select('*, organizations(name_ar, name_en)').order('created_at', { ascending: false });
    if (userRole !== 'admin' && organizationId) {
      query = query.eq('organization_id', organizationId);
    }
    const { data } = await query;
    setDoctors(data || []);
  };

  const fetchOrgs = async () => {
    const { data } = await supabase.from('organizations').select('*');
    setOrgs(data || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editId) {
      const { error } = await supabase.from('doctors').update({
        name_ar: form.name_ar,
        name_en: form.name_en,
        specialty_ar: form.specialty_ar,
        specialty_en: form.specialty_en,
      }).eq('id', editId);
      if (error) return toast({ title: 'Error', description: error.message, variant: 'destructive' });
      toast({ title: lang === 'ar' ? 'تم التحديث' : 'Updated' });
    } else {
      const orgId = userRole === 'admin' ? form.organization_id : organizationId;
      if (!orgId) return;
      const { error } = await supabase.from('doctors').insert({
        name_ar: form.name_ar,
        name_en: form.name_en,
        specialty_ar: form.specialty_ar,
        specialty_en: form.specialty_en,
        organization_id: orgId,
      });
      if (error) return toast({ title: 'Error', description: error.message, variant: 'destructive' });
      toast({ title: lang === 'ar' ? 'تم الإضافة' : 'Added' });
    }
    setOpen(false);
    setEditId(null);
    setForm({ name_ar: '', name_en: '', specialty_ar: '', specialty_en: '', organization_id: '' });
    fetchDoctors();
  };

  const openEdit = (doc: any) => {
    setEditId(doc.id);
    setForm({
      name_ar: doc.name_ar || '',
      name_en: doc.name_en || '',
      specialty_ar: doc.specialty_ar || '',
      specialty_en: doc.specialty_en || '',
      organization_id: doc.organization_id || '',
    });
    setOpen(true);
  };

  const openAdd = () => {
    setEditId(null);
    setForm({ name_ar: '', name_en: '', specialty_ar: '', specialty_en: '', organization_id: '' });
    setOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('doctors')}</h1>
          <p className="text-muted-foreground">{t('total')}: {doctors.length}</p>
        </div>
        {isFacilityAdmin ? (
          <Button asChild variant="outline">
            <Link to="/users"><Plus className="w-4 h-4 me-2" />{lang === 'ar' ? 'إضافة طبيب من المستخدمين' : 'Add Doctor via Users'}</Link>
          </Button>
        ) : isSuperAdmin ? (
          <Button onClick={openAdd}><Plus className="w-4 h-4 me-2" />{t('add')}</Button>
        ) : null}
        <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) setEditId(null); }}>
          <DialogContent>
            <DialogHeader><DialogTitle>{editId ? (lang === 'ar' ? 'تعديل الطبيب' : 'Edit Doctor') : (lang === 'ar' ? 'إضافة طبيب' : 'Add Doctor')}</DialogTitle></DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>{t('fullName')} (AR)</Label><Input value={form.name_ar} onChange={e => setForm({...form, name_ar: e.target.value})} required /></div>
                <div className="space-y-2"><Label>{t('fullName')} (EN)</Label><Input value={form.name_en} onChange={e => setForm({...form, name_en: e.target.value})} required dir="ltr" /></div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2"><Label>التخصص (AR)</Label><Input value={form.specialty_ar} onChange={e => setForm({...form, specialty_ar: e.target.value})} required /></div>
                <div className="space-y-2"><Label>Specialty (EN)</Label><Input value={form.specialty_en} onChange={e => setForm({...form, specialty_en: e.target.value})} required dir="ltr" /></div>
              </div>
              {isSuperAdmin && !editId && (
                <div className="space-y-2">
                  <Label>{t('assignOrg')}</Label>
                  <Select value={form.organization_id} onValueChange={v => setForm({...form, organization_id: v})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {orgs.map(org => <SelectItem key={org.id} value={org.id}>{lang === 'ar' ? org.name_ar : org.name_en}</SelectItem>)}
                    </SelectContent>
                  </Select>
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

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {doctors.filter(d => d.is_active !== false).map(doc => (
          <Card key={doc.id} className="hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                  <Stethoscope className="w-5 h-5 text-primary" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold">{lang === 'ar' ? doc.name_ar : doc.name_en}</p>
                    {doc.user_id && (
                      <Badge variant="secondary" className="text-xs gap-1">
                        <UserCheck className="w-3 h-3" />{lang === 'ar' ? 'مرتبط بحساب' : 'Linked'}
                      </Badge>
                    )}
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {(lang === 'ar' ? doc.specialty_ar : doc.specialty_en) || (lang === 'ar' ? '— لم يحدد التخصص' : '— No specialty set')}
                  </p>
                  {doc.organizations && (
                    <p className="text-xs text-muted-foreground">{lang === 'ar' ? doc.organizations.name_ar : doc.organizations.name_en}</p>
                  )}
                </div>
                {(isFacilityAdmin || isSuperAdmin) && (
                  <Button variant="ghost" size="icon" onClick={() => openEdit(doc)}>
                    <Pencil className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
        {doctors.length === 0 && <div className="col-span-full text-center py-12 text-muted-foreground">{t('noData')}</div>}
      </div>
    </div>
  );
};

export default DoctorsPage;
