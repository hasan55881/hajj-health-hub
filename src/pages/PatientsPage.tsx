import React, { useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Plus, Search, Eye } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';

const PatientsPage = () => {
  const { t, lang } = useLanguage();
  const { user, organizationId, userRole } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [patients, setPatients] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    full_name: '', passport_number: '', nusk_number: '', nationality: '',
    age: '', gender: '' as 'male' | 'female' | '', phone: '', blood_type: '',
    allergies: '', chronic_diseases: '',
  });

  useEffect(() => { fetchPatients(); }, []);

  const fetchPatients = async () => {
    let query = supabase.from('patients').select('*, organizations(name_ar, name_en)').order('created_at', { ascending: false });
    if (userRole !== 'admin' && organizationId) {
      query = query.eq('organization_id', organizationId);
    }
    const { data } = await query;
    setPatients(data || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !organizationId) {
      toast({ title: lang === 'ar' ? 'خطأ' : 'Error', description: lang === 'ar' ? 'لم يتم تحديد الجهة' : 'Organization not set', variant: 'destructive' });
      return;
    }
    const { error } = await supabase.from('patients').insert({
      full_name: form.full_name,
      passport_number: form.passport_number,
      nusk_number: form.nusk_number,
      nationality: form.nationality,
      age: parseInt(form.age),
      gender: form.gender as 'male' | 'female',
      phone: form.phone || null,
      blood_type: form.blood_type || null,
      allergies: form.allergies || null,
      chronic_diseases: form.chronic_diseases || null,
      registered_by: user.id,
      organization_id: organizationId,
    });
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      toast({ title: lang === 'ar' ? 'تم تسجيل المريض بنجاح' : 'Patient registered' });
      setOpen(false);
      setForm({ full_name: '', passport_number: '', nusk_number: '', nationality: '', age: '', gender: '', phone: '', blood_type: '', allergies: '', chronic_diseases: '' });
      fetchPatients();
    }
  };

  const filtered = patients.filter(p =>
    p.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.passport_number.includes(searchTerm) ||
    p.nusk_number.includes(searchTerm)
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t('patients')}</h1>
          <p className="text-muted-foreground">{t('total')}: {patients.length}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute top-3 start-3 text-muted-foreground" />
            <Input
              placeholder={t('search')}
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className="ps-9 w-64"
            />
          </div>
          {organizationId && (
            <Dialog open={open} onOpenChange={setOpen}>
              <DialogTrigger asChild>
                <Button><Plus className="w-4 h-4 me-2" />{t('addPatient')}</Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>{t('addPatient')}</DialogTitle></DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>{t('patientName')} *</Label>
                      <Input value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} required />
                    </div>
                    <div className="space-y-2">
                      <Label>{t('passportNumber')} *</Label>
                      <Input value={form.passport_number} onChange={e => setForm({...form, passport_number: e.target.value})} required dir="ltr" />
                    </div>
                    <div className="space-y-2">
                      <Label>{t('nuskNumber')} *</Label>
                      <Input value={form.nusk_number} onChange={e => setForm({...form, nusk_number: e.target.value})} required dir="ltr" />
                    </div>
                    <div className="space-y-2">
                      <Label>{t('nationality')} *</Label>
                      <Input value={form.nationality} onChange={e => setForm({...form, nationality: e.target.value})} required />
                    </div>
                    <div className="space-y-2">
                      <Label>{t('age')} *</Label>
                      <Input type="number" value={form.age} onChange={e => setForm({...form, age: e.target.value})} required dir="ltr" min="0" max="150" />
                    </div>
                    <div className="space-y-2">
                      <Label>{t('gender')} *</Label>
                      <Select value={form.gender} onValueChange={v => setForm({...form, gender: v as 'male' | 'female'})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">{t('male')}</SelectItem>
                          <SelectItem value="female">{t('female')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>{t('phone')}</Label>
                      <Input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} dir="ltr" />
                    </div>
                    <div className="space-y-2">
                      <Label>{t('bloodType')}</Label>
                      <Select value={form.blood_type} onValueChange={v => setForm({...form, blood_type: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bt => (
                            <SelectItem key={bt} value={bt}>{bt}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>{t('allergies')}</Label>
                    <Input value={form.allergies} onChange={e => setForm({...form, allergies: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('chronicDiseases')}</Label>
                    <Input value={form.chronic_diseases} onChange={e => setForm({...form, chronic_diseases: e.target.value})} />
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
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-start p-3 font-medium">{t('patientName')}</th>
                  <th className="text-start p-3 font-medium">{t('passportNumber')}</th>
                  <th className="text-start p-3 font-medium">{t('nuskNumber')}</th>
                  <th className="text-start p-3 font-medium">{t('nationality')}</th>
                  <th className="text-start p-3 font-medium">{t('gender')}</th>
                  <th className="text-start p-3 font-medium">{t('age')}</th>
                  {userRole === 'admin' && <th className="text-start p-3 font-medium">{t('organizations')}</th>}
                  <th className="text-start p-3 font-medium">{t('actions')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((p: any) => (
                  <tr key={p.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="p-3 font-medium">{p.full_name}</td>
                    <td className="p-3 font-mono text-xs">{p.passport_number}</td>
                    <td className="p-3 font-mono text-xs">{p.nusk_number}</td>
                    <td className="p-3">{p.nationality}</td>
                    <td className="p-3">{t(p.gender)}</td>
                    <td className="p-3">{p.age}</td>
                    {userRole === 'admin' && (
                      <td className="p-3 text-muted-foreground text-xs">
                        {p.organizations ? (lang === 'ar' ? p.organizations.name_ar : p.organizations.name_en) : '-'}
                      </td>
                    )}
                    <td className="p-3">
                      <Button variant="ghost" size="sm" onClick={() => navigate(`/patients/${p.id}`)}>
                        <Eye className="w-4 h-4 me-1" />{t('view')}
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="text-center py-12 text-muted-foreground">{t('noData')}</div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PatientsPage;
