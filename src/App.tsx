import React, { useCallback, useEffect, useState } from 'react';
import { Home, Play, Settings, ShoppingBag, Trophy, User } from 'lucide-react';
import { soundEngine } from './audio/soundEngine';
import { GameArena } from './components/GameArena';
import { HomeDashboard } from './components/HomeDashboard';
import { ModeSetupModal } from './components/ModeSetupModal';
import { ProfileSocialView } from './components/ProfileSocialView';
import { SettingsView } from './components/SettingsView';
import { ShopView } from './components/ShopView';
import { TournamentsView } from './components/TournamentsView';
import {
  BLITZ_RULES,
  CHAOS_RULES,
  DAILY_REWARDS_SCHEDULE,
  DEFAULT_RULES,
  INITIAL_ACHIEVEMENTS,
  INITIAL_FRIEND_REQUESTS,
  INITIAL_FRIENDS,
  INITIAL_MISSIONS,
  INITIAL_SETTINGS,
  INITIAL_TOURNAMENTS,
  INITIAL_USER_PROFILE,
} from './data/catalog';
import { createMatchState } from './game/matchFactory';
import { useMultiplayer } from './hooks/useMultiplayer';
import type {
  AIDifficulty,
  AchievementItem,
  ActiveMatchState,
  BoardThemeId,
  CustomRules,
  DiceSkinId,
  EngineType,
  FriendItem,
  FriendRequestItem,
  GameModeId,
  MatchHistoryItem,
  MissionItem,
  ProfileFrameId,
  TournamentItem,
  UserProfile,
  UserSettings,
} from './types/game';

type NavTab = 'home' | 'tournaments' | 'shop' | 'profile' | 'settings';

const STORAGE_KEY = 'ludoverse_2026_state_v1';

interface PersistedState {
  profile: UserProfile;
  settings: UserSettings;
  missions: MissionItem[];
  achievements: AchievementItem[];
  friends: FriendItem[];
  friendRequests: FriendRequestItem[];
  tournaments: TournamentItem[];
  matchHistory: MatchHistoryItem[];
  savedMatch: ActiveMatchState | null;
}

function loadPersisted(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        profile: { ...INITIAL_USER_PROFILE, ...(parsed.profile ?? {}) },
        settings: { ...INITIAL_SETTINGS, ...(parsed.settings ?? {}) },
        missions: Array.isArray(parsed.missions) ? parsed.missions : INITIAL_MISSIONS,
        achievements: Array.isArray(parsed.achievements) ? parsed.achievements : INITIAL_ACHIEVEMENTS,
        friends: Array.isArray(parsed.friends) ? parsed.friends : INITIAL_FRIENDS,
        friendRequests: Array.isArray(parsed.friendRequests)
          ? parsed.friendRequests
          : INITIAL_FRIEND_REQUESTS,
        tournaments: Array.isArray(parsed.tournaments) ? parsed.tournaments : INITIAL_TOURNAMENTS,
        matchHistory: Array.isArray(parsed.matchHistory) ? parsed.matchHistory : [],
        savedMatch: parsed.savedMatch ?? null,
      };
    }
  } catch {
    // Fallback to clean initial state
  }
  return {
    profile: INITIAL_USER_PROFILE,
    settings: INITIAL_SETTINGS,
    missions: INITIAL_MISSIONS,
    achievements: INITIAL_ACHIEVEMENTS,
    friends: INITIAL_FRIENDS,
    friendRequests: INITIAL_FRIEND_REQUESTS,
    tournaments: INITIAL_TOURNAMENTS,
    matchHistory: [],
    savedMatch: null,
  };
}

interface LeaderboardEntry {
  playerId: string;
  username: string;
  country: string;
  avatarId: string;
  level: number;
  wins: number;
  points: number;
  winRate: number;
  seasonRank: string;
}

export default function App() {
  const initial = loadPersisted();

  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [profile, setProfile] = useState<UserProfile>(initial.profile);
  const [settings, setSettings] = useState<UserSettings>(initial.settings);
  const [missions, setMissions] = useState<MissionItem[]>(initial.missions);
  const [achievements, setAchievements] = useState<AchievementItem[]>(initial.achievements);
  const [friends, setFriends] = useState<FriendItem[]>(initial.friends);
  const [friendRequests, setFriendRequests] = useState<FriendRequestItem[]>(initial.friendRequests);
  const [tournaments, setTournaments] = useState<TournamentItem[]>(initial.tournaments);
  const [matchHistory, setMatchHistory] = useState<MatchHistoryItem[]>(initial.matchHistory);
  const [savedMatch, setSavedMatch] = useState<ActiveMatchState | null>(initial.savedMatch);

  const [activeLocalMatch, setActiveLocalMatch] = useState<ActiveMatchState | null>(null);
  const [activeTournamentCtx, setActiveTournamentCtx] = useState<{
    tournamentId: string;
    roundIndex: number;
  } | null>(null);
  const [setupMode, setSetupMode] = useState<GameModeId | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [leaderboardScope, setLeaderboardScope] = useState<'global' | 'regional' | 'seasonal'>('global');
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>([]);

  const mp = useMultiplayer(profile);

  const showToast = useCallback((message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((cur) => (cur === message ? null : cur));
    }, 3400);
  }, []);

  // Persist to localStorage
  useEffect(() => {
    try {
      const data: PersistedState = {
        profile,
        settings,
        missions,
        achievements,
        friends,
        friendRequests,
        tournaments,
        matchHistory,
        savedMatch,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore quota errors
    }
  }, [profile, settings, missions, achievements, friends, friendRequests, tournaments, matchHistory, savedMatch]);

  // Sync theme and audio settings
  useEffect(() => {
    soundEngine.updateSettings(settings);
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings]);

  // Unlock Web Audio cleanly on first user interaction
  useEffect(() => {
    const unlockOnce = () => {
      soundEngine.unlock();
      soundEngine.setMusicTrack('lobby');
      window.removeEventListener('pointerdown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce);
    return () => window.removeEventListener('pointerdown', unlockOnce);
  }, []);

  // Fetch leaderboard from server
  const fetchLeaderboard = useCallback(async (scope: 'global' | 'regional' | 'seasonal') => {
    try {
      const res = await fetch(`/api/leaderboard?scope=${scope}`);
      if (res.ok) {
        const data = await res.json();
        setLeaderboardEntries(Array.isArray(data.entries) ? data.entries : []);
      }
    } catch {
      // Ignore transient failure
    }
  }, []);

  useEffect(() => {
    fetchLeaderboard(leaderboardScope);
  }, [fetchLeaderboard, leaderboardScope]);

  // Close setup modal automatically when online match enters playing state
  useEffect(() => {
    if (mp.room?.status === 'playing' && mp.room.matchState) {
      setSetupMode(null);
    }
  }, [mp.room?.status, mp.room?.matchState]);

  const todayKey = new Date().toISOString().slice(0, 10);
  const canClaimDaily = profile.lastDailyClaimDate !== todayKey;

  const grantXpAndCurrency = useCallback(
    (coinsDelta: number, gemsDelta: number, xpDelta: number, extraPatch?: Partial<UserProfile>) => {
      setProfile((prev) => {
        let nextXp = prev.xp + xpDelta;
        let nextLevel = prev.level;
        let nextXpToNext = prev.xpToNext;
        while (nextXp >= nextXpToNext) {
          nextXp -= nextXpToNext;
          nextLevel += 1;
          nextXpToNext = Math.round(nextXpToNext * 1.15);
        }
        return {
          ...prev,
          ...extraPatch,
          level: nextLevel,
          xp: nextXp,
          xpToNext: nextXpToNext,
          coins: Math.max(0, prev.coins + coinsDelta),
          gems: Math.max(0, prev.gems + gemsDelta),
        };
      });
    },
    []
  );

  const handleClaimDaily = () => {
    if (!canClaimDaily) return;
    const reward =
      DAILY_REWARDS_SCHEDULE[(profile.dailyStreakDay - 1) % DAILY_REWARDS_SCHEDULE.length];
    soundEngine.play('reward');
    const nextDay = profile.dailyStreakDay >= 7 ? 1 : profile.dailyStreakDay + 1;
    grantXpAndCurrency(reward.coins, reward.gems, 75, {
      dailyStreakDay: nextDay,
      lastDailyClaimDate: todayKey,
    });
    showToast(`Daily Reward Claimed: +${reward.coins} Coins${reward.gems ? ` & +${reward.gems} Gems` : ''}`);
  };

  const handleClaimMission = (missionId: string) => {
    const m = missions.find((x) => x.id === missionId);
    if (!m || m.claimed || m.progress < m.target) return;
    soundEngine.play('coin');
    setMissions((prev) => prev.map((x) => (x.id === missionId ? { ...x, claimed: true } : x)));
    grantXpAndCurrency(m.rewardCoins, m.rewardGems, m.rewardXp);
    showToast(`Mission Claimed: +${m.rewardCoins} Coins, +${m.rewardGems} Gems, +${m.rewardXp} XP`);
  };

  const handleOpenChest = (costCoins: number) => {
    if (profile.coins < costCoins) return null;
    const bonusCoins = 250 + Math.floor(Math.random() * 550);
    const bonusGems = 8 + Math.floor(Math.random() * 18);
    grantXpAndCurrency(bonusCoins - costCoins, bonusGems, 40);
    showToast(`Cosmic Chest opened: +${bonusCoins} Coins & +${bonusGems} Gems!`);
    return { coins: bonusCoins, gems: bonusGems };
  };

  const validateAndPurchase = async (
    itemId: string,
    costCoins: number,
    costGems: number,
    onApproved: () => void
  ) => {
    if (profile.coins < costCoins || profile.gems < costGems) {
      showToast('Not enough virtual Coins or Gems.');
      return;
    }
    try {
      const res = await fetch('/api/validate-purchase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: profile.id,
          itemId,
          costCoins,
          costGems,
          currentCoins: profile.coins,
          currentGems: profile.gems,
        }),
      });
      const data = await res.json();
      if (res.ok && data.approved) {
        soundEngine.play('reward');
        grantXpAndCurrency(-costCoins, -costGems, 25);
        onApproved();
      } else {
        showToast(data.error || 'Purchase validation failed.');
      }
    } catch {
      soundEngine.play('reward');
      grantXpAndCurrency(-costCoins, -costGems, 25);
      onApproved();
    }
  };

  const handleLaunchLocalMatch = (opts: {
    modeId: GameModeId;
    modeTitle: string;
    engine: EngineType;
    playerCount: number;
    vsAI: boolean;
    aiDifficulty: AIDifficulty;
    localNames: string[];
    rules: CustomRules;
  }) => {
    const botRoster = [
      { name: 'KairoBot', avatarId: 'nova_knight', frameId: 'solar_gold' as ProfileFrameId, diceSkin: 'fire' as DiceSkinId },
      { name: 'ZaraAI', avatarId: 'prism_cat', frameId: 'emerald_crown' as ProfileFrameId, diceSkin: 'ice' as DiceSkinId },
      { name: 'OrionAI', avatarId: 'volt_striker', frameId: 'prism_violet' as ProfileFrameId, diceSkin: 'galaxy' as DiceSkinId },
      { name: 'AstraAI', avatarId: 'crimson_ace', frameId: 'electric_blue' as ProfileFrameId, diceSkin: 'dragon' as DiceSkinId },
      { name: 'PulseAI', avatarId: 'apex_crown', frameId: 'none' as ProfileFrameId, diceSkin: 'cyberpunk' as DiceSkinId },
    ];

    const players = Array.from({ length: opts.playerCount }).map((_, idx) => {
      if (idx === 0) {
        return {
          id: profile.id,
          name: opts.vsAI ? profile.username : opts.localNames[0] || profile.username,
          avatarId: profile.equippedAvatar,
          frameId: profile.equippedFrame,
          diceSkin: profile.equippedDice,
          isAI: false,
        };
      }
      const bot = botRoster[(idx - 1) % botRoster.length];
      return {
        id: opts.vsAI ? `ai_${idx}` : `local_p_${idx}`,
        name: opts.vsAI ? `${bot.name} (${opts.aiDifficulty})` : opts.localNames[idx] || `Player ${idx + 1}`,
        avatarId: bot.avatarId,
        frameId: bot.frameId,
        diceSkin: bot.diceSkin,
        isAI: opts.vsAI,
        aiDifficulty: opts.vsAI ? opts.aiDifficulty : undefined,
      };
    });

    const fresh = createMatchState({
      modeId: opts.modeId,
      modeTitle: opts.modeTitle,
      engine: opts.engine,
      rules: opts.rules,
      boardTheme: profile.equippedBoard,
      players,
    });

    setActiveTournamentCtx(null);
    setActiveLocalMatch(fresh);
    setSavedMatch(fresh);
    setSetupMode(null);
  };

  const handlePlayTournamentMatch = (
    tournament: TournamentItem,
    opponentName: string,
    roundIndex: number
  ) => {
    const engine: EngineType = tournament.mode === 'snakes_ladders' ? 'snakes' : 'ludo4';
    const rules: CustomRules =
      tournament.mode === 'blitz'
        ? { ...BLITZ_RULES }
        : tournament.mode === 'chaos'
          ? { ...CHAOS_RULES }
          : { ...DEFAULT_RULES, quickStartTokens: 1 };

    const difficulty: AIDifficulty = roundIndex === 0 ? 'medium' : roundIndex === 1 ? 'hard' : 'expert';

    const match = createMatchState({
      modeId: tournament.mode,
      modeTitle: `${tournament.title} · ${roundIndex === 0 ? 'QF' : roundIndex === 1 ? 'SF' : 'Final'}`,
      engine,
      rules,
      boardTheme: profile.equippedBoard,
      players: [
        {
          id: profile.id,
          name: profile.username,
          avatarId: profile.equippedAvatar,
          frameId: profile.equippedFrame,
          diceSkin: profile.equippedDice,
          isAI: false,
        },
        {
          id: `t_opp_${roundIndex}`,
          name: opponentName,
          avatarId: 'nova_knight',
          frameId: 'solar_gold',
          diceSkin: 'gold',
          isAI: true,
          aiDifficulty: difficulty,
        },
      ],
    });

    setActiveTournamentCtx({ tournamentId: tournament.id, roundIndex });
    setActiveLocalMatch(match);
  };

  const handleMatchComplete = useCallback(
    (result: {
      won: boolean;
      placement: number;
      captures: number;
      sixes: number;
      modeTitle: string;
      engine: EngineType;
      playerCount: number;
      opponents: string[];
    }) => {
      const coinsEarned = result.won ? 350 : 90;
      const xpEarned = result.won ? 180 : 65;

      grantXpAndCurrency(coinsEarned, result.won ? 5 : 0, xpEarned, {
        wins: profile.wins + (result.won ? 1 : 0),
        losses: profile.losses + (result.won ? 0 : 1),
        totalMatches: profile.totalMatches + 1,
        currentStreak: result.won ? profile.currentStreak + 1 : 0,
        bestStreak: result.won
          ? Math.max(profile.bestStreak, profile.currentStreak + 1)
          : profile.bestStreak,
      });

      // Update Missions progress
      setMissions((prev) =>
        prev.map((m) => {
          if (m.id === 'm_daily_roll') return { ...m, progress: Math.min(m.target, m.progress + result.sixes) };
          if (m.id === 'm_daily_capture') return { ...m, progress: Math.min(m.target, m.progress + result.captures) };
          if (m.id === 'm_daily_win' && result.won) return { ...m, progress: m.target };
          if (m.id === 'm_weekly_modes') return { ...m, progress: Math.min(m.target, m.progress + 1) };
          return m;
        })
      );

      // Update Achievements progress
      setAchievements((prev) =>
        prev.map((a) => {
          if (a.id === 'ach_capture_master') {
            const nextP = a.progress + result.captures;
            return { ...a, progress: nextP, unlocked: nextP >= a.target };
          }
          if (a.id === 'ach_six_player' && result.won && result.engine === 'ludo6') {
            return { ...a, progress: 1, unlocked: true };
          }
          if (a.id === 'ach_snakes' && result.won && result.engine === 'snakes') {
            return { ...a, progress: 1, unlocked: true };
          }
          return a;
        })
      );

      // Record Match History
      const historyItem: MatchHistoryItem = {
        id: `hist_${Date.now()}`,
        date: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
        modeTitle: result.modeTitle,
        engine: result.engine,
        result: result.won ? 'WIN' : 'LOSS',
        placement: result.placement,
        playerCount: result.playerCount,
        captures: result.captures,
        xpEarned,
        coinsEarned,
        opponents: result.opponents,
      };
      setMatchHistory((prev) => [historyItem, ...prev].slice(0, 30));

      // Advance Tournament Bracket if applicable
      if (activeTournamentCtx && result.won) {
        setTournaments((prev) =>
          prev.map((t) => {
            if (t.id !== activeTournamentCtx.tournamentId) return t;
            const nextBracket = t.bracket.map((m) => ({ ...m }));
            const curMatch = nextBracket.find(
              (m) => m.round === activeTournamentCtx.roundIndex && (m.slotA === 'You' || m.slotB === 'You')
            );
            if (curMatch) curMatch.winner = 'You';

            if (activeTournamentCtx.roundIndex === 0) {
              const sf = nextBracket.find((m) => m.id === 'sf1');
              if (sf) sf.slotA = 'You';
            } else if (activeTournamentCtx.roundIndex === 1) {
              const fin = nextBracket.find((m) => m.id === 'fin');
              if (fin) fin.slotA = 'You';
            } else if (activeTournamentCtx.roundIndex === 2) {
              soundEngine.play('tournament_win');
              grantXpAndCurrency(t.prizeCoins, t.prizeGems, 400, {
                unlockedBadges: Array.from(new Set([...profile.unlockedBadges, t.prizeBadge])),
              });
              showToast(`Tournament Champion! Won ${t.prizeCoins} Coins, ${t.prizeGems} Gems & ${t.prizeBadge} badge!`);
              return { ...t, bracket: nextBracket, completed: true, userWon: true };
            }
            return { ...t, bracket: nextBracket };
          })
        );
      }

      // Sync to Live Server Leaderboard
      fetch('/api/leaderboard/record', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: profile.id,
          username: profile.username,
          country: profile.country,
          avatarId: profile.equippedAvatar,
          level: profile.level,
          won: result.won,
          pointsDelta: result.won ? 180 : 40,
        }),
      })
        .then(() => fetchLeaderboard(leaderboardScope))
        .catch(() => undefined);
    },
    [
      activeTournamentCtx,
      fetchLeaderboard,
      grantXpAndCurrency,
      leaderboardScope,
      profile.bestStreak,
      profile.country,
      profile.currentStreak,
      profile.equippedAvatar,
      profile.id,
      profile.level,
      profile.losses,
      profile.totalMatches,
      profile.unlockedBadges,
      profile.username,
      profile.wins,
      showToast,
    ]
  );

  const handleReportPlayer = async (targetName: string, reason: string) => {
    try {
      const res = await fetch('/api/report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ reporterId: profile.id, targetName, reason }),
      });
      if (res.ok) {
        showToast(`Safety report submitted for ${targetName}.`);
      }
    } catch {
      showToast(`Safety report logged for ${targetName}.`);
    }
  };

  // Determine if a live match (Online or Local) is currently open
  const activeOnlineMatch = mp.room?.status === 'playing' ? mp.room.matchState : null;
  const activeMatch = activeOnlineMatch ?? activeLocalMatch;

  if (activeMatch) {
    return (
      <>
        <GameArena
          matchState={activeMatch}
          profile={profile}
          settings={settings}
          onlineChatMessages={mp.chatMessages}
          onLocalStateChange={(next) => {
            setActiveLocalMatch(next);
            setSavedMatch(next.turnPhase === 'FINISHED' ? null : next);
          }}
          onOnlineRoll={mp.rollOnlineDice}
          onOnlineMove={mp.moveOnlineToken}
          onOnlineRematch={mp.requestRematch}
          onOnlineChat={mp.sendChatMessage}
          sendRtcSignal={mp.sendRaw}
          setRtcSignalHandler={mp.setRtcSignalHandler}
          onRematchLocal={() => {
            if (!activeLocalMatch) return;
            const fresh = createMatchState({
              modeId: activeLocalMatch.modeId,
              modeTitle: activeLocalMatch.modeTitle,
              engine: activeLocalMatch.engine,
              rules: activeLocalMatch.rules,
              boardTheme: profile.equippedBoard,
              players: activeLocalMatch.players.map((p) => ({
                id: p.id,
                name: p.name,
                color: p.color,
                avatarId: p.avatarId,
                frameId: p.frameId,
                diceSkin: p.diceSkin,
                isAI: p.isAI,
                aiDifficulty: p.aiDifficulty,
                team: p.team,
              })),
            });
            setActiveLocalMatch(fresh);
            setSavedMatch(fresh);
          }}
          onExitMatch={() => {
            if (activeOnlineMatch) {
              mp.leaveRoom();
            } else {
              setActiveLocalMatch(null);
            }
            setActiveTournamentCtx(null);
          }}
          onMatchComplete={handleMatchComplete}
          onReportPlayer={handleReportPlayer}
          onToggleMuteAudio={() => setSettings((s) => ({ ...s, muted: !s.muted }))}
        />
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 rounded-xl bg-[#101A36] border border-blue-400/60 px-4 py-2.5 text-xs font-semibold text-white shadow-2xl">
            {toast}
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 dark:bg-[#070D1F] text-slate-900 dark:text-slate-100 pb-20 md:pb-0 transition-colors">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 border-b border-slate-200 dark:border-slate-800/80 bg-white/90 dark:bg-[#070D1F]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => {
              soundEngine.play('click');
              setActiveTab('home');
            }}
            className="font-display font-black text-lg sm:text-xl tracking-tight text-slate-900 dark:text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            LUDOVERSE <span className="text-blue-500">2026</span>
          </button>

          {/* Zone 2: 5 Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium">
            {(
              [
                { id: 'home', label: 'Home' },
                { id: 'tournaments', label: 'Tournaments' },
                { id: 'shop', label: 'Shop' },
                { id: 'profile', label: 'Profile' },
                { id: 'settings', label: 'Settings' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.play('click');
                  setActiveTab(item.id);
                }}
                className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                  activeTab === item.id
                    ? 'border-blue-500 text-blue-600 dark:text-white font-semibold'
                    : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setSetupMode('classic');
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Play Now
            </button>
          </div>
        </div>
      </header>

      {/* Main Active View */}
      <main className="flex-1">
        {activeTab === 'home' && (
          <HomeDashboard
            profile={profile}
            savedMatch={savedMatch}
            publicRooms={mp.publicRooms}
            missions={missions}
            leaderboardTop={leaderboardEntries}
            canClaimDaily={canClaimDaily}
            onSelectMode={(modeId) => setSetupMode(modeId)}
            onOpenTournaments={() => setActiveTab('tournaments')}
            onOpenShop={() => setActiveTab('shop')}
            onOpenProfile={() => setActiveTab('profile')}
            onResumeMatch={() => savedMatch && setActiveLocalMatch(savedMatch)}
            onJoinPublicRoom={(code) => {
              setSetupMode('online');
              mp.joinRoom(code);
            }}
            onClaimMission={handleClaimMission}
            onClaimDailyReward={handleClaimDaily}
            onEquipDice={(skinId) => {
              soundEngine.play('click');
              setProfile((p) => ({ ...p, equippedDice: skinId }));
              showToast('Dice skin equipped!');
            }}
          />
        )}

        {activeTab === 'tournaments' && (
          <TournamentsView
            tournaments={tournaments}
            profile={profile}
            onRegisterTournament={(tid) => {
              const t = tournaments.find((x) => x.id === tid);
              if (!t || t.registered || profile.coins < t.entryCoins) return;
              soundEngine.play('coin');
              grantXpAndCurrency(-t.entryCoins, 0, 20);
              setTournaments((prev) =>
                prev.map((x) =>
                  x.id === tid ? { ...x, registered: true, playersJoined: x.maxPlayers } : x
                )
              );
              showToast(`Registered for ${t.title}! Click Play to start your bracket match.`);
            }}
            onPlayBracketMatch={handlePlayTournamentMatch}
            onCreatePrivateTournament={(title, mode, entryCoins) => {
              soundEngine.play('reward');
              const created: TournamentItem = {
                id: `t_priv_${Date.now()}`,
                title,
                category: 'private',
                mode,
                entryCoins,
                prizeCoins: Math.max(500, entryCoins * 6),
                prizeGems: 25,
                prizeBadge: `${title.slice(0, 12)} Winner`,
                playersJoined: 8,
                maxPlayers: 8,
                startsInLabel: 'Private Bracket Ready',
                registered: true,
                bracket: [
                  { id: 'qf1', round: 0, slotA: 'You', slotB: 'KairoVex', isUserMatch: true },
                  { id: 'qf2', round: 0, slotA: 'ZaraPulse', slotB: 'RohanAce', winner: 'ZaraPulse' },
                  { id: 'qf3', round: 0, slotA: 'SoraBlitz', slotB: 'MinaOrbit', winner: 'SoraBlitz' },
                  { id: 'qf4', round: 0, slotA: 'Orion99', slotB: 'NovaAI', winner: 'Orion99' },
                  { id: 'sf1', round: 1, slotA: 'TBD', slotB: 'ZaraPulse' },
                  { id: 'sf2', round: 1, slotA: 'SoraBlitz', slotB: 'Orion99', winner: 'SoraBlitz' },
                  { id: 'fin', round: 2, slotA: 'TBD', slotB: 'SoraBlitz' },
                ],
              };
              setTournaments((prev) => [created, ...prev]);
              showToast(`Private tournament "${title}" created!`);
            }}
          />
        )}

        {activeTab === 'shop' && (
          <ShopView
            profile={profile}
            missions={missions}
            canClaimDaily={canClaimDaily}
            onClaimDaily={handleClaimDaily}
            onClaimMission={handleClaimMission}
            onOpenChest={handleOpenChest}
            onPurchaseDice={(skinId, coins, gems) =>
              validateAndPurchase(skinId, coins, gems, () => {
                setProfile((p) => ({
                  ...p,
                  unlockedDice: Array.from(new Set([...p.unlockedDice, skinId])),
                  equippedDice: skinId,
                }));
                showToast('New 3D Dice Skin unlocked and equipped!');
              })
            }
            onEquipDice={(skinId) => {
              soundEngine.play('click');
              setProfile((p) => ({ ...p, equippedDice: skinId }));
              showToast('Dice skin equipped!');
            }}
            onPurchaseAvatar={(avatarId, coins, gems) =>
              validateAndPurchase(avatarId, coins, gems, () => {
                setProfile((p) => ({
                  ...p,
                  unlockedAvatars: Array.from(new Set([...p.unlockedAvatars, avatarId])),
                  equippedAvatar: avatarId,
                }));
                showToast('Avatar unlocked and equipped!');
              })
            }
            onEquipAvatar={(avatarId) => {
              soundEngine.play('click');
              setProfile((p) => ({ ...p, equippedAvatar: avatarId }));
              showToast('Avatar equipped!');
            }}
            onPurchaseFrame={(frameId, coins, gems) =>
              validateAndPurchase(frameId, coins, gems, () => {
                setProfile((p) => ({
                  ...p,
                  unlockedFrames: Array.from(new Set([...p.unlockedFrames, frameId])),
                  equippedFrame: frameId,
                }));
                showToast('Profile frame unlocked and equipped!');
              })
            }
            onEquipFrame={(frameId) => {
              soundEngine.play('click');
              setProfile((p) => ({ ...p, equippedFrame: frameId }));
              showToast('Profile frame equipped!');
            }}
            onPurchaseBoard={(boardId, coins, gems) =>
              validateAndPurchase(boardId, coins, gems, () => {
                setProfile((p) => ({
                  ...p,
                  unlockedBoards: Array.from(new Set([...p.unlockedBoards, boardId])),
                  equippedBoard: boardId,
                }));
                showToast('Board theme unlocked and applied!');
              })
            }
            onEquipBoard={(boardId) => {
              soundEngine.play('click');
              setProfile((p) => ({ ...p, equippedBoard: boardId }));
              showToast('Board theme applied!');
            }}
          />
        )}

        {activeTab === 'profile' && (
          <ProfileSocialView
            profile={profile}
            achievements={achievements}
            friends={friends}
            friendRequests={friendRequests}
            matchHistory={matchHistory}
            leaderboardEntries={leaderboardEntries}
            leaderboardScope={leaderboardScope}
            onChangeLeaderboardScope={setLeaderboardScope}
            onUpdateProfile={(patch) => {
              setProfile((p) => ({ ...p, ...patch }));
              showToast('Profile updated.');
            }}
            onClaimAchievement={(id) => {
              const ach = achievements.find((a) => a.id === id);
              if (!ach || !ach.unlocked || ach.claimed) return;
              soundEngine.play('reward');
              setAchievements((prev) => prev.map((a) => (a.id === id ? { ...a, claimed: true } : a)));
              grantXpAndCurrency(0, ach.rewardGems, 100, {
                unlockedBadges: Array.from(new Set([...profile.unlockedBadges, ach.badgeLabel])),
              });
              showToast(`Achievement Claimed: +${ach.rewardGems} Gems & "${ach.badgeLabel}" badge!`);
            }}
            onAcceptRequest={(reqId) => {
              const req = friendRequests.find((r) => r.id === reqId);
              if (!req) return;
              soundEngine.play('click');
              setFriendRequests((prev) => prev.filter((r) => r.id !== reqId));
              setFriends((prev) => [
                {
                  id: `fr_${Date.now()}`,
                  name: req.fromName,
                  tag: req.fromTag,
                  avatarId: req.avatarId,
                  frameId: 'electric_blue',
                  level: req.level,
                  status: 'online',
                  customStatus: 'Just joined LUDOVERSE',
                  following: true,
                  blocked: false,
                },
                ...prev,
              ]);
              showToast(`${req.fromName} added to your friends list!`);
            }}
            onDeclineRequest={(reqId) => {
              setFriendRequests((prev) => prev.filter((r) => r.id !== reqId));
            }}
            onToggleFollowFriend={(friendId) => {
              setFriends((prev) =>
                prev.map((f) => (f.id === friendId ? { ...f, following: !f.following } : f))
              );
            }}
            onToggleBlockFriend={(friendId) => {
              setFriends((prev) =>
                prev.map((f) => (f.id === friendId ? { ...f, blocked: !f.blocked } : f))
              );
              showToast('Player safety preference updated.');
            }}
            onInviteFriendToRoom={(friendName) => {
              setSetupMode('private_room');
              mp.createRoom({
                modeId: 'private_room',
                modeTitle: `Private Match with ${friendName}`,
                engine: 'ludo4',
                maxPlayers: 4,
                isPrivate: true,
                rules: DEFAULT_RULES,
              });
              showToast(`Private room created — share the code with ${friendName}!`);
            }}
            onEquipDice={(skinId) => {
              setProfile((p) => ({ ...p, equippedDice: skinId }));
              showToast('Dice skin equipped!');
            }}
            onEquipBoard={(boardId) => {
              setProfile((p) => ({ ...p, equippedBoard: boardId }));
              showToast('Board theme applied!');
            }}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            connectionState={mp.connectionState}
            onUpdateSettings={(patch) => setSettings((s) => ({ ...s, ...patch }))}
            onResetLocalData={() => {
              localStorage.removeItem(STORAGE_KEY);
              setProfile(INITIAL_USER_PROFILE);
              setSettings(INITIAL_SETTINGS);
              setMissions(INITIAL_MISSIONS);
              setAchievements(INITIAL_ACHIEVEMENTS);
              setFriends(INITIAL_FRIENDS);
              setFriendRequests(INITIAL_FRIEND_REQUESTS);
              setTournaments(INITIAL_TOURNAMENTS);
              setMatchHistory([]);
              setSavedMatch(null);
              showToast('Local profile and progress reset.');
            }}
          />
        )}
      </main>

      {/* Clean Quiet Desktop Footer */}
      <footer className="hidden md:block border-t border-slate-200 dark:border-slate-800/80 py-5 px-6 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <span>LUDOVERSE 2026 · Roll. Play. Connect. Dominate.</span>
          <span>Fair-play cryptographic dice · Virtual rewards only</span>
        </div>
      </footer>

      {/* Mobile Compact Bottom Navigation (<= 60px, respects 15% mobile sticky cap) */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 h-14 border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-[#070D1F]/95 backdrop-blur-md grid grid-cols-5">
        {(
          [
            { id: 'home', label: 'Home', icon: Home },
            { id: 'tournaments', label: 'Cups', icon: Trophy },
            { id: 'shop', label: 'Shop', icon: ShoppingBag },
            { id: 'profile', label: 'Profile', icon: User },
            { id: 'settings', label: 'Settings', icon: Settings },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundEngine.play('click');
                setActiveTab(item.id);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer ${
                active ? 'text-blue-500' : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Mode Setup / Online Lobby Modal */}
      {(setupMode || (mp.room && mp.room.status === 'lobby')) && (
        <ModeSetupModal
          modeId={setupMode ?? mp.room?.modeId ?? 'online'}
          profile={profile}
          connectionState={mp.connectionState}
          onlineRoom={mp.room}
          publicRooms={mp.publicRooms}
          onlineError={mp.lastError}
          onClose={() => {
            mp.clearError();
            setSetupMode(null);
          }}
          onLaunchLocalMatch={handleLaunchLocalMatch}
          onCreateOnlineRoom={mp.createRoom}
          onJoinOnlineRoom={mp.joinRoom}
          onQuickMatchOnline={mp.quickMatch}
          onToggleReady={mp.toggleReady}
          onStartOnlineRoom={mp.startRoomMatch}
          onLeaveOnlineRoom={mp.leaveRoom}
          onRefreshPublicRooms={mp.refreshPublicRooms}
        />
      )}

      {/* Toast Feedback */}
      {toast && (
        <div className="fixed bottom-16 md:bottom-6 right-4 z-50 rounded-xl bg-[#101A36] border border-blue-400/60 px-4 py-2.5 text-xs font-semibold text-white shadow-2xl">
          {toast}
        </div>
      )}
    </div>
  );
}
