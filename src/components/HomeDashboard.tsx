import React, { useState } from 'react';
import {
  Bot,
  Crown,
  Flame,
  Gift,
  Globe,
  Hexagon,
  KeyRound,
  Play,
  Sliders,
  Sparkles,
  Swords,
  Trophy,
  UserPlus,
  Users,
  Zap,
} from 'lucide-react';
import { soundEngine } from '../audio/soundEngine';
import { ASSETS, DICE_SKINS } from '../data/catalog';
import type {
  ActiveMatchState,
  DiceSkinId,
  GameModeId,
  MissionItem,
  PublicRoomSummary,
  UserProfile,
} from '../types/game';
import { Dice3D } from './Dice3D';
import { PlayerAvatar } from './PlayerAvatar';

interface HomeDashboardProps {
  profile: UserProfile;
  savedMatch: ActiveMatchState | null;
  publicRooms: PublicRoomSummary[];
  missions: MissionItem[];
  leaderboardTop: Array<{ playerId: string; username: string; points: number; wins: number; seasonRank: string }>;
  canClaimDaily: boolean;
  onSelectMode: (modeId: GameModeId) => void;
  onOpenTournaments: () => void;
  onOpenShop: () => void;
  onOpenProfile: () => void;
  onResumeMatch: () => void;
  onJoinPublicRoom: (roomCode: string) => void;
  onClaimMission: (missionId: string) => void;
  onClaimDailyReward: () => void;
  onEquipDice: (skinId: DiceSkinId) => void;
}

export const HomeDashboard: React.FC<HomeDashboardProps> = ({
  profile,
  savedMatch,
  publicRooms,
  missions,
  leaderboardTop,
  canClaimDaily,
  onSelectMode,
  onOpenTournaments,
  onOpenShop,
  onOpenProfile,
  onResumeMatch,
  onJoinPublicRoom,
  onClaimMission,
  onClaimDailyReward,
  onEquipDice,
}) => {
  const [heroImgErr, setHeroImgErr] = useState(false);
  const [snakesImgErr, setSnakesImgErr] = useState(false);
  const [previewRollingSkin, setPreviewRollingSkin] = useState<DiceSkinId | null>(null);

  const xpPercent = Math.min(100, Math.round((profile.xp / profile.xpToNext) * 100));

  const featuredSkins = DICE_SKINS.filter((s) =>
    ['neon', 'fire', 'galaxy', 'gold', 'eclipse2026'].includes(s.id)
  );

  const primaryModes: Array<{
    id: GameModeId | 'tournaments';
    title: string;
    subtitle: string;
    meta: string;
    icon: React.ReactNode;
    accent: string;
    featured?: boolean;
  }> = [
    {
      id: 'online',
      title: 'Play Online',
      subtitle: 'Live server-authoritative matchmaking against real players.',
      meta: '2P · 4P · Live WebSocket',
      icon: <Globe className="w-5 h-5 text-blue-400" />,
      accent: 'hover:border-blue-400/70',
      featured: true,
    },
    {
      id: 'private_room',
      title: 'Play With Friends',
      subtitle: 'Host a 6-digit room code with built-in WebRTC voice chat.',
      meta: 'Invite Code · Voice Chat',
      icon: <UserPlus className="w-5 h-5 text-emerald-400" />,
      accent: 'hover:border-emerald-400/70',
    },
    {
      id: 'computer',
      title: 'Play With Computer',
      subtitle: 'Challenge tactical Easy, Medium, Hard, or Expert AI bots.',
      meta: '4 AI Tiers · Offline Ready',
      icon: <Bot className="w-5 h-5 text-violet-400" />,
      accent: 'hover:border-violet-400/70',
    },
    {
      id: 'pass_play',
      title: 'Pass & Play',
      subtitle: 'Share one screen with 2 to 6 friends anywhere.',
      meta: 'Same Device · Custom Names',
      icon: <Users className="w-5 h-5 text-amber-400" />,
      accent: 'hover:border-amber-400/70',
    },
    {
      id: 'six_player',
      title: 'Six Player Ludo',
      subtitle: 'Hexagonal 6-arm arena with 6 colors and 78 perimeter tiles.',
      meta: '6 Colors · Hexagonal Board',
      icon: <Hexagon className="w-5 h-5 text-cyan-400" />,
      accent: 'hover:border-cyan-400/70',
    },
    {
      id: 'snakes_ladders',
      title: 'Snakes & Ladders',
      subtitle: '1 to 100 serpentine climb with 8 golden ladders and 8 serpents.',
      meta: 'Classic 1–100 · Fast Rounds',
      icon: <Sparkles className="w-5 h-5 text-emerald-400" />,
      accent: 'hover:border-emerald-400/70',
    },
    {
      id: 'tournaments',
      title: 'Tournaments',
      subtitle: 'Daily, Weekly, and 8-player Knockout brackets for virtual trophies.',
      meta: 'Live Brackets · Badges',
      icon: <Trophy className="w-5 h-5 text-amber-400" />,
      accent: 'hover:border-amber-400/70',
    },
    {
      id: 'private_room',
      title: 'Private Rooms',
      subtitle: 'Create passwordless invite rooms or join a friend’s code.',
      meta: 'Ready Check · Rematch',
      icon: <KeyRound className="w-5 h-5 text-sky-400" />,
      accent: 'hover:border-sky-400/70',
    },
    {
      id: 'quick_match',
      title: 'Quick Match',
      subtitle: '3-minute Blitz Ludo with 12-second turn clock and fast starts.',
      meta: '3m Clock · 12s Turn',
      icon: <Zap className="w-5 h-5 text-rose-400" />,
      accent: 'hover:border-rose-400/70',
    },
    {
      id: 'custom',
      title: 'Custom Games',
      subtitle: 'Build Team 2v2, Chaos Ludo, or custom exact-entry rule sets.',
      meta: 'Team 2v2 · Chaos Events',
      icon: <Sliders className="w-5 h-5 text-fuchsia-400" />,
      accent: 'hover:border-fuchsia-400/70',
    },
  ];

  const handleModeClick = (id: GameModeId | 'tournaments') => {
    soundEngine.play('click');
    if (id === 'tournaments') {
      onOpenTournaments();
    } else {
      onSelectMode(id);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-8">
      {/* Player Progress Strip (Clean unboxed metadata, zero pill clutter) */}
      <section className="rounded-2xl bg-[#101A36] dark:bg-[#101A36] border border-slate-800/90 p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => {
            soundEngine.play('click');
            onOpenProfile();
          }}
          className="flex items-center gap-3.5 text-left group cursor-pointer"
        >
          <PlayerAvatar
            avatarId={profile.equippedAvatar}
            frameId={profile.equippedFrame}
            name={profile.username}
            size="md"
          />
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display font-bold text-base text-white group-hover:text-blue-400 transition-colors">
                {profile.username}
              </span>
              <span className="text-xs text-slate-400 font-mono-num">{profile.tag}</span>
            </div>
            <div className="flex items-center gap-2.5 mt-1">
              <span className="text-xs font-semibold text-blue-400 font-mono-num">
                Lvl {profile.level}
              </span>
              <div className="w-28 sm:w-36 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-cyan-400"
                  style={{ width: `${xpPercent}%` }}
                />
              </div>
              <span className="text-xs text-slate-400 font-mono-num">
                {profile.xp}/{profile.xpToNext} XP
              </span>
            </div>
          </div>
        </button>

        <div className="flex flex-wrap items-center gap-5 text-sm">
          <div className="flex items-center gap-4 text-xs sm:text-sm font-mono-num">
            <div>
              <span className="text-slate-400 mr-1.5">Coins</span>
              <span className="font-bold text-amber-400">{profile.coins.toLocaleString()}</span>
            </div>
            <span className="text-slate-700" aria-hidden="true">/</span>
            <div>
              <span className="text-slate-400 mr-1.5">Gems</span>
              <span className="font-bold text-cyan-400">{profile.gems.toLocaleString()}</span>
            </div>
            <span className="text-slate-700" aria-hidden="true">/</span>
            <div>
              <span className="text-slate-400 mr-1.5">Streak</span>
              <span className="font-bold text-emerald-400">{profile.dailyStreakDay}d</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              soundEngine.play('click');
              if (canClaimDaily) {
                onClaimDailyReward();
              } else {
                onOpenShop();
              }
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              canClaimDaily
                ? 'bg-amber-500 hover:bg-amber-400 text-slate-950'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
            }`}
          >
            <Gift className="w-4 h-4" />
            {canClaimDaily ? 'Claim Daily Reward' : 'Rewards & Shop'}
          </button>
        </div>
      </section>

      {/* Main Hero Arena Banner (Single Focal Anchor) */}
      <section className="relative rounded-3xl overflow-hidden border border-slate-800/90 bg-[#0D1631] grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-6 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6 z-10">
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={ASSETS.emblemLogo}
                alt="LUDOVERSE 2026 crest"
                referrerPolicy="no-referrer"
                className="w-12 h-12 rounded-2xl object-cover border border-amber-400/40 shadow-lg"
              />
              <div>
                <p className="text-xs font-semibold text-blue-400 tracking-wide">
                  Season 2026 · Eclipse Arena
                </p>
                <p className="text-xs text-slate-400">
                  Roll. Play. Connect. Dominate.
                </p>
              </div>
            </div>

            <h1 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl text-white leading-[1.08] tracking-tight">
              Next-Generation Ludo Built for Real Play
            </h1>

            <p className="text-sm sm:text-base text-slate-300 max-w-xl leading-relaxed">
              Play Classic 4-Player, Hexagonal 6-Player, Team 2v2, Chaos Ludo, or Snakes & Ladders against four AI tiers, friends on one device, or live server-synced rooms with WebRTC voice chat.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => handleModeClick('classic')}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-display font-bold text-sm shadow-[0_8px_28px_rgba(37,99,235,0.4)] transition-all cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              Play Classic Ludo
            </button>

            <button
              type="button"
              onClick={() => handleModeClick('chaos')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Flame className="w-4 h-4 text-amber-400" />
              Chaos Ludo
            </button>

            <button
              type="button"
              onClick={() => handleModeClick('team')}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-slate-800/90 hover:bg-slate-700 border border-slate-700 text-white font-semibold text-sm transition-colors cursor-pointer whitespace-nowrap"
            >
              <Swords className="w-4 h-4 text-emerald-400" />
              Team 2v2
            </button>
          </div>
        </div>

        {/* Hero Visual Artwork */}
        <div className="lg:col-span-6 relative min-h-[240px] lg:min-h-full">
          {!heroImgErr ? (
            <img
              src={ASSETS.heroArena}
              alt="LUDOVERSE 2026 isometric futuristic arena tabletop"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgErr(true)}
              className="w-full h-full object-cover lg:absolute lg:inset-0"
            />
          ) : (
            <div className="w-full h-full bg-gradient-to-br from-blue-950 via-indigo-950 to-slate-950 flex items-center justify-center p-8">
              <Crown className="w-16 h-16 text-amber-400/80" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t lg:bg-gradient-to-r from-[#0D1631] via-[#0D1631]/40 to-transparent" />
          <div className="absolute bottom-4 right-4 left-4 lg:left-auto rounded-2xl bg-[#070D1F]/88 backdrop-blur-md border border-slate-700/70 px-4 py-3 flex items-center justify-between gap-4">
            <div>
              <p className="text-xs font-semibold text-amber-400">Daily Challenge</p>
              <p className="text-xs text-slate-200 mt-0.5">Win 1 Blitz Match for +600 Coins & 10 Gems</p>
            </div>
            <button
              type="button"
              onClick={() => handleModeClick('quick_match')}
              className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold cursor-pointer whitespace-nowrap"
            >
              Start Blitz
            </button>
          </div>
        </div>
      </section>

      {/* Continue Playing Banner (Only when user has an active local match) */}
      {savedMatch && savedMatch.turnPhase !== 'FINISHED' && (
        <section className="rounded-2xl bg-blue-950/45 border border-blue-500/40 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-blue-300">Continue Playing</p>
            <h2 className="font-display font-bold text-lg text-white mt-0.5">
              {savedMatch.modeTitle} · Turn {savedMatch.turnCount + 1}
            </h2>
            <p className="text-xs text-slate-300 mt-0.5">
              {savedMatch.players.map((p) => p.name).join(' vs ')}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.play('click');
              onResumeMatch();
            }}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer whitespace-nowrap"
          >
            <Play className="w-4 h-4 fill-current" />
            Resume Match
          </button>
        </section>
      )}

      {/* All 10 Game Modes Grid */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 className="font-display font-bold text-2xl text-white">Game Modes</h2>
            <p className="text-sm text-slate-400">
              Every mode opens a real playable board, rule engine, or live room flow.
            </p>
          </div>
          <span className="text-xs text-slate-400">10 Arena Modes · Classic to 6-Player Hex</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
          {primaryModes.map((mode, idx) => (
            <button
              key={`${mode.id}_${idx}`}
              type="button"
              onClick={() => handleModeClick(mode.id)}
              className={`group text-left rounded-2xl bg-[#101A36] border border-slate-800/90 ${mode.accent} p-4 flex flex-col justify-between gap-4 transition-all duration-150 hover:-translate-y-0.5 cursor-pointer`}
            >
              <div className="space-y-2.5">
                <div className="w-10 h-10 rounded-xl bg-[#0B132B] border border-slate-800 flex items-center justify-center group-hover:scale-105 transition-transform">
                  {mode.icon}
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-white group-hover:text-blue-300 transition-colors">
                    {mode.title}
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    {mode.subtitle}
                  </p>
                </div>
              </div>
              <p className="text-[11px] text-slate-400 font-mono-num border-t border-slate-800/80 pt-2.5">
                {mode.meta}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* Spotlight Row: Snakes & Ladders Feature + Live Public Rooms + Daily Missions */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Snakes & Ladders Feature Card */}
        <div className="lg:col-span-4 rounded-2xl overflow-hidden bg-[#101A36] border border-slate-800/90 flex flex-col">
          <div className="relative aspect-[16/10] bg-[#0B132B] overflow-hidden">
            {!snakesImgErr ? (
              <img
                src={ASSETS.snakesArt}
                alt="Snakes and Ladders futuristic board illustration"
                referrerPolicy="no-referrer"
                onError={() => setSnakesImgErr(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-emerald-400">
                <Sparkles className="w-10 h-10" />
              </div>
            )}
            <div className="absolute inset-0 bg-gradient-to-t from-[#101A36] via-transparent to-transparent" />
          </div>
          <div className="p-5 flex-1 flex flex-col justify-between gap-4">
            <div>
              <p className="text-xs text-emerald-400 font-semibold">Trending Mode</p>
              <h3 className="font-display font-bold text-xl text-white mt-0.5">
                Snakes & Ladders 2026
              </h3>
              <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">
                Race across 100 serpentine cosmic tiles. Climb 8 golden ladders, dodge 8 cyber serpents, and land exact 100 first.
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleModeClick('snakes_ladders')}
              className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
            >
              Play Snakes & Ladders
            </button>
          </div>
        </div>

        {/* Daily Missions */}
        <div className="lg:col-span-4 rounded-2xl bg-[#101A36] border border-slate-800/90 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-white">Daily Missions</h3>
              <button
                type="button"
                onClick={onOpenShop}
                className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                View All
              </button>
            </div>

            <div className="space-y-3">
              {missions.filter((m) => m.period === 'daily').map((m) => {
                const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
                const ready = m.progress >= m.target && !m.claimed;
                return (
                  <div
                    key={m.id}
                    className="rounded-xl bg-[#0B132B] border border-slate-800/80 p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold text-white">{m.title}</p>
                        <p className="text-[11px] text-slate-400 mt-0.5">
                          +{m.rewardCoins} Coins · +{m.rewardGems} Gems
                        </p>
                      </div>
                      {ready ? (
                        <button
                          type="button"
                          onClick={() => onClaimMission(m.id)}
                          className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-[11px] font-bold cursor-pointer whitespace-nowrap"
                        >
                          Claim
                        </button>
                      ) : (
                        <span className="text-[11px] font-mono-num text-slate-400">
                          {m.claimed ? 'Claimed' : `${m.progress}/${m.target}`}
                        </span>
                      )}
                    </div>
                    <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                      <div
                        className={`h-full ${m.claimed ? 'bg-emerald-500' : 'bg-blue-500'}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Live Public Rooms & Leaderboard Mini Card */}
        <div className="lg:col-span-4 rounded-2xl bg-[#101A36] border border-slate-800/90 p-5 flex flex-col justify-between gap-5">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg text-white">Live Rooms</h3>
              <button
                type="button"
                onClick={() => handleModeClick('online')}
                className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                Host Room
              </button>
            </div>

            {publicRooms.length === 0 ? (
              <div className="rounded-xl bg-[#0B132B] border border-slate-800 p-3.5 text-xs text-slate-400">
                No active public lobbies right now. Start one in Play Online and share the 6-character code.
              </div>
            ) : (
              <div className="space-y-2">
                {publicRooms.slice(0, 3).map((room) => (
                  <div
                    key={room.roomCode}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#0B132B] border border-slate-800 px-3 py-2"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-white truncate">
                        {room.modeTitle} · {room.hostName}
                      </p>
                      <p className="text-[11px] text-slate-400 font-mono-num">
                        {room.roomCode} · {room.currentPlayers}/{room.maxPlayers}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onJoinPublicRoom(room.roomCode)}
                      className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
                    >
                      Join
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-2.5 pt-3 border-t border-slate-800/80">
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-sm text-white">Top Arena Leaders</h3>
              <button
                type="button"
                onClick={onOpenProfile}
                className="text-xs text-blue-400 hover:text-blue-300 cursor-pointer"
              >
                Full Rankings
              </button>
            </div>
            <div className="space-y-1.5">
              {leaderboardTop.slice(0, 3).map((row, idx) => (
                <div
                  key={row.playerId}
                  className="flex items-center justify-between text-xs py-1"
                >
                  <span className="text-slate-200">
                    <span className="font-mono-num text-amber-400 mr-2">#{idx + 1}</span>
                    {row.username}
                  </span>
                  <span className="font-mono-num text-slate-400">
                    {row.points.toLocaleString()} pts
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Featured 3D Dice Skins Showcase */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-xl text-white">Featured 3D Dice Skins</h2>
            <p className="text-xs text-slate-400">
              Tap any die to test its roll animation. Cosmetics never alter fair RNG odds.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenShop}
            className="text-xs font-semibold text-blue-400 hover:text-blue-300 cursor-pointer whitespace-nowrap"
          >
            Browse All 10 Skins
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          {featuredSkins.map((skin) => {
            const owned = profile.unlockedDice.includes(skin.id);
            const equipped = profile.equippedDice === skin.id;

            return (
              <div
                key={skin.id}
                className="rounded-2xl bg-[#101A36] border border-slate-800/90 p-4 flex flex-col items-center text-center gap-3"
              >
                <Dice3D
                  value={6}
                  rolling={previewRollingSkin === skin.id}
                  skinId={skin.id}
                  size={52}
                  onRoll={() => {
                    soundEngine.play('dice_roll');
                    setPreviewRollingSkin(skin.id);
                    window.setTimeout(() => setPreviewRollingSkin(null), 700);
                  }}
                  label={`Test ${skin.name} roll`}
                />
                <div>
                  <p className="font-display font-bold text-sm text-white">{skin.name}</p>
                  <p className="text-[11px] text-slate-400 mt-0.5">{skin.rarity}</p>
                </div>
                {owned ? (
                  <button
                    type="button"
                    onClick={() => onEquipDice(skin.id)}
                    disabled={equipped}
                    className={`w-full py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                      equipped
                        ? 'bg-emerald-500/20 text-emerald-300 cursor-default'
                        : 'bg-slate-800 hover:bg-blue-600 text-white'
                    }`}
                  >
                    {equipped ? 'Equipped' : 'Equip'}
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onOpenShop}
                    className="w-full py-1.5 rounded-lg bg-[#0B132B] hover:bg-slate-800 border border-slate-700 text-xs font-semibold text-amber-400 cursor-pointer"
                  >
                    {skin.priceCoins > 0 ? `${skin.priceCoins} Coins` : `${skin.priceGems} Gems`}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
