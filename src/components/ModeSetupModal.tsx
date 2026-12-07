import React, { useState } from 'react';
import {
  Check,
  Copy,
  Globe,
  Lock,
  Play,
  RefreshCw,
  Sliders,
  Users,
  X,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import {
  BLITZ_RULES,
  CHAOS_RULES,
  DEFAULT_RULES,
  PLAYER_COLOR_META,
  TEAM_RULES,
} from '../data/catalog';
import type { OnlineRoomState } from '../hooks/useMultiplayer';
import type {
  AIDifficulty,
  CustomRules,
  EngineType,
  GameModeId,
  PublicRoomSummary,
  UserProfile,
} from '../types/game';
import { PlayerAvatar } from './PlayerAvatar';

interface ModeSetupModalProps {
  modeId: GameModeId;
  profile: UserProfile;
  connectionState: 'connecting' | 'connected' | 'disconnected';
  onlineRoom: OnlineRoomState | null;
  publicRooms: PublicRoomSummary[];
  onlineError: string | null;
  onClose: () => void;
  onLaunchLocalMatch: (opts: {
    modeId: GameModeId;
    modeTitle: string;
    engine: EngineType;
    playerCount: number;
    vsAI: boolean;
    aiDifficulty: AIDifficulty;
    localNames: string[];
    rules: CustomRules;
  }) => void;
  onCreateOnlineRoom: (opts: {
    modeId: GameModeId;
    modeTitle: string;
    engine: EngineType;
    maxPlayers: number;
    isPrivate: boolean;
    rules: CustomRules;
  }) => void;
  onJoinOnlineRoom: (code: string) => void;
  onQuickMatchOnline: (opts: {
    modeId: GameModeId;
    modeTitle: string;
    engine: EngineType;
    maxPlayers: number;
    rules: CustomRules;
  }) => void;
  onToggleReady: () => void;
  onStartOnlineRoom: (fillPracticeBots: boolean) => void;
  onLeaveOnlineRoom: () => void;
  onRefreshPublicRooms: () => void;
}

const MODE_TITLES: Record<GameModeId, string> = {
  classic: 'Classic Ludo',
  blitz: 'Blitz Ludo',
  six_player: 'Six Player Ludo',
  snakes_ladders: 'Snakes & Ladders',
  team: 'Team Ludo (2v2)',
  chaos: 'Chaos Ludo',
  computer: 'Play With Computer',
  pass_play: 'Pass & Play',
  online: 'Play Online',
  private_room: 'Private Room',
  quick_match: 'Quick Match',
  custom: 'Custom Game',
};

export const ModeSetupModal: React.FC<ModeSetupModalProps> = ({
  modeId,
  profile,
  connectionState,
  onlineRoom,
  publicRooms,
  onlineError,
  onClose,
  onLaunchLocalMatch,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onQuickMatchOnline,
  onToggleReady,
  onStartOnlineRoom,
  onLeaveOnlineRoom,
  onRefreshPublicRooms,
}) => {
  const isOnlineFlow = modeId === 'online' || modeId === 'private_room';
  const defaultEngine: EngineType =
    modeId === 'six_player'
      ? 'ludo6'
      : modeId === 'snakes_ladders'
        ? 'snakes'
        : 'ludo4';

  const [engine, setEngine] = useState<EngineType>(defaultEngine);
  const [playerCount, setPlayerCount] = useState<number>(
    modeId === 'six_player' ? 6 : modeId === 'team' ? 4 : 4
  );
  const [aiDifficulty, setAiDifficulty] = useState<AIDifficulty>('medium');
  const [playType, setPlayType] = useState<'ai' | 'pass_play' | 'online'>(
    modeId === 'pass_play' ? 'pass_play' : isOnlineFlow ? 'online' : 'ai'
  );
  const [joinCode, setJoinCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);

  const [localNames, setLocalNames] = useState<string[]>([
    profile.username,
    'Player 2',
    'Player 3',
    'Player 4',
    'Player 5',
    'Player 6',
  ]);

  const initialRules: CustomRules =
    modeId === 'blitz' || modeId === 'quick_match'
      ? { ...BLITZ_RULES }
      : modeId === 'chaos'
        ? { ...CHAOS_RULES }
        : modeId === 'team'
          ? { ...TEAM_RULES }
          : { ...DEFAULT_RULES };

  const [rules, setRules] = useState<CustomRules>(initialRules);

  const handleEngineSwitch = (nextEngine: EngineType) => {
    setEngine(nextEngine);
    if (nextEngine === 'ludo6') {
      setPlayerCount(6);
      setRules((r) => ({ ...r, teamMode: false }));
    } else if (playerCount > 4) {
      setPlayerCount(4);
    }
  };

  const handleCopyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => undefined);
    setCopiedCode(true);
    soundEngine.play('click');
    window.setTimeout(() => setCopiedCode(false), 2000);
  };

  // If currently inside a live online lobby, show the Multiplayer Waiting Room!
  if (onlineRoom && onlineRoom.status === 'lobby') {
    const isHost = onlineRoom.hostId === profile.id;
    return (
      <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4">
        <div className="w-full max-w-lg rounded-3xl bg-[#101A36] border border-slate-700/80 p-6 space-y-5 shadow-2xl">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="font-display font-bold text-xl text-white">
                {onlineRoom.modeTitle} Lobby
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                {onlineRoom.isPrivate ? 'Private Room' : 'Public Matchmaking Room'} · Server-Authoritative WebSocket
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                onLeaveOnlineRoom();
                onClose();
              }}
              className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
              aria-label="Leave lobby"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Shareable Room Code */}
          <div className="rounded-2xl bg-[#0B132B] border border-blue-500/30 p-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-400">Room Code (Share with friends or open a 2nd browser tab)</p>
              <p className="font-mono-num font-bold text-2xl tracking-widest text-blue-400 mt-0.5">
                {onlineRoom.roomCode}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopyCode(onlineRoom.roomCode)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              {copiedCode ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              {copiedCode ? 'Copied' : 'Copy Code'}
            </button>
          </div>

          {/* Connected Players */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>Players ({onlineRoom.members.length}/{onlineRoom.maxPlayers})</span>
              <span>Real-time synced</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {onlineRoom.members.map((m) => (
                <div
                  key={m.playerId}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#0B132B] border border-slate-800 px-3 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <PlayerAvatar avatarId={m.avatarId} frameId={m.frameId} name={m.name} size="sm" />
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">
                        {m.name} {m.playerId === onlineRoom.hostId ? '(Host)' : ''}
                      </p>
                      <p className="text-[11px] text-slate-400">
                        {PLAYER_COLOR_META[m.color].name} · {m.ready ? 'Ready' : 'Not Ready'}
                      </p>
                    </div>
                  </div>
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: PLAYER_COLOR_META[m.color].hex }}
                  />
                </div>
              ))}
            </div>
          </div>

          {onlineError && (
            <p className="text-xs text-rose-400 bg-rose-950/40 border border-rose-500/40 rounded-xl px-3 py-2">
              {onlineError}
            </p>
          )}

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            {isHost ? (
              <>
                <button
                  type="button"
                  onClick={() => onStartOnlineRoom(false)}
                  disabled={onlineRoom.members.length < 2}
                  className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Start Live Match ({onlineRoom.members.length} Human)
                </button>
                <button
                  type="button"
                  onClick={() => onStartOnlineRoom(true)}
                  className="py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
                >
                  Fill Practice Bots & Start
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={onToggleReady}
                className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                Toggle Ready Status
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-xl rounded-3xl bg-[#101A36] border border-slate-700/80 p-6 space-y-5 shadow-2xl my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-display font-bold text-xl text-white">
              {MODE_TITLES[modeId]}
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Configure rules and launch immediately into the arena.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
            aria-label="Close setup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Type Selector for Versatile Modes */}
        {!isOnlineFlow && modeId !== 'computer' && modeId !== 'pass_play' && (
          <div className="grid grid-cols-3 gap-2 p-1 rounded-xl bg-[#0B132B] border border-slate-800">
            {[
              { id: 'ai' as const, label: 'Vs Computer' },
              { id: 'pass_play' as const, label: 'Pass & Play' },
              { id: 'online' as const, label: 'Live Online' },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  setPlayType(tab.id);
                }}
                className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  playType === tab.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        )}

        {/* Board Engine Picker (for Custom, Pass & Play, Online, Private Room) */}
        {(modeId === 'custom' || modeId === 'pass_play' || isOnlineFlow) && (
          <div className="space-y-2">
            <label className="text-xs font-semibold text-slate-300">Board Game</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'ludo4' as EngineType, label: '4P Classic Ludo' },
                { id: 'ludo6' as EngineType, label: '6P Hex Ludo' },
                { id: 'snakes' as EngineType, label: 'Snakes & Ladders' },
              ].map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => handleEngineSwitch(b.id)}
                  className={`py-2 px-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    engine === b.id
                      ? 'bg-blue-600/20 border-blue-400 text-white'
                      : 'bg-[#0B132B] border-slate-800 text-slate-400 hover:text-white'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Online Matchmaking & Room Join Section */}
        {(isOnlineFlow || playType === 'online') ? (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400 bg-[#0B132B] rounded-xl px-3.5 py-2.5 border border-slate-800">
              <span className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-blue-400" />
                WebSocket Multiplayer Server
              </span>
              <span
                className={`font-semibold ${
                  connectionState === 'connected'
                    ? 'text-emerald-400'
                    : connectionState === 'connecting'
                      ? 'text-amber-400'
                      : 'text-rose-400'
                }`}
              >
                {connectionState === 'connected'
                  ? 'Connected'
                  : connectionState === 'connecting'
                    ? 'Connecting…'
                    : 'Reconnecting…'}
              </span>
            </div>

            {/* Join by Code */}
            <div className="flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Enter 6-character Room Code"
                maxLength={6}
                className="flex-1 rounded-xl bg-[#0B132B] border border-slate-700 px-3.5 py-2.5 text-sm font-mono-num uppercase text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-400"
              />
              <button
                type="button"
                onClick={() => joinCode.trim() && onJoinOnlineRoom(joinCode)}
                disabled={joinCode.trim().length < 4 || connectionState !== 'connected'}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
              >
                Join Room
              </button>
            </div>

            {onlineError && (
              <p className="text-xs text-rose-400 bg-rose-950/40 border border-rose-500/40 rounded-xl px-3 py-2">
                {onlineError}
              </p>
            )}

            {/* Quick Actions */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() =>
                  onQuickMatchOnline({
                    modeId,
                    modeTitle: MODE_TITLES[modeId],
                    engine,
                    maxPlayers: engine === 'ludo6' ? 6 : playerCount,
                    rules,
                  })
                }
                disabled={connectionState !== 'connected'}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                <Globe className="w-4 h-4" />
                Quick Matchmaking
              </button>

              <button
                type="button"
                onClick={() =>
                  onCreateOnlineRoom({
                    modeId,
                    modeTitle: MODE_TITLES[modeId],
                    engine,
                    maxPlayers: engine === 'ludo6' ? 6 : playerCount,
                    isPrivate: modeId === 'private_room',
                    rules,
                  })
                }
                disabled={connectionState !== 'connected'}
                className="flex items-center justify-center gap-2 py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
              >
                <Lock className="w-4 h-4 text-amber-400" />
                {modeId === 'private_room' ? 'Create Private Room' : 'Host Public Room'}
              </button>
            </div>

            {/* Live Open Public Rooms */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-300">Open Public Rooms</span>
                <button
                  type="button"
                  onClick={onRefreshPublicRooms}
                  className="inline-flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  Refresh
                </button>
              </div>
              {publicRooms.length === 0 ? (
                <p className="text-xs text-slate-400 bg-[#0B132B] rounded-xl p-3 border border-slate-800">
                  No open public rooms right now. Create one or click Quick Matchmaking — you can also open a second tab to join your room live!
                </p>
              ) : (
                <div className="space-y-2 max-h-36 overflow-y-auto">
                  {publicRooms.map((r) => (
                    <div
                      key={r.roomCode}
                      className="flex items-center justify-between gap-3 rounded-xl bg-[#0B132B] border border-slate-800 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate">
                          {r.modeTitle} · Host: {r.hostName}
                        </p>
                        <p className="text-[11px] text-slate-400 font-mono-num">
                          Code {r.roomCode} · {r.currentPlayers}/{r.maxPlayers} players
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onJoinOnlineRoom(r.roomCode)}
                        className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                      >
                        Join
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* Local AI / Pass & Play Setup */
          <div className="space-y-4">
            {/* Player Count */}
            {engine !== 'ludo6' && modeId !== 'team' && (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-blue-400" />
                  Number of Players
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[2, 3, 4].map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => setPlayerCount(cnt)}
                      className={`py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                        playerCount === cnt
                          ? 'bg-blue-600/20 border-blue-400 text-white'
                          : 'bg-[#0B132B] border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {cnt} Players
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* AI Difficulty */}
            {playType === 'ai' && (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300">AI Difficulty</label>
                <div className="grid grid-cols-4 gap-2">
                  {(['easy', 'medium', 'hard', 'expert'] as AIDifficulty[]).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setAiDifficulty(diff)}
                      className={`py-2 rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
                        aiDifficulty === diff
                          ? 'bg-blue-600/20 border-blue-400 text-white'
                          : 'bg-[#0B132B] border-slate-800 text-slate-400 hover:text-white'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Pass & Play Custom Player Names */}
            {playType === 'pass_play' && (
              <div className="space-y-2">
                <label className="text-xs font-semibold text-slate-300">Player Names</label>
                <div className="grid grid-cols-2 gap-2">
                  {Array.from({ length: engine === 'ludo6' ? 6 : playerCount }).map((_, idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={localNames[idx] ?? `Player ${idx + 1}`}
                      onChange={(e) => {
                        const copy = [...localNames];
                        copy[idx] = e.target.value;
                        setLocalNames(copy);
                      }}
                      maxLength={18}
                      className="rounded-xl bg-[#0B132B] border border-slate-800 px-3 py-2 text-xs text-white focus:outline-none focus:border-blue-400"
                    />
                  ))}
                </div>
              </div>
            )}

            {/* Custom Rules Panel */}
            {(modeId === 'custom' || modeId === 'blitz' || modeId === 'chaos' || modeId === 'team') && (
              <div className="rounded-2xl bg-[#0B132B] border border-slate-800 p-4 space-y-3">
                <p className="text-xs font-semibold text-slate-200 flex items-center gap-1.5">
                  <Sliders className="w-3.5 h-3.5 text-amber-400" />
                  Match Rules
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                  <label className="flex items-center justify-between gap-2 text-slate-300">
                    <span>Exact Roll to Enter Home</span>
                    <input
                      type="checkbox"
                      checked={rules.exactHomeEntry}
                      onChange={(e) => setRules({ ...rules, exactHomeEntry: e.target.checked })}
                      className="accent-blue-500"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 text-slate-300">
                    <span>Three-6s Penalty</span>
                    <input
                      type="checkbox"
                      checked={rules.threeSixesPenalty}
                      onChange={(e) => setRules({ ...rules, threeSixesPenalty: e.target.checked })}
                      className="accent-blue-500"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 text-slate-300">
                    <span>Safe Star Tiles</span>
                    <input
                      type="checkbox"
                      checked={rules.safeStarsEnabled}
                      onChange={(e) => setRules({ ...rules, safeStarsEnabled: e.target.checked })}
                      className="accent-blue-500"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 text-slate-300">
                    <span>Chaos Modifiers</span>
                    <input
                      type="checkbox"
                      checked={rules.chaosMode}
                      onChange={(e) => setRules({ ...rules, chaosMode: e.target.checked })}
                      className="accent-blue-500"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 text-slate-300">
                    <span>Quick Start (1 Token Out)</span>
                    <input
                      type="checkbox"
                      checked={rules.quickStartTokens > 0}
                      onChange={(e) =>
                        setRules({ ...rules, quickStartTokens: e.target.checked ? 1 : 0 })
                      }
                      className="accent-blue-500"
                    />
                  </label>
                  <label className="flex items-center justify-between gap-2 text-slate-300">
                    <span>Turn Timer</span>
                    <select
                      value={rules.turnTimerSeconds}
                      onChange={(e) =>
                        setRules({ ...rules, turnTimerSeconds: Number(e.target.value) })
                      }
                      className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs text-white"
                    >
                      <option value={0}>Unlimited</option>
                      <option value={12}>12s Blitz</option>
                      <option value={20}>20s Standard</option>
                    </select>
                  </label>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                onLaunchLocalMatch({
                  modeId,
                  modeTitle: MODE_TITLES[modeId],
                  engine,
                  playerCount: engine === 'ludo6' ? 6 : modeId === 'team' ? 4 : playerCount,
                  vsAI: playType === 'ai',
                  aiDifficulty,
                  localNames,
                  rules,
                });
              }}
              className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-display font-bold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              Start {MODE_TITLES[modeId]}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
