import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ActiveMatchState,
  BoardThemeId,
  ChatEmoteMessage,
  CustomRules,
  DiceSkinId,
  EngineType,
  GameModeId,
  PlayerColor,
  ProfileFrameId,
  PublicRoomSummary,
  UserProfile,
} from '../types/game';

export interface OnlineMember {
  playerId: string;
  name: string;
  avatarId: string;
  frameId: ProfileFrameId;
  diceSkin: DiceSkinId;
  ready: boolean;
  connected: boolean;
  isAI: boolean;
  color: PlayerColor;
}

export interface OnlineRoomState {
  roomCode: string;
  hostId: string;
  modeId: GameModeId;
  modeTitle: string;
  engine: EngineType;
  maxPlayers: number;
  isPrivate: boolean;
  boardTheme: BoardThemeId;
  rules: CustomRules;
  status: 'lobby' | 'playing';
  members: OnlineMember[];
  matchState: ActiveMatchState | null;
  voicePeerIds: string[];
}

export type RtcSignalMessage =
  | { type: 'rtc:peer-joined'; peerId: string; voicePeerIds: string[] }
  | { type: 'rtc:peer-left'; peerId: string; voicePeerIds: string[] }
  | { type: 'rtc:offer' | 'rtc:answer' | 'rtc:ice-candidate'; fromPeerId: string; payload: unknown }
  | { type: 'rtc:speaking'; peerId: string; speaking: boolean };

export function useMultiplayer(profile: UserProfile) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimerRef = useRef<number | null>(null);
  const rtcHandlerRef = useRef<((msg: RtcSignalMessage) => void) | null>(null);

  const [connectionState, setConnectionState] = useState<'connecting' | 'connected' | 'disconnected'>('connecting');
  const [room, setRoom] = useState<OnlineRoomState | null>(null);
  const [publicRooms, setPublicRooms] = useState<PublicRoomSummary[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatEmoteMessage[]>([]);
  const [lastError, setLastError] = useState<string | null>(null);

  const sendRaw = useCallback((payload: Record<string, unknown>) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
      return true;
    }
    return false;
  }, []);

  const refreshPublicRooms = useCallback(async () => {
    try {
      const res = await fetch('/api/rooms');
      if (res.ok) {
        const data = await res.json();
        setPublicRooms(Array.isArray(data.rooms) ? data.rooms : []);
      }
    } catch {
      // Ignore transient network errors
    }
  }, []);

  useEffect(() => {
    let active = true;

    const connect = () => {
      if (!active) return;
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws`;
      setConnectionState('connecting');
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        if (!active) return;
        setConnectionState('connected');
        setLastError(null);
      };

      ws.onmessage = (event) => {
        if (!active) return;
        try {
          const data = JSON.parse(event.data);
          if (data.type === 'room:state' && data.room) {
            setRoom(data.room);
            setLastError(null);
          } else if (data.type === 'chat:message' && data.message) {
            setChatMessages((prev) => [data.message, ...prev].slice(0, 40));
          } else if (data.type === 'error') {
            setLastError(String(data.message || 'Server error'));
          } else if (typeof data.type === 'string' && data.type.startsWith('rtc:')) {
            if (Array.isArray(data.voicePeerIds)) {
              setRoom((prev) => (prev ? { ...prev, voicePeerIds: data.voicePeerIds } : prev));
            }
            rtcHandlerRef.current?.(data as RtcSignalMessage);
          }
        } catch {
          // Ignore malformed message
        }
      };

      ws.onclose = () => {
        if (!active) return;
        setConnectionState('disconnected');
        reconnectTimerRef.current = window.setTimeout(connect, 2500);
      };

      ws.onerror = () => {
        // Handled by onclose
      };
    };

    connect();
    refreshPublicRooms();

    return () => {
      active = false;
      if (reconnectTimerRef.current) window.clearTimeout(reconnectTimerRef.current);
      wsRef.current?.close();
    };
  }, [refreshPublicRooms]);

  const createRoom = useCallback(
    (opts: {
      modeId: GameModeId;
      modeTitle: string;
      engine: EngineType;
      maxPlayers: number;
      isPrivate: boolean;
      rules: CustomRules;
    }) => {
      setLastError(null);
      setChatMessages([]);
      sendRaw({
        type: 'room:create',
        playerId: profile.id,
        name: profile.username,
        avatarId: profile.equippedAvatar,
        frameId: profile.equippedFrame,
        diceSkin: profile.equippedDice,
        boardTheme: profile.equippedBoard,
        ...opts,
      });
    },
    [profile, sendRaw]
  );

  const joinRoom = useCallback(
    (roomCode: string) => {
      setLastError(null);
      setChatMessages([]);
      sendRaw({
        type: 'room:join',
        roomCode: roomCode.trim().toUpperCase(),
        playerId: profile.id,
        name: profile.username,
        avatarId: profile.equippedAvatar,
        frameId: profile.equippedFrame,
        diceSkin: profile.equippedDice,
      });
    },
    [profile, sendRaw]
  );

  const quickMatch = useCallback(
    (opts: {
      modeId: GameModeId;
      modeTitle: string;
      engine: EngineType;
      maxPlayers: number;
      rules: CustomRules;
    }) => {
      setLastError(null);
      setChatMessages([]);
      sendRaw({
        type: 'room:quick_match',
        playerId: profile.id,
        name: profile.username,
        avatarId: profile.equippedAvatar,
        frameId: profile.equippedFrame,
        diceSkin: profile.equippedDice,
        boardTheme: profile.equippedBoard,
        ...opts,
      });
    },
    [profile, sendRaw]
  );

  const toggleReady = useCallback(() => sendRaw({ type: 'room:ready' }), [sendRaw]);

  const startRoomMatch = useCallback(
    (fillPracticeBots = false) => sendRaw({ type: 'room:start', fillPracticeBots }),
    [sendRaw]
  );

  const rollOnlineDice = useCallback(() => sendRaw({ type: 'game:roll' }), [sendRaw]);

  const moveOnlineToken = useCallback(
    (tokenId: number) => sendRaw({ type: 'game:move', tokenId }),
    [sendRaw]
  );

  const requestRematch = useCallback(() => sendRaw({ type: 'game:rematch' }), [sendRaw]);

  const sendChatMessage = useCallback(
    (kind: 'quick_chat' | 'emote' | 'sticker', content: string) => {
      sendRaw({ type: 'chat:send', kind, content });
    },
    [sendRaw]
  );

  const leaveRoom = useCallback(() => {
    sendRaw({ type: 'room:leave' });
    setRoom(null);
    setChatMessages([]);
  }, [sendRaw]);

  const setRtcSignalHandler = useCallback((fn: ((msg: RtcSignalMessage) => void) | null) => {
    rtcHandlerRef.current = fn;
  }, []);

  return {
    connectionState,
    room,
    publicRooms,
    chatMessages,
    lastError,
    clearError: () => setLastError(null),
    refreshPublicRooms,
    createRoom,
    joinRoom,
    quickMatch,
    toggleReady,
    startRoomMatch,
    rollOnlineDice,
    moveOnlineToken,
    requestRematch,
    sendChatMessage,
    leaveRoom,
    sendRaw,
    setRtcSignalHandler,
  };
}
