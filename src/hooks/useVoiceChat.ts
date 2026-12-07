import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import type { RtcSignalMessage } from './useMultiplayer';

export type VoiceStatus = 'idle' | 'requesting' | 'connected' | 'denied' | 'unsupported';

interface UseVoiceChatProps {
  localPlayerId: string;
  isOnlineRoom: boolean;
  sendSignal?: (payload: Record<string, unknown>) => boolean;
  setRtcSignalHandler?: (fn: ((msg: RtcSignalMessage) => void) | null) => void;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

export function useVoiceChat({
  localPlayerId,
  isOnlineRoom,
  sendSignal,
  setRtcSignalHandler,
}: UseVoiceChatProps) {
  const [status, setStatus] = useState<VoiceStatus>('idle');
  const [muted, setMuted] = useState(false);
  const [speakerEnabled, setSpeakerEnabled] = useState(true);
  const [teamOnly, setTeamOnly] = useState(false);
  const [localSpeaking, setLocalSpeaking] = useState(false);
  const [audioLevels, setAudioLevels] = useState<number[]>([0.1, 0.1, 0.1, 0.1, 0.1]);
  const [remoteSpeakingIds, setRemoteSpeakingIds] = useState<string[]>([]);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const localStreamRef = useRef<MediaStream | null>(null);
  const peersRef = useRef<Map<string, RTCPeerConnection>>(new Map());
  const remoteAudiosRef = useRef<Map<string, HTMLAudioElement>>(new Map());
  const analyserRef = useRef<AnalyserNode | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const rafRef = useRef<number | null>(null);
  const lastSpeakSentRef = useRef<boolean>(false);

  const cleanupPeer = useCallback((peerId: string) => {
    const pc = peersRef.current.get(peerId);
    if (pc) {
      pc.close();
      peersRef.current.delete(peerId);
    }
    const audioEl = remoteAudiosRef.current.get(peerId);
    if (audioEl) {
      audioEl.srcObject = null;
      remoteAudiosRef.current.delete(peerId);
    }
  }, []);

  const createPeerConnection = useCallback(
    (peerId: string) => {
      cleanupPeer(peerId);
      const pc = new RTCPeerConnection(RTC_CONFIG);

      if (localStreamRef.current) {
        for (const track of localStreamRef.current.getTracks()) {
          pc.addTrack(track, localStreamRef.current);
        }
      }

      pc.onicecandidate = (e) => {
        if (e.candidate && sendSignal) {
          sendSignal({
            type: 'rtc:ice-candidate',
            targetPeerId: peerId,
            payload: e.candidate,
          });
        }
      };

      pc.ontrack = (e) => {
        const [stream] = e.streams;
        if (!stream) return;
        const audio = new Audio();
        audio.srcObject = stream;
        audio.autoplay = true;
        audio.muted = !speakerEnabled;
        audio.play().catch(() => undefined);
        remoteAudiosRef.current.set(peerId, audio);
      };

      peersRef.current.set(peerId, pc);
      return pc;
    },
    [cleanupPeer, sendSignal, speakerEnabled]
  );

  // Sync speaker mute to active remote audio elements
  useEffect(() => {
    for (const audio of remoteAudiosRef.current.values()) {
      audio.muted = !speakerEnabled;
    }
  }, [speakerEnabled]);

  // Register WebRTC signaling listener
  useEffect(() => {
    if (!setRtcSignalHandler || !isOnlineRoom) return;
    setRtcSignalHandler(async (msg) => {
      if (msg.type === 'rtc:speaking') {
        setRemoteSpeakingIds((prev) =>
          msg.speaking
            ? Array.from(new Set([...prev, msg.peerId]))
            : prev.filter((id) => id !== msg.peerId)
        );
        return;
      }

      if (status !== 'connected') return;

      if (msg.type === 'rtc:peer-joined' && msg.peerId !== localPlayerId) {
        const pc = createPeerConnection(msg.peerId);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        sendSignal?.({
          type: 'rtc:offer',
          targetPeerId: msg.peerId,
          payload: offer,
        });
      } else if (msg.type === 'rtc:peer-left') {
        cleanupPeer(msg.peerId);
        setRemoteSpeakingIds((prev) => prev.filter((id) => id !== msg.peerId));
      } else if (msg.type === 'rtc:offer') {
        const pc = createPeerConnection(msg.fromPeerId);
        await pc.setRemoteDescription(new RTCSessionDescription(msg.payload as RTCSessionDescriptionInit));
        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        sendSignal?.({
          type: 'rtc:answer',
          targetPeerId: msg.fromPeerId,
          payload: answer,
        });
      } else if (msg.type === 'rtc:answer') {
        const pc = peersRef.current.get(msg.fromPeerId);
        if (pc) {
          await pc.setRemoteDescription(new RTCSessionDescription(msg.payload as RTCSessionDescriptionInit));
        }
      } else if (msg.type === 'rtc:ice-candidate') {
        const pc = peersRef.current.get(msg.fromPeerId);
        if (pc && msg.payload) {
          await pc.addIceCandidate(new RTCIceCandidate(msg.payload as RTCIceCandidateInit)).catch(() => undefined);
        }
      }
    });

    return () => setRtcSignalHandler(null);
  }, [cleanupPeer, createPeerConnection, isOnlineRoom, localPlayerId, sendSignal, setRtcSignalHandler, status]);

  const leaveVoice = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach((t) => t.stop());
      localStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => undefined);
      audioCtxRef.current = null;
    }
    for (const peerId of Array.from(peersRef.current.keys())) {
      cleanupPeer(peerId);
    }
    if (isOnlineRoom) {
      sendSignal?.({ type: 'rtc:leave' });
    }
    setStatus('idle');
    setLocalSpeaking(false);
    setAudioLevels([0.1, 0.1, 0.1, 0.1, 0.1]);
  }, [cleanupPeer, isOnlineRoom, sendSignal]);

  const joinVoice = useCallback(async () => {
    setErrorMessage(null);
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setStatus('unsupported');
      setErrorMessage('Microphone API is unavailable in this browser.');
      return;
    }

    setStatus('requesting');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      localStreamRef.current = stream;
      setStatus('connected');
      setMuted(false);
      soundEngine.play('voice_connect');

      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 64;
        source.connect(analyser);
        audioCtxRef.current = ctx;
        analyserRef.current = analyser;

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          if (!analyserRef.current) return;
          analyserRef.current.getByteFrequencyData(dataArray);
          const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
          const isMutedTrack = localStreamRef.current?.getAudioTracks()[0]?.enabled === false;
          const speaking = !isMutedTrack && avg > 18;
          setLocalSpeaking(speaking);

          if (isOnlineRoom && speaking !== lastSpeakSentRef.current) {
            lastSpeakSentRef.current = speaking;
            sendSignal?.({ type: 'rtc:speaking', speaking });
          }

          if (isMutedTrack) {
            setAudioLevels([0.08, 0.08, 0.08, 0.08, 0.08]);
          } else {
            const bars = [2, 5, 9, 13, 17].map((bin) =>
              Math.max(0.12, Math.min(1, (dataArray[bin] ?? 0) / 140))
            );
            setAudioLevels(bars);
          }

          rafRef.current = requestAnimationFrame(tick);
        };
        rafRef.current = requestAnimationFrame(tick);
      }

      if (isOnlineRoom) {
        sendSignal?.({ type: 'rtc:join' });
      }
    } catch (err) {
      setStatus('denied');
      setErrorMessage(
        err instanceof Error && err.name === 'NotAllowedError'
          ? 'Microphone permission was denied. Enable mic access in your browser settings.'
          : 'Unable to access microphone on this device.'
      );
    }
  }, [isOnlineRoom, sendSignal]);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      if (localStreamRef.current) {
        localStreamRef.current.getAudioTracks().forEach((t) => {
          t.enabled = !next;
        });
      }
      return next;
    });
  }, []);

  useEffect(() => {
    return () => {
      leaveVoice();
    };
  }, [leaveVoice]);

  return {
    status,
    muted,
    speakerEnabled,
    teamOnly,
    localSpeaking,
    audioLevels,
    remoteSpeakingIds,
    errorMessage,
    joinVoice,
    leaveVoice,
    toggleMute,
    toggleSpeaker: () => setSpeakerEnabled((v) => !v),
    toggleTeamOnly: () => setTeamOnly((v) => !v),
  };
}
