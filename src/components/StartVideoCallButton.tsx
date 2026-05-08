import React, { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Video, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

type Doctor = { id: string; user_id: string | null; name_ar: string; name_en: string; specialty_ar: string | null; specialty_en: string | null };

interface Props {
  patientId: string;
  organizationId: string;
}

const StartVideoCallButton: React.FC<Props> = ({ patientId, organizationId }) => {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [doctorId, setDoctorId] = useState<string>('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  const T = (ar: string, en: string) => (lang === 'ar' ? ar : en);

  useEffect(() => {
    if (!open) return;
    (async () => {
      // doctors with linked user accounts (only those can answer)
      const { data } = await supabase
        .from('doctors')
        .select('id, user_id, name_ar, name_en, specialty_ar, specialty_en')
        .eq('is_active', true)
        .not('user_id', 'is', null);
      setDoctors((data || []) as Doctor[]);
    })();
  }, [open]);

  const startCall = async () => {
    if (!doctorId || !user) return;
    const doc = doctors.find((d) => d.id === doctorId);
    if (!doc?.user_id) {
      toast({
        title: T('لا يمكن الاتصال', 'Cannot call'),
        description: T('هذا الطبيب لا يملك حساب مستخدم نشط', 'This doctor has no linked user account'),
        variant: 'destructive',
      });
      return;
    }
    setLoading(true);
    const roomId = (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const { error } = await supabase.from('video_calls').insert({
      room_id: roomId,
      patient_id: patientId,
      organization_id: organizationId,
      caller_id: user.id,
      callee_user_id: doc.user_id,
      callee_doctor_id: doc.id,
      reason: reason || null,
      status: 'ringing',
    });

    if (error) {
      setLoading(false);
      toast({ title: T('خطأ', 'Error'), description: error.message, variant: 'destructive' });
      return;
    }

    // Also send a notification record (best effort)
    try {
      await supabase.from('notifications').insert({
        type: 'general',
        title_ar: 'مكالمة مرئية واردة',
        title_en: 'Incoming video call',
        message_ar: `مكالمة من فريق التمريض بخصوص مريض${reason ? ' - ' + reason : ''}`,
        message_en: `Call from nursing team regarding a patient${reason ? ' - ' + reason : ''}`,
        recipient_user_id: doc.user_id,
        sender_organization_id: organizationId,
        patient_id: patientId,
      });
    } catch {}

    setLoading(false);
    setOpen(false);
    navigate(`/video-call/${roomId}?role=caller`);
  };

  return (
    <>
      <Button variant="default" onClick={() => setOpen(true)} className="bg-green-600 hover:bg-green-700">
        <Video className="w-4 h-4 me-2" />
        {T('اتصال مرئي بطبيب', 'Video call doctor')}
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{T('بدء اتصال مرئي بطبيب', 'Start video call with a doctor')}</DialogTitle>
            <DialogDescription>
              {T(
                'استخدم هذا الخيار عندما لا يستطيع المريض التنقل، فيذهب الممرض إليه ويتصل بالطبيب مباشرة.',
                'Use when the patient cannot move — the nurse goes to the bedside and calls the doctor directly.'
              )}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3">
            <div>
              <Label>{T('الطبيب', 'Doctor')}</Label>
              <Select value={doctorId} onValueChange={setDoctorId}>
                <SelectTrigger><SelectValue placeholder={T('اختر طبيباً متاحاً', 'Choose an available doctor')} /></SelectTrigger>
                <SelectContent>
                  {doctors.length === 0 && (
                    <div className="p-3 text-sm text-muted-foreground">
                      {T('لا يوجد أطباء متاحون للاتصال', 'No doctors available')}
                    </div>
                  )}
                  {doctors.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {lang === 'ar'
                        ? `${d.name_ar}${d.specialty_ar ? ' - ' + d.specialty_ar : ''}`
                        : `${d.name_en}${d.specialty_en ? ' - ' + d.specialty_en : ''}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>{T('سبب المكالمة (اختياري)', 'Reason (optional)')}</Label>
              <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={3}
                placeholder={T('مثال: المريض غير قادر على الحركة وحالته مستقرة لكنه يحتاج رأي طبيب', 'e.g. Patient is immobile, stable, needs doctor opinion')} />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)} disabled={loading}>
              {T('إلغاء', 'Cancel')}
            </Button>
            <Button onClick={startCall} disabled={!doctorId || loading} className="bg-green-600 hover:bg-green-700">
              {loading ? <Loader2 className="w-4 h-4 me-2 animate-spin" /> : <Video className="w-4 h-4 me-2" />}
              {T('بدء المكالمة', 'Start call')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default StartVideoCallButton;
