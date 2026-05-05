import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { ArrowRight, Clock, ListOrdered } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';
import { ROLE_STAGE, NEXT_STAGE, STAGE_LABEL, type QueueStage } from '@/lib/roles';

const QueuePage = () => {
  const { lang, isRTL } = useLanguage();
  const { userRole, organizationId } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [visits, setVisits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const myStage: QueueStage | undefined = userRole ? ROLE_STAGE[userRole] : undefined;

  const fetchQueue = async () => {
    if (!myStage || !organizationId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data } = await supabase
      .from('visits')
      .select('*, patients(full_name, passport_number, nusk_number, age, gender)')
      .eq('organization_id', organizationId)
      .eq('queue_stage', myStage as any)
      .order('queue_entered_at', { ascending: true });
    setVisits(data || []);
    setLoading(false);
  };

  useEffect(() => {
    fetchQueue();
    // realtime
    const channel = supabase
      .channel('queue-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'visits' }, () => fetchQueue())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line
  }, [myStage, organizationId]);

  const moveNext = async (visit: any) => {
    const next = NEXT_STAGE[myStage as QueueStage];
    const { error } = await supabase
      .from('visits')
      .update({ queue_stage: next as any, queue_entered_at: new Date().toISOString(), status: next === 'completed' ? 'completed' : 'active' })
      .eq('id', visit.id);
    if (error) return toast({ title: 'Error', description: error.message, variant: 'destructive' });
    toast({
      title: lang === 'ar' ? 'تم التحويل' : 'Moved',
      description: lang === 'ar' ? `إلى: ${STAGE_LABEL[next].ar}` : `To: ${STAGE_LABEL[next].en}`,
    });
    fetchQueue();
  };

  if (!myStage) {
    return (
      <div className="text-center text-muted-foreground p-8">
        {lang === 'ar' ? 'لا توجد محطة طابور مرتبطة بصلاحيتك' : 'No queue stage assigned to your role'}
      </div>
    );
  }

  const formatWait = (iso: string) => {
    const mins = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
    if (mins < 60) return `${mins} ${lang === 'ar' ? 'د' : 'min'}`;
    const h = Math.floor(mins / 60);
    return `${h}${lang === 'ar' ? 'س' : 'h'} ${mins % 60}${lang === 'ar' ? 'د' : 'm'}`;
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <ListOrdered className="w-6 h-6" />
          {lang === 'ar' ? 'طابور الانتظار' : 'Patient Queue'} — {STAGE_LABEL[myStage][lang]}
        </h1>
        <p className="text-muted-foreground">
          {lang === 'ar' ? `عدد المرضى في انتظارك: ${visits.length}` : `Patients waiting: ${visits.length}`}
        </p>
      </div>

      {loading ? (
        <div className="text-center text-muted-foreground p-8">{lang === 'ar' ? 'جاري التحميل...' : 'Loading...'}</div>
      ) : visits.length === 0 ? (
        <Card><CardContent className="p-8 text-center text-muted-foreground">
          {lang === 'ar' ? 'لا يوجد مرضى في طابور انتظارك' : 'No patients in your queue'}
        </CardContent></Card>
      ) : (
        <div className="grid gap-3">
          {visits.map((v, idx) => (
            <Card key={v.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4 flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-lg shrink-0">
                  {idx + 1}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold">{v.patients?.full_name}</span>
                    <Badge variant="secondary" className="text-xs">
                      {v.patients?.passport_number}
                    </Badge>
                    {v.patients?.nusk_number && (
                      <Badge variant="outline" className="text-xs">
                        {lang === 'ar' ? 'نسك' : 'Nusk'}: {v.patients.nusk_number}
                      </Badge>
                    )}
                  </div>
                  <div className="text-sm text-muted-foreground mt-1 flex items-center gap-3">
                    <span><Clock className="w-3 h-3 inline me-1" />{formatWait(v.queue_entered_at)}</span>
                    {v.chief_complaint_ar && <span className="truncate">{lang === 'ar' ? v.chief_complaint_ar : (v.chief_complaint_en || v.chief_complaint_ar)}</span>}
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button variant="outline" size="sm" onClick={() => navigate(`/patients/${v.patient_id}`)}>
                    {lang === 'ar' ? 'فتح الملف' : 'Open File'}
                  </Button>
                  <Button size="sm" onClick={() => moveNext(v)}>
                    {lang === 'ar' ? 'إنهاء وتحويل' : 'Complete & Forward'}
                    <ArrowRight className={`w-4 h-4 ${isRTL ? 'me-2 rotate-180' : 'ms-2'}`} />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};

export default QueuePage;
