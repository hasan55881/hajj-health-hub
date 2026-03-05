import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Users, Building2, Activity, Stethoscope, TrendingUp, UserCheck } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['hsl(168, 60%, 38%)', 'hsl(45, 90%, 55%)', 'hsl(210, 80%, 52%)', 'hsl(0, 72%, 51%)', 'hsl(142, 70%, 40%)', 'hsl(280, 60%, 50%)'];

const DashboardPage = () => {
  const { userRole, organizationId } = useAuth();
  const { t, lang } = useLanguage();
  const [stats, setStats] = useState({
    totalPatients: 0, todayPatients: 0, maleCount: 0, femaleCount: 0,
    totalOrgs: 0, totalDoctors: 0,
  });
  const [orgStats, setOrgStats] = useState<any[]>([]);
  const [nationalityStats, setNationalityStats] = useState<any[]>([]);
  const [recentPatients, setRecentPatients] = useState<any[]>([]);

  useEffect(() => {
    fetchStats();
  }, [userRole, organizationId]);

  const fetchStats = async () => {
    try {
      const today = new Date().toISOString().split('T')[0];

      // Total patients
      let patientsQuery = supabase.from('patients').select('*');
      if (userRole !== 'admin' && organizationId) {
        patientsQuery = patientsQuery.eq('organization_id', organizationId);
      }
      const { data: patients } = await patientsQuery;

      const totalPatients = patients?.length || 0;
      const todayPatients = patients?.filter(p => p.created_at?.startsWith(today)).length || 0;
      const maleCount = patients?.filter(p => p.gender === 'male').length || 0;
      const femaleCount = patients?.filter(p => p.gender === 'female').length || 0;

      // Nationality stats
      const natMap: Record<string, number> = {};
      patients?.forEach(p => {
        natMap[p.nationality] = (natMap[p.nationality] || 0) + 1;
      });
      const nationalityData = Object.entries(natMap)
        .map(([name, value]) => ({ name, value }))
        .sort((a, b) => b.value - a.value)
        .slice(0, 8);

      // Org stats (admin only)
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
      if (userRole !== 'admin' && organizationId) {
        recentQuery = recentQuery.eq('organization_id', organizationId);
      }
      const { data: recent } = await recentQuery;

      setStats(prev => ({ ...prev, totalPatients, todayPatients, maleCount, femaleCount }));
      setOrgStats(orgData);
      setNationalityStats(nationalityData);
      setRecentPatients(recent || []);
    } catch (err) {
      console.error('Dashboard stats error:', err);
    }
  };

  const statCards = [
    { icon: Users, label: t('totalPatients'), value: stats.totalPatients, color: 'text-primary' },
    { icon: TrendingUp, label: t('todayCases'), value: stats.todayPatients, color: 'text-info' },
    { icon: UserCheck, label: t('malePatients'), value: stats.maleCount, color: 'text-success' },
    { icon: UserCheck, label: t('femalePatients'), value: stats.femaleCount, color: 'text-warning' },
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
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {statCards.map((card, i) => (
          <div key={i} className="stat-card">
            <card.icon className={`w-6 h-6 ${card.color} mb-2`} />
            <p className="text-2xl font-bold text-foreground">{card.value}</p>
            <p className="text-xs text-muted-foreground">{card.label}</p>
          </div>
        ))}
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        {/* Gender Pie Chart */}
        <Card>
          <CardHeader><CardTitle className="text-base">{t('byGender')}</CardTitle></CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={250}>
              <PieChart>
                <Pie
                  data={[
                    { name: t('male'), value: stats.maleCount },
                    { name: t('female'), value: stats.femaleCount },
                  ]}
                  cx="50%" cy="50%" outerRadius={80} dataKey="value" label={({ name, value }) => `${name}: ${value}`}
                >
                  <Cell fill={COLORS[0]} />
                  <Cell fill={COLORS[1]} />
                </Pie>
                <Tooltip />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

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
                <Bar dataKey="value" fill="hsl(168, 60%, 38%)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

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
                <Bar dataKey="male" name={t('male')} fill={COLORS[0]} stackId="a" radius={[0, 0, 0, 0]} />
                <Bar dataKey="female" name={t('female')} fill={COLORS[1]} stackId="a" radius={[4, 4, 0, 0]} />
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
