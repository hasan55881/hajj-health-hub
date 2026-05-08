import React, { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useLanguage } from '@/contexts/LanguageContext';
import { CallPeer } from '@/lib/webrtc';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Mic, MicOff, Video, VideoOff, PhoneOff, Loader2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const VideoCallPage = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const [params] = useSearchParams();
  const role = params.get('role') === 'caller' ? 'caller' : 'callee';
  const navigate = useNavigate();
  const { user } = useAuth();
  const { lang } = useLanguage();
  const { toast } = useToast();

  const localRef = useRef<HTMLVideoElement>(null);
  const remoteRef = useRef<HTMLVideoElement>(null);
  const peerRef = useRef<CallPeer | null>(null);
  const [connState, setConnState] = useState<RTCPeerConnectionState>('new');
  const [audioOn, setAudioOn] = useState(true);
  const [videoOn, setVideoOn] = useState(true);
  const [callMeta, setCallMeta] = useState<any>(null);
  const [starting, setStarting] = useState(true);

  const T = (ar: string, en: string) => (lang === 'ar' ? ar : en);

  useEffect(() => {
    if (!roomId || !user) return;
    let cancelled = false;

    (async () => {
      // Load call metadata for display
      const { data: call } = await supabase
        .from('video_calls')
        .select('*, patients:patient_id(full_name, passport_number)')
        .eq('room_id', roomId)
        .maybeSingle();
      if (call) setCallMeta(call);

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      } catch (err: any) {
        toast({
          title: T('تعذر الوصول للكاميرا', 'Camera access failed'),
          description: err.message,
          variant: 'destructive',
        });
        navigate(-1);
        return;
      }

      if (cancelled) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }

      if (localRef.current) {
        localRef.current.srcObject = stream;
      }

      const peer = new CallPeer(roomId, user.id, role === 'caller', {
        onRemoteStream: (s) => {
          if (remoteRef.current) remoteRef.current.srcObject = s;
        },
        onConnectionState: (s) => {
          setConnState(s);
          if (s === 'connected' && role === 'callee') {
            supabase.from('video_calls')
              .update({ status: 'active', answered_at: new Date().toISOString() })
              .eq('room_id', roomId);
          }
        },
      });
      peerRef.current = peer;
      await peer.start(stream);
      setStarting(false);
    })();

    return () => {
      cancelled = true;
      peerRef.current?.cleanup();
    };
  }, [roomId, user?.id]);

  const hangup = async () => {
    peerRef.current?.hangup();
    if (roomId) {
      await supabase.from('video_calls')
        .update({ status: 'ended', ended_at: new Date().toISOString() })
        .eq('room_id', roomId);
    }
    navigate(-1);
  };

  const toggleMic = () => {
    const next = !audioOn;
    peerRef.current?.toggleAudio(next);
    setAudioOn(next);
  };
  const toggleCam = () => {
    const next = !videoOn;
    peerRef.current?.toggleVideo(next);
    setVideoOn(next);
  };

  const stateLabel: Record<string, string> = {
    new: T('جاري التحضير...', 'Preparing...'),
    connecting: T('جاري الاتصال...', 'Connecting...'),
    connected: T('متصل', 'Connected'),
    disconnected: T('انقطع الاتصال', 'Disconnected'),
    failed: T('فشل الاتصال', 'Call failed'),
    closed: T('انتهت المكالمة', 'Call ended'),
  };

  return (
    <div className="fixed inset-0 bg-black/95 z-50 flex flex-col">
      <div className="p-4 flex items-center justify-between text-white">
        <div>
          <h2 className="font-bold text-lg">
            {T('اتصال مرئي طبي', 'Medical Video Consultation')}
          </h2>
          {callMeta?.patients && (
            <p className="text-sm text-white/70">
              {T('المريض', 'Patient')}: {callMeta.patients.full_name} · {callMeta.patients.passport_number}
            </p>
          )}
        </div>
        <div className="flex items-center gap-2 text-sm">
          {starting && <Loader2 className="w-4 h-4 animate-spin" />}
          <span className={connState === 'connected' ? 'text-green-400' : 'text-yellow-400'}>
            {stateLabel[connState] ?? connState}
          </span>
        </div>
      </div>

      <div className="flex-1 relative">
        <video
          ref={remoteRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover bg-black"
        />
        <div className="absolute bottom-4 end-4 w-40 md:w-56 aspect-video rounded-lg overflow-hidden border-2 border-white/20 shadow-lg">
          <video
            ref={localRef}
            autoPlay
            playsInline
            muted
            className="w-full h-full object-cover bg-zinc-900"
          />
        </div>
        {connState !== 'connected' && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <Card className="bg-black/60 border-white/10 text-white px-6 py-4 backdrop-blur">
              <p className="text-center">
                {role === 'caller'
                  ? T('في انتظار رد الطبيب...', 'Waiting for doctor to answer...')
                  : T('جاري الاتصال بالممرض...', 'Connecting to nurse...')}
              </p>
            </Card>
          </div>
        )}
      </div>

      <div className="p-6 flex items-center justify-center gap-4">
        <Button
          size="lg"
          variant={audioOn ? 'secondary' : 'destructive'}
          onClick={toggleMic}
          className="rounded-full w-14 h-14"
          aria-label="mic"
        >
          {audioOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
        </Button>
        <Button
          size="lg"
          variant={videoOn ? 'secondary' : 'destructive'}
          onClick={toggleCam}
          className="rounded-full w-14 h-14"
          aria-label="camera"
        >
          {videoOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
        </Button>
        <Button
          size="lg"
          variant="destructive"
          onClick={hangup}
          className="rounded-full w-16 h-16"
          aria-label="hangup"
        >
          <PhoneOff className="w-6 h-6" />
        </Button>
      </div>
    </div>
  );
};

export default VideoCallPage;
