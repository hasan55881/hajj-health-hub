import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPin, Building2, Users } from 'lucide-react';

// Fix leaflet default marker icons
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

interface OrgWithStats {
  id: string;
  name_ar: string;
  name_en: string;
  type: string;
  latitude: number | null;
  longitude: number | null;
  location_ar: string | null;
  location_en: string | null;
  patientCount: number;
}

const MECCA_CENTER: [number, number] = [21.4225, 39.8262];

const typeColors: Record<string, string> = {
  hospital: '#ef4444',
  clinic: '#3b82f6',
  pharmacy: '#22c55e',
  laboratory: '#f59e0b',
  health_center: '#8b5cf6',
  medical_complex: '#ec4899',
};

const MapPage = () => {
  const { t, lang } = useLanguage();
  const { userRole } = useAuth();
  const [orgs, setOrgs] = useState<OrgWithStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const [{ data: organizations }, { data: patients }] = await Promise.all([
        supabase.from('organizations').select('*'),
        supabase.from('patients').select('organization_id'),
      ]);

      if (organizations) {
        const patientCounts: Record<string, number> = {};
        patients?.forEach(p => {
          patientCounts[p.organization_id] = (patientCounts[p.organization_id] || 0) + 1;
        });

        const orgsWithStats: OrgWithStats[] = organizations.map(org => ({
          id: org.id,
          name_ar: org.name_ar,
          name_en: org.name_en,
          type: org.type,
          latitude: (org as any).latitude,
          longitude: (org as any).longitude,
          location_ar: org.location_ar,
          location_en: org.location_en,
          patientCount: patientCounts[org.id] || 0,
        }));

        setOrgs(orgsWithStats);
      }
    } catch (err) {
      console.error('Map data error:', err);
    } finally {
      setLoading(false);
    }
  };

  const maxPatients = Math.max(...orgs.map(o => o.patientCount), 1);

  const getRadius = (count: number) => {
    const minR = 12, maxR = 40;
    return minR + (count / maxPatients) * (maxR - minR);
  };

  const orgsWithCoords = orgs.filter(o => o.latitude && o.longitude);
  const totalPatients = orgs.reduce((s, o) => s + o.patientCount, 0);
  const topOrg = orgs.reduce((top, o) => o.patientCount > (top?.patientCount || 0) ? o : top, orgs[0]);

  const typeLabels: Record<string, { ar: string; en: string }> = {
    hospital: { ar: 'مستشفى', en: 'Hospital' },
    clinic: { ar: 'عيادة', en: 'Clinic' },
    pharmacy: { ar: 'صيدلية', en: 'Pharmacy' },
    laboratory: { ar: 'مختبر', en: 'Laboratory' },
    health_center: { ar: 'مركز صحي', en: 'Health Center' },
    medical_complex: { ar: 'مجمع طبي', en: 'Medical Complex' },
  };

  if (loading) {
    return <div className="flex items-center justify-center h-96 text-muted-foreground">{t('loading')}</div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
          <MapPin className="w-6 h-6" />
          {lang === 'ar' ? 'خريطة المواقع الصحية' : 'Health Facilities Map'}
        </h1>
        <p className="text-muted-foreground">
          {lang === 'ar' ? 'عرض تفاعلي لمواقع المرافق الصحية وكثافة الحالات' : 'Interactive view of health facility locations and case density'}
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="stat-card text-center">
          <Building2 className="w-5 h-5 mx-auto mb-1 text-primary" />
          <p className="text-xl font-bold">{orgs.length}</p>
          <p className="text-[10px] text-muted-foreground">{t('organizations')}</p>
        </div>
        <div className="stat-card text-center">
          <MapPin className="w-5 h-5 mx-auto mb-1 text-info" />
          <p className="text-xl font-bold">{orgsWithCoords.length}</p>
          <p className="text-[10px] text-muted-foreground">{lang === 'ar' ? 'على الخريطة' : 'On Map'}</p>
        </div>
        <div className="stat-card text-center">
          <Users className="w-5 h-5 mx-auto mb-1 text-success" />
          <p className="text-xl font-bold">{totalPatients}</p>
          <p className="text-[10px] text-muted-foreground">{t('totalPatients')}</p>
        </div>
        <div className="stat-card text-center">
          <Building2 className="w-5 h-5 mx-auto mb-1 text-warning" />
          <p className="text-xl font-bold truncate text-sm">{topOrg ? (lang === 'ar' ? topOrg.name_ar : topOrg.name_en) : '-'}</p>
          <p className="text-[10px] text-muted-foreground">{lang === 'ar' ? 'أكثر استقبالاً' : 'Most Cases'}</p>
        </div>
      </div>

      {/* Map */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            {lang === 'ar' ? 'خريطة المرافق الصحية' : 'Health Facilities Map'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {orgsWithCoords.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <MapPin className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="font-medium">{lang === 'ar' ? 'لا توجد مواقع محددة' : 'No locations set'}</p>
              <p className="text-sm mt-1">{lang === 'ar' ? 'أضف إحداثيات الموقع من صفحة الجهات الصحية' : 'Add location coordinates from the Organizations page'}</p>
            </div>
          ) : (
            <div className="rounded-lg overflow-hidden border border-border" style={{ height: '500px' }}>
              <MapContainer center={MECCA_CENTER} zoom={13} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {orgsWithCoords.map(org => (
                  <React.Fragment key={org.id}>
                    <CircleMarker
                      center={[org.latitude!, org.longitude!]}
                      radius={getRadius(org.patientCount)}
                      pathOptions={{
                        fillColor: typeColors[org.type] || '#6b7280',
                        fillOpacity: 0.35,
                        color: typeColors[org.type] || '#6b7280',
                        weight: 2,
                      }}
                    />
                    <Marker position={[org.latitude!, org.longitude!]}>
                      <Popup>
                        <div className="text-sm min-w-[180px]">
                          <p className="font-bold text-base">{lang === 'ar' ? org.name_ar : org.name_en}</p>
                          <p className="text-muted-foreground">
                            {lang === 'ar' ? typeLabels[org.type]?.ar : typeLabels[org.type]?.en}
                          </p>
                          <div className="mt-2 pt-2 border-t">
                            <p><strong>{lang === 'ar' ? 'عدد الحالات:' : 'Cases:'}</strong> {org.patientCount}</p>
                            {org.location_ar && <p><strong>{lang === 'ar' ? 'العنوان:' : 'Address:'}</strong> {lang === 'ar' ? org.location_ar : org.location_en}</p>}
                          </div>
                        </div>
                      </Popup>
                    </Marker>
                  </React.Fragment>
                ))}
              </MapContainer>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Legend */}
      <Card>
        <CardHeader><CardTitle className="text-base">{lang === 'ar' ? 'دليل الألوان' : 'Legend'}</CardTitle></CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-4">
            {Object.entries(typeColors).map(([type, color]) => (
              <div key={type} className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: color }} />
                <span className="text-sm">{lang === 'ar' ? typeLabels[type]?.ar : typeLabels[type]?.en}</span>
              </div>
            ))}
          </div>
          <p className="text-xs text-muted-foreground mt-3">
            {lang === 'ar' ? 'حجم الدائرة يمثل عدد الحالات المستقبلة' : 'Circle size represents the number of received cases'}
          </p>
        </CardContent>
      </Card>

      {/* Org List */}
      <Card>
        <CardHeader><CardTitle className="text-base">{lang === 'ar' ? 'ترتيب المرافق حسب عدد الحالات' : 'Facilities Ranked by Cases'}</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-2">
            {orgs.sort((a, b) => b.patientCount - a.patientCount).map((org, i) => (
              <div key={org.id} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                <span className="text-lg font-bold text-muted-foreground w-8 text-center">{i + 1}</span>
                <div className="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: typeColors[org.type] || '#6b7280' }} />
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{lang === 'ar' ? org.name_ar : org.name_en}</p>
                  <p className="text-xs text-muted-foreground">{lang === 'ar' ? typeLabels[org.type]?.ar : typeLabels[org.type]?.en}</p>
                </div>
                <div className="text-end">
                  <p className="font-bold">{org.patientCount}</p>
                  <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'حالة' : 'cases'}</p>
                </div>
                {!org.latitude && (
                  <span className="text-xs text-amber-500">{lang === 'ar' ? 'بدون موقع' : 'No location'}</span>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MapPage;
