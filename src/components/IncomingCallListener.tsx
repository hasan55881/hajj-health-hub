import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { useNavigate } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Phone, PhoneOff, Video } from 'lucide-react';

type IncomingCall = {
  id: string;
  room_id: string;
  patient_id: string;
  caller_id: string;
  reason: string | null;
  caller_name?: string;
  patient_name?: string;
};

const IncomingCallListener = () => {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const navigate = useNavigate();
  const [incoming, setIncoming] = useState<IncomingCall | null>(null);

  const T = (ar: string, en: string) => (lang === 'ar' ? ar : en);

  useEffect(() => {
    if (!user) return;

    const channel = supabase
      .channel(`incoming-calls:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'video_calls',
          filter: `callee_user_id=eq.${user.id}`,
        },
        async (payload) => {
          const call = payload.new as any;
          if (call.status !== 'ringing') return;

          // Fetch caller and patient names for display
          const [{ data: callerProfile }, { data: patient }] = await Promise.all([
            supabase.from('profiles').select('full_name').eq('user_id', call.caller_id).maybeSingle(),
            supabase.from('patients').select('full_name').eq('id', call.patient_id).maybeSingle(),
          ]);

          setIncoming({
            id: call.id,
            room_id: call.room_id,
            patient_id: call.patient_id,
            caller_id: call.caller_id,
            reason: call.reason,
            caller_name: callerProfile?.full_name,
            patient_name: patient?.full_name,
          });

          // Audible cue
          try {
            const audio = new Audio('data:audio/wav;base64,UklGRiQEAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAEAAA=');
            audio.play().catch(() => {});
          } catch {}
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  const accept = async () => {
    if (!incoming) return;
    await supabase.from('video_calls').update({ status: 'accepted' }).eq('id', incoming.id);
    const room = incoming.room_id;
    setIncoming(null);
    navigate(`/video-call/${room}?role=callee`);
  };

  const reject = async () => {
    if (!incoming) return;
    await supabase.from('video_calls')
      .update({ status: 'rejected', ended_at: new Date().toISOString() })
      .eq('id', incoming.id);
    setIncoming(null);
  };

  if (!incoming) return null;

  return (
    <Dialog open onOpenChange={(o) => { if (!o) reject(); }}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="mx-auto w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mb-2 animate-pulse">
            <Video className="w-8 h-8 text-primary" />
          </div>
          <DialogTitle className="text-center">
            {T('مكالمة مرئية واردة', 'Incoming Video Call')}
          </DialogTitle>
          <DialogDescription className="text-center space-y-1">
            <span className="block font-semibold text-foreground">
              {incoming.caller_name || T('ممرض', 'Nurse')}
            </span>
            {incoming.patient_name && (
              <span className="block">
                {T('بخصوص المريض', 'Regarding patient')}: <b>{incoming.patient_name}</b>
              </span>
            )}
            {incoming.reason && (
              <span className="block text-sm">{T('السبب', 'Reason')}: {incoming.reason}</span>
            )}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="flex-row justify-center gap-3 sm:justify-center">
          <Button variant="destructive" onClick={reject} size="lg" className="rounded-full">
            <PhoneOff className="w-5 h-5 me-2" /> {T('رفض', 'Decline')}
          </Button>
          <Button onClick={accept} size="lg" className="rounded-full bg-green-600 hover:bg-green-700">
            <Phone className="w-5 h-5 me-2" /> {T('قبول', 'Accept')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default IncomingCallListener;
