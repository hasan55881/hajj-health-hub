import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Building2, Activity, Stethoscope, TrendingUp, UserCheck, CheckCircle, Pill } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import { caseTypes } from '@/data/caseTypes';

const DashboardPage = () => {
  const { userRole, organizationId } = useAuth();
  const { t, lang } = useLanguage();
  const [stats, setStats] = useState({
    totalPatients: 0, todayPatients: 0, maleCount: 0, femaleCount: 0,
    totalOrgs: 0, totalDoctors: 0, completedCases: 0, activeCases: 0,
  });
  const [orgStats, setOrgStats] = useState<any[]>([]);
  const [nationalityStats, setNationalityStats] = useState<any[]>([]);
  const [ageStats, setAgeStats] = useState<any[]>([]);
  const [caseTypeStats, setCaseTypeStats] = useState<any[]>([]);
  const [topMeds, setTopMeds] = useState<any[]>([]);
  const [recentPatients, setRecentPatients] = useState<any[]>([]);

  useEffect(() => { fetchStats(); }, [userRole, organizationId]);

  const fetchStats = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];

      // Patients
      let patientsQuery = supabase.from('patients').select('*');
      if (userRole !== 'admin' && organizationId) patientsQuery = patientsQuery.eq('organization_id', organizationId);
      const { data: patients } = await patientsQuery;

      const totalPatients = patients?.length || 0;
      const todayPatients = patients?.filter(p => p.created_at?.startsWith(today)).length || 0;
      const maleCount = patients?.filter(p => p.gender === 'male').length || 0;
      const femaleCount = patients?.filter(p => p.gender === 'female').length || 0;
      const completedCases = patients?.filter((p: any) => p.case_completed === true).length || 0;
      const activeCases = totalPatients - completedCases;

      // Nationality
      const natMap: Record<string, number> = {};
      patients?.forEach(p => { natMap[p.nationality] = (natMap[p.nationality] || 0) + 1; });
      const nationalityData = Object.entries(natMap).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 8);

      // Age distribution
      const ageGroups = { '0-10': 0, '11-20': 0, '21-30': 0, '31-40': 0, '41-50': 0, '51-60': 0, '61-70': 0, '71-80': 0, '80+': 0 };
      patients?.forEach(p => {
        const a = p.age;
        if (a <= 10) ageGroups['0-10']++;
        else if (a <= 20) ageGroups['11-20']++;
        else if (a <= 30) ageGroups['21-30']++;
        else if (a <= 40) ageGroups['31-40']++;
        else if (a <= 50) ageGroups['41-50']++;
        else if (a <= 60) ageGroups['51-60']++;
        else if (a <= 70) ageGroups['61-70']++;
        else if (a <= 80) ageGroups['71-80']++;
        else ageGroups['80+']++;
      });
      const ageData = Object.entries(ageGroups).map(([name, value]) => ({ name, value })).filter(a => a.value > 0);

      // Diagnoses case types
      let diagQuery = supabase.from('diagnoses').select('case_type');
      if (userRole !== 'admin' && organizationId) diagQuery = diagQuery.eq('organization_id', organizationId);
      const { data: diagData } = await diagQuery;
      const ctMap: Record<string, number> = {};
      diagData?.forEach((d: any) => { const ct = d.case_type || 'other'; ctMap[ct] = (ctMap[ct] || 0) + 1; });
      const caseTypeData = Object.entries(ctMap).map(([key, value]) => {
        const ct = caseTypes.find(c => c.value === key);
        return { name: ct ? (lang === 'ar' ? ct.ar : ct.en) : key, value };
      }).sort((a, b) => b.value - a.value).slice(0, 10);

      // Top medications
      let prescQuery = supabase.from('prescriptions').select('drug_name_ar, drug_name_en');
      if (userRole !== 'admin' && organizationId) prescQuery = prescQuery.eq('organization_id', organizationId);
      const { data: prescData } = await prescQuery;
      const medMap: Record<string, { name: string; count: number }> = {};
      prescData?.forEach(p => {
        const name = lang === 'ar' ? p.drug_name_ar : (p.drug_name_en || p.drug_name_ar);
        if (!medMap[name]) medMap[name] = { name, count: 0 };
        medMap[name].count++;
      });
      const topMedsData = Object.values(medMap).sort((a, b) => b.count - a.count).slice(0, 8).map(m => ({ name: m.name, value: m.count }));

      // Org stats (admin)
      let orgData: any[] = [];
      if (userRole === 'admin') {
        const { data: orgs } = await supabase.from('organizations').select('*');
        const { count: doctorCount } = await supabase.from('doctors').select('*', { count: 'exact', head: true });
        if (orgs && patients) {
          orgData = orgs.map(org => ({
            name: lang === 'ar' ? org.name_ar : org.name_en,
            patients: patients.filter(p => p.organization_id === org.id).length,
            male: patients.filter(p => p.organization_id === org.id && p.gender === 'male').length,
            female: patients.filter(p => p.organization_id === org.id && p.gender === 'female').length,
          })).filter(o => o.patients > 0);
        }
        setStats(prev => ({ ...prev, totalOrgs: orgs?.length || 0, totalDoctors: doctorCount || 0 }));
      }

      // Recent patients
      let recentQuery = supabase.from('patients').select('*, organizations(name_ar, name_en)').order('created_at', { ascending: false }).limit(5);
      if (userRole !== 'admin' && organizationId) recentQuery = recentQuery.eq('organization_id', organizationId);
      const { data: recent } = await recentQuery;

      setStats(prev => ({ ...prev, totalPatients, todayPatients, maleCount, femaleCount, completedCases, activeCases }));
      setOrgStats(orgData);
      setNationalityStats(nationalityData);
      setAgeStats(ageData);
      setCaseTypeStats(caseTypeData);
      setTopMeds(topMedsData);
      setRecentPatients(recent || []);
    } catch (err) {
      console.error('Dashboard stats error:', err);
    }
  };

  const BLUE = 'hsl(210, 80%, 52%)';
  const PINK = 'hsl(330, 70%, 55%)';
  const CHART_COLORS = ['hsl(168, 60%, 38%)', 'hsl(45, 90%, 55%)', 'hsl(210, 80%, 52%)', 'hsl(0, 72%, 51%)', 'hsl(142, 70%, 40%)', 'hsl(280, 60%, 50%)', 'hsl(30, 80%, 50%)', 'hsl(190, 70%, 45%)', 'hsl(350, 65%, 50%)', 'hsl(60, 70%, 45%)'];

  const statCards = [
    { icon: Users, label: t('totalPatients'), value: stats.totalPatients, color: 'text-primary' },
    { icon: TrendingUp, label: t('todayCases'), value: stats.todayPatients, color: 'text-info' },
    { icon: UserCheck, label: t('malePatients'), value: stats.maleCount, color: BLUE, iconColor: BLUE },
    { icon: UserCheck, label: t('femalePatients'), value: stats.femaleCount, color: PINK, iconColor: PINK },
    { icon: CheckCircle, label: t('completedCases'), value: stats.completedCases, color: 'text-success' },
    { icon: Activity, label: t('activeCases'), value: stats.activeCases, color: 'text-warning' },
    ...(userRole === 'admin' ? [
      { icon: Building2, label: t('totalOrgs'), value: stats.totalOrgs, color: 'text-accent' },
      { icon: Stethoscope, label: t('doctors'), value: stats.totalDoctors, color: 'text-destructive' },
    ] : []),
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t('dashboard')}</h1>
        <p className="text-muted-foreground">{t('overview')}</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3">
        {statCards.map((card, i) => (
          <div key={i} className="stat-card text-center">
            <card.icon className="w-5 h-5 mb-1 mx-auto" style={card.iconColor ? { color: card.iconColor } : undefined} />
            <p className="text-xl font-bold text-foreground">{card.value}</p>
            <p className="text-[10px] text-muted-foreground leading-tight">{card.label}</p>
          </div>
        ))}
      </div>

      {/* Row 1: Gender + Age */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">{t('byGender')}</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie data={[{ name: t('male'), value: stats.maleCount }, { name: t('female'), value: stats.femaleCount }]} cx="50%" cy="50%" outerRadius={80} innerRadius={40} dataKey="value" label={({ name, value }) => `${name}: ${value}`}>
                  <Cell fill={BLUE} />
                  <Cell fill={PINK} />
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base">{t('ageDistribution')}</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <BarChart data={ageStats}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis />
                <Tooltip formatter={(val: any) => [val, t('count')]} />
                <Bar dataKey="value" fill="hsl(210, 80%, 52%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Row 2: Case Types + Top Medications */}
      <div className="grid md:grid-cols-2 gap-6">
        <Card>
          <CardHeader><CardTitle className="text-base">{t('byCaseType')}</CardTitle></CardHeader>
          <CardContent>
            {caseTypeStats.length === 0 ? <p className="text-muted-foreground text-sm text-center py-8">{t('noData')}</p> : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={caseTypeStats} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="name" width={140} fontSize={11} />
                  <Tooltip />
                  <Bar dataKey="value" fill="hsl(0, 72%, 51%)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle className="text-base flex items-center gap-2"><Pill className="w-4 h-4" />{t('topMedications')}</CardTitle></CardHeader>
          <CardContent>
            {topMeds.length === 0 ? <p className="text-muted-foreground text-sm text-center py-8">{t('noData')}</p> : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={topMeds} layout="vertical">
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="name" width={160} fontSize={10} />
                  <Tooltip />
                  <Bar dataKey="value" fill="hsl(168, 60%, 38%)" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Nationality */}
      <Card>
        <CardHeader><CardTitle className="text-base">{t('byNationality')}</CardTitle></CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={250}>
            <BarChart data={nationalityStats}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" fontSize={11} />
              <YAxis />
              <Tooltip />
              <Bar dataKey="value" fill="hsl(45, 90%, 55%)" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Org Stats (admin) */}
      {userRole === 'admin' && orgStats.length > 0 && (
        <Card>
          <CardHeader><CardTitle className="text-base">{t('orgStats')}</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={orgStats}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" fontSize={11} />
                <YAxis />
                <Tooltip />
                <Bar dataKey="male" name={t('male')} fill={BLUE} stackId="a" />
                <Bar dataKey="female" name={t('female')} fill={PINK} stackId="a" radius={[4, 4, 0, 0]} />
                <Legend />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}

      {/* Recent Patients */}
      <Card>
        <CardHeader><CardTitle className="text-base">{t('recentPatients')}</CardTitle></CardHeader>
        <CardContent>
          {recentPatients.length === 0 ? (
            <p className="text-muted-foreground text-sm">{t('noData')}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b">
                    <th className="text-start p-2 font-medium text-muted-foreground">{t('patientName')}</th>
                    <th className="text-start p-2 font-medium text-muted-foreground">{t('passportNumber')}</th>
                    <th className="text-start p-2 font-medium text-muted-foreground">{t('nationality')}</th>
                    <th className="text-start p-2 font-medium text-muted-foreground">{t('gender')}</th>
                    <th className="text-start p-2 font-medium text-muted-foreground">{t('age')}</th>
                    <th className="text-start p-2 font-medium text-muted-foreground">{t('status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {recentPatients.map((p: any) => (
                    <tr key={p.id} className="border-b last:border-0 hover:bg-muted/50">
                      <td className="p-2">{p.full_name}</td>
                      <td className="p-2 font-mono text-xs">{p.passport_number}</td>
                      <td className="p-2">{p.nationality}</td>
                      <td className="p-2">{t(p.gender)}</td>
                      <td className="p-2">{p.age}</td>
                      <td className="p-2">
                        {p.case_completed ? (
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-600"><CheckCircle className="w-3 h-3" />{t('completedCase')}</span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-600">{t('activeCase')}</span>
                        )}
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
