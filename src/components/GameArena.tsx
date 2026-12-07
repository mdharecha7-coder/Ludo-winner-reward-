import React, { useCallback, useEffect, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  Check,
  Copy,
  Flag,
  LogOut,
  MessageSquare,
  Mic,
  MicOff,
  PhoneOff,
  RotateCcw,
  Share2,
  ShieldAlert,
  Sparkles,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  MATCH_EMOTES,
  MATCH_STICKERS,
  PLAYER_COLOR_META,
  QUICK_CHAT_MESSAGES,
} from '../data/catalog';
import { chooseAIMove } from '../game/aiEngine';
import {
  applyLudo4DiceRoll,
  applyLudo4TokenMove,
  getPlayerScoreProgress,
  LUDO4_HOME_PROGRESS,
} from '../game/ludoEngine';
import {
  applyLudo6DiceRoll,
  applyLudo6TokenMove,
  LUDO6_HOME_PROGRESS,
} from '../game/ludo6Engine';
import { applySnakesDiceRoll } from '../game/snakesEngine';
import type { RtcSignalMessage } from '../hooks/useMultiplayer';
import { useVoiceChat } from '../hooks/useVoiceChat';
import type {
  ActiveMatchState,
  ChatEmoteMessage,
  UserProfile,
  UserSettings,
} from '../types/game';
import { Dice3D } from './Dice3D';
import { LudoBoard4P } from './LudoBoard4P';
import { LudoBoard6P } from './LudoBoard6P';
import { PlayerAvatar } from './PlayerAvatar';
import { SnakesLaddersBoard } from './SnakesLaddersBoard';

interface GameArenaProps {
  matchState: ActiveMatchState;
  profile: UserProfile;
  settings: UserSettings;
  onlineChatMessages?: ChatEmoteMessage[];
  onLocalStateChange: (next: ActiveMatchState) => void;
  onOnlineRoll?: () => void;
  onOnlineMove?: (tokenId: number) => void;
  onOnlineRematch?: () => void;
  onOnlineChat?: (kind: 'quick_chat' | 'emote' | 'sticker', content: string) => void;
  sendRtcSignal?: (payload: Record<string, unknown>) => boolean;
  setRtcSignalHandler?: (fn: ((msg: RtcSignalMessage) => void) | null) => void;
  onRematchLocal: () => void;
  onExitMatch: () => void;
  onMatchComplete: (result: {
    won: boolean;
    placement: number;
    captures: number;
    sixes: number;
    modeTitle: string;
    engine: ActiveMatchState['engine'];
    playerCount: number;
    opponents: string[];
  }) => void;
  onReportPlayer: (targetName: string, reason: string) => void;
  onToggleMuteAudio: () => void;
}

export const GameArena: React.FC<GameArenaProps> = ({
  matchState,
  profile,
  settings,
  onlineChatMessages = [],
  onLocalStateChange,
  onOnlineRoll,
  onOnlineMove,
  onOnlineRematch,
  onOnlineChat,
  sendRtcSignal,
  setRtcSignalHandler,
  onRematchLocal,
  onExitMatch,
  onMatchComplete,
  onReportPlayer,
  onToggleMuteAudio,
}) => {
  const [isDiceRolling, setIsDiceRolling] = useState(false);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [showChatDrawer, setShowChatDrawer] = useState(false);
  const [showReportModal, setShowReportModal] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState('Unsportsmanlike behavior');
  const [localReactions, setLocalReactions] = useState<ChatEmoteMessage[]>([]);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [activeReactionToast, setActiveReactionToast] = useState<ChatEmoteMessage | null>(null);

  const reportedWinRef = useRef<string | null>(null);
  const stateRef = useRef(matchState);
  stateRef.current = matchState;

  const voice = useVoiceChat({
    localPlayerId: profile.id,
    isOnlineRoom: matchState.isOnline,
    sendSignal: sendRtcSignal,
    setRtcSignalHandler,
  });

  const activePlayer = matchState.players[matchState.currentTurnIndex];
  const isPassAndPlay = matchState.modeId === 'pass_play';
  const isLocalHumanTurn = matchState.isOnline
    ? activePlayer?.id === profile.id
    : !activePlayer?.isAI;

  const canRollNow =
    matchState.turnPhase === 'WAITING_ROLL' && !isDiceRolling && isLocalHumanTurn;

  const canSelectTokenNow =
    matchState.turnPhase === 'SELECTING_TOKEN' && !isDiceRolling && isLocalHumanTurn;

  // Background match music
  useEffect(() => {
    soundEngine.setMusicTrack(matchState.turnPhase === 'FINISHED' ? 'victory' : 'match');
    return () => soundEngine.setMusicTrack('lobby');
  }, [matchState.turnPhase]);

  // Display latest incoming online chat/emote toast
  useEffect(() => {
    if (onlineChatMessages.length > 0) {
      const latest = onlineChatMessages[0];
      setActiveReactionToast(latest);
      soundEngine.play('notification');
      const t = window.setTimeout(() => setActiveReactionToast(null), 3200);
      return () => window.clearTimeout(t);
    }
  }, [onlineChatMessages]);

  // Confetti & rewards on match completion
  useEffect(() => {
    if (matchState.turnPhase !== 'FINISHED') return;
    if (reportedWinRef.current === matchState.matchId) return;
    reportedWinRef.current = matchState.matchId;

    const mySlot = matchState.players.find((p) => p.id === profile.id) ?? matchState.players[0];
    const myPlacement =
      mySlot?.finishedOrder ??
      (matchState.winnerIds.indexOf(mySlot?.id ?? '') >= 0
        ? matchState.winnerIds.indexOf(mySlot.id) + 1
        : matchState.players.length);

    const won =
      matchState.rules.teamMode && matchState.winningTeam
        ? mySlot?.team === matchState.winningTeam
        : myPlacement === 1;

    soundEngine.play(won ? 'win' : 'lose');

    if (won && !settings.reducedMotion) {
      confetti({
        particleCount: 95,
        spread: 78,
        origin: { y: 0.62 },
        colors: ['#3B82F6', '#F59E0B', '#10B981', '#EF4444', '#A855F7'],
      });
      window.setTimeout(() => {
        confetti({
          particleCount: 55,
          angle: 60,
          spread: 55,
          origin: { x: 0.1, y: 0.65 },
        });
        confetti({
          particleCount: 55,
          angle: 120,
          spread: 55,
          origin: { x: 0.9, y: 0.65 },
        });
      }, 350);
    }

    onMatchComplete({
      won,
      placement: myPlacement,
      captures: mySlot?.captures ?? 0,
      sixes: mySlot?.sixesRolled ?? 0,
      modeTitle: matchState.modeTitle,
      engine: matchState.engine,
      playerCount: matchState.players.length,
      opponents: matchState.players.filter((p) => p.id !== mySlot?.id).map((p) => p.name),
    });
  }, [matchState, onMatchComplete, profile.id, settings.reducedMotion]);

  // Execute a local dice roll (for solo AI, Pass & Play, Blitz, Chaos, Snakes)
  const executeLocalRoll = useCallback(() => {
    const cur = stateRef.current;
    if (cur.turnPhase !== 'WAITING_ROLL' || isDiceRolling) return;

    setIsDiceRolling(true);
    soundEngine.play('dice_roll');

    window.setTimeout(() => {
      const latest = stateRef.current;
      if (latest.turnPhase !== 'WAITING_ROLL') {
        setIsDiceRolling(false);
        return;
      }

      // Fair unbiased uniform 1..6 roll using Web Crypto when available
      let dice = Math.floor(Math.random() * 6) + 1;
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        const arr = new Uint32Array(1);
        crypto.getRandomValues(arr);
        dice = (arr[0] % 6) + 1;
      }

      setIsDiceRolling(false);
      soundEngine.play(dice === 6 ? 'six_roll' : 'dice_land');

      if (latest.engine === 'snakes') {
        const res = applySnakesDiceRoll(latest, dice);
        if (res.triggered === 'ladder') soundEngine.play('ladder');
        if (res.triggered === 'snake') soundEngine.play('snake');
        onLocalStateChange(res.nextState);
        return;
      }

      const next =
        latest.engine === 'ludo6'
          ? applyLudo6DiceRoll(latest, dice)
          : applyLudo4DiceRoll(latest, dice);

      onLocalStateChange(next);
    }, 460);
  }, [isDiceRolling, onLocalStateChange]);

  const executeLocalMove = useCallback(
    (tokenId: number) => {
      const cur = stateRef.current;
      if (cur.turnPhase !== 'SELECTING_TOKEN') return;

      const res =
        cur.engine === 'ludo6'
          ? applyLudo6TokenMove(cur, tokenId)
          : applyLudo4TokenMove(cur, tokenId);

      if (res.captured) {
        soundEngine.play('capture');
      } else if (res.reachedHome) {
        soundEngine.play('home_entry');
      } else {
        soundEngine.play('token_move');
      }
      onLocalStateChange(res.nextState);
    },
    [onLocalStateChange]
  );

  // Auto-move if single option enabled for local human
  useEffect(() => {
    if (
      settings.autoMoveSingleOption &&
      !matchState.isOnline &&
      canSelectTokenNow &&
      matchState.legalTokenIds.length === 1
    ) {
      const t = window.setTimeout(() => {
        executeLocalMove(matchState.legalTokenIds[0]);
      }, 360);
      return () => window.clearTimeout(t);
    }
  }, [canSelectTokenNow, executeLocalMove, matchState.isOnline, matchState.legalTokenIds, settings.autoMoveSingleOption]);

  // AI Turn Driver (for local matches)
  useEffect(() => {
    if (matchState.isOnline || matchState.turnPhase === 'FINISHED' || isDiceRolling) return;
    if (!activePlayer?.isAI) return;

    if (matchState.turnPhase === 'WAITING_ROLL') {
      const t = window.setTimeout(() => executeLocalRoll(), 680);
      return () => window.clearTimeout(t);
    }

    if (matchState.turnPhase === 'SELECTING_TOKEN') {
      const t = window.setTimeout(() => {
        const chosen = chooseAIMove(stateRef.current);
        if (chosen !== null) {
          executeLocalMove(chosen);
        }
      }, 650);
      return () => window.clearTimeout(t);
    }
  }, [
    activePlayer?.isAI,
    executeLocalMove,
    executeLocalRoll,
    isDiceRolling,
    matchState.currentTurnIndex,
    matchState.isOnline,
    matchState.turnPhase,
  ]);

  // Turn timer & Blitz match timer (local matches)
  useEffect(() => {
    if (matchState.isOnline || matchState.turnPhase === 'FINISHED') return;
    if (matchState.rules.turnTimerSeconds <= 0 && matchState.rules.matchTimeLimitSeconds <= 0) return;

    const interval = window.setInterval(() => {
      const cur = stateRef.current;
      if (cur.turnPhase === 'FINISHED') return;

      let nextTurnLeft = cur.rules.turnTimerSeconds > 0 ? Math.max(0, cur.turnTimeLeft - 1) : 0;
      let nextMatchLeft =
        cur.rules.matchTimeLimitSeconds > 0 ? Math.max(0, cur.matchTimeLeft - 1) : 0;

      if (cur.rules.turnTimerSeconds > 0 && nextTurnLeft <= 3 && nextTurnLeft > 0) {
        soundEngine.play('countdown');
      }

      // Blitz Match Clock Expired -> rank by total progress
      if (cur.rules.matchTimeLimitSeconds > 0 && nextMatchLeft === 0) {
        const ranked = [...cur.players].sort((a, b) => {
          const sa = cur.engine === 'snakes' ? a.snakePosition : getPlayerScoreProgress(a);
          const sb = cur.engine === 'snakes' ? b.snakePosition : getPlayerScoreProgress(b);
          return sb - sa;
        });
        const winnerIds = ranked.map((p) => p.id);
        onLocalStateChange({
          ...cur,
          matchTimeLeft: 0,
          turnPhase: 'FINISHED',
          winnerIds,
          players: cur.players.map((p) => ({
            ...p,
            finishedOrder: winnerIds.indexOf(p.id) + 1,
          })),
          events: [
            {
              id: `blitz_end_${Date.now()}`,
              timestamp: Date.now(),
              text: `Blitz clock ended! ${ranked[0].name} wins on board progress!`,
              color: ranked[0].color,
              kind: 'win',
            },
            ...cur.events.slice(0, 24),
          ],
        });
        return;
      }

      // Turn timer expired -> auto roll or auto move
      if (cur.rules.turnTimerSeconds > 0 && nextTurnLeft === 0) {
        if (cur.turnPhase === 'WAITING_ROLL') {
          executeLocalRoll();
          return;
        }
        if (cur.turnPhase === 'SELECTING_TOKEN' && cur.legalTokenIds.length > 0) {
          executeLocalMove(cur.legalTokenIds[0]);
          return;
        }
      }

      onLocalStateChange({
        ...cur,
        turnTimeLeft: nextTurnLeft,
        matchTimeLeft: nextMatchLeft,
      });
    }, 1000);

    return () => window.clearInterval(interval);
  }, [
    executeLocalMove,
    executeLocalRoll,
    matchState.isOnline,
    matchState.rules.matchTimeLimitSeconds,
    matchState.rules.turnTimerSeconds,
    matchState.turnPhase,
    onLocalStateChange,
  ]);

  const handleRollClick = () => {
    if (!canRollNow) return;
    if (matchState.isOnline) {
      setIsDiceRolling(true);
      soundEngine.play('dice_roll');
      onOnlineRoll?.();
      window.setTimeout(() => setIsDiceRolling(false), 450);
    } else {
      executeLocalRoll();
    }
  };

  const handleSelectToken = (tokenId: number) => {
    if (!canSelectTokenNow) return;
    if (matchState.isOnline) {
      soundEngine.play('token_move');
      onOnlineMove?.(tokenId);
    } else {
      executeLocalMove(tokenId);
    }
  };

  const handleSendReaction = (kind: 'quick_chat' | 'emote' | 'sticker', content: string) => {
    soundEngine.play('click');
    if (matchState.isOnline) {
      onOnlineChat?.(kind, content);
    } else {
      const msg: ChatEmoteMessage = {
        id: `loc_${Date.now()}`,
        senderId: profile.id,
        senderName: isPassAndPlay ? activePlayer.name : profile.username,
        senderColor: isPassAndPlay ? activePlayer.color : matchState.players[0]?.color,
        kind,
        content,
        timestamp: Date.now(),
      };
      setLocalReactions((prev) => [msg, ...prev].slice(0, 20));
      setActiveReactionToast(msg);
      window.setTimeout(() => setActiveReactionToast(null), 2800);
    }
    setShowChatDrawer(false);
  };

  const copyRoomCode = () => {
    if (!matchState.roomCode) return;
    navigator.clipboard?.writeText(matchState.roomCode).catch(() => undefined);
    setCopiedCode(true);
    soundEngine.play('click');
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  const shareMatchResult = () => {
    const winner = matchState.players.find((p) => p.id === matchState.winnerIds[0]);
    const text = `LUDOVERSE 2026 — ${matchState.modeTitle} finished! Winner: ${winner?.name ?? 'Champion'}. Roll. Play. Connect. Dominate.`;
    navigator.clipboard?.writeText(text).catch(() => undefined);
    setCopiedShare(true);
    soundEngine.play('click');
    window.setTimeout(() => setCopiedShare(false), 2400);
  };

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const allChatFeed = matchState.isOnline ? onlineChatMessages : localReactions;
  const homeGoal = matchState.engine === 'ludo6' ? LUDO6_HOME_PROGRESS : LUDO4_HOME_PROGRESS;

  return (
    <div className="min-h-screen flex flex-col bg-[#070D1F] dark:bg-[#070D1F] text-slate-100">
      {/* Compact Uncluttered Arena Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#070D1F]/92 backdrop-blur-md px-4 py-2.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setShowExitConfirm(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              Exit
            </button>
            <div className="min-w-0">
              <h1 className="font-display font-bold text-sm sm:text-base text-white truncate">
                {matchState.modeTitle}
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>{matchState.isOnline ? 'Live Online Server' : isPassAndPlay ? 'Local Pass & Play' : 'Local AI Arena'}</span>
                {matchState.roomCode && (
                  <>
                    <span aria-hidden="true">·</span>
                    <button
                      type="button"
                      onClick={copyRoomCode}
                      className="inline-flex items-center gap-1 font-mono-num text-blue-400 hover:text-blue-300 cursor-pointer"
                    >
                      Room {matchState.roomCode}
                      {copiedCode ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {matchState.rules.matchTimeLimitSeconds > 0 && (
              <div className="px-3 py-1 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono-num text-xs font-bold whitespace-nowrap">
                Clock {formatTime(matchState.matchTimeLeft)}
              </div>
            )}

            <button
              type="button"
              onClick={onToggleMuteAudio}
              aria-label={settings.muted ? 'Unmute audio' : 'Mute audio'}
              className="p-2 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 transition-colors cursor-pointer"
            >
              {settings.muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-blue-400" />}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setShowChatDrawer((v) => !v);
              }}
              aria-label="Toggle emotes and quick chat"
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
            >
              <MessageSquare className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden sm:inline">Emotes</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Arena Layout */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-6 py-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Column: Players & Voice Chat (Desktop) / Compact Strip (Mobile) */}
        <section className="lg:col-span-3 space-y-4 order-2 lg:order-1">
          {/* Active Players Roster */}
          <div className="rounded-2xl bg-[#101A36] border border-slate-800/90 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-sm text-white">Players</h2>
              <span className="text-xs text-slate-400 font-mono-num">
                Turn {matchState.turnCount + 1}
              </span>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-1 gap-2.5">
              {matchState.players.map((p, idx) => {
                const meta = PLAYER_COLOR_META[p.color];
                const isTurn = idx === matchState.currentTurnIndex && matchState.turnPhase !== 'FINISHED';
                const homeCount = p.tokens.filter((t) => t.progress === homeGoal).length;
                const isSpeaking =
                  (p.id === profile.id && voice.localSpeaking) ||
                  voice.remoteSpeakingIds.includes(p.id);

                return (
                  <div
                    key={p.id}
                    className={`relative rounded-xl p-2.5 border transition-colors ${
                      isTurn
                        ? 'bg-slate-800/90 border-blue-400/70'
                        : 'bg-[#0B132B]/70 border-slate-800/70'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <PlayerAvatar
                        avatarId={p.avatarId}
                        frameId={p.frameId}
                        name={p.name}
                        size="sm"
                        speaking={isSpeaking}
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="w-2.5 h-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: meta.hex }}
                          />
                          <span className="text-xs font-semibold text-white truncate">
                            {p.name}
                          </span>
                        </div>
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-400 mt-0.5 font-mono-num">
                          <span>{meta.name}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {matchState.engine === 'snakes'
                              ? `Sq ${p.snakePosition}`
                              : `${homeCount}/4 Home`}
                          </span>
                          {p.team && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-400">Team {p.team}</span>
                            </>
                          )}
                        </div>
                      </div>

                      {p.id !== profile.id && !p.isAI && (
                        <button
                          type="button"
                          onClick={() => setShowReportModal(p.name)}
                          title="Report player"
                          className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Explicit text turn state & timer bar */}
                    {isTurn && (
                      <div className="mt-2 space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-medium text-blue-300">
                          <span>Active Turn</span>
                          {matchState.rules.turnTimerSeconds > 0 && (
                            <span className="font-mono-num text-amber-300">
                              {matchState.turnTimeLeft}s
                            </span>
                          )}
                        </div>
                        {matchState.rules.turnTimerSeconds > 0 && (
                          <div className="h-1 rounded-full bg-slate-900 overflow-hidden">
                            <div
                              className="h-full bg-blue-400 transition-all duration-500"
                              style={{
                                width: `${Math.max(
                                  0,
                                  Math.min(100, (matchState.turnTimeLeft / matchState.rules.turnTimerSeconds) * 100)
                                )}%`,
                              }}
                            />
                          </div>
                        )}
                      </div>
                    )}

                    {!p.connected && (
                      <p className="mt-1 text-[11px] text-amber-400">Disconnected — waiting for reconnect</p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Real-Time WebRTC Voice Chat Panel */}
          <div className="rounded-2xl bg-[#101A36] border border-slate-800/90 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-sm text-white flex items-center gap-1.5">
                <Mic className="w-4 h-4 text-emerald-400" />
                Voice Chat
              </h2>
              <span className="text-xs text-slate-400">
                {voice.status === 'connected'
                  ? 'Connected'
                  : voice.status === 'requesting'
                    ? 'Requesting Mic'
                    : voice.status === 'denied'
                      ? 'Mic Denied'
                      : 'Off'}
              </span>
            </div>

            {voice.status !== 'connected' ? (
              <div className="space-y-2">
                <p className="text-xs text-slate-400 leading-relaxed">
                  {matchState.isOnline
                    ? 'Join real-time WebRTC room voice chat. Mic permission is only requested when you join.'
                    : 'Test microphone & speaking waveform locally, or join an Online Room for peer-to-peer WebRTC audio.'}
                </p>
                {voice.errorMessage && (
                  <p className="text-xs text-rose-400">{voice.errorMessage}</p>
                )}
                <button
                  type="button"
                  onClick={voice.joinVoice}
                  disabled={voice.status === 'requesting'}
                  className="w-full py-2 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  {voice.status === 'requesting' ? 'Requesting Permission…' : 'Join Voice Chat'}
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Live Speaking Waveform */}
                <div className="flex items-center justify-between rounded-xl bg-[#0B132B] px-3 py-2 border border-slate-800">
                  <span className="text-xs text-slate-300">
                    {voice.muted ? 'Mic Muted' : voice.localSpeaking ? 'Speaking' : 'Listening'}
                  </span>
                  <div className="flex items-end gap-1 h-5">
                    {voice.audioLevels.map((lvl, i) => (
                      <span
                        key={i}
                        className={`w-1 rounded-full transition-all duration-75 ${
                          voice.muted ? 'bg-slate-600' : 'bg-emerald-400'
                        }`}
                        style={{ height: `${Math.round(lvl * 100)}%` }}
                      />
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={voice.toggleMute}
                    className={`flex flex-col items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-medium border transition-colors cursor-pointer ${
                      voice.muted
                        ? 'bg-rose-500/20 border-rose-500/50 text-rose-300'
                        : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {voice.muted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                    {voice.muted ? 'Unmute' : 'Mute'}
                  </button>

                  <button
                    type="button"
                    onClick={voice.toggleSpeaker}
                    className={`flex flex-col items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-medium border transition-colors cursor-pointer ${
                      !voice.speakerEnabled
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-300'
                        : 'bg-slate-800/80 border-slate-700 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    {voice.speakerEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    {voice.speakerEnabled ? 'Speaker' : 'Deafened'}
                  </button>

                  <button
                    type="button"
                    onClick={voice.leaveVoice}
                    className="flex flex-col items-center justify-center gap-1 py-2 rounded-xl text-[11px] font-medium bg-rose-600/80 hover:bg-rose-600 text-white transition-colors cursor-pointer"
                  >
                    <PhoneOff className="w-4 h-4" />
                    Leave
                  </button>
                </div>

                {matchState.rules.teamMode && (
                  <button
                    type="button"
                    onClick={voice.toggleTeamOnly}
                    className="w-full py-1.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 flex items-center justify-between cursor-pointer"
                  >
                    <span className="flex items-center gap-1.5">
                      <Users className="w-3.5 h-3.5 text-blue-400" />
                      Channel Scope
                    </span>
                    <span className="font-semibold text-blue-300">
                      {voice.teamOnly ? 'Team Only' : 'All Players'}
                    </span>
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* Center Column: Primary Game Board */}
        <section className="lg:col-span-6 order-1 lg:order-2 relative flex flex-col items-center gap-3">
          {/* Active Chaos Event Banner */}
          {matchState.chaosEvent.type !== 'NONE' && matchState.chaosEvent.turnsRemaining > 0 && (
            <div className="w-full max-w-[560px] rounded-xl bg-violet-950/70 border border-violet-500/50 px-4 py-2.5 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">
                    Chaos Modifier: {matchState.chaosEvent.title}
                  </p>
                  <p className="text-[11px] text-violet-200 truncate">
                    {matchState.chaosEvent.description}
                  </p>
                </div>
              </div>
              <span className="text-xs font-mono-num text-amber-300 shrink-0">
                {matchState.chaosEvent.turnsRemaining} turns
              </span>
            </div>
          )}

          {/* Reaction Floating Toast */}
          {activeReactionToast && (
            <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-4 py-2 rounded-2xl bg-[#0B132B]/95 border border-blue-400/60 shadow-2xl flex items-center gap-2.5 pointer-events-none">
              <span className="text-xs font-semibold text-blue-300">
                {activeReactionToast.senderName}:
              </span>
              <span className="text-sm font-bold text-white">
                {activeReactionToast.content}
              </span>
            </div>
          )}

          {/* Render Genuine Engine Board */}
          {matchState.engine === 'ludo4' && (
            <LudoBoard4P
              state={matchState}
              canInteract={canSelectTokenNow}
              highContrast={settings.highContrastTokens}
              onSelectToken={handleSelectToken}
            />
          )}
          {matchState.engine === 'ludo6' && (
            <LudoBoard6P
              state={matchState}
              canInteract={canSelectTokenNow}
              highContrast={settings.highContrastTokens}
              onSelectToken={handleSelectToken}
            />
          )}
          {matchState.engine === 'snakes' && (
            <SnakesLaddersBoard
              state={matchState}
              highContrast={settings.highContrastTokens}
            />
          )}
        </section>

        {/* Right Column: Interactive 3D Dice Dock, Quick Reactions & Live Match Feed */}
        <section className="lg:col-span-3 space-y-4 order-3">
          {/* Interactive 3D Dice Control Card */}
          <div className="rounded-2xl bg-[#101A36] border border-slate-800/90 p-5 flex flex-col items-center text-center gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-300">
              <span
                className="w-2.5 h-2.5 rounded-full"
                style={{ backgroundColor: activePlayer ? PLAYER_COLOR_META[activePlayer.color].hex : '#3B82F6' }}
              />
              <span className="font-semibold text-white">{activePlayer?.name}</span>
              <span aria-hidden="true">·</span>
              <span>
                {matchState.turnPhase === 'FINISHED'
                  ? 'Match Finished'
                  : canRollNow
                    ? 'Your Roll'
                    : canSelectTokenNow
                      ? 'Pick Token'
                      : activePlayer?.isAI
                        ? 'AI Thinking'
                        : 'Waiting'}
              </span>
            </div>

            <Dice3D
              value={matchState.diceValue}
              rolling={isDiceRolling}
              skinId={activePlayer?.diceSkin ?? profile.equippedDice}
              size={68}
              disabled={!canRollNow}
              highlight={canRollNow}
              onRoll={handleRollClick}
              label={`Roll die for ${activePlayer?.name ?? 'current player'}`}
            />

            <button
              type="button"
              onClick={handleRollClick}
              disabled={!canRollNow}
              className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-display font-bold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              {isDiceRolling
                ? 'Rolling…'
                : canRollNow
                  ? 'Roll Dice'
                  : canSelectTokenNow
                    ? `Rolled ${matchState.diceValue} — Tap Highlighted Pawn`
                    : matchState.turnPhase === 'FINISHED'
                      ? 'Match Complete'
                      : `${activePlayer?.name}'s Turn`}
            </button>

            {canSelectTokenNow && matchState.legalTokenIds.length > 0 && (
              <div className="w-full pt-1">
                <p className="text-[11px] text-slate-400 mb-2">
                  Or pick a legal token below:
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {matchState.legalTokenIds.map((tid) => (
                    <button
                      key={tid}
                      type="button"
                      onClick={() => handleSelectToken(tid)}
                      className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-blue-600 border border-slate-700 text-xs font-semibold text-white transition-colors cursor-pointer"
                    >
                      Pawn #{tid + 1}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Quick Match Reactions */}
          <div className="rounded-2xl bg-[#101A36] border border-slate-800/90 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display font-semibold text-sm text-white">Quick Reactions</h2>
              <button
                type="button"
                onClick={() => setShowChatDrawer((v) => !v)}
                className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                {showChatDrawer ? 'Hide Stickers' : 'More Stickers'}
              </button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_CHAT_MESSAGES.slice(0, 6).map((phrase) => (
                <button
                  key={phrase}
                  type="button"
                  onClick={() => handleSendReaction('quick_chat', phrase)}
                  className="px-2.5 py-1.5 rounded-lg bg-[#0B132B] hover:bg-slate-800 border border-slate-800 text-xs text-slate-200 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {phrase}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-4 gap-1.5">
              {MATCH_EMOTES.slice(0, 4).map((em) => (
                <button
                  key={em.id}
                  type="button"
                  onClick={() => handleSendReaction('emote', `${em.symbol} ${em.label}`)}
                  className="py-1.5 rounded-lg bg-[#0B132B] hover:bg-slate-800 border border-slate-800 text-base transition-transform active:scale-95 cursor-pointer"
                  title={em.label}
                >
                  {em.symbol}
                </button>
              ))}
            </div>

            {showChatDrawer && (
              <div className="pt-2 border-t border-slate-800 space-y-2">
                <p className="text-[11px] text-slate-400">Animated Stickers</p>
                <div className="grid grid-cols-2 gap-2">
                  {MATCH_STICKERS.map((st) => (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => handleSendReaction('sticker', st.title)}
                      className={`py-2 px-2 rounded-xl bg-gradient-to-r ${st.accent} text-white font-display font-extrabold text-[11px] tracking-wide shadow hover:brightness-110 transition cursor-pointer`}
                    >
                      {st.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Match Activity Feed */}
          <div className="rounded-2xl bg-[#101A36] border border-slate-800/90 p-4 space-y-2.5">
            <h2 className="font-display font-semibold text-sm text-white">Match Feed</h2>
            <div className="max-h-44 overflow-y-auto space-y-1.5 pr-1">
              {allChatFeed.slice(0, 3).map((m) => (
                <div key={m.id} className="text-xs text-blue-300 bg-blue-950/40 rounded-lg px-2.5 py-1.5">
                  <span className="font-semibold">{m.senderName}:</span> {m.content}
                </div>
              ))}
              {matchState.events.slice(0, 10).map((ev) => (
                <div
                  key={ev.id}
                  className="text-xs text-slate-300 py-1 border-b border-slate-800/60 last:border-0 flex items-start gap-2"
                >
                  {ev.color && (
                    <span
                      className="w-2 h-2 rounded-full mt-1 shrink-0"
                      style={{ backgroundColor: PLAYER_COLOR_META[ev.color].hex }}
                    />
                  )}
                  <span className="leading-snug">{ev.text}</span>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      {/* Victory / Match Result Overlay */}
      {matchState.turnPhase === 'FINISHED' && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-[#101A36] border border-amber-400/40 p-6 shadow-2xl space-y-5 text-center">
            <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-400/50 flex items-center justify-center">
              <Trophy className="w-7 h-7 text-amber-400" />
            </div>

            <div>
              <h2 className="font-display font-extrabold text-2xl text-white">
                {matchState.winningTeam
                  ? `Team ${matchState.winningTeam} Wins!`
                  : `${matchState.players.find((p) => p.id === matchState.winnerIds[0])?.name ?? 'Champion'} Wins!`}
              </h2>
              <p className="text-sm text-slate-400 mt-1">
                {matchState.modeTitle} · {matchState.turnCount} total turns
              </p>
            </div>

            {/* Standings */}
            <div className="space-y-2 text-left">
              {matchState.winnerIds.map((pid, rankIdx) => {
                const p = matchState.players.find((x) => x.id === pid);
                if (!p) return null;
                return (
                  <div
                    key={pid}
                    className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl border ${
                      rankIdx === 0
                        ? 'bg-amber-500/15 border-amber-400/40'
                        : 'bg-[#0B132B] border-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono-num text-xs font-bold text-amber-400 w-5">
                        #{rankIdx + 1}
                      </span>
                      <PlayerAvatar avatarId={p.avatarId} frameId={p.frameId} name={p.name} size="xs" />
                      <span className="text-sm font-semibold text-white">{p.name}</span>
                    </div>
                    <span className="text-xs text-slate-400 font-mono-num">
                      {matchState.engine === 'snakes'
                        ? `Sq ${p.snakePosition}`
                        : `${p.captures} caps · ${p.sixesRolled} sixes`}
                    </span>
                  </div>
                );
              })}
            </div>

            <div className="rounded-xl bg-[#0B132B] border border-slate-800 px-4 py-3 flex items-center justify-center gap-6 text-xs">
              <span className="text-amber-400 font-semibold flex items-center gap-1">
                <Sparkles className="w-3.5 h-3.5" /> +350 Coins (Win)
              </span>
              <span className="text-blue-400 font-semibold">+180 XP</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  if (matchState.isOnline) {
                    onOnlineRematch?.();
                  } else {
                    onRematchLocal();
                  }
                }}
                className="flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>

              <button
                type="button"
                onClick={shareMatchResult}
                className="flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {copiedShare ? <Check className="w-4 h-4 text-emerald-400" /> : <Share2 className="w-4 h-4" />}
                {copiedShare ? 'Copied!' : 'Share Result'}
              </button>
            </div>

            <button
              type="button"
              onClick={onExitMatch}
              className="w-full py-2 text-xs font-medium text-slate-400 hover:text-white transition-colors cursor-pointer"
            >
              Return to Home Dashboard
            </button>
          </div>
        </div>
      )}

      {/* Exit Confirmation Modal */}
      {showExitConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#101A36] border border-slate-700 p-5 space-y-4">
            <h3 className="font-display font-bold text-lg text-white">Leave Match?</h3>
            <p className="text-sm text-slate-300">
              {matchState.isOnline
                ? 'Leaving an online match disconnects you from the room. You can reconnect using the room code if the match is still running.'
                : 'Your local match progress is saved in Continue Playing so you can jump back in anytime.'}
            </p>
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setShowExitConfirm(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  onExitMatch();
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
              >
                Leave Match
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Player Safety Modal */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#101A36] border border-slate-700 p-5 space-y-4">
            <div className="flex items-center gap-2 text-rose-400">
              <ShieldAlert className="w-5 h-5" />
              <h3 className="font-display font-bold text-lg text-white">Report {showReportModal}</h3>
            </div>
            <select
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              className="w-full rounded-xl bg-[#0B132B] border border-slate-700 px-3 py-2 text-sm text-white"
            >
              <option>Unsportsmanlike behavior</option>
              <option>Voice chat abuse</option>
              <option>Suspected fair-play violation</option>
              <option>Inappropriate username</option>
            </select>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowReportModal(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 text-xs font-semibold text-slate-200 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  onReportPlayer(showReportModal, reportReason);
                  setShowReportModal(null);
                }}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-semibold text-white cursor-pointer"
              >
                Submit Report
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
