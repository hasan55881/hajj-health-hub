import React, { useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Plus, Building2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import LocationPicker from '@/components/LocationPicker';

type OrgType = 'hospital' | 'clinic' | 'pharmacy' | 'laboratory' | 'health_center' | 'medical_complex';

const OrganizationsPage = () => {
  const { t, lang } = useLanguage();
  const { userRole } = useAuth();
  const { toast } = useToast();
  const [orgs, setOrgs] = useState<any[]>([]);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name_ar: '', name_en: '', type: '' as OrgType, location_ar: '', location_en: '', phone: '', latitude: '', longitude: '' });

  useEffect(() => { fetchOrgs(); }, []);

  const fetchOrgs = async () => {
    const { data } = await supabase.from('organizations').select('*').order('created_at', { ascending: false });
    setOrgs(data || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const { error } = await supabase.from('organizations').insert({
      name_ar: form.name_ar,
      name_en: form.name_en,
      type: form.type,
      location_ar: form.location_ar || null,
      location_en: form.location_en || null,
      phone: form.phone || null,
      latitude: form.latitude ? parseFloat(form.latitude) : null,
      longitude: form.longitude ? parseFloat(form.longitude) : null,
    } as any);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: lang === 'ar' ? 'تم الإضافة بنجاح' : 'Added successfully' });
      setOpen(false);
      setForm({ name_ar: '', name_en: '', type: '' as OrgType, location_ar: '', location_en: '', phone: '', latitude: '', longitude: '' });
      fetchOrgs();
    }
  };

  const orgTypes: OrgType[] = ['hospital', 'clinic', 'pharmacy', 'laboratory', 'health_center', 'medical_complex'];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">{t('organizations')}</h1>
          <p className="text-muted-foreground">{t('totalOrgs')}: {orgs.length}</p>
        </div>
        {userRole === 'admin' && (
          <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 me-2" />{t('addOrganization')}</Button>
            </DialogTrigger>
            <DialogContent className="max-w-lg">
              <DialogHeader><DialogTitle>{t('addOrganization')}</DialogTitle></DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t('orgNameAr')}</Label>
                    <Input value={form.name_ar} onChange={e => setForm({...form, name_ar: e.target.value})} required />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('orgNameEn')}</Label>
                    <Input value={form.name_en} onChange={e => setForm({...form, name_en: e.target.value})} required dir="ltr" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>{t('orgType')}</Label>
                  <Select value={form.type} onValueChange={v => setForm({...form, type: v as OrgType})}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {orgTypes.map(type => (
                        <SelectItem key={type} value={type}>{t(type)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t('orgLocation')} (AR)</Label>
                    <Input value={form.location_ar} onChange={e => setForm({...form, location_ar: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('orgLocation')} (EN)</Label>
                    <Input value={form.location_en} onChange={e => setForm({...form, location_en: e.target.value})} dir="ltr" />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>{t('orgPhone')}</Label>
                  <Input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} dir="ltr" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{lang === 'ar' ? 'خط العرض' : 'Latitude'}</Label>
                    <Input type="number" step="any" placeholder="21.4225" value={form.latitude} onChange={e => setForm({...form, latitude: e.target.value})} dir="ltr" />
                  </div>
                  <div className="space-y-2">
                    <Label>{lang === 'ar' ? 'خط الطول' : 'Longitude'}</Label>
                    <Input type="number" step="any" placeholder="39.8262" value={form.longitude} onChange={e => setForm({...form, longitude: e.target.value})} dir="ltr" />
                  </div>
                </div>
                <div className="flex gap-2 justify-end">
                  <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t('cancel')}</Button>
                  <Button type="submit">{t('save')}</Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
        {orgs.map(org => (
          <Card key={org.id} className="hover:shadow-md transition-shadow">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Building2 className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-base">{lang === 'ar' ? org.name_ar : org.name_en}</CardTitle>
                    <p className="text-xs text-muted-foreground">{t(org.type)}</p>
                  </div>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${org.is_active ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive'}`}>
                  {org.is_active ? t('active') : t('inactive')}
                </span>
              </div>
            </CardHeader>
            <CardContent className="text-sm text-muted-foreground space-y-1">
              {(lang === 'ar' ? org.location_ar : org.location_en) && (
                <p>📍 {lang === 'ar' ? org.location_ar : org.location_en}</p>
              )}
              {org.phone && <p>📞 {org.phone}</p>}
            </CardContent>
          </Card>
        ))}
        {orgs.length === 0 && (
          <div className="col-span-full text-center py-12 text-muted-foreground">{t('noData')}</div>
        )}
      </div>
    </div>
  );
};

export default OrganizationsPage;
