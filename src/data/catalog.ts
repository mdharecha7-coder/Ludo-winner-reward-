import type {
  AchievementItem,
  BoardThemeId,
  CustomRules,
  DiceSkinId,
  FriendItem,
  FriendRequestItem,
  MissionItem,
  PlayerColor,
  ProfileFrameId,
  TournamentItem,
  UserProfile,
  UserSettings,
} from '../types/game';

export const ASSETS = {
  heroArena: '/src/assets/images/ludoverse_hero_arena_1796667904720.jpg',
  emblemLogo: '/src/assets/images/ludoverse_emblem_logo_1796667903602.jpg',
  avatarCyberFox: '/src/assets/images/avatar_cyber_fox_1796667904345.jpg',
  avatarNovaKnight: '/src/assets/images/avatar_nova_knight_1796667906298.jpg',
  avatarPrismCat: '/src/assets/images/avatar_prism_cat_1796667906848.jpg',
  snakesArt: '/src/assets/images/snakes_ladders_art_1796667907234.jpg',
} as const;

export const PLAYER_COLOR_META: Record<
  PlayerColor,
  {
    name: string;
    hex: string;
    darkHex: string;
    lightHex: string;
    glow: string;
    bgClass: string;
    textClass: string;
    ringClass: string;
    symbol: string;
  }
> = {
  red: {
    name: 'Crimson',
    hex: '#EF4444',
    darkHex: '#991B1B',
    lightHex: '#FCA5A5',
    glow: 'rgba(239,68,68,0.55)',
    bgClass: 'bg-red-500',
    textClass: 'text-red-400',
    ringClass: 'ring-red-400',
    symbol: 'R',
  },
  green: {
    name: 'Emerald',
    hex: '#10B981',
    darkHex: '#065F46',
    lightHex: '#6EE7B7',
    glow: 'rgba(16,185,129,0.55)',
    bgClass: 'bg-emerald-500',
    textClass: 'text-emerald-400',
    ringClass: 'ring-emerald-400',
    symbol: 'G',
  },
  yellow: {
    name: 'Solar',
    hex: '#F59E0B',
    darkHex: '#92400E',
    lightHex: '#FDE68A',
    glow: 'rgba(245,158,11,0.55)',
    bgClass: 'bg-amber-500',
    textClass: 'text-amber-400',
    ringClass: 'ring-amber-400',
    symbol: 'Y',
  },
  blue: {
    name: 'Sapphire',
    hex: '#3B82F6',
    darkHex: '#1E40AF',
    lightHex: '#93C5FD',
    glow: 'rgba(59,130,246,0.55)',
    bgClass: 'bg-blue-500',
    textClass: 'text-blue-400',
    ringClass: 'ring-blue-400',
    symbol: 'B',
  },
  purple: {
    name: 'Violet',
    hex: '#A855F7',
    darkHex: '#581C87',
    lightHex: '#D8B4FE',
    glow: 'rgba(168,85,247,0.55)',
    bgClass: 'bg-purple-500',
    textClass: 'text-purple-400',
    ringClass: 'ring-purple-400',
    symbol: 'P',
  },
  cyan: {
    name: 'Aqua',
    hex: '#06B6D4',
    darkHex: '#155E75',
    lightHex: '#67E8F9',
    glow: 'rgba(6,182,212,0.55)',
    bgClass: 'bg-cyan-500',
    textClass: 'text-cyan-400',
    ringClass: 'ring-cyan-400',
    symbol: 'C',
  },
};

export interface DiceSkinCatalogItem {
  id: DiceSkinId;
  name: string;
  rarity: 'Starter' | 'Rare' | 'Epic' | 'Legendary' | 'Seasonal 2026';
  tier: 'Free' | 'Virtual Coins' | 'Virtual Gems';
  priceCoins: number;
  priceGems: number;
  faceBg: string;
  borderColor: string;
  pipColor: string;
  sixPipColor: string;
  glowShadow: string;
  description: string;
}

export const DICE_SKINS: DiceSkinCatalogItem[] = [
  {
    id: 'classic',
    name: 'Ivory Classic',
    rarity: 'Starter',
    tier: 'Free',
    priceCoins: 0,
    priceGems: 0,
    faceBg: 'linear-gradient(145deg, #ffffff 0%, #e2e8f0 100%)',
    borderColor: '#cbd5e1',
    pipColor: '#0f172a',
    sixPipColor: '#dc2626',
    glowShadow: '0 8px 24px rgba(15, 23, 42, 0.35)',
    description: 'Clean precision tournament die with crisp crimson six pips.',
  },
  {
    id: 'neon',
    name: 'Neon Pulse',
    rarity: 'Rare',
    tier: 'Virtual Coins',
    priceCoins: 600,
    priceGems: 0,
    faceBg: 'linear-gradient(145deg, #0b1636 0%, #172554 100%)',
    borderColor: '#38bdf8',
    pipColor: '#38bdf8',
    sixPipColor: '#f472b6',
    glowShadow: '0 0 22px rgba(56, 189, 248, 0.55)',
    description: 'Electric cobalt shell with razor-bright sky and magenta pips.',
  },
  {
    id: 'fire',
    name: 'Inferno Forge',
    rarity: 'Rare',
    tier: 'Virtual Coins',
    priceCoins: 900,
    priceGems: 0,
    faceBg: 'linear-gradient(145deg, #450a0a 0%, #991b1b 55%, #ea580c 100%)',
    borderColor: '#fb923c',
    pipColor: '#fef08a',
    sixPipColor: '#ffffff',
    glowShadow: '0 0 22px rgba(249, 115, 22, 0.6)',
    description: 'Molten ember core forged for high-stakes capture streaks.',
  },
  {
    id: 'ice',
    name: 'Cryo Glacier',
    rarity: 'Rare',
    tier: 'Virtual Coins',
    priceCoins: 900,
    priceGems: 0,
    faceBg: 'linear-gradient(145deg, #ecfeff 0%, #a5f3fc 55%, #38bdf8 100%)',
    borderColor: '#e0f2fe',
    pipColor: '#0c4a6e',
    sixPipColor: '#0284c7',
    glowShadow: '0 0 22px rgba(103, 232, 249, 0.55)',
    description: 'Frosted sapphire crystal with sharp sub-zero clarity.',
  },
  {
    id: 'galaxy',
    name: 'Nebula Drift',
    rarity: 'Epic',
    tier: 'Virtual Coins',
    priceCoins: 1500,
    priceGems: 0,
    faceBg: 'linear-gradient(135deg, #1e1b4b 0%, #4c1d95 55%, #831843 100%)',
    borderColor: '#c084fc',
    pipColor: '#f5d0fe',
    sixPipColor: '#fde047',
    glowShadow: '0 0 24px rgba(192, 132, 252, 0.6)',
    description: 'Deep starfield enamel laced with golden supernova sixes.',
  },
  {
    id: 'dragon',
    name: 'Jade Dragon',
    rarity: 'Epic',
    tier: 'Virtual Coins',
    priceCoins: 1800,
    priceGems: 0,
    faceBg: 'linear-gradient(145deg, #022c22 0%, #065f46 60%, #10b981 100%)',
    borderColor: '#facc15',
    pipColor: '#fde047',
    sixPipColor: '#fef08a',
    glowShadow: '0 0 24px rgba(16, 185, 129, 0.55)',
    description: 'Imperial emerald lacquer edged in brushed tournament gold.',
  },
  {
    id: 'gold',
    name: '24K Sovereign',
    rarity: 'Legendary',
    tier: 'Virtual Gems',
    priceCoins: 0,
    priceGems: 45,
    faceBg: 'linear-gradient(145deg, #fef08a 0%, #eab308 50%, #a16207 100%)',
    borderColor: '#fef9c3',
    pipColor: '#422006',
    sixPipColor: '#7f1d1d',
    glowShadow: '0 0 26px rgba(234, 179, 8, 0.65)',
    description: 'Championship bullion finish crafted for tournament winners.',
  },
  {
    id: 'diamond',
    name: 'Prism Diamond',
    rarity: 'Legendary',
    tier: 'Virtual Gems',
    priceCoins: 0,
    priceGems: 65,
    faceBg: 'linear-gradient(135deg, #f8fafc 0%, #dbeafe 45%, #e0e7ff 100%)',
    borderColor: '#93c5fd',
    pipColor: '#1d4ed8',
    sixPipColor: '#7c3aed',
    glowShadow: '0 0 28px rgba(147, 197, 253, 0.7)',
    description: 'Faceted clear crystal die with prismatic sapphire pips.',
  },
  {
    id: 'cyberpunk',
    name: 'Cyber Volt 26',
    rarity: 'Epic',
    tier: 'Virtual Coins',
    priceCoins: 1600,
    priceGems: 0,
    faceBg: 'linear-gradient(145deg, #18181b 0%, #27272a 100%)',
    borderColor: '#a3e635',
    pipColor: '#a3e635',
    sixPipColor: '#f43f5e',
    glowShadow: '0 0 24px rgba(163, 230, 53, 0.55)',
    description: 'Carbon matte body accented with electric lime circuitry.',
  },
  {
    id: 'eclipse2026',
    name: 'Eclipse 2026',
    rarity: 'Seasonal 2026',
    tier: 'Virtual Gems',
    priceCoins: 0,
    priceGems: 80,
    faceBg: 'linear-gradient(135deg, #090d1e 0%, #1e3a8a 45%, #d97706 100%)',
    borderColor: '#fbbf24',
    pipColor: '#fef3c7',
    sixPipColor: '#38bdf8',
    glowShadow: '0 0 28px rgba(251, 191, 36, 0.65)',
    description: 'Limited Season 2026 commemorative corona edition die.',
  },
];

export interface AvatarCatalogItem {
  id: string;
  name: string;
  image?: string;
  accent: string;
  initials: string;
  tier: 'Free' | 'Virtual Coins' | 'Virtual Gems';
  priceCoins: number;
  priceGems: number;
}

export const AVATARS: AvatarCatalogItem[] = [
  {
    id: 'cyber_fox',
    name: 'Cyber Fox',
    image: ASSETS.avatarCyberFox,
    accent: '#38bdf8',
    initials: 'CF',
    tier: 'Free',
    priceCoins: 0,
    priceGems: 0,
  },
  {
    id: 'nova_knight',
    name: 'Nova Knight',
    image: ASSETS.avatarNovaKnight,
    accent: '#f59e0b',
    initials: 'NK',
    tier: 'Free',
    priceCoins: 0,
    priceGems: 0,
  },
  {
    id: 'prism_cat',
    name: 'Prism Lynx',
    image: ASSETS.avatarPrismCat,
    accent: '#10b981',
    initials: 'PL',
    tier: 'Virtual Coins',
    priceCoins: 750,
    priceGems: 0,
  },
  {
    id: 'apex_crown',
    name: 'Apex Crest',
    image: ASSETS.emblemLogo,
    accent: '#8b5cf6',
    initials: 'AC',
    tier: 'Virtual Gems',
    priceCoins: 0,
    priceGems: 35,
  },
  {
    id: 'crimson_ace',
    name: 'Crimson Ace',
    accent: '#ef4444',
    initials: 'CA',
    tier: 'Free',
    priceCoins: 0,
    priceGems: 0,
  },
  {
    id: 'volt_striker',
    name: 'Volt Striker',
    accent: '#06b6d4',
    initials: 'VS',
    tier: 'Virtual Coins',
    priceCoins: 500,
    priceGems: 0,
  },
];

export interface ProfileFrameCatalogItem {
  id: ProfileFrameId;
  name: string;
  ringStyle: string;
  tier: 'Free' | 'Virtual Coins' | 'Virtual Gems';
  priceCoins: number;
  priceGems: number;
}

export const PROFILE_FRAMES: ProfileFrameCatalogItem[] = [
  {
    id: 'none',
    name: 'Standard Rim',
    ringStyle: 'ring-2 ring-slate-600/80',
    tier: 'Free',
    priceCoins: 0,
    priceGems: 0,
  },
  {
    id: 'electric_blue',
    name: 'Electric Surge',
    ringStyle: 'ring-2 ring-blue-400 shadow-[0_0_16px_rgba(59,130,246,0.65)]',
    tier: 'Free',
    priceCoins: 0,
    priceGems: 0,
  },
  {
    id: 'solar_gold',
    name: 'Solar Champion',
    ringStyle: 'ring-2 ring-amber-400 shadow-[0_0_18px_rgba(245,158,11,0.7)]',
    tier: 'Virtual Coins',
    priceCoins: 1000,
    priceGems: 0,
  },
  {
    id: 'prism_violet',
    name: 'Prism Hyperdrive',
    ringStyle: 'ring-2 ring-fuchsia-400 shadow-[0_0_18px_rgba(217,70,239,0.7)]',
    tier: 'Virtual Gems',
    priceCoins: 0,
    priceGems: 30,
  },
  {
    id: 'emerald_crown',
    name: 'Emerald Sovereign',
    ringStyle: 'ring-2 ring-emerald-400 shadow-[0_0_18px_rgba(16,185,129,0.7)]',
    tier: 'Virtual Coins',
    priceCoins: 1200,
    priceGems: 0,
  },
];

export interface BoardThemeCatalogItem {
  id: BoardThemeId;
  name: string;
  description: string;
  tier: 'Free' | 'Virtual Coins' | 'Virtual Gems';
  priceCoins: number;
  priceGems: number;
  boardBg: string;
  cellBg: string;
  cellStroke: string;
  safeCellBg: string;
  yardInnerBg: string;
}

export const BOARD_THEMES: BoardThemeCatalogItem[] = [
  {
    id: 'cyber_navy',
    name: 'Cyber Navy 2026',
    description: 'Deep indigo glass grid with luminous safe stars and crisp tracks.',
    tier: 'Free',
    priceCoins: 0,
    priceGems: 0,
    boardBg: '#0B132B',
    cellBg: '#131E3A',
    cellStroke: '#25355D',
    safeCellBg: '#1D2E57',
    yardInnerBg: '#0F1831',
  },
  {
    id: 'royal_velvet',
    name: 'Royal Velvet',
    description: 'Tournament slate felt with high-contrast ivory playing squares.',
    tier: 'Free',
    priceCoins: 0,
    priceGems: 0,
    boardBg: '#181828',
    cellBg: '#F1F5F9',
    cellStroke: '#CBD5E1',
    safeCellBg: '#E2E8F0',
    yardInnerBg: '#FFFFFF',
  },
  {
    id: 'emerald_temple',
    name: 'Emerald Sanctuary',
    description: 'Deep jade arena with golden star sanctums and obsidian borders.',
    tier: 'Virtual Coins',
    priceCoins: 1400,
    priceGems: 0,
    boardBg: '#04241D',
    cellBg: '#09382E',
    cellStroke: '#155E4E',
    safeCellBg: '#114B3E',
    yardInnerBg: '#062C24',
  },
  {
    id: 'golden_palace',
    name: 'Golden Citadel',
    description: 'Warm obsidian and champagne gold championship tabletop.',
    tier: 'Virtual Gems',
    priceCoins: 0,
    priceGems: 50,
    boardBg: '#1C1409',
    cellBg: '#2B2010',
    cellStroke: '#57411F',
    safeCellBg: '#3D2E16',
    yardInnerBg: '#22190C',
  },
];

export const QUICK_CHAT_MESSAGES = [
  'GG!',
  'Nice move!',
  'Lucky six!',
  'Almost there!',
  'Revenge!',
  "Let's go!",
  'Close call!',
  'Watch out!',
];

export const MATCH_EMOTES = [
  { id: 'fire', label: 'On Fire', symbol: '🔥' },
  { id: 'crown', label: 'Crown', symbol: '👑' },
  { id: 'dice', label: 'Big Six', symbol: '🎲' },
  { id: 'clap', label: 'Respect', symbol: '👏' },
  { id: 'shock', label: 'Whoa', symbol: '😱' },
  { id: 'laugh', label: 'Haha', symbol: '😎' },
  { id: 'bolt', label: 'Blitz', symbol: '⚡' },
  { id: 'target', label: 'Sniped', symbol: '🎯' },
];

export const MATCH_STICKERS = [
  { id: 's1', title: 'SIX STREAK', accent: 'from-amber-500 to-orange-600' },
  { id: 's2', title: 'CAPTURED!', accent: 'from-rose-500 to-red-600' },
  { id: 's3', title: 'SAFE ZONE', accent: 'from-emerald-500 to-teal-600' },
  { id: 's4', title: 'CLUTCH WIN', accent: 'from-blue-500 to-indigo-600' },
];

export const DEFAULT_RULES: CustomRules = {
  exactHomeEntry: true,
  threeSixesPenalty: true,
  bonusRollOnSix: true,
  bonusRollOnCapture: true,
  safeStarsEnabled: true,
  quickStartTokens: 0,
  turnTimerSeconds: 20,
  matchTimeLimitSeconds: 0,
  chaosMode: false,
  teamMode: false,
};

export const BLITZ_RULES: CustomRules = {
  ...DEFAULT_RULES,
  quickStartTokens: 1,
  turnTimerSeconds: 12,
  matchTimeLimitSeconds: 180,
};

export const CHAOS_RULES: CustomRules = {
  ...DEFAULT_RULES,
  quickStartTokens: 1,
  turnTimerSeconds: 15,
  chaosMode: true,
};

export const TEAM_RULES: CustomRules = {
  ...DEFAULT_RULES,
  teamMode: true,
  turnTimerSeconds: 20,
};

export const INITIAL_USER_PROFILE: UserProfile = {
  id: 'usr_' + Math.random().toString(36).slice(2, 10),
  username: 'NovaStriker',
  tag: '#2026',
  country: 'Global',
  customStatus: 'Ready for Blitz Ludo',
  level: 14,
  xp: 640,
  xpToNext: 1000,
  coins: 3250,
  gems: 95,
  wins: 24,
  losses: 11,
  totalMatches: 35,
  currentStreak: 3,
  bestStreak: 7,
  dailyStreakDay: 3,
  lastDailyClaimDate: null,
  equippedAvatar: 'cyber_fox',
  equippedFrame: 'electric_blue',
  equippedDice: 'neon',
  equippedBoard: 'cyber_navy',
  unlockedAvatars: ['cyber_fox', 'nova_knight', 'crimson_ace'],
  unlockedFrames: ['none', 'electric_blue'],
  unlockedDice: ['classic', 'neon'],
  unlockedBoards: ['cyber_navy', 'royal_velvet'],
  unlockedBadges: ['Founder 2026', 'Six Hunter', 'Blitz Tactician'],
  blockedUserIds: [],
  mutedUserIds: [],
};

export const INITIAL_SETTINGS: UserSettings = {
  masterVolume: 0.75,
  musicVolume: 0.35,
  sfxVolume: 0.85,
  muted: false,
  vibration: true,
  theme: 'dark',
  language: 'en',
  reducedMotion: false,
  highContrastTokens: false,
  autoMoveSingleOption: false,
  allowFriendRequests: true,
  allowVoiceInvites: true,
  showOnlineStatus: true,
  notificationsEnabled: true,
};

export const INITIAL_MISSIONS: MissionItem[] = [
  {
    id: 'm_daily_roll',
    title: 'Roll 5 Sixes',
    description: 'Land a six on the die 5 times across any game mode.',
    period: 'daily',
    progress: 2,
    target: 5,
    rewardCoins: 350,
    rewardGems: 5,
    rewardXp: 120,
    claimed: false,
  },
  {
    id: 'm_daily_capture',
    title: 'Precision Capture',
    description: 'Send 2 opponent tokens back to their base.',
    period: 'daily',
    progress: 1,
    target: 2,
    rewardCoins: 450,
    rewardGems: 8,
    rewardXp: 150,
    claimed: false,
  },
  {
    id: 'm_daily_win',
    title: 'Arena Victor',
    description: 'Finish 1st place in any Ludo or Snakes & Ladders match.',
    period: 'daily',
    progress: 0,
    target: 1,
    rewardCoins: 600,
    rewardGems: 10,
    rewardXp: 200,
    claimed: false,
  },
  {
    id: 'm_weekly_modes',
    title: 'Multiverse Explorer',
    description: 'Play 3 matches across Classic, 6-Player, or Snakes & Ladders.',
    period: 'weekly',
    progress: 1,
    target: 3,
    rewardCoins: 1500,
    rewardGems: 25,
    rewardXp: 450,
    claimed: false,
  },
];

export const INITIAL_ACHIEVEMENTS: AchievementItem[] = [
  {
    id: 'ach_first_win',
    title: 'Crown Claimed',
    description: 'Win your first match in LUDOVERSE 2026.',
    badgeLabel: 'Arena Victor',
    progress: 1,
    target: 1,
    rewardGems: 15,
    unlocked: true,
    claimed: false,
  },
  {
    id: 'ach_capture_master',
    title: 'Tactical Interceptor',
    description: 'Capture 10 opponent tokens in Ludo matches.',
    badgeLabel: 'Interceptor',
    progress: 6,
    target: 10,
    rewardGems: 25,
    unlocked: false,
    claimed: false,
  },
  {
    id: 'ach_six_player',
    title: 'Hexagon Legend',
    description: 'Win a 6-Player Hexagonal Ludo match.',
    badgeLabel: 'Hex Champion',
    progress: 0,
    target: 1,
    rewardGems: 30,
    unlocked: false,
    claimed: false,
  },
  {
    id: 'ach_snakes',
    title: 'Ladder Climber',
    description: 'Reach square 100 first in Snakes & Ladders.',
    badgeLabel: 'Summit Runner',
    progress: 0,
    target: 1,
    rewardGems: 20,
    unlocked: false,
    claimed: false,
  },
];

export const INITIAL_FRIENDS: FriendItem[] = [
  {
    id: 'fr_1',
    name: 'KairoVex',
    tag: '#4102',
    avatarId: 'nova_knight',
    frameId: 'solar_gold',
    level: 22,
    status: 'online',
    customStatus: 'Hosting 4P Classic',
    following: true,
    blocked: false,
  },
  {
    id: 'fr_2',
    name: 'ZaraPulse',
    tag: '#8891',
    avatarId: 'prism_cat',
    frameId: 'emerald_crown',
    level: 19,
    status: 'in_match',
    customStatus: 'In Blitz Tournament',
    following: true,
    blocked: false,
  },
  {
    id: 'fr_3',
    name: 'RohanAce',
    tag: '#1140',
    avatarId: 'volt_striker',
    frameId: 'electric_blue',
    level: 16,
    status: 'online',
    customStatus: 'Looking for Team Ludo',
    following: false,
    blocked: false,
  },
  {
    id: 'fr_4',
    name: 'MinaOrbit',
    tag: '#5520',
    avatarId: 'crimson_ace',
    frameId: 'none',
    level: 11,
    status: 'offline',
    customStatus: 'Back tonight',
    following: false,
    blocked: false,
  },
];

export const INITIAL_FRIEND_REQUESTS: FriendRequestItem[] = [
  {
    id: 'req_1',
    fromName: 'SoraBlitz',
    fromTag: '#7731',
    avatarId: 'prism_cat',
    level: 18,
  },
  {
    id: 'req_2',
    fromName: 'DevKnight',
    fromTag: '#3094',
    avatarId: 'nova_knight',
    level: 25,
  },
];

export const INITIAL_TOURNAMENTS: TournamentItem[] = [
  {
    id: 't_daily_blitz',
    title: 'Neon Blitz Cup',
    category: 'daily',
    mode: 'blitz',
    entryCoins: 250,
    prizeCoins: 2500,
    prizeGems: 35,
    prizeBadge: 'Blitz Champion',
    playersJoined: 7,
    maxPlayers: 8,
    startsInLabel: 'Open Now',
    registered: false,
    bracket: [
      { id: 'qf1', round: 0, slotA: 'You', slotB: 'KairoBot', isUserMatch: true },
      { id: 'qf2', round: 0, slotA: 'ZaraPulse', slotB: 'VexPro', winner: 'ZaraPulse' },
      { id: 'qf3', round: 0, slotA: 'RohanAce', slotB: 'LunaX', winner: 'RohanAce' },
      { id: 'qf4', round: 0, slotA: 'Orion99', slotB: 'TacticalAI', winner: 'Orion99' },
      { id: 'sf1', round: 1, slotA: 'TBD', slotB: 'ZaraPulse' },
      { id: 'sf2', round: 1, slotA: 'RohanAce', slotB: 'Orion99', winner: 'RohanAce' },
      { id: 'fin', round: 2, slotA: 'TBD', slotB: 'RohanAce' },
    ],
  },
  {
    id: 't_weekly_grand',
    title: 'LUDOVERSE Weekly Grand',
    category: 'weekly',
    mode: 'classic',
    entryCoins: 500,
    prizeCoins: 6000,
    prizeGems: 80,
    prizeBadge: 'Grand Master 26',
    playersJoined: 7,
    maxPlayers: 8,
    startsInLabel: 'Registration Open',
    registered: false,
    bracket: [
      { id: 'qf1', round: 0, slotA: 'You', slotB: 'AstraAI', isUserMatch: true },
      { id: 'qf2', round: 0, slotA: 'MinaOrbit', slotB: 'Zenith', winner: 'Zenith' },
      { id: 'qf3', round: 0, slotA: 'CyberKing', slotB: 'Pulse7', winner: 'CyberKing' },
      { id: 'qf4', round: 0, slotA: 'Solaris', slotB: 'EchoAI', winner: 'Solaris' },
      { id: 'sf1', round: 1, slotA: 'TBD', slotB: 'Zenith' },
      { id: 'sf2', round: 1, slotA: 'CyberKing', slotB: 'Solaris', winner: 'CyberKing' },
      { id: 'fin', round: 2, slotA: 'TBD', slotB: 'CyberKing' },
    ],
  },
  {
    id: 't_knockout_chaos',
    title: 'Chaos Knockout Series',
    category: 'knockout',
    mode: 'chaos',
    entryCoins: 300,
    prizeCoins: 3500,
    prizeGems: 50,
    prizeBadge: 'Chaos Ruler',
    playersJoined: 7,
    maxPlayers: 8,
    startsInLabel: 'Instant Bracket',
    registered: false,
    bracket: [
      { id: 'qf1', round: 0, slotA: 'You', slotB: 'ChaosBot', isUserMatch: true },
      { id: 'qf2', round: 0, slotA: 'Jolt26', slotB: 'Nyx', winner: 'Jolt26' },
      { id: 'qf3', round: 0, slotA: 'Blaze', slotB: 'Kora', winner: 'Blaze' },
      { id: 'qf4', round: 0, slotA: 'Drift', slotB: 'Valkyrie', winner: 'Valkyrie' },
      { id: 'sf1', round: 1, slotA: 'TBD', slotB: 'Jolt26' },
      { id: 'sf2', round: 1, slotA: 'Blaze', slotB: 'Valkyrie', winner: 'Valkyrie' },
      { id: 'fin', round: 2, slotA: 'TBD', slotB: 'Valkyrie' },
    ],
  },
  {
    id: 't_snakes_climb',
    title: 'Summit Snakes Invitational',
    category: 'leaderboard',
    mode: 'snakes_ladders',
    entryCoins: 150,
    prizeCoins: 1800,
    prizeGems: 25,
    prizeBadge: 'Serpent Ace',
    playersJoined: 7,
    maxPlayers: 8,
    startsInLabel: 'Live Season',
    registered: false,
    bracket: [
      { id: 'qf1', round: 0, slotA: 'You', slotB: 'SerpentAI', isUserMatch: true },
      { id: 'qf2', round: 0, slotA: 'Nova', slotB: 'Rift', winner: 'Nova' },
      { id: 'qf3', round: 0, slotA: 'Apex', slotB: 'Kite', winner: 'Apex' },
      { id: 'qf4', round: 0, slotA: 'Spark', slotB: 'Flux', winner: 'Flux' },
      { id: 'sf1', round: 1, slotA: 'TBD', slotB: 'Nova' },
      { id: 'sf2', round: 1, slotA: 'Apex', slotB: 'Flux', winner: 'Apex' },
      { id: 'fin', round: 2, slotA: 'TBD', slotB: 'Apex' },
    ],
  },
];

export const DAILY_REWARDS_SCHEDULE = [
  { day: 1, label: 'Day 1', coins: 250, gems: 0 },
  { day: 2, label: 'Day 2', coins: 400, gems: 5 },
  { day: 3, label: 'Day 3', coins: 600, gems: 10 },
  { day: 4, label: 'Day 4', coins: 800, gems: 15 },
  { day: 5, label: 'Day 5', coins: 1000, gems: 20 },
  { day: 6, label: 'Day 6', coins: 1400, gems: 25 },
  { day: 7, label: 'Day 7 Jackpot', coins: 2500, gems: 60 },
];
