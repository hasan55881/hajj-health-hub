import React, { useEffect, useMemo, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
  XAxis, YAxis, Tooltip, ResponsiveContainer, Legend, CartesianGrid,
} from 'recharts';
import {
  Users, Activity, Calendar, FileText, Download, Printer,
  Stethoscope, Building2, FileSpreadsheet,
} from 'lucide-react';
import { Navigate } from 'react-router-dom';
import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';

const COLORS = ['hsl(var(--primary))', '#10b981', '#f59e0b', '#ef4444', '#6366f1', '#ec4899', '#06b6d4', '#84cc16'];

const ReportsPage = () => {
  const { userRole, loading: authLoading } = useAuth();
  const { lang } = useLanguage();
  const isAr = lang === 'ar';

  const [loading, setLoading] = useState(true);
  const [orgs, setOrgs] = useState<any[]>([]);
  const [doctors, setDoctors] = useState<any[]>([]);
  const [patients, setPatients] = useState<any[]>([]);
  const [visits, setVisits] = useState<any[]>([]);
  const [diagnoses, setDiagnoses] = useState<any[]>([]);

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [orgFilter, setOrgFilter] = useState('all');
  const [doctorFilter, setDoctorFilter] = useState('all');

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      const [o, d, p, v, dx] = await Promise.all([
        supabase.from('organizations').select('id,name_ar,name_en'),
        supabase.from('doctors').select('id,name_ar,name_en,organization_id,user_id'),
        supabase.from('patients').select('id,full_name,nationality,gender,organization_id,created_at'),
        supabase.from('visits').select('id,patient_id,organization_id,doctor_id,created_at,queue_stage,status'),
        supabase.from('diagnoses').select('id,diagnosis_ar,diagnosis_en,icd_code,doctor_id,organization_id,created_at,patient_id'),
      ]);
      setOrgs(o.data || []);
      setDoctors(d.data || []);
      setPatients(p.data || []);
      setVisits(v.data || []);
      setDiagnoses(dx.data || []);
      setLoading(false);
    };
    if (userRole === 'admin') load();
  }, [userRole]);

  const inRange = (iso: string) => {
    if (!iso) return false;
    const t = new Date(iso).getTime();
    if (fromDate && t < new Date(fromDate).getTime()) return false;
    if (toDate && t > new Date(toDate).getTime() + 86400000) return false;
    return true;
  };

  const matchOrg = (oid: string) => orgFilter === 'all' || oid === orgFilter;
  const matchDoctor = (did: string | null) => doctorFilter === 'all' || did === doctorFilter;

  const fPatients = useMemo(() =>
    patients.filter(p => matchOrg(p.organization_id) && inRange(p.created_at)),
  [patients, orgFilter, fromDate, toDate]);

  const fVisits = useMemo(() =>
    visits.filter(v => matchOrg(v.organization_id) && matchDoctor(v.doctor_id) && inRange(v.created_at)),
  [visits, orgFilter, doctorFilter, fromDate, toDate]);

  const fDiagnoses = useMemo(() =>
    diagnoses.filter(d => matchOrg(d.organization_id) && matchDoctor(d.doctor_id) && inRange(d.created_at)),
  [diagnoses, orgFilter, doctorFilter, fromDate, toDate]);

  // KPIs
  const totalPatients = fPatients.length;
  const totalVisits = fVisits.length;
  const males = fPatients.filter(p => p.gender === 'male').length;
  const females = fPatients.filter(p => p.gender === 'female').length;
  const todayStr = new Date().toISOString().slice(0, 10);
  const todayVisits = fVisits.filter(v => (v.created_at || '').slice(0, 10) === todayStr).length;

  // Top nationalities
  const natCounts = useMemo(() => {
    const m = new Map<string, number>();
    fPatients.forEach(p => { if (p.nationality) m.set(p.nationality, (m.get(p.nationality) || 0) + 1); });
    return Array.from(m.entries()).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [fPatients]);

  const dxCounts = useMemo(() => {
    const m = new Map<string, number>();
    fDiagnoses.forEach(d => {
      const k = (isAr ? d.diagnosis_ar : (d.diagnosis_en || d.diagnosis_ar)) || '—';
      m.set(k, (m.get(k) || 0) + 1);
    });
    return Array.from(m.entries()).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value);
  }, [fDiagnoses, isAr]);

  const doctorCounts = useMemo(() => {
    const m = new Map<string, number>();
    fVisits.forEach(v => { if (v.doctor_id) m.set(v.doctor_id, (m.get(v.doctor_id) || 0) + 1); });
    return Array.from(m.entries()).map(([id, value]) => {
      const doc = doctors.find(d => d.id === id);
      return { name: doc ? (isAr ? doc.name_ar : doc.name_en) : '—', value };
    }).sort((a, b) => b.value - a.value);
  }, [fVisits, doctors, isAr]);

  // Visits per day (last 14 days within filter)
  const visitsByDay = useMemo(() => {
    const m = new Map<string, number>();
    fVisits.forEach(v => {
      const d = (v.created_at || '').slice(0, 10);
      if (d) m.set(d, (m.get(d) || 0) + 1);
    });
    return Array.from(m.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-14)
      .map(([date, count]) => ({ date, count }));
  }, [fVisits]);

  const genderData = [
    { name: isAr ? 'ذكور' : 'Males', value: males },
    { name: isAr ? 'إناث' : 'Females', value: females },
  ];

  const filteredDoctorsForSelect = doctors.filter(d => orgFilter === 'all' || d.organization_id === orgFilter);

  const summaryText = useMemo(() => {
    const topNat = natCounts[0]?.name || '—';
    const topDx = dxCounts[0]?.name || '—';
    const topDoc = doctorCounts[0]?.name || '—';
    return `يتضمن هذا التقرير التنفيذي إجمالي ${totalPatients} مريضًا مسجلًا، و${totalVisits} زيارة طبية، منها ${todayVisits} زيارة في يوم التقرير. ` +
      `بلغ عدد الذكور ${males} والإناث ${females}. ` +
      `كانت الجنسية الأكثر تكرارًا "${topNat}"، وأبرز التشخيصات المسجلة "${topDx}"، ` +
      `بينما كان الطبيب الأكثر نشاطًا "${topDoc}". ` +
      `تستند هذه المؤشرات إلى البيانات المتاحة ضمن نطاق الفلاتر المحددة.`;
  }, [totalPatients, totalVisits, todayVisits, males, females, natCounts, dxCounts, doctorCounts]);

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([
      ['المؤشر', 'القيمة'],
      ['إجمالي المرضى', totalPatients],
      ['إجمالي الزيارات', totalVisits],
      ['زيارات اليوم', todayVisits],
      ['ذكور', males],
      ['إناث', females],
    ]), 'KPIs');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(natCounts), 'الجنسيات');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(dxCounts), 'التشخيصات');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(doctorCounts), 'الأطباء');
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(visitsByDay), 'الزيارات اليومية');
    XLSX.writeFile(wb, `executive-report-${todayStr}.xlsx`);
    toast.success('تم تصدير الملف');
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFont('helvetica');
    doc.setFontSize(16);
    doc.text('Executive Report', 14, 15);
    doc.setFontSize(10);
    doc.text(`Date: ${todayStr}`, 14, 22);
    autoTable(doc, {
      startY: 28,
      head: [['Metric', 'Value']],
      body: [
        ['Total Patients', String(totalPatients)],
        ['Total Visits', String(totalVisits)],
        ['Today Visits', String(todayVisits)],
        ['Males', String(males)],
        ['Females', String(females)],
      ],
    });
    autoTable(doc, { head: [['Top Nationalities', 'Count']], body: natCounts.slice(0, 10).map(x => [x.name, String(x.value)]) });
    autoTable(doc, { head: [['Top Diagnoses', 'Count']], body: dxCounts.slice(0, 10).map(x => [x.name, String(x.value)]) });
    autoTable(doc, { head: [['Top Doctors', 'Visits']], body: doctorCounts.slice(0, 10).map(x => [x.name, String(x.value)]) });
    doc.save(`executive-report-${todayStr}.pdf`);
    toast.success('تم تصدير PDF');
  };

  if (authLoading) return <div className="text-muted-foreground">جاري التحميل...</div>;
  if (userRole !== 'admin') return <Navigate to="/dashboard" replace />;

  const hasData = totalPatients > 0 || totalVisits > 0;

  return (
    <div className="space-y-6 print:p-4" dir="rtl">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="text-2xl font-bold">التقارير والمؤشرات التنفيذية</h1>
          <p className="text-sm text-muted-foreground">لوحة تنفيذية شاملة للمدير العام</p>
        </div>
        <div className="flex gap-2">
          <Button onClick={exportPDF} variant="outline"><Download className="w-4 h-4 ms-2" />PDF</Button>
          <Button onClick={exportExcel} variant="outline"><FileSpreadsheet className="w-4 h-4 ms-2" />Excel</Button>
          <Button onClick={() => window.print()} variant="outline"><Printer className="w-4 h-4 ms-2" />طباعة</Button>
        </div>
      </div>

      {/* Filters */}
      <Card className="print:hidden">
        <CardHeader><CardTitle className="text-base">الفلاتر</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-4 gap-3">
          <div><Label>من تاريخ</Label><Input type="date" value={fromDate} onChange={e => setFromDate(e.target.value)} /></div>
          <div><Label>إلى تاريخ</Label><Input type="date" value={toDate} onChange={e => setToDate(e.target.value)} /></div>
          <div>
            <Label>المنشأة</Label>
            <Select value={orgFilter} onValueChange={(v) => { setOrgFilter(v); setDoctorFilter('all'); }}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">الكل</SelectItem>
                {orgs.map(o => <SelectItem key={o.id} value={o.id}>{o.name_ar}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label>الطبيب</Label>
            <Select value={doctorFilter} onValueChange={setDoctorFilter}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">الكل</SelectItem>
                {filteredDoctorsForSelect.map(d => <SelectItem key={d.id} value={d.id}>{d.name_ar}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="text-center py-16 text-muted-foreground">جاري تحميل البيانات...</div>
      ) : !hasData ? (
        <Card><CardContent className="py-16 text-center text-muted-foreground">
          <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
          لا توجد بيانات لعرضها ضمن نطاق الفلاتر المحددة.
        </CardContent></Card>
      ) : (
        <>
          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <KPI icon={Users} label="إجمالي المرضى" value={totalPatients} />
            <KPI icon={Activity} label="إجمالي الزيارات" value={totalVisits} />
            <KPI icon={Calendar} label="زيارات اليوم" value={todayVisits} />
            <KPI icon={Stethoscope} label="الأطباء النشطون" value={doctorCounts.length} />
            <KPI icon={Users} label="الذكور" value={males} />
            <KPI icon={Users} label="الإناث" value={females} />
            <KPI icon={Building2} label="المنشآت" value={orgs.length} />
            <KPI icon={FileText} label="عدد التشخيصات" value={fDiagnoses.length} />
          </div>

          {/* Executive summary */}
          <Card>
            <CardHeader><CardTitle className="text-base">الملخص التنفيذي</CardTitle></CardHeader>
            <CardContent>
              <p className="text-sm leading-relaxed text-foreground/90">{summaryText}</p>
            </CardContent>
          </Card>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ChartCard title="الزيارات حسب الأيام">
              {visitsByDay.length === 0 ? <Empty /> : (
                <ResponsiveContainer width="100%" height={260}>
                  <LineChart data={visitsByDay}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" /><YAxis /><Tooltip />
                    <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            <ChartCard title="توزيع الجنس">
              {males + females === 0 ? <Empty /> : (
                <ResponsiveContainer width="100%" height={260}>
                  <PieChart>
                    <Pie data={genderData} dataKey="value" nameKey="name" outerRadius={90} label>
                      {genderData.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                    </Pie>
                    <Tooltip /><Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            <ChartCard title="أكثر الجنسيات">
              {natCounts.length === 0 ? <Empty /> : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={natCounts.slice(0, 8)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" /><YAxis /><Tooltip />
                    <Bar dataKey="value" fill="hsl(var(--primary))" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>

            <ChartCard title="أكثر التشخيصات">
              {dxCounts.length === 0 ? <Empty /> : (
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={dxCounts.slice(0, 8)} layout="vertical">
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" /><YAxis dataKey="name" type="category" width={120} /><Tooltip />
                    <Bar dataKey="value" fill="#10b981" />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </ChartCard>
          </div>

          {/* Top doctors */}
          <Card>
            <CardHeader><CardTitle className="text-base">أكثر الأطباء نشاطًا</CardTitle></CardHeader>
            <CardContent>
              {doctorCounts.length === 0 ? <Empty /> : (
                <table className="w-full text-sm">
                  <thead className="border-b">
                    <tr><th className="text-start py-2">#</th><th className="text-start py-2">الطبيب</th><th className="text-start py-2">عدد الزيارات</th></tr>
                  </thead>
                  <tbody>
                    {doctorCounts.slice(0, 10).map((d, i) => (
                      <tr key={i} className="border-b last:border-0">
                        <td className="py-2">{i + 1}</td><td className="py-2">{d.name}</td><td className="py-2">{d.value}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};

const KPI = ({ icon: Icon, label, value }: any) => (
  <Card><CardContent className="p-4 flex items-center gap-3">
    <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center"><Icon className="w-5 h-5 text-primary" /></div>
    <div><p className="text-xs text-muted-foreground">{label}</p><p className="text-2xl font-bold">{value}</p></div>
  </CardContent></Card>
);

const ChartCard = ({ title, children }: any) => (
  <Card><CardHeader><CardTitle className="text-base">{title}</CardTitle></CardHeader><CardContent>{children}</CardContent></Card>
);

const Empty = () => <div className="py-12 text-center text-sm text-muted-foreground">لا توجد بيانات</div>;

export default ReportsPage;
