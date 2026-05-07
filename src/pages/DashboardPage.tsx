import React, { useEffect, useMemo, useState, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import {
  Users, UserCheck, UserX, Calendar as CalendarIcon, Activity, CheckCircle,
  Building2, MapPin, RefreshCw, Inbox, ArrowRightLeft, AlertCircle, Hourglass,
  Pill, FlaskConical, Scan, Stethoscope, HeartPulse, Skull, ClipboardList, TrendingUp,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line, AreaChart, Area,
} from 'recharts';

const BLUE = 'hsl(210, 80%, 52%)';
const PINK = 'hsl(330, 70%, 55%)';
const RED = 'hsl(0, 72%, 51%)';
const GREEN = 'hsl(142, 70%, 40%)';
const AMBER = 'hsl(45, 90%, 55%)';
const TEAL = 'hsl(168, 60%, 38%)';
const PURPLE = 'hsl(280, 60%, 50%)';
const ORANGE = 'hsl(30, 80%, 50%)';
const CYAN = 'hsl(190, 70%, 45%)';
const ROSE = 'hsl(350, 65%, 50%)';

const PALETTE = [TEAL, AMBER, BLUE, RED, GREEN, PURPLE, ORANGE, CYAN, ROSE, 'hsl(60, 70%, 45%)'];

const todayStr = () => new Date().toISOString().slice(0, 10);
const daysAgoStr = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d.toISOString().slice(0, 10);
};

const EmptyState = ({ label = 'لا توجد بيانات' }: { label?: string }) => (
  <div className="flex flex-col items-center justify-center py-10 text-muted-foreground gap-2">
    <Inbox className="w-10 h-10 opacity-50" />
    <p className="text-sm">{label}</p>
  </div>
);

const SectionTitle = ({ icon: Icon, title, desc, color }: any) => (
  <div className="flex items-center gap-3 mb-3">
    <div className="w-9 h-9 rounded-lg flex items-center justify-center" style={{ background: `${color}1f` }}>
      <Icon className="w-5 h-5" style={{ color }} />
    </div>
    <div>
      <h2 className="font-bold text-lg leading-tight">{title}</h2>
      {desc && <p className="text-xs text-muted-foreground">{desc}</p>}
    </div>
  </div>
);

const KpiCard = ({ icon: Icon, label, value, color, sub }: any) => (
  <Card className="hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 border-l-4" style={{ borderLeftColor: color || BLUE }}>
    <CardContent className="p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-muted-foreground truncate">{label}</p>
          <p className="text-2xl font-bold mt-1 tabular-nums">{value}</p>
          {sub && <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{sub}</p>}
        </div>
        <div className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${color || BLUE}1f` }}>
          <Icon className="w-5 h-5" style={{ color: color || BLUE }} />
        </div>
      </div>
    </CardContent>
  </Card>
);

const DashboardPage = () => {
  const { userRole, organizationId } = useAuth();
  const [loading, setLoading] = useState(true);
  const [orgs, setOrgs] = useState<any[]>([]);
  const [filterOrg, setFilterOrg] = useState<string>('all');
  const [fromDate, setFromDate] = useState<string>(daysAgoStr(30));
  const [toDate, setToDate] = useState<string>(todayStr());

  const [patients, setPatients] = useState<any[]>([]);
  const [visits, setVisits] = useState<any[]>([]);
  const [referrals, setReferrals] = useState<any[]>([]);
  const [doctorsCount, setDoctorsCount] = useState(0);
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [labs, setLabs] = useState<any[]>([]);
  const [radiology, setRadiology] = useState<any[]>([]);
  const [diagnoses, setDiagnoses] = useState<any[]>([]);
  const [vitals, setVitals] = useState<any[]>([]);

  const isAdmin = userRole === 'admin' || userRole === 'viewer';

  const loadOrgs = useCallback(async () => {
    try {
      const { data } = await supabase.from('organizations').select('id, name_ar, name_en, location_ar, type');
      setOrgs(data || []);
    } catch (e) { console.warn('orgs load failed', e); }
  }, []);

  const applyOrg = (q: any, col = 'organization_id') => {
    if (!isAdmin && organizationId) return q.eq(col, organizationId);
    if (filterOrg !== 'all') return q.eq(col, filterOrg);
    return q;
  };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    const fromIso = `${fromDate}T00:00:00`;
    const toIso = `${toDate}T23:59:59`;

    const safe = async <T,>(fn: () => Promise<T>, fb: T): Promise<T> => {
      try { return await fn(); } catch (e) { console.warn(e); return fb; }
    };

    const [pData, vData, rData, dCount, presData, labData, radData, diagData, vitData] = await Promise.all([
      safe(async () => {
        let q = supabase.from('patients')
          .select('id, full_name, passport_number, nusk_number, nationality, gender, age, organization_id, case_completed, chronic_diseases, blood_type, created_at')
          .gte('created_at', fromIso).lte('created_at', toIso);
        const { data } = await applyOrg(q);
        return data || [];
      }, [] as any[]),
      safe(async () => {
        let q = supabase.from('visits')
          .select('id, patient_id, organization_id, status, queue_stage, visit_type, created_at')
          .gte('created_at', fromIso).lte('created_at', toIso);
        const { data } = await applyOrg(q);
        return data || [];
      }, [] as any[]),
      safe(async () => {
        let q = supabase.from('referrals')
          .select('id, status, priority, created_at, from_organization_id, to_organization_id')
          .gte('created_at', fromIso).lte('created_at', toIso);
        if (!isAdmin && organizationId) {
          q = q.or(`from_organization_id.eq.${organizationId},to_organization_id.eq.${organizationId}`);
        } else if (filterOrg !== 'all') {
          q = q.or(`from_organization_id.eq.${filterOrg},to_organization_id.eq.${filterOrg}`);
        }
        const { data } = await q;
        return data || [];
      }, [] as any[]),
      safe(async () => {
        let q = supabase.from('doctors').select('id', { count: 'exact', head: true });
        const { count } = await applyOrg(q);
        return count || 0;
      }, 0),
      safe(async () => {
        let q = supabase.from('prescriptions')
          .select('id, drug_name_ar, drug_name_en, organization_id, is_active, created_at')
          .gte('created_at', fromIso).lte('created_at', toIso);
        const { data } = await applyOrg(q);
        return data || [];
      }, [] as any[]),
      safe(async () => {
        let q = supabase.from('lab_requests')
          .select('id, test_name_ar, status, organization_id, created_at')
          .gte('created_at', fromIso).lte('created_at', toIso);
        const { data } = await applyOrg(q);
        return data || [];
      }, [] as any[]),
      safe(async () => {
        let q = supabase.from('radiology_requests')
          .select('id, scan_type_ar, body_part_ar, status, organization_id, created_at')
          .gte('created_at', fromIso).lte('created_at', toIso);
        const { data } = await applyOrg(q);
        return data || [];
      }, [] as any[]),
      safe(async () => {
        let q = supabase.from('diagnoses')
          .select('id, diagnosis_ar, icd_code, severity, case_type, organization_id, created_at')
          .gte('created_at', fromIso).lte('created_at', toIso);
        const { data } = await applyOrg(q);
        return data || [];
      }, [] as any[]),
      safe(async () => {
        let q = supabase.from('vital_signs')
          .select('id, temperature, blood_pressure_systolic, blood_pressure_diastolic, heart_rate, oxygen_saturation, organization_id, created_at')
          .gte('created_at', fromIso).lte('created_at', toIso);
        const { data } = await applyOrg(q);
        return data || [];
      }, [] as any[]),
    ]);

    setPatients(pData);
    setVisits(vData);
    setReferrals(rData);
    setDoctorsCount(dCount);
    setPrescriptions(presData);
    setLabs(labData);
    setRadiology(radData);
    setDiagnoses(diagData);
    setVitals(vitData);
    setLoading(false);
  }, [fromDate, toDate, filterOrg, isAdmin, organizationId]);

  useEffect(() => { loadOrgs(); }, [loadOrgs]);
  useEffect(() => { fetchAll(); }, [fetchAll]);

  const orgMap = useMemo(() => {
    const m: Record<string, any> = {};
    orgs.forEach(o => { m[o.id] = o; });
    return m;
  }, [orgs]);

  // ===== Patients KPIs =====
  const totalPatients = patients.length;
  const maleCount = patients.filter(p => p.gender === 'male').length;
  const femaleCount = patients.filter(p => p.gender === 'female').length;
  const today = todayStr();
  const todayCount = patients.filter(p => p.created_at?.slice(0, 10) === today).length;
  const completedCount = patients.filter(p => p.case_completed === true).length;
  const activeCount = totalPatients - completedCount;
  const chronicCount = patients.filter(p => p.chronic_diseases && p.chronic_diseases.trim() !== '').length;

  // Visit status
  const statusCounts = useMemo(() => {
    const c: Record<string, number> = { new: 0, in_review: 0, completed: 0, cancelled: 0 };
    visits.forEach((v: any) => {
      const s = (v.status || '').toLowerCase();
      const stage = (v.queue_stage || '').toLowerCase();
      if (s === 'cancelled' || s === 'rejected') c.cancelled++;
      else if (s === 'completed' || stage === 'completed') c.completed++;
      else if (stage === 'reception' || s === 'new') c.new++;
      else c.in_review++;
    });
    return c;
  }, [visits]);

  // ===== Mortality / Critical (from diagnoses severity) =====
  const severityCounts = useMemo(() => {
    const c: Record<string, number> = { critical: 0, severe: 0, moderate: 0, mild: 0 };
    diagnoses.forEach(d => {
      const s = (d.severity || 'moderate').toLowerCase();
      if (c[s] !== undefined) c[s]++;
      else c.moderate++;
    });
    return c;
  }, [diagnoses]);
  const deathsCount = useMemo(
    () => diagnoses.filter(d => ['death', 'deceased', 'fatal'].includes((d.severity || '').toLowerCase()) ||
      ['وفاة', 'متوفى'].some(x => (d.diagnosis_ar || '').includes(x))).length,
    [diagnoses]
  );

  // ===== Medications =====
  const topMeds = useMemo(() => {
    const m: Record<string, number> = {};
    prescriptions.forEach(p => {
      const k = (p.drug_name_ar || p.drug_name_en || 'غير محدد').trim();
      m[k] = (m[k] || 0) + 1;
    });
    return Object.entries(m).map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value).slice(0, 10);
  }, [prescriptions]);

  // ===== Top diagnoses =====
  const topDiagnoses = useMemo(() => {
    const m: Record<string, number> = {};
    diagnoses.forEach(d => {
      const k = (d.diagnosis_ar || 'غير محدد').trim();
      m[k] = (m[k] || 0) + 1;
    });
    return Object.entries(m).map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value).slice(0, 8);
  }, [diagnoses]);

  // ===== Lab/Radio status =====
  const labStatus = useMemo(() => {
    const c: Record<string, number> = { pending: 0, in_progress: 0, completed: 0 };
    labs.forEach(l => {
      const s = (l.status || 'pending').toLowerCase();
      c[s] = (c[s] || 0) + 1;
    });
    return Object.entries(c).map(([name, value]) => ({ name, value }));
  }, [labs]);
  const radStatus = useMemo(() => {
    const c: Record<string, number> = { pending: 0, in_progress: 0, completed: 0 };
    radiology.forEach(l => {
      const s = (l.status || 'pending').toLowerCase();
      c[s] = (c[s] || 0) + 1;
    });
    return Object.entries(c).map(([name, value]) => ({ name, value }));
  }, [radiology]);

  // ===== Blood types =====
  const bloodTypeData = useMemo(() => {
    const m: Record<string, number> = {};
    patients.forEach(p => {
      if (p.blood_type) m[p.blood_type] = (m[p.blood_type] || 0) + 1;
    });
    return Object.entries(m).map(([name, value]) => ({ name, value }));
  }, [patients]);

  const nationalityData = useMemo(() => {
    const m: Record<string, number> = {};
    patients.forEach(p => {
      const k = p.nationality?.trim() || 'غير محدد';
      m[k] = (m[k] || 0) + 1;
    });
    return Object.entries(m).map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value).slice(0, 10);
  }, [patients]);

  const ageData = useMemo(() => {
    const groups = { '0-12': 0, '13-25': 0, '26-40': 0, '41-60': 0, '61-75': 0, '75+': 0 };
    patients.forEach(p => {
      const a = Number(p.age) || 0;
      if (a <= 12) groups['0-12']++;
      else if (a <= 25) groups['13-25']++;
      else if (a <= 40) groups['26-40']++;
      else if (a <= 60) groups['41-60']++;
      else if (a <= 75) groups['61-75']++;
      else groups['75+']++;
    });
    return Object.entries(groups).map(([name, value]) => ({ name, value }));
  }, [patients]);

  const byOrgData = useMemo(() => {
    const m: Record<string, number> = {};
    patients.forEach(p => {
      const id = p.organization_id;
      m[id] = (m[id] || 0) + 1;
    });
    return Object.entries(m).map(([id, value]) => ({
      name: orgMap[id]?.name_ar || orgMap[id]?.name_en || 'غير معروف',
      value,
    })).sort((a, b) => b.value - a.value);
  }, [patients, orgMap]);

  const byCityData = useMemo(() => {
    const m: Record<string, number> = {};
    patients.forEach(p => {
      const city = orgMap[p.organization_id]?.location_ar?.trim() || 'غير محدد';
      m[city] = (m[city] || 0) + 1;
    });
    return Object.entries(m).map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value).slice(0, 10);
  }, [patients, orgMap]);

  const dailyData = useMemo(() => {
    const start = new Date(fromDate);
    const end = new Date(toDate);
    const days: { date: string; label: string; patients: number; visits: number; prescriptions: number }[] = [];
    const cur = new Date(start);
    while (cur <= end) {
      const iso = cur.toISOString().slice(0, 10);
      days.push({ date: iso, label: iso.slice(5), patients: 0, visits: 0, prescriptions: 0 });
      cur.setDate(cur.getDate() + 1);
    }
    const idx: Record<string, number> = {};
    days.forEach((d, i) => { idx[d.date] = i; });
    patients.forEach(p => {
      const k = p.created_at?.slice(0, 10);
      if (k && idx[k] !== undefined) days[idx[k]].patients++;
    });
    visits.forEach(v => {
      const k = v.created_at?.slice(0, 10);
      if (k && idx[k] !== undefined) days[idx[k]].visits++;
    });
    prescriptions.forEach(p => {
      const k = p.created_at?.slice(0, 10);
      if (k && idx[k] !== undefined) days[idx[k]].prescriptions++;
    });
    return days;
  }, [patients, visits, prescriptions, fromDate, toDate]);

  const recent = useMemo(() => {
    return [...patients]
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
      .slice(0, 10);
  }, [patients]);

  const activePrescriptions = prescriptions.filter(p => p.is_active).length;
  const pendingLabs = labs.filter(l => (l.status || 'pending') === 'pending').length;
  const pendingRad = radiology.filter(l => (l.status || 'pending') === 'pending').length;
  const pendingReferrals = referrals.filter(r => r.status === 'pending').length;
  const urgentReferrals = referrals.filter(r => r.priority === 'urgent' || r.priority === 'emergency').length;

  return (
    <div className="space-y-8" dir="rtl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">لوحة التحكم</h1>
          <p className="text-muted-foreground text-sm mt-1">نظرة شاملة على المرضى، الزيارات، الأدوية، التحاليل، والإحصاءات الصحية</p>
        </div>
        <Button onClick={fetchAll} variant="outline" size="sm" disabled={loading}>
          <RefreshCw className={`w-4 h-4 ml-2 ${loading ? 'animate-spin' : ''}`} />
          تحديث البيانات
        </Button>
      </div>

      {/* Filters */}
      <Card className="bg-muted/30">
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="space-y-1">
              <Label className="text-xs">من تاريخ</Label>
              <Input type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
            </div>
            <div className="space-y-1">
              <Label className="text-xs">إلى تاريخ</Label>
              <Input type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
            </div>
            {isAdmin && (
              <div className="space-y-1 md:col-span-2">
                <Label className="text-xs">الجهة الصحية</Label>
                <Select value={filterOrg} onValueChange={setFilterOrg}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">كل الجهات</SelectItem>
                    {orgs.map(o => (
                      <SelectItem key={o.id} value={o.id}>{o.name_ar || o.name_en}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* ===== SECTION: المرضى ===== */}
      <section>
        <SectionTitle icon={Users} title="المرضى" desc="إحصاءات تسجيل المرضى والديموغرافيا" color={BLUE} />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard icon={Users} label="إجمالي المرضى" value={totalPatients} color={BLUE} />
          <KpiCard icon={CalendarIcon} label="حالات اليوم" value={todayCount} color={PURPLE} />
          <KpiCard icon={UserCheck} label="ذكور" value={maleCount} color={BLUE} sub={totalPatients ? `${Math.round((maleCount/totalPatients)*100)}%` : ''} />
          <KpiCard icon={UserX} label="إناث" value={femaleCount} color={PINK} sub={totalPatients ? `${Math.round((femaleCount/totalPatients)*100)}%` : ''} />
        </div>
      </section>

      {/* ===== SECTION: الحالات ===== */}
      <section>
        <SectionTitle icon={Activity} title="الحالات والزيارات" desc="حالة الزيارات في الفترة المختارة" color={AMBER} />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard icon={Hourglass} label="حالات جديدة" value={statusCounts.new} color={BLUE} />
          <KpiCard icon={Activity} label="تحت المراجعة" value={statusCounts.in_review} color={AMBER} />
          <KpiCard icon={CheckCircle} label="مكتملة" value={statusCounts.completed || completedCount} color={GREEN} />
          <KpiCard icon={AlertCircle} label="ملغاة / مرفوضة" value={statusCounts.cancelled} color={RED} />
          <KpiCard icon={Activity} label="حالات نشطة" value={activeCount} color={ORANGE} />
          <KpiCard icon={HeartPulse} label="أمراض مزمنة" value={chronicCount} color={ROSE} />
          <KpiCard icon={ArrowRightLeft} label="التحويلات" value={referrals.length} color={CYAN} sub={`عاجل: ${urgentReferrals}`} />
          <KpiCard icon={Skull} label="الوفيات" value={deathsCount} color={RED} sub="من التشخيصات" />
        </div>
      </section>

      {/* ===== SECTION: الموارد الطبية ===== */}
      <section>
        <SectionTitle icon={Stethoscope} title="الموارد الطبية" desc="الأطباء، الأدوية، التحاليل، الأشعة" color={TEAL} />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <KpiCard icon={Stethoscope} label="الأطباء" value={doctorsCount} color={ROSE} />
          <KpiCard icon={Pill} label="وصفات الأدوية" value={prescriptions.length} color={GREEN} sub={`نشطة: ${activePrescriptions}`} />
          <KpiCard icon={FlaskConical} label="طلبات التحاليل" value={labs.length} color={PURPLE} sub={`معلّقة: ${pendingLabs}`} />
          <KpiCard icon={Scan} label="طلبات الأشعة" value={radiology.length} color={CYAN} sub={`معلّقة: ${pendingRad}`} />
          <KpiCard icon={ClipboardList} label="التشخيصات" value={diagnoses.length} color={AMBER} />
          <KpiCard icon={HeartPulse} label="قياسات حيوية" value={vitals.length} color={RED} />
          <KpiCard icon={ArrowRightLeft} label="تحويلات معلّقة" value={pendingReferrals} color={ORANGE} />
          {isAdmin && <KpiCard icon={Building2} label="عدد الجهات" value={orgs.length} color={TEAL} />}
        </div>
      </section>

      {/* ===== SECTION: الرسوم البيانية ===== */}
      <section>
        <SectionTitle icon={TrendingUp} title="التحليلات البيانية" desc="رسوم بيانية يومية وتوزيعات" color={PURPLE} />

        {/* Daily multi-line */}
        <Card className="mb-4">
          <CardHeader><CardTitle className="text-base">النشاط اليومي</CardTitle></CardHeader>
          <CardContent>
            {dailyData.every(d => d.patients === 0 && d.visits === 0 && d.prescriptions === 0) ? <EmptyState /> : (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={dailyData}>
                  <defs>
                    <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={BLUE} stopOpacity={0.4}/>
                      <stop offset="95%" stopColor={BLUE} stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="g2" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={AMBER} stopOpacity={0.4}/>
                      <stop offset="95%" stopColor={AMBER} stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="g3" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={GREEN} stopOpacity={0.4}/>
                      <stop offset="95%" stopColor={GREEN} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" fontSize={11} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Legend />
                  <Area type="monotone" dataKey="patients" name="مرضى" stroke={BLUE} fill="url(#g1)" strokeWidth={2} />
                  <Area type="monotone" dataKey="visits" name="زيارات" stroke={AMBER} fill="url(#g2)" strokeWidth={2} />
                  <Area type="monotone" dataKey="prescriptions" name="وصفات" stroke={GREEN} fill="url(#g3)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Gender + Age + Severity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-4">
          <Card>
            <CardHeader><CardTitle className="text-base">توزيع الجنس</CardTitle></CardHeader>
            <CardContent>
              {maleCount + femaleCount === 0 ? <EmptyState /> : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={[{ name: 'ذكور', value: maleCount }, { name: 'إناث', value: femaleCount }]}
                      cx="50%" cy="50%" outerRadius={85} innerRadius={45} dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}>
                      <Cell fill={BLUE} /><Cell fill={PINK} />
                    </Pie>
                    <Tooltip /><Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">الفئات العمرية</CardTitle></CardHeader>
            <CardContent>
              {ageData.every(a => a.value === 0) ? <EmptyState /> : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={ageData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" fontSize={11} /><YAxis allowDecimals={false} /><Tooltip />
                    <Bar dataKey="value" name="مرضى" fill={BLUE} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">شدة الحالات</CardTitle></CardHeader>
            <CardContent>
              {Object.values(severityCounts).every(v => v === 0) ? <EmptyState /> : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={[
                      { name: 'حرجة', value: severityCounts.critical, color: RED },
                      { name: 'شديدة', value: severityCounts.severe, color: ORANGE },
                      { name: 'متوسطة', value: severityCounts.moderate, color: AMBER },
                      { name: 'خفيفة', value: severityCounts.mild, color: GREEN },
                    ].filter(d => d.value > 0)} cx="50%" cy="50%" outerRadius={85} innerRadius={45} dataKey="value"
                      label={({ name, value }) => `${name}: ${value}`}>
                      {[RED, ORANGE, AMBER, GREEN].map((c, i) => <Cell key={i} fill={c} />)}
                    </Pie>
                    <Tooltip /><Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Nationality + Blood Types */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
          <Card>
            <CardHeader><CardTitle className="text-base">حسب الجنسية</CardTitle></CardHeader>
            <CardContent>
              {nationalityData.length === 0 ? <EmptyState /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={nationalityData} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="name" width={110} fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="value" name="مرضى" fill={AMBER} radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">فصائل الدم</CardTitle></CardHeader>
            <CardContent>
              {bloodTypeData.length === 0 ? <EmptyState /> : (
                <ResponsiveContainer width="100%" height={280}>
                  <BarChart data={bloodTypeData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" fontSize={12} /><YAxis allowDecimals={false} /><Tooltip />
                    <Bar dataKey="value" name="مرضى" fill={RED} radius={[4, 4, 0, 0]}>
                      {bloodTypeData.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Top Meds + Top Diagnoses */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><Pill className="w-4 h-4" />أكثر الأدوية صرفاً</CardTitle>
            </CardHeader>
            <CardContent>
              {topMeds.length === 0 ? <EmptyState /> : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={topMeds} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="name" width={140} fontSize={10} />
                    <Tooltip />
                    <Bar dataKey="value" name="مرات الصرف" fill={GREEN} radius={[0, 4, 4, 0]}>
                      {topMeds.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><ClipboardList className="w-4 h-4" />أكثر التشخيصات</CardTitle>
            </CardHeader>
            <CardContent>
              {topDiagnoses.length === 0 ? <EmptyState /> : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={topDiagnoses} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="name" width={140} fontSize={10} />
                    <Tooltip />
                    <Bar dataKey="value" name="عدد" fill={AMBER} radius={[0, 4, 4, 0]}>
                      {topDiagnoses.map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Lab + Radiology status */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><FlaskConical className="w-4 h-4" />حالة طلبات التحاليل</CardTitle>
            </CardHeader>
            <CardContent>
              {labStatus.every(d => d.value === 0) ? <EmptyState /> : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={labStatus}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" fontSize={12} /><YAxis allowDecimals={false} /><Tooltip />
                    <Bar dataKey="value" name="عدد" fill={PURPLE} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><Scan className="w-4 h-4" />حالة طلبات الأشعة</CardTitle>
            </CardHeader>
            <CardContent>
              {radStatus.every(d => d.value === 0) ? <EmptyState /> : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={radStatus}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" fontSize={12} /><YAxis allowDecimals={false} /><Tooltip />
                    <Bar dataKey="value" name="عدد" fill={CYAN} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>

        {/* By Org + By City */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><Building2 className="w-4 h-4" />أكثر الجهات تسجيلاً</CardTitle>
            </CardHeader>
            <CardContent>
              {byOrgData.length === 0 ? <EmptyState /> : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={byOrgData.slice(0, 10)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" allowDecimals={false} />
                    <YAxis type="category" dataKey="name" width={140} fontSize={11} />
                    <Tooltip />
                    <Bar dataKey="value" name="حالات" fill={TEAL} radius={[0, 4, 4, 0]}>
                      {byOrgData.slice(0, 10).map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><MapPin className="w-4 h-4" />حسب المدينة / الموقع</CardTitle>
            </CardHeader>
            <CardContent>
              {byCityData.length === 0 ? <EmptyState /> : (
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={byCityData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" fontSize={11} /><YAxis allowDecimals={false} /><Tooltip />
                    <Bar dataKey="value" name="مرضى" fill={PURPLE} radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>
        </div>
      </section>

      {/* ===== SECTION: آخر السجلات ===== */}
      <section>
        <SectionTitle icon={ClipboardList} title="آخر السجلات" desc="آخر 10 مرضى مسجلين" color={ORANGE} />
        <Card>
          <CardContent className="p-0">
            {recent.length === 0 ? <div className="p-6"><EmptyState label="لا توجد سجلات في الفترة المختارة" /></div> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-muted/50 text-muted-foreground">
                      <th className="text-start p-3 font-medium">الاسم</th>
                      <th className="text-start p-3 font-medium">رقم الجواز</th>
                      <th className="text-start p-3 font-medium">رقم النسك</th>
                      <th className="text-start p-3 font-medium">الجنسية</th>
                      <th className="text-start p-3 font-medium">الجنس</th>
                      <th className="text-start p-3 font-medium">العمر</th>
                      <th className="text-start p-3 font-medium">الجهة</th>
                      <th className="text-start p-3 font-medium">الحالة</th>
                      <th className="text-start p-3 font-medium">التاريخ</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recent.map((p: any) => (
                      <tr key={p.id} className="border-b last:border-0 hover:bg-muted/40">
                        <td className="p-3 font-medium">{p.full_name}</td>
                        <td className="p-3 font-mono text-xs">{p.passport_number}</td>
                        <td className="p-3 font-mono text-xs">{p.nusk_number}</td>
                        <td className="p-3">{p.nationality}</td>
                        <td className="p-3">{p.gender === 'male' ? 'ذكر' : 'أنثى'}</td>
                        <td className="p-3">{p.age}</td>
                        <td className="p-3 text-xs">{orgMap[p.organization_id]?.name_ar || '—'}</td>
                        <td className="p-3">
                          {p.case_completed ? (
                            <Badge className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/15 border-0">
                              <CheckCircle className="w-3 h-3 ml-1" />مكتملة
                            </Badge>
                          ) : (
                            <Badge className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/15 border-0">نشطة</Badge>
                          )}
                        </td>
                        <td className="p-3 text-xs text-muted-foreground">
                          {p.created_at ? new Date(p.created_at).toLocaleDateString('ar-SA') : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </section>
    </div>
  );
};

export default DashboardPage;
