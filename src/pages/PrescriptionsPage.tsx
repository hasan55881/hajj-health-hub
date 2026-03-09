import React, { useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Search, Pill, Building2 } from 'lucide-react';

const PrescriptionsPage = () => {
  const { t, lang } = useLanguage();
  const { userRole, organizationId } = useAuth();
  const [prescriptions, setPrescriptions] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => { fetchPrescriptions(); }, []);

  const fetchPrescriptions = async () => {
    let query = supabase.from('prescriptions')
      .select('*, patients(full_name, passport_number, nusk_number), doctors(name_ar, name_en), organizations:organization_id(name_ar, name_en)')
      .order('created_at', { ascending: false });
    if (userRole !== 'admin' && organizationId) {
      query = query.eq('organization_id', organizationId);
    }
    const { data } = await query;
    setPrescriptions(data || []);
  };

  const filtered = prescriptions.filter(p =>
    p.drug_name_ar?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.drug_name_en?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.patients?.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    p.patients?.passport_number?.includes(searchTerm)
  );

  const orgName = (org: any) => org ? (lang === 'ar' ? org.name_ar : org.name_en) : '';
  const fmtDate = (d: string) => new Date(d).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US', { dateStyle: 'medium' });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t('prescriptions')}</h1>
          <p className="text-muted-foreground">{t('total')}: {prescriptions.length}</p>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 absolute top-3 start-3 text-muted-foreground" />
          <Input placeholder={t('search')} value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="ps-9 w-64" />
        </div>
      </div>

      <Card>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-start p-3 font-medium">{t('patientName')}</th>
                  <th className="text-start p-3 font-medium">{t('drugName')}</th>
                  <th className="text-start p-3 font-medium">{t('dosage')}</th>
                  <th className="text-start p-3 font-medium">{t('frequency')}</th>
                  <th className="text-start p-3 font-medium">{t('route')}</th>
                  <th className="text-start p-3 font-medium">{t('duration')}</th>
                  <th className="text-start p-3 font-medium">{t('doctors')}</th>
                  {userRole === 'admin' && <th className="text-start p-3 font-medium">{t('organizations')}</th>}
                  <th className="text-start p-3 font-medium">{t('status')}</th>
                  <th className="text-start p-3 font-medium">{t('date')}</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => (
                  <tr key={p.id} className="border-b last:border-0 hover:bg-muted/30">
                    <td className="p-3 font-medium">{p.patients?.full_name}</td>
                    <td className="p-3">
                      <div className="flex items-center gap-2">
                        <Pill className="w-4 h-4 text-primary" />
                        {lang === 'ar' ? p.drug_name_ar : (p.drug_name_en || p.drug_name_ar)}
                      </div>
                    </td>
                    <td className="p-3 font-mono text-xs">{p.dosage}</td>
                    <td className="p-3">{t(p.frequency as any)}</td>
                    <td className="p-3">{t(p.route as any)}</td>
                    <td className="p-3">{p.duration || '-'}</td>
                    <td className="p-3 text-muted-foreground text-xs">
                      {p.doctors ? (lang === 'ar' ? p.doctors.name_ar : p.doctors.name_en) : '-'}
                    </td>
                    {userRole === 'admin' && (
                      <td className="p-3 text-muted-foreground text-xs">{orgName(p.organizations)}</td>
                    )}
                    <td className="p-3">
                      <Badge className={p.is_active ? 'bg-emerald-500/10 text-emerald-600' : 'bg-muted text-muted-foreground'}>
                        {p.is_active ? t('activePrescription') : t('inactivePrescription')}
                      </Badge>
                    </td>
                    <td className="p-3 text-xs text-muted-foreground">{fmtDate(p.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && <div className="text-center py-12 text-muted-foreground">{t('noData')}</div>}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default PrescriptionsPage;
