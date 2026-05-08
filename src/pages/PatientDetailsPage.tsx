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
import { ArrowRight, ArrowLeft, Plus, HeartPulse, Stethoscope, FlaskConical, ScanLine, Pill, CalendarCheck, Building2, Clock, CheckCircle, CircleCheck, CircleX, ArrowRightLeft, FileText, User, Activity } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import SearchableCombobox from '@/components/SearchableCombobox';
import { icdCodes } from '@/data/icdCodes';
import { medications } from '@/data/medications';
import { caseTypes } from '@/data/caseTypes';
import { canPerform } from '@/lib/roles';
import StartVideoCallButton from '@/components/StartVideoCallButton';

const PatientDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { t, lang, isRTL } = useLanguage();
  const { user, organizationId, userRole } = useAuth();
  const canAddVisit = canPerform(userRole, 'addVisit');
  const canCloseVisit = canPerform(userRole, 'closeVisit');
  const canAddVitals = canPerform(userRole, 'addVitals');
  const canAddDiagnosis = canPerform(userRole, 'addDiagnosis');
  const canAddPrescription = canPerform(userRole, 'addPrescription');
  const canAddLabRequest = canPerform(userRole, 'addLabRequest');
  const canUpdateLabRequest = canPerform(userRole, 'updateLabRequest');
  const canAddRadiologyRequest = canPerform(userRole, 'addRadiologyRequest');
  const canUpdateRadiologyRequest = canPerform(userRole, 'updateRadiologyRequest');
  const canAddReferral = canPerform(userRole, 'addReferral');
  const canCompleteCase = canPerform(userRole, 'completeCase');
  const { toast } = useToast();

  const [patient, setPatient] = useState<any>(null);
  const [visits, setVisits] = useState<any[]>([]);
  const [vitals, setVitals] = useState<any[]>([]);
  const [diagnoses, setDiagnoses] = useState<any[]>([]);
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [labRequests, setLabRequests] = useState<any[]>([]);
  const [radiologyRequests, setRadiologyRequests] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [organizations, setOrganizations] = useState<any[]>([]);
  const [referrals, setReferrals] = useState<any[]>([]);

  const [visitOpen, setVisitOpen] = useState(false);
  const [vitalsOpen, setVitalsOpen] = useState(false);
  const [diagnosisOpen, setDiagnosisOpen] = useState(false);
  const [prescriptionOpen, setPrescriptionOpen] = useState(false);
  const [labOpen, setLabOpen] = useState(false);
  const [radiologyOpen, setRadiologyOpen] = useState(false);
  const [referralOpen, setReferralOpen] = useState(false);

  const [visitForm, setVisitForm] = useState({ visit_type: 'outpatient', chief_complaint_ar: '', chief_complaint_en: '', visit_notes: '', doctor_id: '' });
  const [vitalsForm, setVitalsForm] = useState({ temperature: '', bp_sys: '', bp_dia: '', heart_rate: '', respiratory_rate: '', oxygen: '', weight: '', height: '', notes: '' });
  const [diagForm, setDiagForm] = useState({ diagnosis_ar: '', diagnosis_en: '', icd_code: '', severity: 'moderate', treatment_plan: '', medications: '', doctor_id: '', case_type: 'other' });
  const [prescForm, setPrescForm] = useState({ drug_name_ar: '', drug_name_en: '', dosage: '', frequency: 'onceDaily', duration: '', route: 'oral', quantity: '', refills: '0', instructions: '', doctor_id: '', diagnosis_id: '' });
  const [labForm, setLabForm] = useState({ test_name_ar: '', test_name_en: '', notes: '' });
  const [radioForm, setRadioForm] = useState({ scan_type_ar: '', scan_type_en: '', body_part_ar: '', body_part_en: '', notes: '' });
  const [referralForm, setReferralForm] = useState({ to_organization_id: '', reason_ar: '', reason_en: '', priority: 'routine', notes: '' });

  useEffect(() => { if (id) fetchAll(); }, [id]);

  const fetchAll = async () => {
    const [patientRes, visitsRes, vitalsRes, diagRes, prescRes, labRes, radioRes, doctorsRes, orgsRes, referralsRes] = await Promise.all([
      supabase.from('patients').select('*, organizations(name_ar, name_en)').eq('id', id!).single(),
      supabase.from('visits').select('*, organizations(name_ar, name_en), doctors(name_ar, name_en, specialty_ar, specialty_en)').eq('patient_id', id!).order('created_at', { ascending: false }),
      supabase.from('vital_signs').select('*, organizations:organization_id(name_ar, name_en)').eq('patient_id', id!).order('created_at', { ascending: false }),
      supabase.from('diagnoses').select('*, doctors(name_ar, name_en, specialty_ar, specialty_en), organizations:organization_id(name_ar, name_en)').eq('patient_id', id!).order('created_at', { ascending: false }),
      supabase.from('prescriptions').select('*, doctors(name_ar, name_en), organizations:organization_id(name_ar, name_en)').eq('patient_id', id!).order('created_at', { ascending: false }),
      supabase.from('lab_requests').select('*, organizations:organization_id(name_ar, name_en)').eq('patient_id', id!).order('created_at', { ascending: false }),
      supabase.from('radiology_requests').select('*, organizations:organization_id(name_ar, name_en)').eq('patient_id', id!).order('created_at', { ascending: false }),
      supabase.from('doctors').select('*').eq('is_active', true),
      supabase.from('organizations').select('*').eq('is_active', true),
      supabase.from('referrals').select('*, from_org:organizations!referrals_from_organization_id_fkey(name_ar, name_en), to_org:organizations!referrals_to_organization_id_fkey(name_ar, name_en)').eq('patient_id', id!).order('created_at', { ascending: false }),
    ]);
    setPatient(patientRes.data);
    setVisits(visitsRes.data || []);
    setVitals(vitalsRes.data || []);
    setDiagnoses(diagRes.data || []);
    setPrescriptions(prescRes.data || []);
    setLabRequests(labRes.data || []);
    setRadiologyRequests(radioRes.data || []);
    setDoctors(doctorsRes.data || []);
    setOrganizations((orgsRes.data || []).filter((o: any) => o.id !== organizationId));
    setReferrals(referralsRes.data || []);
  };

  const toggleCaseCompleted = async () => {
    if (!patient || !canCompleteCase) return;
    const newVal = !patient.case_completed;
    await supabase.from('patients').update({ case_completed: newVal } as any).eq('id', id!);
    setPatient({ ...patient, case_completed: newVal });
    toast({ title: lang === 'ar' ? (newVal ? 'تم إنهاء الحالة' : 'تم إعادة فتح الحالة') : (newVal ? 'Case completed' : 'Case reopened') });
  };

  const addVisit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !organizationId || !canAddVisit) return;
    const { error } = await supabase.from('visits').insert({ patient_id: id!, organization_id: organizationId, doctor_id: visitForm.doctor_id || null, visit_type: visitForm.visit_type, chief_complaint_ar: visitForm.chief_complaint_ar || null, chief_complaint_en: visitForm.chief_complaint_en || null, visit_notes: visitForm.visit_notes || null, created_by: user.id });
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    toast({ title: lang === 'ar' ? 'تم إضافة الزيارة' : 'Visit added' });
    setVisitOpen(false);
    setVisitForm({ visit_type: 'outpatient', chief_complaint_ar: '', chief_complaint_en: '', visit_notes: '', doctor_id: '' });
    fetchAll();
  };

  const endVisit = async (visitId: string) => {
    if (!canCloseVisit) return;
    await supabase.from('visits').update({ status: 'completed' }).eq('id', visitId);
    fetchAll();
  };

  const addVitals = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !organizationId || !canAddVitals) return;
    const { error } = await supabase.from('vital_signs').insert({
      patient_id: id!, temperature: vitalsForm.temperature ? parseFloat(vitalsForm.temperature) : null,
      blood_pressure_systolic: vitalsForm.bp_sys ? parseInt(vitalsForm.bp_sys) : null,
      blood_pressure_diastolic: vitalsForm.bp_dia ? parseInt(vitalsForm.bp_dia) : null,
      heart_rate: vitalsForm.heart_rate ? parseInt(vitalsForm.heart_rate) : null,
      respiratory_rate: vitalsForm.respiratory_rate ? parseInt(vitalsForm.respiratory_rate) : null,
      oxygen_saturation: vitalsForm.oxygen ? parseFloat(vitalsForm.oxygen) : null,
      weight: vitalsForm.weight ? parseFloat(vitalsForm.weight) : null,
      height: vitalsForm.height ? parseFloat(vitalsForm.height) : null,
      notes: vitalsForm.notes || null, recorded_by: user.id, organization_id: organizationId,
    });
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    toast({ title: lang === 'ar' ? 'تم الإضافة' : 'Added' });
    setVitalsOpen(false);
    setVitalsForm({ temperature: '', bp_sys: '', bp_dia: '', heart_rate: '', respiratory_rate: '', oxygen: '', weight: '', height: '', notes: '' });
    fetchAll();
  };

  const addDiagnosis = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !organizationId || !canAddDiagnosis) return;
    const { error } = await supabase.from('diagnoses').insert({
      patient_id: id!, diagnosis_ar: diagForm.diagnosis_ar, diagnosis_en: diagForm.diagnosis_en || null,
      icd_code: diagForm.icd_code || null, severity: diagForm.severity,
      treatment_plan: diagForm.treatment_plan || null, medications: diagForm.medications || null,
      doctor_id: diagForm.doctor_id || null, diagnosed_by: user.id, organization_id: organizationId,
      case_type: diagForm.case_type || 'other',
    } as any);
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    toast({ title: lang === 'ar' ? 'تم الإضافة' : 'Added' });
    setDiagnosisOpen(false);
    setDiagForm({ diagnosis_ar: '', diagnosis_en: '', icd_code: '', severity: 'moderate', treatment_plan: '', medications: '', doctor_id: '', case_type: 'other' });
    fetchAll();
  };

  const addPrescription = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !organizationId || !canAddPrescription) return;
    const { error } = await supabase.from('prescriptions').insert({
      patient_id: id!, organization_id: organizationId, doctor_id: prescForm.doctor_id || null,
      diagnosis_id: prescForm.diagnosis_id || null, prescribed_by: user.id,
      drug_name_ar: prescForm.drug_name_ar, drug_name_en: prescForm.drug_name_en || null,
      dosage: prescForm.dosage, frequency: prescForm.frequency, duration: prescForm.duration || null,
      route: prescForm.route, quantity: prescForm.quantity ? parseInt(prescForm.quantity) : null,
      refills: parseInt(prescForm.refills) || 0, instructions: prescForm.instructions || null,
    });
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    toast({ title: lang === 'ar' ? 'تم إضافة الوصفة' : 'Prescription added' });
    setPrescriptionOpen(false);
    setPrescForm({ drug_name_ar: '', drug_name_en: '', dosage: '', frequency: 'onceDaily', duration: '', route: 'oral', quantity: '', refills: '0', instructions: '', doctor_id: '', diagnosis_id: '' });
    fetchAll();
  };

  const addLabRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !organizationId || !canAddLabRequest) return;
    const { error } = await supabase.from('lab_requests').insert({ patient_id: id!, test_name_ar: labForm.test_name_ar, test_name_en: labForm.test_name_en || null, notes: labForm.notes || null, requested_by: user.id, organization_id: organizationId });
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    toast({ title: lang === 'ar' ? 'تم الطلب' : 'Requested' });
    setLabOpen(false);
    setLabForm({ test_name_ar: '', test_name_en: '', notes: '' });
    fetchAll();
  };

  const addRadiologyRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !organizationId || !canAddRadiologyRequest) return;
    const { error } = await supabase.from('radiology_requests').insert({ patient_id: id!, scan_type_ar: radioForm.scan_type_ar, scan_type_en: radioForm.scan_type_en || null, body_part_ar: radioForm.body_part_ar || null, body_part_en: radioForm.body_part_en || null, notes: radioForm.notes || null, requested_by: user.id, organization_id: organizationId });
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }
    toast({ title: lang === 'ar' ? 'تم الطلب' : 'Requested' });
    setRadiologyOpen(false);
    setRadioForm({ scan_type_ar: '', scan_type_en: '', body_part_ar: '', body_part_en: '', notes: '' });
    fetchAll();
  };

  const updateLabStatus = async (labId: string, status: string) => { if (!canUpdateLabRequest) return; await supabase.from('lab_requests').update({ status: status as any }).eq('id', labId); fetchAll(); };
  const updateRadioStatus = async (radioId: string, status: string) => { if (!canUpdateRadiologyRequest) return; await supabase.from('radiology_requests').update({ status: status as any }).eq('id', radioId); fetchAll(); };

  const addReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !organizationId || !canAddReferral) return;
    const { error } = await supabase.from('referrals').insert({
      patient_id: id!, from_organization_id: organizationId,
      to_organization_id: referralForm.to_organization_id,
      referred_by: user.id, reason_ar: referralForm.reason_ar,
      reason_en: referralForm.reason_en || null,
      priority: referralForm.priority, notes: referralForm.notes || null,
    } as any);
    if (error) { toast({ title: 'Error', description: error.message, variant: 'destructive' }); return; }

    // Send notification to the receiving org
    const toOrg = organizations.find((o: any) => o.id === referralForm.to_organization_id);
    await supabase.from('notifications').insert({
      title_ar: 'تحويل مريض جديد',
      title_en: 'New Patient Referral',
      message_ar: `تم تحويل المريض ${patient?.full_name} إلى جهتكم. سبب التحويل: ${referralForm.reason_ar}`,
      message_en: `Patient ${patient?.full_name} has been referred to your organization. Reason: ${referralForm.reason_en || referralForm.reason_ar}`,
      type: 'referral' as any,
      recipient_organization_id: referralForm.to_organization_id,
      sender_organization_id: organizationId,
      patient_id: id!,
    });

    toast({ title: t('referralSent') });
    setReferralOpen(false);
    setReferralForm({ to_organization_id: '', reason_ar: '', reason_en: '', priority: 'routine', notes: '' });
    fetchAll();
  };

  if (!patient) return <div className="flex items-center justify-center h-64 text-muted-foreground">{t('loading')}</div>;

  const BackIcon = isRTL ? ArrowRight : ArrowLeft;
  const severityColors: Record<string, string> = { mild: 'bg-emerald-500/10 text-emerald-600', moderate: 'bg-amber-500/10 text-amber-600', severe: 'bg-orange-500/10 text-orange-600', critical: 'bg-destructive text-destructive-foreground' };
  const statusColors: Record<string, string> = { pending: 'bg-amber-500/10 text-amber-600', in_progress: 'bg-blue-500/10 text-blue-600', completed: 'bg-emerald-500/10 text-emerald-600', cancelled: 'bg-muted text-muted-foreground' };
  const visitTypeIcons: Record<string, string> = { outpatient: '🏥', inpatient: '🛏️', emergency: '🚨', followup: '🔄', consultation: '💬' };

  const orgName = (org: any) => org ? (lang === 'ar' ? org.name_ar : org.name_en) : '';
  const fmtDate = (d: string) => new Date(d).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' });
  const routes = ['oral', 'injection', 'topical', 'inhalation', 'sublingual', 'rectal', 'iv', 'im'];
  const frequencies = ['onceDaily', 'twiceDaily', 'thriceDaily', 'fourTimesDaily', 'asNeeded', 'beforeMeals', 'afterMeals'];
  const visitTypes = ['outpatient', 'inpatient', 'emergency', 'followup', 'consultation'];

  const icdItems = icdCodes.map(c => ({ value: c.code, label: `${c.code} - ${lang === 'ar' ? c.ar : c.en}`, sublabel: lang === 'ar' ? c.en : c.ar }));
  const medItems = medications.map(m => ({ value: lang === 'ar' ? m.ar : m.en, label: lang === 'ar' ? m.ar : m.en, sublabel: lang === 'ar' ? m.en : m.ar }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/patients')}><BackIcon className="w-5 h-5" /></Button>
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold">{patient.full_name}</h1>
            <Badge variant="outline" className="text-xs">{t('unifiedPatientFile')}</Badge>
            {patient.case_completed && <Badge className="bg-emerald-500/10 text-emerald-600 gap-1"><CheckCircle className="w-3 h-3" />{t('completedCase')}</Badge>}
          </div>
          <p className="text-muted-foreground text-sm">{t('passportNumber')}: {patient.passport_number} | {t('nuskNumber')}: {patient.nusk_number}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          {(userRole === 'nurse' || userRole === 'doctor' || userRole === 'facility_admin' || userRole === 'admin') && organizationId && (
            <StartVideoCallButton patientId={patient.id} organizationId={organizationId} />
          )}
          {canCompleteCase && (
            <Button variant={patient.case_completed ? 'outline' : 'default'} size="sm" onClick={toggleCaseCompleted} className="gap-1">
              {patient.case_completed ? <><CircleX className="w-4 h-4" />{t('markIncomplete')}</> : <><CircleCheck className="w-4 h-4" />{t('markComplete')}</>}
            </Button>
          )}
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
            <div><span className="text-muted-foreground">{t('allergies')}:</span> <span className="font-medium text-destructive">{patient.allergies || '-'}</span></div>
            <div className="col-span-2"><span className="text-muted-foreground">{t('chronicDiseases')}:</span> <span className="font-medium text-destructive">{patient.chronic_diseases || '-'}</span></div>
            <div><span className="text-muted-foreground">{t('registeredAt')}:</span> <span className="font-medium">{orgName(patient.organizations)}</span></div>
          </div>
        </CardContent>
      </Card>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-6 gap-3">
        {[
          { count: visits.length, label: t('visits'), color: 'blue' },
          { count: vitals.length, label: t('vitalSigns'), color: 'red' },
          { count: diagnoses.length, label: t('diagnosis'), color: 'purple' },
          { count: prescriptions.length, label: t('prescriptions'), color: 'emerald' },
          { count: labRequests.length, label: t('labRequests'), color: 'amber' },
          { count: radiologyRequests.length, label: t('radiologyRequests'), color: 'cyan' },
        ].map((s, i) => (
          <Card key={i} className={`bg-${s.color}-500/5 border-${s.color}-500/20`}>
            <CardContent className="p-3 text-center">
              <p className={`text-2xl font-bold text-${s.color}-600`}>{s.count}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Tabs */}
      <Tabs defaultValue="overview">
        <TabsList className="w-full justify-start flex-wrap h-auto gap-1">
          <TabsTrigger value="overview" className="gap-1"><FileText className="w-4 h-4" />{t('caseOverview')}</TabsTrigger>
          <TabsTrigger value="visits" className="gap-1"><CalendarCheck className="w-4 h-4" />{t('visits')}</TabsTrigger>
          <TabsTrigger value="vitals" className="gap-1"><HeartPulse className="w-4 h-4" />{t('vitalSigns')}</TabsTrigger>
          <TabsTrigger value="diagnosis" className="gap-1"><Stethoscope className="w-4 h-4" />{t('diagnosis')}</TabsTrigger>
          <TabsTrigger value="prescriptions" className="gap-1"><Pill className="w-4 h-4" />{t('prescriptions')}</TabsTrigger>
          <TabsTrigger value="lab" className="gap-1"><FlaskConical className="w-4 h-4" />{t('labRequests')}</TabsTrigger>
          <TabsTrigger value="radiology" className="gap-1"><ScanLine className="w-4 h-4" />{t('radiologyRequests')}</TabsTrigger>
          <TabsTrigger value="referrals" className="gap-1"><ArrowRightLeft className="w-4 h-4" />{t('referrals')} ({referrals.length})</TabsTrigger>
        </TabsList>

        {/* CASE OVERVIEW */}
        <TabsContent value="overview" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Patient Profile Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2"><User className="w-4 h-4" />{t('patientInfo')}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="grid grid-cols-2 gap-2">
                  <div><span className="text-muted-foreground">{t('patientName')}:</span> <span className="font-medium">{patient.full_name}</span></div>
                  <div><span className="text-muted-foreground">{t('nationality')}:</span> <span className="font-medium">{patient.nationality}</span></div>
                  <div><span className="text-muted-foreground">{t('age')}:</span> <span className="font-medium">{patient.age}</span></div>
                  <div><span className="text-muted-foreground">{t('gender')}:</span> <span className="font-medium">{t(patient.gender)}</span></div>
                  <div><span className="text-muted-foreground">{t('passportNumber')}:</span> <span className="font-medium font-mono">{patient.passport_number}</span></div>
                  <div><span className="text-muted-foreground">{t('nuskNumber')}:</span> <span className="font-medium font-mono">{patient.nusk_number}</span></div>
                  <div><span className="text-muted-foreground">{t('bloodType')}:</span> <span className="font-medium">{patient.blood_type || '-'}</span></div>
                  <div><span className="text-muted-foreground">{t('phone')}:</span> <span className="font-medium">{patient.phone || '-'}</span></div>
                </div>
                {patient.allergies && <div className="p-2 rounded bg-destructive/10 text-destructive text-xs"><strong>{t('allergies')}:</strong> {patient.allergies}</div>}
                {patient.chronic_diseases && <div className="p-2 rounded bg-amber-500/10 text-amber-700 text-xs"><strong>{t('chronicDiseases')}:</strong> {patient.chronic_diseases}</div>}
                <div><span className="text-muted-foreground">{t('registeredAt')}:</span> <span className="font-medium">{orgName(patient.organizations)}</span></div>
              </CardContent>
            </Card>

            {/* Latest Vitals */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2"><Activity className="w-4 h-4" />{t('latestVitals')}</CardTitle>
              </CardHeader>
              <CardContent>
                {vitals.length === 0 ? <p className="text-sm text-muted-foreground">{t('noData')}</p> : (
                  <div className="space-y-2 text-sm">
                    <div className="grid grid-cols-2 gap-2">
                      {vitals[0].temperature && <div className="p-2 rounded bg-muted"><span className="text-muted-foreground">{t('temperature')}:</span> <span className="font-bold">{vitals[0].temperature}°C</span></div>}
                      {vitals[0].heart_rate && <div className="p-2 rounded bg-muted"><span className="text-muted-foreground">{t('heartRate')}:</span> <span className="font-bold">{vitals[0].heart_rate} bpm</span></div>}
                      {(vitals[0].blood_pressure_systolic || vitals[0].blood_pressure_diastolic) && <div className="p-2 rounded bg-muted"><span className="text-muted-foreground">{t('bloodPressure')}:</span> <span className="font-bold">{vitals[0].blood_pressure_systolic}/{vitals[0].blood_pressure_diastolic}</span></div>}
                      {vitals[0].oxygen_saturation && <div className="p-2 rounded bg-muted"><span className="text-muted-foreground">{t('oxygenSaturation')}:</span> <span className="font-bold">{vitals[0].oxygen_saturation}%</span></div>}
                      {vitals[0].respiratory_rate && <div className="p-2 rounded bg-muted"><span className="text-muted-foreground">{t('respiratoryRate')}:</span> <span className="font-bold">{vitals[0].respiratory_rate}</span></div>}
                      {vitals[0].weight && <div className="p-2 rounded bg-muted"><span className="text-muted-foreground">{t('weight')}:</span> <span className="font-bold">{vitals[0].weight} kg</span></div>}
                    </div>
                    <p className="text-xs text-muted-foreground">{t('lastRecorded')}: {fmtDate(vitals[0].created_at)}</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Active Diagnoses Summary */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2"><Stethoscope className="w-4 h-4" />{t('activeDiagnoses')}</CardTitle>
            </CardHeader>
            <CardContent>
              {diagnoses.length === 0 ? <p className="text-sm text-muted-foreground">{t('noData')}</p> : (
                <div className="space-y-2">
                  {diagnoses.slice(0, 5).map(d => (
                    <div key={d.id} className="flex items-center justify-between p-2 rounded bg-muted/50 text-sm">
                      <div>
                        <span className="font-medium">{lang === 'ar' ? d.diagnosis_ar : (d.diagnosis_en || d.diagnosis_ar)}</span>
                        {d.icd_code && <span className="text-xs text-muted-foreground ms-2 font-mono">[{d.icd_code}]</span>}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={severityColors[d.severity] || ''}>{t(d.severity as any)}</Badge>
                        <span className="text-xs text-muted-foreground">{orgName(d.organizations)}</span>
                      </div>
                    </div>
                  ))}
                  {diagnoses.length > 5 && <p className="text-xs text-muted-foreground text-center">+{diagnoses.length - 5} {t('more')}</p>}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Active Prescriptions Summary */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2"><Pill className="w-4 h-4" />{t('activePrescriptions')}</CardTitle>
            </CardHeader>
            <CardContent>
              {prescriptions.filter(p => p.is_active).length === 0 ? <p className="text-sm text-muted-foreground">{t('noData')}</p> : (
                <div className="space-y-2">
                  {prescriptions.filter(p => p.is_active).slice(0, 5).map(p => (
                    <div key={p.id} className="flex items-center justify-between p-2 rounded bg-muted/50 text-sm">
                      <div>
                        <span className="font-medium">{lang === 'ar' ? p.drug_name_ar : (p.drug_name_en || p.drug_name_ar)}</span>
                        <span className="text-xs text-muted-foreground ms-2">{p.dosage} - {t(p.frequency as any)}</span>
                      </div>
                      <span className="text-xs text-muted-foreground">{orgName(p.organizations)}</span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Referrals Summary */}
          {referrals.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2"><ArrowRightLeft className="w-4 h-4" />{t('referrals')}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {referrals.slice(0, 3).map(r => (
                    <div key={r.id} className="flex items-center justify-between p-2 rounded bg-muted/50 text-sm">
                      <div className="flex items-center gap-2">
                        <Building2 className="w-3 h-3 text-muted-foreground" />
                        <span>{orgName(r.from_org)}</span>
                        <ArrowRightLeft className="w-3 h-3 text-muted-foreground" />
                        <span>{orgName(r.to_org)}</span>
                      </div>
                      <Badge className={r.status === 'accepted' ? 'bg-emerald-500/10 text-emerald-600' : r.status === 'rejected' ? 'bg-destructive/10 text-destructive' : 'bg-amber-500/10 text-amber-600'}>
                        {t(r.status === 'accepted' ? 'referralAccepted' : r.status === 'rejected' ? 'referralRejected' : 'pending' as any)}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* VISITS */}
        <TabsContent value="visits" className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">{t('visitHistory')} - {t('allOrganizations')}</p>
            {canAddVisit && <Dialog open={visitOpen} onOpenChange={setVisitOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="w-4 h-4 me-1" />{t('addVisit')}</Button></DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader><DialogTitle>{t('addVisit')}</DialogTitle></DialogHeader>
                <form onSubmit={addVisit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>{t('visitType')} *</Label>
                      <Select value={visitForm.visit_type} onValueChange={v => setVisitForm({...visitForm, visit_type: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{visitTypes.map(vt => <SelectItem key={vt} value={vt}>{t(vt as any)}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>{t('selectDoctor')}</Label>
                      <Select value={visitForm.doctor_id} onValueChange={v => setVisitForm({...visitForm, doctor_id: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{doctors.map(d => <SelectItem key={d.id} value={d.id}>{lang === 'ar' ? d.name_ar : d.name_en}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="space-y-2"><Label>{t('chiefComplaint')} (AR)</Label><Textarea value={visitForm.chief_complaint_ar} onChange={e => setVisitForm({...visitForm, chief_complaint_ar: e.target.value})} /></div>
                  <div className="space-y-2"><Label>{t('chiefComplaint')} (EN)</Label><Textarea value={visitForm.chief_complaint_en} onChange={e => setVisitForm({...visitForm, chief_complaint_en: e.target.value})} dir="ltr" /></div>
                  <div className="space-y-2"><Label>{t('visitNotes')}</Label><Textarea value={visitForm.visit_notes} onChange={e => setVisitForm({...visitForm, visit_notes: e.target.value})} /></div>
                  <div className="flex gap-2 justify-end">
                    <Button type="button" variant="outline" onClick={() => setVisitOpen(false)}>{t('cancel')}</Button>
                    <Button type="submit">{t('save')}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>}
          </div>
          {visits.length === 0 ? <p className="text-muted-foreground text-center py-8">{t('noData')}</p> : (
            <div className="space-y-3">
              {visits.map(v => (
                <Card key={v.id} className={v.status === 'active' ? 'border-primary/30 bg-primary/5' : ''}>
                  <CardContent className="pt-4 space-y-2">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{visitTypeIcons[v.visit_type] || '🏥'}</span>
                        <div>
                          <p className="font-semibold">{t(v.visit_type as any)}</p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Building2 className="w-3 h-3" /><span>{orgName(v.organizations)}</span>
                            <Clock className="w-3 h-3 ms-2" /><span>{fmtDate(v.created_at)}</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={v.status === 'active' ? 'bg-primary/10 text-primary' : 'bg-muted text-muted-foreground'}>{v.status === 'active' ? t('visitActive') : t('visitCompleted')}</Badge>
                        {v.status === 'active' && canCloseVisit && <Button size="sm" variant="outline" onClick={() => endVisit(v.id)}><CheckCircle className="w-3 h-3 me-1" />{t('endVisit')}</Button>}
                      </div>
                    </div>
                    {v.doctors && <p className="text-sm text-muted-foreground">🩺 {lang === 'ar' ? v.doctors.name_ar : v.doctors.name_en}</p>}
                    {(v.chief_complaint_ar || v.chief_complaint_en) && <p className="text-sm"><span className="text-muted-foreground">{t('chiefComplaint')}:</span> {lang === 'ar' ? v.chief_complaint_ar : (v.chief_complaint_en || v.chief_complaint_ar)}</p>}
                    {v.visit_notes && <p className="text-sm text-muted-foreground">{v.visit_notes}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* VITALS */}
        <TabsContent value="vitals" className="space-y-4">
          {canAddVitals && (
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
          )}
          {vitals.length === 0 ? <p className="text-muted-foreground text-center py-8">{t('noData')}</p> : (
            <div className="space-y-3">
              {vitals.map(v => (
                <Card key={v.id}>
                  <CardContent className="pt-4">
                    <div className="flex justify-between items-start mb-2">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Building2 className="w-3 h-3" /><span>{orgName(v.organizations)}</span><span>•</span><span>{fmtDate(v.created_at)}</span>
                      </div>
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

        {/* DIAGNOSIS */}
        <TabsContent value="diagnosis" className="space-y-4">
          {canAddDiagnosis && <div className="flex justify-end">
            <Dialog open={diagnosisOpen} onOpenChange={setDiagnosisOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="w-4 h-4 me-1" />{t('addDiagnosis')}</Button></DialogTrigger>
              <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>{t('addDiagnosis')}</DialogTitle></DialogHeader>
                <form onSubmit={addDiagnosis} className="space-y-4">
                  {/* Case Type */}
                  <div className="space-y-2">
                    <Label>{t('caseType')} *</Label>
                    <Select value={diagForm.case_type} onValueChange={v => setDiagForm({...diagForm, case_type: v})}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{caseTypes.map(ct => <SelectItem key={ct.value} value={ct.value}>{lang === 'ar' ? ct.ar : ct.en}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  {/* ICD Code searchable */}
                  <div className="space-y-2">
                    <Label>{t('icdCode')}</Label>
                    <SearchableCombobox
                      items={icdItems}
                      value={diagForm.icd_code}
                      onChange={(val, label) => {
                        setDiagForm({...diagForm, icd_code: val,
                          diagnosis_ar: label ? icdCodes.find(c => c.code === val)?.ar || diagForm.diagnosis_ar : diagForm.diagnosis_ar,
                          diagnosis_en: label ? icdCodes.find(c => c.code === val)?.en || diagForm.diagnosis_en : diagForm.diagnosis_en,
                        });
                      }}
                      placeholder={t('searchICD')}
                      dir="ltr"
                    />
                  </div>
                  <div className="space-y-2"><Label>{t('diagnosisAr')} *</Label><Textarea value={diagForm.diagnosis_ar} onChange={e => setDiagForm({...diagForm, diagnosis_ar: e.target.value})} required /></div>
                  <div className="space-y-2"><Label>{t('diagnosisEn')}</Label><Textarea value={diagForm.diagnosis_en} onChange={e => setDiagForm({...diagForm, diagnosis_en: e.target.value})} dir="ltr" /></div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>{t('severity')}</Label>
                      <Select value={diagForm.severity} onValueChange={v => setDiagForm({...diagForm, severity: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{['mild', 'moderate', 'severe', 'critical'].map(s => <SelectItem key={s} value={s}>{t(s as any)}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>{t('selectDoctor')}</Label>
                      <Select value={diagForm.doctor_id} onValueChange={v => setDiagForm({...diagForm, doctor_id: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{doctors.map(d => <SelectItem key={d.id} value={d.id}>{lang === 'ar' ? `${d.name_ar} - ${d.specialty_ar}` : `${d.name_en} - ${d.specialty_en}`}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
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
          </div>}
          {diagnoses.length === 0 ? <p className="text-muted-foreground text-center py-8">{t('noData')}</p> : (
            <div className="space-y-3">
              {diagnoses.map(d => {
                const ct = caseTypes.find(c => c.value === (d as any).case_type);
                return (
                  <Card key={d.id}>
                    <CardContent className="pt-4 space-y-2">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                        <Building2 className="w-3 h-3" /><span>{orgName(d.organizations)}</span><span>•</span><span>{fmtDate(d.created_at)}</span>
                      </div>
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-medium">{lang === 'ar' ? d.diagnosis_ar : (d.diagnosis_en || d.diagnosis_ar)}</p>
                          {d.icd_code && <p className="text-xs text-muted-foreground font-mono">ICD: {d.icd_code}</p>}
                        </div>
                        <div className="flex gap-1">
                          {ct && <Badge variant="outline" className="text-xs">{lang === 'ar' ? ct.ar : ct.en}</Badge>}
                          <Badge className={severityColors[d.severity || 'moderate']}>{t((d.severity || 'moderate') as any)}</Badge>
                        </div>
                      </div>
                      {d.doctors && <p className="text-sm text-muted-foreground">🩺 {lang === 'ar' ? d.doctors.name_ar : d.doctors.name_en} - {lang === 'ar' ? d.doctors.specialty_ar : d.doctors.specialty_en}</p>}
                      {d.treatment_plan && <p className="text-sm"><span className="text-muted-foreground">{t('treatmentPlan')}:</span> {d.treatment_plan}</p>}
                      {d.medications && <p className="text-sm"><span className="text-muted-foreground">{t('medications')}:</span> {d.medications}</p>}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>

        {/* PRESCRIPTIONS */}
        <TabsContent value="prescriptions" className="space-y-4">
          {canAddPrescription && <div className="flex justify-end">
            <Dialog open={prescriptionOpen} onOpenChange={setPrescriptionOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="w-4 h-4 me-1" />{t('addPrescription')}</Button></DialogTrigger>
              <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
                <DialogHeader><DialogTitle>{t('addPrescription')}</DialogTitle></DialogHeader>
                <form onSubmit={addPrescription} className="space-y-4">
                  {/* Drug name searchable */}
                  <div className="space-y-2">
                    <Label>{t('drugName')} *</Label>
                    <SearchableCombobox
                      items={medItems}
                      value={prescForm.drug_name_ar}
                      onChange={(val, label) => {
                        const med = medications.find(m => m.ar === val || m.en === val);
                        setPrescForm({...prescForm,
                          drug_name_ar: med ? med.ar : val,
                          drug_name_en: med ? med.en : '',
                        });
                      }}
                      placeholder={t('searchMedication')}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>{t('dosage')} *</Label><Input value={prescForm.dosage} onChange={e => setPrescForm({...prescForm, dosage: e.target.value})} required placeholder={lang === 'ar' ? 'مثال: 500mg' : 'e.g. 500mg'} dir="ltr" /></div>
                    <div className="space-y-2">
                      <Label>{t('frequency')} *</Label>
                      <Select value={prescForm.frequency} onValueChange={v => setPrescForm({...prescForm, frequency: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{frequencies.map(f => <SelectItem key={f} value={f}>{t(f as any)}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2"><Label>{t('duration')}</Label><Input value={prescForm.duration} onChange={e => setPrescForm({...prescForm, duration: e.target.value})} placeholder={lang === 'ar' ? '7 أيام' : '7 days'} /></div>
                    <div className="space-y-2">
                      <Label>{t('route')}</Label>
                      <Select value={prescForm.route} onValueChange={v => setPrescForm({...prescForm, route: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{routes.map(r => <SelectItem key={r} value={r}>{t(r as any)}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2"><Label>{t('quantity')}</Label><Input value={prescForm.quantity} onChange={e => setPrescForm({...prescForm, quantity: e.target.value})} type="number" dir="ltr" /></div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label>{t('selectDoctor')}</Label>
                      <Select value={prescForm.doctor_id} onValueChange={v => setPrescForm({...prescForm, doctor_id: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>{doctors.map(d => <SelectItem key={d.id} value={d.id}>{lang === 'ar' ? d.name_ar : d.name_en}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2"><Label>{t('refills')}</Label><Input value={prescForm.refills} onChange={e => setPrescForm({...prescForm, refills: e.target.value})} type="number" min="0" dir="ltr" /></div>
                  </div>
                  <div className="space-y-2"><Label>{t('instructions')}</Label><Textarea value={prescForm.instructions} onChange={e => setPrescForm({...prescForm, instructions: e.target.value})} /></div>
                  <div className="flex gap-2 justify-end">
                    <Button type="button" variant="outline" onClick={() => setPrescriptionOpen(false)}>{t('cancel')}</Button>
                    <Button type="submit">{t('save')}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>}
          {prescriptions.length === 0 ? <p className="text-muted-foreground text-center py-8">{t('noData')}</p> : (
            <div className="space-y-3">
              {prescriptions.map(p => (
                <Card key={p.id}>
                  <CardContent className="pt-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                      <Building2 className="w-3 h-3" /><span>{orgName(p.organizations)}</span><span>•</span><span>{fmtDate(p.created_at)}</span>
                    </div>
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium flex items-center gap-2"><Pill className="w-4 h-4 text-primary" />{lang === 'ar' ? p.drug_name_ar : (p.drug_name_en || p.drug_name_ar)}</p>
                        <p className="text-sm text-muted-foreground">{p.dosage} - {t(p.frequency as any)} - {t(p.route as any)}</p>
                      </div>
                      <Badge className={p.is_active ? 'bg-emerald-500/10 text-emerald-600' : 'bg-muted text-muted-foreground'}>{p.is_active ? t('activePrescription') : t('inactivePrescription')}</Badge>
                    </div>
                    {p.doctors && <p className="text-sm text-muted-foreground">🩺 {lang === 'ar' ? p.doctors.name_ar : p.doctors.name_en}</p>}
                    {p.duration && <p className="text-sm"><span className="text-muted-foreground">{t('duration')}:</span> {p.duration}</p>}
                    {p.instructions && <p className="text-sm"><span className="text-muted-foreground">{t('instructions')}:</span> {p.instructions}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* LAB */}
        <TabsContent value="lab" className="space-y-4">
          {canAddLabRequest && <div className="flex justify-end">
            <Dialog open={labOpen} onOpenChange={setLabOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="w-4 h-4 me-1" />{t('addLabRequest')}</Button></DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader><DialogTitle>{t('addLabRequest')}</DialogTitle></DialogHeader>
                <form onSubmit={addLabRequest} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>{t('testName')} (AR) *</Label><Input value={labForm.test_name_ar} onChange={e => setLabForm({...labForm, test_name_ar: e.target.value})} required /></div>
                    <div className="space-y-2"><Label>{t('testName')} (EN)</Label><Input value={labForm.test_name_en} onChange={e => setLabForm({...labForm, test_name_en: e.target.value})} dir="ltr" /></div>
                  </div>
                  <div className="space-y-2"><Label>{t('notes')}</Label><Textarea value={labForm.notes} onChange={e => setLabForm({...labForm, notes: e.target.value})} /></div>
                  <div className="flex gap-2 justify-end">
                    <Button type="button" variant="outline" onClick={() => setLabOpen(false)}>{t('cancel')}</Button>
                    <Button type="submit">{t('save')}</Button>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>}
          {labRequests.length === 0 ? <p className="text-muted-foreground text-center py-8">{t('noData')}</p> : (
            <div className="space-y-3">
              {labRequests.map(l => (
                <Card key={l.id}>
                  <CardContent className="pt-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                      <Building2 className="w-3 h-3" /><span>{orgName(l.organizations)}</span><span>•</span><span>{fmtDate(l.created_at)}</span>
                    </div>
                    <div className="flex items-start justify-between">
                      <p className="font-medium">{lang === 'ar' ? l.test_name_ar : (l.test_name_en || l.test_name_ar)}</p>
                      <div className="flex items-center gap-2">
                        <Badge className={statusColors[l.status || 'pending']}>{t((l.status || 'pending') as any)}</Badge>
                        {canUpdateLabRequest && (
                          <Select value={l.status} onValueChange={v => updateLabStatus(l.id, v)}>
                            <SelectTrigger className="h-7 w-auto text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>{['pending', 'in_progress', 'completed', 'cancelled'].map(s => <SelectItem key={s} value={s}>{t(s as any)}</SelectItem>)}</SelectContent>
                          </Select>
                        )}
                      </div>
                    </div>
                    {l.notes && <p className="text-sm text-muted-foreground">{l.notes}</p>}
                    {l.results && <p className="text-sm"><span className="text-muted-foreground">{t('results')}:</span> {l.results}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* RADIOLOGY */}
        <TabsContent value="radiology" className="space-y-4">
          {canAddRadiologyRequest && <div className="flex justify-end">
            <Dialog open={radiologyOpen} onOpenChange={setRadiologyOpen}>
              <DialogTrigger asChild><Button size="sm"><Plus className="w-4 h-4 me-1" />{t('addRadiologyRequest')}</Button></DialogTrigger>
              <DialogContent className="max-w-lg">
                <DialogHeader><DialogTitle>{t('addRadiologyRequest')}</DialogTitle></DialogHeader>
                <form onSubmit={addRadiologyRequest} className="space-y-4">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2"><Label>{t('scanType')} (AR) *</Label><Input value={radioForm.scan_type_ar} onChange={e => setRadioForm({...radioForm, scan_type_ar: e.target.value})} required /></div>
                    <div className="space-y-2"><Label>{t('scanType')} (EN)</Label><Input value={radioForm.scan_type_en} onChange={e => setRadioForm({...radioForm, scan_type_en: e.target.value})} dir="ltr" /></div>
                  </div>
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
          </div>}
          {radiologyRequests.length === 0 ? <p className="text-muted-foreground text-center py-8">{t('noData')}</p> : (
            <div className="space-y-3">
              {radiologyRequests.map(r => (
                <Card key={r.id}>
                  <CardContent className="pt-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
                      <Building2 className="w-3 h-3" /><span>{orgName(r.organizations)}</span><span>•</span><span>{fmtDate(r.created_at)}</span>
                    </div>
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-medium">{lang === 'ar' ? r.scan_type_ar : (r.scan_type_en || r.scan_type_ar)}</p>
                        {(r.body_part_ar || r.body_part_en) && <p className="text-xs text-muted-foreground">{t('bodyPart')}: {lang === 'ar' ? r.body_part_ar : (r.body_part_en || r.body_part_ar)}</p>}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge className={statusColors[r.status || 'pending']}>{t((r.status || 'pending') as any)}</Badge>
                        {canUpdateRadiologyRequest && (
                          <Select value={r.status} onValueChange={v => updateRadioStatus(r.id, v)}>
                            <SelectTrigger className="h-7 w-auto text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>{['pending', 'in_progress', 'completed', 'cancelled'].map(s => <SelectItem key={s} value={s}>{t(s as any)}</SelectItem>)}</SelectContent>
                          </Select>
                        )}
                      </div>
                    </div>
                    {r.notes && <p className="text-sm text-muted-foreground">{r.notes}</p>}
                    {r.results && <p className="text-sm"><span className="text-muted-foreground">{t('results')}:</span> {r.results}</p>}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* REFERRALS */}
        <TabsContent value="referrals" className="space-y-4">
          <div className="flex justify-between items-center">
            <p className="text-sm text-muted-foreground">{t('referralSubtitle')}</p>
            {organizationId && canAddReferral && (
              <Dialog open={referralOpen} onOpenChange={setReferralOpen}>
                <DialogTrigger asChild><Button size="sm"><ArrowRightLeft className="w-4 h-4 me-1" />{t('addReferral')}</Button></DialogTrigger>
                <DialogContent className="max-w-lg">
                  <DialogHeader><DialogTitle>{t('addReferral')}</DialogTitle></DialogHeader>
                  <form onSubmit={addReferral} className="space-y-4">
                    <div className="space-y-2">
                      <Label>{t('referTo')} *</Label>
                      <Select value={referralForm.to_organization_id} onValueChange={v => setReferralForm({...referralForm, to_organization_id: v})}>
                        <SelectTrigger><SelectValue placeholder={t('selectOrganization')} /></SelectTrigger>
                        <SelectContent>{organizations.map((o: any) => <SelectItem key={o.id} value={o.id}>{lang === 'ar' ? o.name_ar : o.name_en}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>{t('priority')}</Label>
                      <Select value={referralForm.priority} onValueChange={v => setReferralForm({...referralForm, priority: v})}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="routine">{t('routine')}</SelectItem>
                          <SelectItem value="urgent">{t('urgent')}</SelectItem>
                          <SelectItem value="emergency">{t('emergency')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2"><Label>{t('referralReason')} (AR) *</Label><Textarea value={referralForm.reason_ar} onChange={e => setReferralForm({...referralForm, reason_ar: e.target.value})} required /></div>
                    <div className="space-y-2"><Label>{t('referralReason')} (EN)</Label><Textarea value={referralForm.reason_en} onChange={e => setReferralForm({...referralForm, reason_en: e.target.value})} dir="ltr" /></div>
                    <div className="space-y-2"><Label>{t('notes')}</Label><Textarea value={referralForm.notes} onChange={e => setReferralForm({...referralForm, notes: e.target.value})} /></div>
                    <div className="flex gap-2 justify-end">
                      <Button type="button" variant="outline" onClick={() => setReferralOpen(false)}>{t('cancel')}</Button>
                      <Button type="submit">{t('save')}</Button>
                    </div>
                  </form>
                </DialogContent>
              </Dialog>
            )}
          </div>
          {referrals.length === 0 ? <p className="text-muted-foreground text-center py-8">{t('noData')}</p> : (
            <div className="space-y-3">
              {referrals.map((r: any) => {
                const priorityColors: Record<string, string> = { routine: 'bg-muted text-muted-foreground', urgent: 'bg-amber-500/10 text-amber-600', emergency: 'bg-destructive/10 text-destructive' };
                const statusIcons: Record<string, string> = { pending: '⏳', accepted: '✅', rejected: '❌' };
                return (
                  <Card key={r.id} className={r.status === 'pending' ? 'border-amber-300/50' : ''}>
                    <CardContent className="pt-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-sm">
                          <Building2 className="w-4 h-4 text-muted-foreground" />
                          <span>{orgName(r.from_org)}</span>
                          <ArrowRightLeft className="w-4 h-4 text-muted-foreground" />
                          <span className="font-medium">{orgName(r.to_org)}</span>
                        </div>
                        <div className="flex gap-1">
                          <Badge className={priorityColors[r.priority]}>{t(r.priority as any)}</Badge>
                          <Badge variant="outline">{statusIcons[r.status]} {t(r.status === 'accepted' ? 'referralAccepted' : r.status === 'rejected' ? 'referralRejected' : 'pending' as any)}</Badge>
                        </div>
                      </div>
                      <p className="text-sm">{lang === 'ar' ? r.reason_ar : (r.reason_en || r.reason_ar)}</p>
                      {r.response_notes && <p className="text-sm text-muted-foreground">{t('responseNotes')}: {r.response_notes}</p>}
                      <p className="text-xs text-muted-foreground">{fmtDate(r.created_at)}</p>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default PatientDetailsPage;
