import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, CircleMarker } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MapPin, Building2, Users } from 'lucide-react';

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

const MECCA_CENTER: [number, number] = [21.3950, 39.9200];

const typeColors: Record<string, string> = {
  hospital: '#ef4444',
  clinic: '#3b82f6',
  pharmacy: '#22c55e',
  laboratory: '#f59e0b',
  health_center: '#8b5cf6',
  medical_complex: '#ec4899',
};

// Density thresholds (patient count)
const DENSITY = {
  high: 100,    // >= 100 -> red
  medium: 40,   // >= 40  -> yellow
  // < 40 -> green
};

const densityColor = (count: number) => {
  if (count >= DENSITY.high) return '#dc2626';   // red
  if (count >= DENSITY.medium) return '#eab308'; // yellow
  return '#16a34a';                              // green
};

const densityLabel = (count: number, lang: string) => {
  if (count >= DENSITY.high) return lang === 'ar' ? 'كثافة عالية' : 'High density';
  if (count >= DENSITY.medium) return lang === 'ar' ? 'كثافة متوسطة' : 'Medium density';
  return lang === 'ar' ? 'كثافة منخفضة' : 'Low density';
};

// Colored pin icon per facility type
const makePinIcon = (color: string) =>
  L.divIcon({
    className: 'custom-pin',
    html: `<div style="
      width:22px;height:22px;border-radius:50% 50% 50% 0;
      background:${color};transform:rotate(-45deg);
      border:2px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,.4);
    "><div style="
      width:8px;height:8px;background:#fff;border-radius:50%;
      position:absolute;top:5px;left:5px;
    "></div></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 22],
    popupAnchor: [0, -22],
  });

const MapPage = () => {
  const { t, lang } = useLanguage();
  const { userRole } = useAuth();
  const [orgs, setOrgs] = useState<OrgWithStats[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetchData(); }, []);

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
  // Circle radius scales with count (logarithmic feel for big ranges)
  const getRadius = (count: number) => {
    const minR = 14, maxR = 55;
    const ratio = Math.sqrt(count / maxPatients);
    return minR + ratio * (maxR - minR);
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
          {lang === 'ar' ? 'خريطة المواقع الصحية - المشاعر المقدسة' : 'Health Facilities Map - Holy Sites'}
        </h1>
        <p className="text-muted-foreground">
          {lang === 'ar' ? 'عرض تفاعلي لمواقع المرافق الصحية وكثافة الحالات' : 'Interactive view of facility locations and case density'}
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
          <p className="text-xs font-bold truncate">{topOrg ? (lang === 'ar' ? topOrg.name_ar : topOrg.name_en) : '-'}</p>
          <p className="text-[10px] text-muted-foreground">{lang === 'ar' ? 'أكثر استقبالاً' : 'Most Cases'}</p>
        </div>
      </div>

      {/* Map */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <MapPin className="w-4 h-4" />
            {lang === 'ar' ? 'الخريطة التفاعلية' : 'Interactive Map'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {orgsWithCoords.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <MapPin className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="font-medium">{lang === 'ar' ? 'لا توجد مواقع محددة' : 'No locations set'}</p>
            </div>
          ) : (
            <div className="rounded-lg overflow-hidden border border-border relative" style={{ height: '550px' }}>
              <MapContainer center={MECCA_CENTER} zoom={12} style={{ height: '100%', width: '100%' }} scrollWheelZoom>
                <TileLayer
                  attribution='&copy; OpenStreetMap'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                {orgsWithCoords.map(org => {
                  const dColor = densityColor(org.patientCount);
                  const tColor = typeColors[org.type] || '#6b7280';
                  return (
                    <React.Fragment key={org.id}>
                      <CircleMarker
                        center={[org.latitude!, org.longitude!]}
                        radius={getRadius(org.patientCount)}
                        pathOptions={{
                          fillColor: dColor,
                          fillOpacity: 0.45,
                          color: dColor,
                          weight: 2,
                        }}
                      />
                      <Marker position={[org.latitude!, org.longitude!]} icon={makePinIcon(tColor)}>
                        <Popup>
                          <div className="text-sm min-w-[200px]" dir={lang === 'ar' ? 'rtl' : 'ltr'}>
                            <p className="font-bold text-base">{lang === 'ar' ? org.name_ar : org.name_en}</p>
                            <p style={{ color: tColor }} className="font-medium">
                              {lang === 'ar' ? typeLabels[org.type]?.ar : typeLabels[org.type]?.en}
                            </p>
                            <div className="mt-2 pt-2 border-t space-y-1">
                              <p><strong>{lang === 'ar' ? 'عدد الحالات:' : 'Cases:'}</strong> {org.patientCount}</p>
                              <p>
                                <span className="inline-block w-3 h-3 rounded-full me-1" style={{ background: dColor, verticalAlign: 'middle' }} />
                                {densityLabel(org.patientCount, lang)}
                              </p>
                              {org.location_ar && (
                                <p><strong>{lang === 'ar' ? 'العنوان:' : 'Address:'}</strong> {lang === 'ar' ? org.location_ar : org.location_en}</p>
                              )}
                            </div>
                          </div>
                        </Popup>
                      </Marker>
                    </React.Fragment>
                  );
                })}
              </MapContainer>

              {/* Map Keys (overlay) */}
              <div className="absolute bottom-3 end-3 z-[1000] bg-background/95 backdrop-blur border border-border rounded-lg shadow-lg p-3 text-xs max-w-[220px]">
                <p className="font-bold mb-2">{lang === 'ar' ? 'مفاتيح الخريطة' : 'Map Keys'}</p>

                <p className="font-semibold text-[11px] mt-1 mb-1 text-muted-foreground">
                  {lang === 'ar' ? 'كثافة الحالات (الدائرة)' : 'Case Density (circle)'}
                </p>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full" style={{ background: '#dc2626', opacity: 0.6, border: '2px solid #dc2626' }} />
                    <span>{lang === 'ar' ? `عالية (≥ ${DENSITY.high})` : `High (≥ ${DENSITY.high})`}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full" style={{ background: '#eab308', opacity: 0.6, border: '2px solid #eab308' }} />
                    <span>{lang === 'ar' ? `متوسطة (${DENSITY.medium}-${DENSITY.high - 1})` : `Medium (${DENSITY.medium}-${DENSITY.high - 1})`}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="w-4 h-4 rounded-full" style={{ background: '#16a34a', opacity: 0.6, border: '2px solid #16a34a' }} />
                    <span>{lang === 'ar' ? `طبيعية (< ${DENSITY.medium})` : `Normal (< ${DENSITY.medium})`}</span>
                  </div>
                </div>

                <p className="font-semibold text-[11px] mt-3 mb-1 text-muted-foreground">
                  {lang === 'ar' ? 'نوع المرفق (الدبوس)' : 'Facility Type (pin)'}
                </p>
                <div className="space-y-1">
                  {Object.entries(typeColors).map(([type, color]) => (
                    <div key={type} className="flex items-center gap-2">
                      <span className="inline-block" style={{
                        width: 10, height: 10, borderRadius: '50% 50% 50% 0',
                        background: color, transform: 'rotate(-45deg)', border: '1px solid #fff',
                        boxShadow: '0 1px 2px rgba(0,0,0,.3)',
                      }} />
                      <span>{lang === 'ar' ? typeLabels[type]?.ar : typeLabels[type]?.en}</span>
                    </div>
                  ))}
                </div>

                <p className="text-[10px] text-muted-foreground mt-2 pt-2 border-t">
                  {lang === 'ar' ? 'حجم الدائرة يكبر مع زيادة عدد الحالات' : 'Circle grows with case count'}
                </p>
              </div>
            </div>
          )}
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
                <span className="text-[10px] px-2 py-1 rounded-full font-medium" style={{ background: densityColor(org.patientCount) + '22', color: densityColor(org.patientCount) }}>
                  {densityLabel(org.patientCount, lang)}
                </span>
                <div className="text-end">
                  <p className="font-bold">{org.patientCount}</p>
                  <p className="text-xs text-muted-foreground">{lang === 'ar' ? 'حالة' : 'cases'}</p>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default MapPage;
