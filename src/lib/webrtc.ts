// Lightweight WebRTC peer + Supabase Realtime signaling helper
// One side acts as caller (createOffer), the other as callee (answer).
// All signaling messages travel over a Supabase broadcast channel `call:<roomId>`.
import { supabase } from '@/integrations/supabase/client';
import type { RealtimeChannel } from '@supabase/supabase-js';

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
];

export type PeerEvents = {
  onRemoteStream?: (stream: MediaStream) => void;
  onConnectionState?: (s: RTCPeerConnectionState) => void;
};

export class CallPeer {
  pc: RTCPeerConnection;
  channel: RealtimeChannel;
  roomId: string;
  selfId: string;
  isCaller: boolean;
  localStream?: MediaStream;
  remoteStream: MediaStream;
  ready = false;
  pendingCandidates: RTCIceCandidateInit[] = [];

  constructor(roomId: string, selfId: string, isCaller: boolean, private events: PeerEvents = {}) {
    this.roomId = roomId;
    this.selfId = selfId;
    this.isCaller = isCaller;
    this.pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
    this.remoteStream = new MediaStream();

    this.pc.ontrack = (e) => {
      e.streams[0].getTracks().forEach((t) => this.remoteStream.addTrack(t));
      this.events.onRemoteStream?.(this.remoteStream);
    };

    this.pc.onicecandidate = (e) => {
      if (e.candidate) this.send('ice', { candidate: e.candidate.toJSON() });
    };

    this.pc.onconnectionstatechange = () => {
      this.events.onConnectionState?.(this.pc.connectionState);
    };

    this.channel = supabase.channel(`call:${roomId}`, { config: { broadcast: { self: false } } });

    this.channel.on('broadcast', { event: 'signal' }, (payload) => {
      const msg = payload.payload as any;
      if (msg.from === this.selfId) return;
      this.handleSignal(msg);
    });
  }

  private send(kind: string, data: any) {
    this.channel.send({
      type: 'broadcast',
      event: 'signal',
      payload: { from: this.selfId, kind, data },
    });
  }

  async start(stream: MediaStream) {
    this.localStream = stream;
    stream.getTracks().forEach((t) => this.pc.addTrack(t, stream));
    await new Promise<void>((resolve) => {
      this.channel.subscribe((status) => {
        if (status === 'SUBSCRIBED') resolve();
      });
    });
    this.ready = true;
    if (this.isCaller) {
      const offer = await this.pc.createOffer();
      await this.pc.setLocalDescription(offer);
      this.send('offer', { sdp: offer });
    } else {
      // Tell caller we joined so they re-offer if needed
      this.send('ready', {});
    }
  }

  private async handleSignal(msg: any) {
    try {
      if (msg.kind === 'ready' && this.isCaller) {
        const offer = await this.pc.createOffer();
        await this.pc.setLocalDescription(offer);
        this.send('offer', { sdp: offer });
      } else if (msg.kind === 'offer' && !this.isCaller) {
        await this.pc.setRemoteDescription(new RTCSessionDescription(msg.data.sdp));
        const answer = await this.pc.createAnswer();
        await this.pc.setLocalDescription(answer);
        this.send('answer', { sdp: answer });
        await this.flushCandidates();
      } else if (msg.kind === 'answer' && this.isCaller) {
        await this.pc.setRemoteDescription(new RTCSessionDescription(msg.data.sdp));
        await this.flushCandidates();
      } else if (msg.kind === 'ice') {
        const cand = msg.data.candidate;
        if (this.pc.remoteDescription) {
          await this.pc.addIceCandidate(new RTCIceCandidate(cand));
        } else {
          this.pendingCandidates.push(cand);
        }
      } else if (msg.kind === 'hangup') {
        this.events.onConnectionState?.('closed');
        this.cleanup();
      }
    } catch (err) {
      console.error('signal error', err);
    }
  }

  private async flushCandidates() {
    while (this.pendingCandidates.length) {
      const c = this.pendingCandidates.shift()!;
      try { await this.pc.addIceCandidate(new RTCIceCandidate(c)); } catch {}
    }
  }

  toggleAudio(on: boolean) {
    this.localStream?.getAudioTracks().forEach((t) => (t.enabled = on));
  }
  toggleVideo(on: boolean) {
    this.localStream?.getVideoTracks().forEach((t) => (t.enabled = on));
  }

  hangup() {
    try { this.send('hangup', {}); } catch {}
    this.cleanup();
  }

  cleanup() {
    try { this.localStream?.getTracks().forEach((t) => t.stop()); } catch {}
    try { this.pc.close(); } catch {}
    try { supabase.removeChannel(this.channel); } catch {}
  }
}
