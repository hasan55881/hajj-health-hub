import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowRight, ArrowLeft, Plus, HeartPulse, Stethoscope, FlaskConical, ScanLine } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';

const PatientDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, lang, isRTL } = useLanguage();
  const { user, organizationId } = useAuth();
  const { toast } = useToast();

  const [patient, setPatient] = useState<any>(null);
  const [vitals, setVitals] = useState<any[]>([]);
  const [diagnoses, setDiagnoses] = useState<any[]>([]);
  const [labRequests, setLabRequests] = useState<any[]>([]);
  const [radiologyRequests, setRadiologyRequests] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);

  // Dialog states
  const [vitalsOpen, setVitalsOpen] = useState(false);
  const [diagnosisOpen, setDiagnosisOpen] = useState(false);
  const [labOpen, setLabOpen] = useState(false);
  const [radiologyOpen, setRadiologyOpen] = useState(false);

  // Forms
  const [vitalsForm, setVitalsForm] = useState({ temperature: '', bp_sys: '', bp_dia: '', heart_rate: '', respiratory_rate: '', oxygen: '', weight: '', height: '', notes: '' });
  const [diagForm, setDiagForm] = useState({ diagnosis_ar: '', diagnosis_en: '', icd_code: '', severity: 'moderate', treatment_plan: '', medications: '', doctor_id: '' });
  const [labForm, setLabForm] = useState({ test_name_ar: '', test_name_en: '', notes: '' });
  const [radioForm, setRadioForm] = useState({ scan_type_ar: '', scan_type_en: '', body_part_ar: '', body_part_en: '', notes: '' });

  useEffect(() => {
    if (id) fetchAll();
  }, [id]);

  const fetchAll = async () => {
    const [patientRes, vitalsRes, diagRes, labRes, radioRes, doctorsRes] = await Promise.all([
      supabase.from('patients').select('*, organizations(name_ar, name_en)').eq('id', id!).single(),
      supabase.from('vital_signs').select('*').eq('patient_id', id!).order('created_at', { ascending: false }),
      supabase.from('diagnoses').select('*, doctors(name_ar, name_en, specialty_ar, specialty_en)').eq('patient_id', id!).order('created_at', { ascending: false }),
      supabase.from('lab_requests').select('*').eq('patient_id', id!).order('created_at', { ascending: false }),
      supabase.from('radiology_requests').select('*').eq('patient_id', id!).order('created_at', { ascending: false }),
      supabase.from('doctors').select('*').eq('is_active', true),
    ]);
    setPatient(patientRes.data);
    setVitals(vitalsRes.data || []);
    setDiagnoses(diagRes.data || []);
    setLabRequests(labRes.data || []);
    setRadiologyRequests(radioRes.data || []);
    setDoctors(doctorsRes.data || []);
  };

  const addVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !organizationId) return;
    const { error } = await supabase.from('vital_signs').insert({
      patient_id: id!,
      temperature: vitalsForm.temperature ? parseFloat(vitalsForm.temperature) : null,
      blood_pressure_systolic: vitalsForm.bp_sys ? parseInt(vitalsForm.bp_sys) : null,
      blood_pressure_diastolic: vitalsForm.bp_dia ? parseInt(vitalsForm.bp_dia) : null,
      heart_rate: vitalsForm.heart_rate ? parseInt(vitalsForm.heart_rate) : null,
      respiratory_rate: vitalsForm.respiratory_rate ? parseInt(vitalsForm.respiratory_rate) : null,
      oxygen_saturation: vitalsForm.oxygen ? parseFloat(vitalsForm.oxygen) : null,
      weight: vitalsForm.weight ? parseFloat(vitalsForm.weight) : null,
      height: vitalsForm.height ? parseFloat(vitalsForm.height) : null,
      notes: vitalsForm.notes || null,
      recorded_by: user.id,
      organization_id: organizationId,
    });
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    toast({ title: lang === 'ar' ? 'تم الإضافة' : 'Added' });
    setVitalsOpen(false);
    setVitalsForm({ temperature: '', bp_sys: '', bp_dia: '', heart_rate: '', respiratory_rate: '', oxygen: '', weight: '', height: '', notes: '' });
    fetchAll();
  };

  const addDiagnosis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !organizationId) return;
    const { error } = await supabase.from('diagnoses').insert({
      patient_id: id!,
      diagnosis_ar: diagForm.diagnosis_ar,
      diagnosis_en: diagForm.diagnosis_en || null,
      icd_code: diagForm.icd_code || null,
      severity: diagForm.severity,
      treatment_plan: diagForm.treatment_plan || null,
      medications: diagForm.medications || null,
      doctor_id: diagForm.doctor_id || null,
      diagnosed_by: user.id,
      organization_id: organizationId,
    });
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    toast({ title: lang === 'ar' ? 'تم الإضافة' : 'Added' });
    setDiagnosisOpen(false);
    setDiagForm({ diagnosis_ar: '', diagnosis_en: '', icd_code: '', severity: 'moderate', treatment_plan: '', medications: '', doctor_id: '' });
    fetchAll();
  };

  const addLabRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !organizationId) return;
    const { error } = await supabase.from('lab_requests').insert({
      patient_id: id!,
      test_name_ar: labForm.test_name_ar,
      test_name_en: labForm.test_name_en || null,
      notes: labForm.notes || null,
      requested_by: user.id,
      organization_id: organizationId,
    });
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    toast({ title: lang === 'ar' ? 'تم الطلب' : 'Requested' });
    setLabOpen(false);
    setLabForm({ test_name_ar: '', test_name_en: '', notes: '' });
    fetchAll();
  };

  const addRadiologyRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !organizationId) return;
    const { error } = await supabase.from('radiology_requests').insert({
      patient_id: id!,
      scan_type_ar: radioForm.scan_type_ar,
      scan_type_en: radioForm.scan_type_en || null,
      body_part_ar: radioForm.body_part_ar || null,
      body_part_en: radioForm.body_part_en || null,
      notes: radioForm.notes || null,
      requested_by: user.id,
      organization_id: organizationId,
    });
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    toast({ title: lang === 'ar' ? 'تم الطلب' : 'Requested' });
    setRadiologyOpen(false);
    setRadioForm({ scan_type_ar: '', scan_type_en: '', body_part_ar: '', body_part_en: '', notes: '' });
    fetchAll();
  };

  const updateLabStatus = async (labId: string, status: string) => {
    await supabase.from('lab_requests').update({ status: status as any }).eq('id', labId);
    fetchAll();
  };

  const updateRadioStatus = async (radioId: string, status: string) => {
    await supabase.from('radiology_requests').update({ status: status as any }).eq('id', radioId);
    fetchAll();
  };

  if (!patient) return <div className="flex items-center justify-center h-64 text-muted-foreground">{t('loading')}</div>;

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const severityColors: Record<string, string> = { mild: 'bg-success/10 text-success', moderate: 'bg-warning/10 text-warning', severe: 'bg-destructive/10 text-destructive', critical: 'bg-destructive text-destructive-foreground' };
  const statusColors: Record<string, string> = { pending: 'bg-warning/10 text-warning', in_progress: 'bg-info/10 text-info', completed: 'bg-success/10 text-success', cancelled: 'bg-muted text-muted-foreground' };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/patients')}>
          <BackIcon className="w-5 h-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold">{patient.full_name}</h1>
          <p className="text-muted-foreground text-sm">
            {t('passportNumber')}: {patient.passport_number} | {t('nuskNumber')}: {patient.nusk_number}
          </p>
        </div>
      </div>

      {/* Patient Info */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div><span className="text-muted-foreground">{t('nationality')}:</span> <span className="font-medium">{patient.nationality}</span></div>
            <div><span className="text-muted-foreground">{t('age')}:</span> <span className="font-medium">{patient.age}</span></div>
            <div><span className="text-muted-foreground">{t('gender')}:</span> <span className="font-medium">{t(patient.gender)}</span></div>
            <div><span className="text-muted-foreground">{t('bloodType')}:</span> <span className="font-medium">{patient.blood_type || '-'}</span></div>
            <div><span className="text-muted-foreground">{t('phone')}:</span> <span className="font-medium">{patient.phone || '-'}</span></div>
            <div><span className="text-muted-foreground">{t('allergies')}:</span> <span className="font-medium">{patient.allergies || '-'}</span></div>
            <div className="col-span-2"><span className="text-muted-foreground">{t('chronicDiseases')}:</span> <span className="font-medium">{patient.chronic_diseases || '-'}</span></div>
          </div>
        </CardContent>
      </Card>

      {/* Tabs */}
      <Tabs defaultValue="vitals">
        <TabsList className="w-full justify-start">
          <TabsTrigger value="vitals" className="gap-1"><HeartPulse className="w-4 h-4" />{t('vitalSigns')}</TabsTrigger>
          <TabsTrigger value="diagnosis" className="gap-1"><Stethoscope className="w-4 h-4" />{t('diagnosis')}</TabsTrigger>
          <TabsTrigger value="lab" className="gap-1"><FlaskConical className="w-4 h-4" />{t('labRequests')}</TabsTrigger>
          <TabsTrigger value="radiology" className="gap-1"><ScanLine className="w-4 h-4" />{t('radiologyRequests')}</TabsTrigger>
        </TabsList>

        {/* Vitals Tab */}
        <TabsContent value="vitals" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={vitalsOpen} onOpenChange={setVitalsOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="w-4 h-4 me-1" />{t('addVitals')}</Button></DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader><DialogTitle>{t('addVitals')}</DialogTitle></DialogHeader>
                <form onSubmit={addVitals} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1"><Label className="text-xs">{t('temperature')} (°C)</Label><Input value={vitalsForm.temperature} onChange={e => setVitalsForm({...vitalsForm, temperature: e.target.value})} type="number" step="0.1" dir="ltr" /></div>
                    <div className="space-y-1"><Label className="text-xs">{t('heartRate')}</Label><Input value={vitalsForm.heart_rate} onChange={e => setVitalsForm({...vitalsForm, heart_rate: e.target.value})} type="number" dir="ltr" /></div>
                    <div className="space-y-1"><Label className="text-xs">{t('systolic')}</Label><Input value={vitalsForm.bp_sys} onChange={e => setVitalsForm({...vitalsForm, bp_sys: e.target.value})} type="number" dir="ltr" /></div>
                    <div className="space-y-1"><Label className="text-xs">{t('diastolic')}</Label><Input value={vitalsForm.bp_dia} onChange={e => setVitalsForm({...vitalsForm, bp_dia: e.target.value})} type="number" dir="ltr" /></div>
                    <div className="space-y-1"><Label className="text-xs">{t('respiratoryRate')}</Label><Input value={vitalsForm.respiratory_rate} onChange={e => setVitalsForm({...vitalsForm, respiratory_rate: e.target.value})} type="number" dir="ltr" /></div>
                    <div className="space-y-1"><Label className="text-xs">{t('oxygenSaturation')} (%)</Label><Input value={vitalsForm.oxygen} onChange={e => setVitalsForm({...vitalsForm, oxygen: e.target.value})} type="number" step="0.1" dir="ltr" /></div>
                    <div className="space-y-1"><Label className="text-xs">{t('weight')} (kg)</Label><Input value={vitalsForm.weight} onChange={e => setVitalsForm({...vitalsForm, weight: e.target.value})} type="number" step="0.1" dir="ltr" /></div>
                    <div className="space-y-1"><Label className="text-xs">{t('height')} (cm)</Label><Input value={vitalsForm.height} onChange={e => setVitalsForm({...vitalsForm, height: e.target.value})} type="number" step="0.1" dir="ltr" /></div>
                  </div>
                  <div className="space-y-1"><Label className="text-xs">{t('notes')}</Label><Textarea value={vitalsForm.notes} onChange={e => setVitalsForm({...vitalsForm, notes: e.target.value})} /></div>
                  <div className="flex gap-2 justify-end">
                    <Button type="button" variant="outline" onClick={() => setVitalsOpen(false)}>{t('cancel')}</Button>
                    <Button type="submit">{t('save')}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          {vitals.length === 0 ? <p className="text-muted-foreground text-center py-8">{t('noData')}</p> : (
            <div className="space-y-3">
              {vitals.map(v => (
                <Card key={v.id}>
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-start mb-2">
                      <p className="text-xs text-muted-foreground">{new Date(v.created_at).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US')}</p>
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                      {v.temperature && <div><span className="text-muted-foreground">{t('temperature')}:</span> <span className="font-semibold">{v.temperature}°C</span></div>}
                      {(v.blood_pressure_systolic || v.blood_pressure_diastolic) && <div><span className="text-muted-foreground">{t('bloodPressure')}:</span> <span className="font-semibold">{v.blood_pressure_systolic}/{v.blood_pressure_diastolic}</span></div>}
                      {v.heart_rate && <div><span className="text-muted-foreground">{t('heartRate')}:</span> <span className="font-semibold">{v.heart_rate}</span></div>}
                      {v.oxygen_saturation && <div><span className="text-muted-foreground">{t('oxygenSaturation')}:</span> <span className="font-semibold">{v.oxygen_saturation}%</span></div>}
                      {v.respiratory_rate && <div><span className="text-muted-foreground">{t('respiratoryRate')}:</span> <span className="font-semibold">{v.respiratory_rate}</span></div>}
                      {v.weight && <div><span className="text-muted-foreground">{t('weight')}:</span> <span className="font-semibold">{v.weight} kg</span></div>}
                      {v.height && <div><span className="text-muted-foreground">{t('height')}:</span> <span className="font-semibold">{v.height} cm</span></div>}
                    </div>
                    {v.notes && <p className="text-sm mt-2 text-muted-foreground">{v.notes}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Diagnosis Tab */}
        <TabsContent value="diagnosis" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={diagnosisOpen} onOpenChange={setDiagnosisOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="w-4 h-4 me-1" />{t('addDiagnosis')}</Button></DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader><DialogTitle>{t('addDiagnosis')}</DialogTitle></DialogHeader>
                <form onSubmit={addDiagnosis} className="space-y-4">
                  <div className="space-y-2"><Label>{t('diagnosisAr')} *</Label><Textarea value={diagForm.diagnosis_ar} onChange={e => setDiagForm({...diagForm, diagnosis_ar: e.target.value})} required /></div>
                  <div className="space-y-2"><Label>{t('diagnosisEn')}</Label><Textarea value={diagForm.diagnosis_en} onChange={e => setDiagForm({...diagForm, diagnosis_en: e.target.value})} dir="ltr" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>{t('icdCode')}</Label><Input value={diagForm.icd_code} onChange={e => setDiagForm({...diagForm, icd_code: e.target.value})} dir="ltr" /></div>
                    <div className="space-y-2">
                      <Label>{t('severity')}</Label>
                      <Select value={diagForm.severity} onValueChange={v => setDiagForm({...diagForm, severity: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          {['mild', 'moderate', 'severe', 'critical'].map(s => <SelectItem key={s} value={s}>{t(s as any)}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label>{t('selectDoctor')}</Label>
                    <Select value={diagForm.doctor_id} onValueChange={v => setDiagForm({...diagForm, doctor_id: v})}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {doctors.map(d => <SelectItem key={d.id} value={d.id}>{lang === 'ar' ? `${d.name_ar} - ${d.specialty_ar}` : `${d.name_en} - ${d.specialty_en}`}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2"><Label>{t('treatmentPlan')}</Label><Textarea value={diagForm.treatment_plan} onChange={e => setDiagForm({...diagForm, treatment_plan: e.target.value})} /></div>
                  <div className="space-y-2"><Label>{t('medications')}</Label><Textarea value={diagForm.medications} onChange={e => setDiagForm({...diagForm, medications: e.target.value})} /></div>
                  <div className="flex gap-2 justify-end">
                    <Button type="button" variant="outline" onClick={() => setDiagnosisOpen(false)}>{t('cancel')}</Button>
                    <Button type="submit">{t('save')}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          {diagnoses.length === 0 ? <p className="text-muted-foreground text-center py-8">{t('noData')}</p> : (
            <div className="space-y-3">
              {diagnoses.map(d => (
                <Card key={d.id}>
                  <CardContent className="pt-4 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium">{lang === 'ar' ? d.diagnosis_ar : (d.diagnosis_en || d.diagnosis_ar)}</p>
                        {d.icd_code && <p className="text-xs text-muted-foreground font-mono">ICD: {d.icd_code}</p>}
                      </div>
                      <Badge className={severityColors[d.severity || 'moderate']}>{t((d.severity || 'moderate') as any)}</Badge>
                    </div>
                    {d.doctors && <p className="text-sm text-muted-foreground">🩺 {lang === 'ar' ? d.doctors.name_ar : d.doctors.name_en} - {lang === 'ar' ? d.doctors.specialty_ar : d.doctors.specialty_en}</p>}
                    {d.treatment_plan && <p className="text-sm"><span className="text-muted-foreground">{t('treatmentPlan')}:</span> {d.treatment_plan}</p>}
                    {d.medications && <p className="text-sm"><span className="text-muted-foreground">{t('medications')}:</span> {d.medications}</p>}
                    <p className="text-xs text-muted-foreground">{new Date(d.created_at).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US')}</p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Lab Tab */}
        <TabsContent value="lab" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={labOpen} onOpenChange={setLabOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="w-4 h-4 me-1" />{t('addLabRequest')}</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>{t('addLabRequest')}</DialogTitle></DialogHeader>
                <form onSubmit={addLabRequest} className="space-y-4">
                  <div className="space-y-2"><Label>{t('testName')} (AR) *</Label><Input value={labForm.test_name_ar} onChange={e => setLabForm({...labForm, test_name_ar: e.target.value})} required /></div>
                  <div className="space-y-2"><Label>{t('testName')} (EN)</Label><Input value={labForm.test_name_en} onChange={e => setLabForm({...labForm, test_name_en: e.target.value})} dir="ltr" /></div>
                  <div className="space-y-2"><Label>{t('notes')}</Label><Textarea value={labForm.notes} onChange={e => setLabForm({...labForm, notes: e.target.value})} /></div>
                  <div className="flex gap-2 justify-end">
                    <Button type="button" variant="outline" onClick={() => setLabOpen(false)}>{t('cancel')}</Button>
                    <Button type="submit">{t('save')}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          {labRequests.length === 0 ? <p className="text-muted-foreground text-center py-8">{t('noData')}</p> : (
            <div className="space-y-3">
              {labRequests.map(l => (
                <Card key={l.id}>
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium">{lang === 'ar' ? l.test_name_ar : (l.test_name_en || l.test_name_ar)}</p>
                        {l.notes && <p className="text-sm text-muted-foreground">{l.notes}</p>}
                        {l.results && <p className="text-sm mt-1"><span className="text-muted-foreground">{t('results')}:</span> {l.results}</p>}
                        <p className="text-xs text-muted-foreground mt-1">{new Date(l.created_at).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US')}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={statusColors[l.status || 'pending']}>{t((l.status || 'pending') as any)}</Badge>
                        <Select value={l.status || 'pending'} onValueChange={v => updateLabStatus(l.id, v)}>
                          <SelectTrigger className="w-24 h-7 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {['pending', 'in_progress', 'completed', 'cancelled'].map(s => <SelectItem key={s} value={s}>{t(s as any)}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* Radiology Tab */}
        <TabsContent value="radiology" className="space-y-4">
          <div className="flex justify-end">
            <Dialog open={radiologyOpen} onOpenChange={setRadiologyOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="w-4 h-4 me-1" />{t('addRadiologyRequest')}</Button></DialogTrigger>
              <DialogContent>
                <DialogHeader><DialogTitle>{t('addRadiologyRequest')}</DialogTitle></DialogHeader>
                <form onSubmit={addRadiologyRequest} className="space-y-4">
                  <div className="space-y-2"><Label>{t('scanType')} (AR) *</Label><Input value={radioForm.scan_type_ar} onChange={e => setRadioForm({...radioForm, scan_type_ar: e.target.value})} required /></div>
                  <div className="space-y-2"><Label>{t('scanType')} (EN)</Label><Input value={radioForm.scan_type_en} onChange={e => setRadioForm({...radioForm, scan_type_en: e.target.value})} dir="ltr" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>{t('bodyPart')} (AR)</Label><Input value={radioForm.body_part_ar} onChange={e => setRadioForm({...radioForm, body_part_ar: e.target.value})} /></div>
                    <div className="space-y-2"><Label>{t('bodyPart')} (EN)</Label><Input value={radioForm.body_part_en} onChange={e => setRadioForm({...radioForm, body_part_en: e.target.value})} dir="ltr" /></div>
                  </div>
                  <div className="space-y-2"><Label>{t('notes')}</Label><Textarea value={radioForm.notes} onChange={e => setRadioForm({...radioForm, notes: e.target.value})} /></div>
                  <div className="flex gap-2 justify-end">
                    <Button type="button" variant="outline" onClick={() => setRadiologyOpen(false)}>{t('cancel')}</Button>
                    <Button type="submit">{t('save')}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          {radiologyRequests.length === 0 ? <p className="text-muted-foreground text-center py-8">{t('noData')}</p> : (
            <div className="space-y-3">
              {radiologyRequests.map(r => (
                <Card key={r.id}>
                  <CardContent className="pt-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium">{lang === 'ar' ? r.scan_type_ar : (r.scan_type_en || r.scan_type_ar)}</p>
                        {(r.body_part_ar || r.body_part_en) && <p className="text-sm text-muted-foreground">{t('bodyPart')}: {lang === 'ar' ? r.body_part_ar : (r.body_part_en || r.body_part_ar)}</p>}
                        {r.notes && <p className="text-sm text-muted-foreground">{r.notes}</p>}
                        {r.results && <p className="text-sm mt-1"><span className="text-muted-foreground">{t('results')}:</span> {r.results}</p>}
                        <p className="text-xs text-muted-foreground mt-1">{new Date(r.created_at).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US')}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={statusColors[r.status || 'pending']}>{t((r.status || 'pending') as any)}</Badge>
                        <Select value={r.status || 'pending'} onValueChange={v => updateRadioStatus(r.id, v)}>
                          <SelectTrigger className="w-24 h-7 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            {['pending', 'in_progress', 'completed', 'cancelled'].map(s => <SelectItem key={s} value={s}>{t(s as any)}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PatientDetailsPage;
