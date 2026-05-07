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
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend, LineChart, Line,
} from 'recharts';

const BLUE = 'hsl(210, 80%, 52%)';
const PINK = 'hsl(330, 70%, 55%)';
const PALETTE = [
  'hsl(168, 60%, 38%)', 'hsl(45, 90%, 55%)', 'hsl(210, 80%, 52%)',
  'hsl(0, 72%, 51%)', 'hsl(142, 70%, 40%)', 'hsl(280, 60%, 50%)',
  'hsl(30, 80%, 50%)', 'hsl(190, 70%, 45%)', 'hsl(350, 65%, 50%)',
  'hsl(60, 70%, 45%)',
];

// Default to last 30 days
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

const KpiCard = ({
  icon: Icon, label, value, color, sub,
}: { icon: any; label: string; value: number | string; color?: string; sub?: string }) => (
  <Card className="hover:shadow-md transition-shadow">
    <CardContent className="p-4">
      <div className="flex items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <p className="text-xs text-muted-foreground truncate">{label}</p>
          <p className="text-2xl font-bold mt-1">{value}</p>
          {sub && <p className="text-[11px] text-muted-foreground mt-0.5">{sub}</p>}
        </div>
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
          style={{ background: `${color || BLUE}1f` }}
        >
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

  const isAdmin = userRole === 'admin' || userRole === 'viewer';

  const loadOrgs = useCallback(async () => {
    try {
      const { data } = await supabase.from('organizations').select('id, name_ar, name_en, location_ar');
      setOrgs(data || []);
    } catch (e) { console.warn('orgs load failed', e); }
  }, []);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const fromIso = `${fromDate}T00:00:00`;
      const toIso = `${toDate}T23:59:59`;

      // Patients
      let pq = supabase.from('patients')
        .select('id, full_name, passport_number, nusk_number, nationality, gender, age, organization_id, case_completed, created_at')
        .gte('created_at', fromIso).lte('created_at', toIso);
      if (!isAdmin && organizationId) pq = pq.eq('organization_id', organizationId);
      else if (filterOrg !== 'all') pq = pq.eq('organization_id', filterOrg);
      const { data: pData, error: pErr } = await pq;
      if (pErr) console.warn('patients err', pErr);
      setPatients(pData || []);

      // Visits (for status breakdown)
      try {
        let vq = supabase.from('visits')
          .select('id, patient_id, organization_id, status, queue_stage, created_at')
          .gte('created_at', fromIso).lte('created_at', toIso);
        if (!isAdmin && organizationId) vq = vq.eq('organization_id', organizationId);
        else if (filterOrg !== 'all') vq = vq.eq('organization_id', filterOrg);
        const { data: vData } = await vq;
        setVisits(vData || []);
      } catch { setVisits([]); }

      // Referrals
      try {
        let rq = supabase.from('referrals')
          .select('id, status, created_at, from_organization_id, to_organization_id')
          .gte('created_at', fromIso).lte('created_at', toIso);
        if (!isAdmin && organizationId) {
          rq = rq.or(`from_organization_id.eq.${organizationId},to_organization_id.eq.${organizationId}`);
        } else if (filterOrg !== 'all') {
          rq = rq.or(`from_organization_id.eq.${filterOrg},to_organization_id.eq.${filterOrg}`);
        }
        const { data: rData } = await rq;
        setReferrals(rData || []);
      } catch { setReferrals([]); }

      // Doctors count
      try {
        let dq = supabase.from('doctors').select('id', { count: 'exact', head: true });
        if (!isAdmin && organizationId) dq = dq.eq('organization_id', organizationId);
        else if (filterOrg !== 'all') dq = dq.eq('organization_id', filterOrg);
        const { count } = await dq;
        setDoctorsCount(count || 0);
      } catch { setDoctorsCount(0); }
    } catch (e) {
      console.error('Dashboard fetch error:', e);
    } finally {
      setLoading(false);
    }
  }, [fromDate, toDate, filterOrg, isAdmin, organizationId]);

  useEffect(() => { loadOrgs(); }, [loadOrgs]);
  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ===== Derived analytics =====
  const orgMap = useMemo(() => {
    const m: Record<string, any> = {};
    orgs.forEach(o => { m[o.id] = o; });
    return m;
  }, [orgs]);

  const totalPatients = patients.length;
  const maleCount = patients.filter(p => p.gender === 'male').length;
  const femaleCount = patients.filter(p => p.gender === 'female').length;
  const today = todayStr();
  const todayCount = patients.filter(p => p.created_at?.slice(0, 10) === today).length;
  const completedCount = patients.filter(p => p.case_completed === true).length;
  const activeCount = totalPatients - completedCount;

  // Visit status breakdown (مرن — يستخدم ما هو متاح)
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
    const days: { date: string; label: string; value: number }[] = [];
    const cur = new Date(start);
    while (cur <= end) {
      const iso = cur.toISOString().slice(0, 10);
      days.push({ date: iso, label: iso.slice(5), value: 0 });
      cur.setDate(cur.getDate() + 1);
    }
    const idx: Record<string, number> = {};
    days.forEach((d, i) => { idx[d.date] = i; });
    patients.forEach(p => {
      const k = p.created_at?.slice(0, 10);
      if (k && idx[k] !== undefined) days[idx[k]].value++;
    });
    return days;
  }, [patients, fromDate, toDate]);

  const recent = useMemo(() => {
    return [...patients]
      .sort((a, b) => (b.created_at || '').localeCompare(a.created_at || ''))
      .slice(0, 10);
  }, [patients]);

  return (
    <div className="space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold">لوحة التحكم</h1>
          <p className="text-muted-foreground text-sm">نظرة شاملة على المرضى والحالات والمنشآت الصحية</p>
        </div>
        <Button onClick={fetchAll} variant="outline" size="sm" disabled={loading}>
          <RefreshCw className={`w-4 h-4 ml-2 ${loading ? 'animate-spin' : ''}`} />
          تحديث البيانات
        </Button>
      </div>

      {/* Filters */}
      <Card>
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

      {/* KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-4 gap-3">
        <KpiCard icon={Users} label="إجمالي المرضى" value={totalPatients} color={BLUE} />
        <KpiCard icon={CalendarIcon} label="حالات اليوم" value={todayCount} color="hsl(280, 60%, 50%)" />
        <KpiCard icon={UserCheck} label="مرضى ذكور" value={maleCount} color={BLUE} />
        <KpiCard icon={UserX} label="مرضى إناث" value={femaleCount} color={PINK} />
        <KpiCard icon={Hourglass} label="حالات جديدة" value={statusCounts.new} color="hsl(210, 80%, 52%)" />
        <KpiCard icon={Activity} label="تحت المراجعة" value={statusCounts.in_review} color="hsl(45, 90%, 55%)" />
        <KpiCard icon={CheckCircle} label="حالات مكتملة" value={statusCounts.completed || completedCount} color="hsl(142, 70%, 40%)" />
        <KpiCard icon={AlertCircle} label="ملغاة / مرفوضة" value={statusCounts.cancelled} color="hsl(0, 72%, 51%)" />
        {isAdmin && <KpiCard icon={Building2} label="عدد الجهات" value={orgs.length} color="hsl(168, 60%, 38%)" />}
        <KpiCard icon={ArrowRightLeft} label="التحويلات" value={referrals.length} color="hsl(190, 70%, 45%)" />
        <KpiCard icon={UserCheck} label="الأطباء" value={doctorsCount} color="hsl(350, 65%, 50%)" />
        <KpiCard icon={Activity} label="حالات نشطة" value={activeCount} color="hsl(30, 80%, 50%)" />
      </div>

      {/* Daily chart + Gender pie */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader><CardTitle className="text-base">عدد الحالات اليومي</CardTitle></CardHeader>
          <CardContent>
            {dailyData.every(d => d.value === 0) ? <EmptyState /> : (
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={dailyData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" fontSize={11} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Line type="monotone" dataKey="value" name="عدد الحالات" stroke={BLUE} strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">توزيع الجنس</CardTitle></CardHeader>
          <CardContent>
            {maleCount + femaleCount === 0 ? <EmptyState /> : (
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie
                    data={[{ name: 'ذكور', value: maleCount }, { name: 'إناث', value: femaleCount }]}
                    cx="50%" cy="50%" outerRadius={90} innerRadius={45} dataKey="value"
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    <Cell fill={BLUE} />
                    <Cell fill={PINK} />
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Age + Nationality */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">الفئات العمرية</CardTitle></CardHeader>
          <CardContent>
            {ageData.every(a => a.value === 0) ? <EmptyState /> : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={ageData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" fontSize={11} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" name="عدد المرضى" fill="hsl(210, 80%, 52%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">حسب الجنسية</CardTitle></CardHeader>
          <CardContent>
            {nationalityData.length === 0 ? <EmptyState /> : (
              <ResponsiveContainer width="100%" height={260}>
                <BarChart data={nationalityData} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={110} fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="value" name="عدد المرضى" fill="hsl(45, 90%, 55%)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* By Org + By City */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Building2 className="w-4 h-4" />أكثر الجهات تسجيلاً للحالات
            </CardTitle>
          </CardHeader>
          <CardContent>
            {byOrgData.length === 0 ? <EmptyState /> : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={byOrgData.slice(0, 10)} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" allowDecimals={false} />
                  <YAxis type="category" dataKey="name" width={140} fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="value" name="عدد الحالات" fill="hsl(168, 60%, 38%)" radius={[0, 4, 4, 0]}>
                    {byOrgData.slice(0, 10).map((_, i) => (
                      <Cell key={i} fill={PALETTE[i % PALETTE.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <MapPin className="w-4 h-4" />حسب الموقع / المدينة
            </CardTitle>
          </CardHeader>
          <CardContent>
            {byCityData.length === 0 ? <EmptyState /> : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={byCityData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" fontSize={11} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" name="عدد المرضى" fill="hsl(280, 60%, 50%)" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent table */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">آخر 10 سجلات</CardTitle>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? <EmptyState label="لا توجد سجلات في الفترة المختارة" /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-muted-foreground">
                    <th className="text-start p-2 font-medium">الاسم</th>
                    <th className="text-start p-2 font-medium">رقم الجواز</th>
                    <th className="text-start p-2 font-medium">رقم النسك</th>
                    <th className="text-start p-2 font-medium">الجنسية</th>
                    <th className="text-start p-2 font-medium">الجنس</th>
                    <th className="text-start p-2 font-medium">العمر</th>
                    <th className="text-start p-2 font-medium">الجهة</th>
                    <th className="text-start p-2 font-medium">الحالة</th>
                    <th className="text-start p-2 font-medium">التاريخ</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((p: any) => (
                    <tr key={p.id} className="border-b last:border-0 hover:bg-muted/50">
                      <td className="p-2 font-medium">{p.full_name}</td>
                      <td className="p-2 font-mono text-xs">{p.passport_number}</td>
                      <td className="p-2 font-mono text-xs">{p.nusk_number}</td>
                      <td className="p-2">{p.nationality}</td>
                      <td className="p-2">{p.gender === 'male' ? 'ذكر' : 'أنثى'}</td>
                      <td className="p-2">{p.age}</td>
                      <td className="p-2 text-xs">{orgMap[p.organization_id]?.name_ar || '—'}</td>
                      <td className="p-2">
                        {p.case_completed ? (
                          <Badge className="bg-emerald-500/10 text-emerald-600 hover:bg-emerald-500/15 border-0">
                            <CheckCircle className="w-3 h-3 ml-1" />مكتملة
                          </Badge>
                        ) : (
                          <Badge className="bg-amber-500/10 text-amber-600 hover:bg-amber-500/15 border-0">نشطة</Badge>
                        )}
                      </td>
                      <td className="p-2 text-xs text-muted-foreground">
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
    </div>
  );
};

export default DashboardPage;
