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
import { Plus, Search, Eye, CheckCircle, AlertCircle, UserCheck, ScanLine } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { canPerform } from '@/lib/roles';
import DocumentScanner, { ScannedData } from '@/components/DocumentScanner';

const PatientsPage = () => {
  const { t, lang } = useLanguage();
  const { user, organizationId, userRole } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const canRegisterPatient = canPerform(userRole, 'registerPatient');
  const [patients, setPatients] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    full_name: '', passport_number: '', nusk_number: '', nationality: '',
    age: '', gender: '' as 'male' | 'female' | '', phone: '', blood_type: '',
    allergies: '', chronic_diseases: '',
  });

  // Patient search before registration
  const [existingPatient, setExistingPatient] = useState<any>(null);
  const [searchingPatient, setSearchingPatient] = useState(false);
  const [searchChecked, setSearchChecked] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);

  const handleScanned = (d: ScannedData) => {
    setForm(prev => ({
      ...prev,
      full_name: d.full_name || prev.full_name,
      passport_number: d.passport_number || prev.passport_number,
      nusk_number: d.nusk_number || prev.nusk_number,
      nationality: d.nationality || prev.nationality,
      age: d.age || prev.age,
      gender: (d.gender as any) || prev.gender,
    }));
    setSearchChecked(false);
    setExistingPatient(null);
    toast({ title: lang === 'ar' ? 'تم تعبئة البيانات' : 'Data filled', description: lang === 'ar' ? 'راجع البيانات ثم اضغط بحث.' : 'Review then search.' });
  };

  useEffect(() => { fetchPatients(); }, []);

  const fetchPatients = async () => {
    let query = supabase.from('patients').select('*, organizations(name_ar, name_en)').order('created_at', { ascending: false });
    if (userRole !== 'admin' && organizationId) {
      query = query.eq('organization_id', organizationId);
    }
    const { data } = await query;
    setPatients(data || []);
  };

  // Search for existing patient by passport or nusk number
  const searchExistingPatient = async () => {
    if (!form.passport_number && !form.nusk_number) {
      toast({ title: lang === 'ar' ? 'تنبيه' : 'Warning', description: lang === 'ar' ? 'أدخل رقم الجواز أو رقم النسك للبحث' : 'Enter passport or nusk number to search', variant: 'destructive' });
      return;
    }
    setSearchingPatient(true);
    setExistingPatient(null);

    let query = supabase.from('patients').select('*, organizations(name_ar, name_en)');
    if (form.passport_number) {
      query = query.eq('passport_number', form.passport_number);
    } else {
      query = query.eq('nusk_number', form.nusk_number);
    }

    const { data } = await query;
    setSearchingPatient(false);
    setSearchChecked(true);

    if (data && data.length > 0) {
      setExistingPatient(data[0]);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !organizationId || !canRegisterPatient) {
      toast({ title: lang === 'ar' ? 'خطأ' : 'Error', description: lang === 'ar' ? 'لم يتم تحديد الجهة' : 'Organization not set', variant: 'destructive' });
      return;
    }
    const { data: patient, error } = await supabase.from('patients').insert({
      full_name: form.full_name, passport_number: form.passport_number, nusk_number: form.nusk_number,
      nationality: form.nationality, age: parseInt(form.age), gender: form.gender as 'male' | 'female',
      phone: form.phone || null, blood_type: form.blood_type || null,
      allergies: form.allergies || null, chronic_diseases: form.chronic_diseases || null,
      registered_by: user.id, organization_id: organizationId,
    }).select().single();
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
    } else {
      // Auto-create a visit and put it in the nurse queue (next station after reception)
      await supabase.from('visits').insert({
        patient_id: patient.id,
        organization_id: organizationId,
        created_by: user.id,
        visit_type: 'outpatient',
        status: 'active',
        queue_stage: 'nurse' as any,
        queue_entered_at: new Date().toISOString(),
      });
      toast({ title: lang === 'ar' ? 'تم تسجيل المريض وإضافته للطابور' : 'Patient registered & added to queue' });
      setOpen(false);
      resetForm();
      fetchPatients();
    }
  };

  const resetForm = () => {
    setForm({ full_name: '', passport_number: '', nusk_number: '', nationality: '', age: '', gender: '', phone: '', blood_type: '', allergies: '', chronic_diseases: '' });
    setExistingPatient(null);
    setSearchChecked(false);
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
            <Input placeholder={t('search')} value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="ps-9 w-64" />
          </div>
          {organizationId && canRegisterPatient && (
            <Dialog open={open} onOpenChange={(v) => { setOpen(v); if (!v) resetForm(); }}>
              <DialogTrigger asChild>
                <Button><Plus className="w-4 h-4 me-2" />{t('addPatient')}</Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>{t('addPatient')}</DialogTitle></DialogHeader>

                {/* Step 1: Search existing patient */}
                <div className="rounded-lg border border-dashed border-primary/40 bg-primary/5 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-medium text-primary">
                    <Search className="w-4 h-4" />
                    {lang === 'ar' ? 'ابحث أولاً عن المريض (ممكن يكون مسجل في مستشفى آخر)' : 'Search first (patient may already exist in another hospital)'}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <Label className="text-xs">{t('passportNumber')}</Label>
                      <Input value={form.passport_number} onChange={e => { setForm({...form, passport_number: e.target.value}); setSearchChecked(false); setExistingPatient(null); }} dir="ltr" placeholder="e.g. A12345678" />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t('nuskNumber')}</Label>
                      <Input value={form.nusk_number} onChange={e => { setForm({...form, nusk_number: e.target.value}); setSearchChecked(false); setExistingPatient(null); }} dir="ltr" placeholder="e.g. 987654" />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button type="button" variant="outline" size="sm" onClick={searchExistingPatient} disabled={searchingPatient} className="flex-1">
                      <Search className="w-4 h-4 me-2" />
                      {searchingPatient ? (lang === 'ar' ? 'جاري البحث...' : 'Searching...') : (lang === 'ar' ? 'بحث' : 'Search')}
                    </Button>
                    <Button type="button" variant="secondary" size="sm" onClick={() => setScannerOpen(true)}>
                      <ScanLine className="w-4 h-4 me-2" />
                      {lang === 'ar' ? 'مسح مستند' : 'Scan'}
                    </Button>
                  </div>

                  {/* Found existing patient */}
                  {existingPatient && (
                    <div className="rounded-md border bg-amber-500/10 border-amber-500/30 p-3 space-y-2">
                      <div className="flex items-center gap-2 text-amber-700 font-medium text-sm">
                        <AlertCircle className="w-4 h-4" />
                        {lang === 'ar' ? 'المريض مسجل مسبقاً!' : 'Patient already registered!'}
                      </div>
                      <div className="text-sm space-y-1">
                        <p><strong>{t('patientName')}:</strong> {existingPatient.full_name}</p>
                        <p><strong>{t('nationality')}:</strong> {existingPatient.nationality}</p>
                        <p><strong>{t('registeredAt')}:</strong> {existingPatient.organizations ? (lang === 'ar' ? existingPatient.organizations.name_ar : existingPatient.organizations.name_en) : '-'}</p>
                      </div>
                      <Button size="sm" className="w-full gap-2" onClick={() => { setOpen(false); navigate(`/patients/${existingPatient.id}`); }}>
                        <UserCheck className="w-4 h-4" />
                        {lang === 'ar' ? 'فتح ملف المريض الموحد' : 'Open Unified Patient File'}
                      </Button>
                    </div>
                  )}

                  {/* Not found - can proceed */}
                  {searchChecked && !existingPatient && (
                    <div className="rounded-md border bg-emerald-500/10 border-emerald-500/30 p-2 flex items-center gap-2 text-emerald-700 text-sm">
                      <CheckCircle className="w-4 h-4" />
                      {lang === 'ar' ? 'المريض غير مسجل. يمكنك تسجيله الآن.' : 'Patient not found. You can register now.'}
                    </div>
                  )}
                </div>

                {/* Step 2: Registration form (only if searched and not found) */}
                {searchChecked && !existingPatient && (
                  <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2"><Label>{t('patientName')} *</Label><Input value={form.full_name} onChange={e => setForm({...form, full_name: e.target.value})} required /></div>
                      <div className="space-y-2"><Label>{t('nationality')} *</Label><Input value={form.nationality} onChange={e => setForm({...form, nationality: e.target.value})} required /></div>
                      <div className="space-y-2"><Label>{t('age')} *</Label><Input type="number" value={form.age} onChange={e => setForm({...form, age: e.target.value})} required dir="ltr" min="0" max="150" /></div>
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
                      <div className="space-y-2"><Label>{t('phone')}</Label><Input value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} dir="ltr" /></div>
                      <div className="space-y-2">
                        <Label>{t('bloodType')}</Label>
                        <Select value={form.blood_type} onValueChange={v => setForm({...form, blood_type: v})}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(bt => <SelectItem key={bt} value={bt}>{bt}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2"><Label>{t('allergies')}</Label><Input value={form.allergies} onChange={e => setForm({...form, allergies: e.target.value})} /></div>
                    <div className="space-y-2"><Label>{t('chronicDiseases')}</Label><Input value={form.chronic_diseases} onChange={e => setForm({...form, chronic_diseases: e.target.value})} /></div>
                    <div className="flex gap-2 justify-end">
                      <Button type="button" variant="outline" onClick={() => setOpen(false)}>{t('cancel')}</Button>
                      <Button type="submit">{t('save')}</Button>
                    </div>
                  </form>
                )}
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
                  <th className="text-start p-3 font-medium">{t('status')}</th>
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
                    <td className="p-3">
                      {p.case_completed ? (
                        <Badge className="bg-emerald-500/10 text-emerald-600 gap-1"><CheckCircle className="w-3 h-3" />{t('completedCase')}</Badge>
                      ) : (
                        <Badge variant="outline" className="text-amber-600 border-amber-300">{t('activeCase')}</Badge>
                      )}
                    </td>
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
            {filtered.length === 0 && <div className="text-center py-12 text-muted-foreground">{t('noData')}</div>}
          </div>
        </CardContent>
      </Card>

      <DocumentScanner open={scannerOpen} onClose={() => setScannerOpen(false)} onConfirm={handleScanned} />
    </div>
  );
};

export default PatientsPage;
