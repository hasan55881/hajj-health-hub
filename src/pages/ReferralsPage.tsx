import React, { useEffect, useState } from 'react';
import { useLanguage } from '@/contexts/LanguageContext';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Search, ArrowRightLeft, Building2, Clock, CheckCircle, XCircle, AlertTriangle, Send, Inbox } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useNavigate } from 'react-router-dom';

const ReferralsPage = () => {
  const { t, lang } = useLanguage();
  const { user, organizationId, userRole } = useAuth();
  const { toast } = useToast();
  const navigate = useNavigate();
  const [referrals, setReferrals] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [respondDialog, setRespondDialog] = useState<any>(null);
  const [responseNotes, setResponseNotes] = useState('');

  useEffect(() => { fetchReferrals(); }, []);

  useEffect(() => {
    const channel = supabase
      .channel('referrals-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'referrals' }, () => fetchReferrals())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchReferrals = async () => {
    let query = supabase.from('referrals').select('*, patients!referrals_patient_id_fkey(full_name, passport_number, nusk_number), from_org:organizations!referrals_from_organization_id_fkey(name_ar, name_en), to_org:organizations!referrals_to_organization_id_fkey(name_ar, name_en)').order('created_at', { ascending: false });
    const { data } = await query;
    setReferrals(data || []);
  };

  const respondToReferral = async (status: 'accepted' | 'rejected') => {
    if (!respondDialog || !user) return;
    const { error } = await supabase.from('referrals').update({
      status,
      response_notes: responseNotes || null,
      responded_by: user.id,
      responded_at: new Date().toISOString(),
    } as any).eq('id', respondDialog.id);

    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }

    // Send notification to the referring org
    await supabase.from('notifications').insert({
      title_ar: status === 'accepted' ? 'تم قبول التحويل' : 'تم رفض التحويل',
      title_en: status === 'accepted' ? 'Referral Accepted' : 'Referral Rejected',
      message_ar: `تم ${status === 'accepted' ? 'قبول' : 'رفض'} تحويل المريض ${respondDialog.patients?.full_name || ''}`,
      message_en: `Patient ${respondDialog.patients?.full_name || ''} referral has been ${status}`,
      type: 'referral' as any,
      recipient_organization_id: respondDialog.from_organization_id,
      sender_organization_id: respondDialog.to_organization_id,
      patient_id: respondDialog.patient_id,
    });

    toast({ title: lang === 'ar' ? (status === 'accepted' ? 'تم قبول التحويل' : 'تم رفض التحويل') : (status === 'accepted' ? 'Referral accepted' : 'Referral rejected') });
    setRespondDialog(null);
    setResponseNotes('');
    fetchReferrals();
  };

  const orgName = (org: any) => org ? (lang === 'ar' ? org.name_ar : org.name_en) : '-';
  const fmtDate = (d: string) => new Date(d).toLocaleString(lang === 'ar' ? 'ar-SA' : 'en-US', { dateStyle: 'medium', timeStyle: 'short' });

  const priorityColors: Record<string, string> = {
    routine: 'bg-muted text-muted-foreground',
    urgent: 'bg-amber-500/10 text-amber-600',
    emergency: 'bg-destructive/10 text-destructive',
  };
  const statusConfig: Record<string, { color: string; icon: any }> = {
    pending: { color: 'bg-amber-500/10 text-amber-600', icon: Clock },
    accepted: { color: 'bg-emerald-500/10 text-emerald-600', icon: CheckCircle },
    rejected: { color: 'bg-destructive/10 text-destructive', icon: XCircle },
  };

  const sent = referrals.filter(r => r.from_organization_id === organizationId);
  const received = referrals.filter(r => r.to_organization_id === organizationId);
  const allReferrals = userRole === 'admin' ? referrals : referrals;

  const filterList = (list: any[]) => list.filter(r =>
    (r.patients?.full_name || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (r.patients?.passport_number || '').includes(searchTerm) ||
    (r.reason_ar || '').includes(searchTerm)
  );

  const ReferralCard = ({ r, showActions = false }: { r: any; showActions?: boolean }) => {
    const st = statusConfig[r.status] || statusConfig.pending;
    const StIcon = st.icon;
    return (
      <Card key={r.id} className={r.status === 'pending' ? 'border-amber-300/50' : ''}>
        <CardContent className="pt-4 space-y-3">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <button onClick={() => navigate(`/patients/${r.patient_id}`)} className="font-semibold text-primary hover:underline text-start">
                {r.patients?.full_name || '-'}
              </button>
              <p className="text-xs text-muted-foreground font-mono">
                {t('passportNumber')}: {r.patients?.passport_number} | {t('nuskNumber')}: {r.patients?.nusk_number}
              </p>
            </div>
            <div className="flex gap-1">
              <Badge className={priorityColors[r.priority]}>{t(r.priority as any)}</Badge>
              <Badge className={st.color}><StIcon className="w-3 h-3 me-1" />{t(r.status === 'accepted' ? 'referralAccepted' : r.status === 'rejected' ? 'referralRejected' : 'pending' as any)}</Badge>
            </div>
          </div>

          <div className="flex items-center gap-2 text-sm">
            <Building2 className="w-4 h-4 text-muted-foreground" />
            <span>{orgName(r.from_org)}</span>
            <ArrowRightLeft className="w-4 h-4 text-muted-foreground" />
            <span className="font-medium">{orgName(r.to_org)}</span>
          </div>

          <p className="text-sm"><span className="text-muted-foreground">{t('referralReason')}:</span> {lang === 'ar' ? r.reason_ar : (r.reason_en || r.reason_ar)}</p>
          {r.notes && <p className="text-sm text-muted-foreground">{r.notes}</p>}
          {r.response_notes && <p className="text-sm"><span className="text-muted-foreground">{t('responseNotes')}:</span> {r.response_notes}</p>}

          <div className="flex items-center justify-between">
            <span className="text-xs text-muted-foreground flex items-center gap-1"><Clock className="w-3 h-3" />{fmtDate(r.created_at)}</span>
            {showActions && r.status === 'pending' && r.to_organization_id === organizationId && (
              <Button size="sm" variant="outline" onClick={() => setRespondDialog(r)}>
                {lang === 'ar' ? 'الرد على التحويل' : 'Respond'}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold">{t('referrals')}</h1>
          <p className="text-muted-foreground">{t('referralSubtitle')}</p>
        </div>
        <div className="relative">
          <Search className="w-4 h-4 absolute top-3 start-3 text-muted-foreground" />
          <Input placeholder={t('search')} value={searchTerm} onChange={e => setSearchTerm(e.target.value)} className="ps-9 w-64" />
        </div>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {[
          { count: referrals.length, label: t('total'), color: 'text-foreground' },
          { count: referrals.filter(r => r.status === 'pending').length, label: t('pending'), color: 'text-amber-600' },
          { count: referrals.filter(r => r.status === 'accepted').length, label: t('referralAccepted'), color: 'text-emerald-600' },
          { count: referrals.filter(r => r.status === 'rejected').length, label: t('referralRejected'), color: 'text-destructive' },
        ].map((s, i) => (
          <Card key={i}>
            <CardContent className="p-3 text-center">
              <p className={`text-2xl font-bold ${s.color}`}>{s.count}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs defaultValue="received">
        <TabsList>
          <TabsTrigger value="received" className="gap-1"><Inbox className="w-4 h-4" />{t('receivedReferrals')} ({received.length})</TabsTrigger>
          <TabsTrigger value="sent" className="gap-1"><Send className="w-4 h-4" />{t('sentReferrals')} ({sent.length})</TabsTrigger>
          {userRole === 'admin' && <TabsTrigger value="all">{t('all')} ({referrals.length})</TabsTrigger>}
        </TabsList>

        <TabsContent value="received" className="space-y-3">
          {filterList(received).length === 0 ? <p className="text-center py-12 text-muted-foreground">{t('noData')}</p> :
            filterList(received).map(r => <ReferralCard key={r.id} r={r} showActions />)}
        </TabsContent>

        <TabsContent value="sent" className="space-y-3">
          {filterList(sent).length === 0 ? <p className="text-center py-12 text-muted-foreground">{t('noData')}</p> :
            filterList(sent).map(r => <ReferralCard key={r.id} r={r} />)}
        </TabsContent>

        {userRole === 'admin' && (
          <TabsContent value="all" className="space-y-3">
            {filterList(allReferrals).length === 0 ? <p className="text-center py-12 text-muted-foreground">{t('noData')}</p> :
              filterList(allReferrals).map(r => <ReferralCard key={r.id} r={r} showActions />)}
          </TabsContent>
        )}
      </Tabs>

      {/* Respond Dialog */}
      <Dialog open={!!respondDialog} onOpenChange={v => { if (!v) { setRespondDialog(null); setResponseNotes(''); } }}>
        <DialogContent>
          <DialogHeader><DialogTitle>{lang === 'ar' ? 'الرد على التحويل' : 'Respond to Referral'}</DialogTitle></DialogHeader>
          {respondDialog && (
            <div className="space-y-4">
              <div className="text-sm space-y-1">
                <p><strong>{t('patientName')}:</strong> {respondDialog.patients?.full_name}</p>
                <p><strong>{lang === 'ar' ? 'من' : 'From'}:</strong> {orgName(respondDialog.from_org)}</p>
                <p><strong>{t('referralReason')}:</strong> {lang === 'ar' ? respondDialog.reason_ar : (respondDialog.reason_en || respondDialog.reason_ar)}</p>
              </div>
              <div className="space-y-2">
                <Label>{t('responseNotes')}</Label>
                <Textarea value={responseNotes} onChange={e => setResponseNotes(e.target.value)} placeholder={lang === 'ar' ? 'ملاحظات الرد...' : 'Response notes...'} />
              </div>
              <div className="flex gap-2 justify-end">
                <Button variant="destructive" onClick={() => respondToReferral('rejected')} className="gap-1">
                  <XCircle className="w-4 h-4" />{lang === 'ar' ? 'رفض' : 'Reject'}
                </Button>
                <Button onClick={() => respondToReferral('accepted')} className="gap-1">
                  <CheckCircle className="w-4 h-4" />{lang === 'ar' ? 'قبول' : 'Accept'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ReferralsPage;
