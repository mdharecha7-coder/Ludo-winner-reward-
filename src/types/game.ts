export type PlayerColor4 = 'red' | 'green' | 'yellow' | 'blue';
export type PlayerColor6 = 'red' | 'green' | 'yellow' | 'blue' | 'purple' | 'cyan';
export type PlayerColor = PlayerColor6;

export type AIDifficulty = 'easy' | 'medium' | 'hard' | 'expert';

export type GameModeId =
  | 'classic'
  | 'blitz'
  | 'six_player'
  | 'snakes_ladders'
  | 'team'
  | 'chaos'
  | 'computer'
  | 'pass_play'
  | 'online'
  | 'private_room'
  | 'quick_match'
  | 'custom';

export type EngineType = 'ludo4' | 'ludo6' | 'snakes';

export type DiceSkinId =
  | 'classic'
  | 'neon'
  | 'fire'
  | 'ice'
  | 'galaxy'
  | 'dragon'
  | 'gold'
  | 'diamond'
  | 'cyberpunk'
  | 'eclipse2026';

export type BoardThemeId = 'cyber_navy' | 'royal_velvet' | 'emerald_temple' | 'golden_palace';

export type ProfileFrameId = 'none' | 'electric_blue' | 'solar_gold' | 'prism_violet' | 'emerald_crown';

export interface CustomRules {
  exactHomeEntry: boolean;
  threeSixesPenalty: boolean;
  bonusRollOnSix: boolean;
  bonusRollOnCapture: boolean;
  safeStarsEnabled: boolean;
  quickStartTokens: number; // 0 = all in base, 1 = start with 1 token out
  turnTimerSeconds: number; // 0 = unlimited, 12 = blitz, 20 = standard
  matchTimeLimitSeconds: number; // 0 = unlimited, 180 = 3m blitz
  chaosMode: boolean;
  teamMode: boolean;
}

export interface TokenState {
  id: number; // 0..3
  progress: number; // -1 = base, 0..50 = main track (0..76 for 6p), 51..55 = home stretch, 56 = home (82 for 6p)
}

export interface PlayerSlot {
  id: string;
  name: string;
  color: PlayerColor;
  avatarId: string;
  frameId: ProfileFrameId;
  diceSkin: DiceSkinId;
  isAI: boolean;
  aiDifficulty?: AIDifficulty;
  team?: 'A' | 'B';
  connected: boolean;
  ready: boolean;
  tokens: TokenState[]; // used for Ludo4 & Ludo6
  snakePosition: number; // 0..100 used for Snakes & Ladders
  finishedOrder: number | null; // 1 = 1st place, 2 = 2nd, etc.
  captures: number;
  sixesRolled: number;
}

export type ChaosEventType =
  | 'NONE'
  | 'SHIELD_ROUND'
  | 'TURBO_PLUS_ONE'
  | 'DOUBLE_BONUS'
  | 'LUCKY_EXIT';

export interface ChaosEvent {
  type: ChaosEventType;
  title: string;
  description: string;
  turnsRemaining: number;
}

export interface MatchEventLog {
  id: string;
  timestamp: number;
  text: string;
  color?: PlayerColor;
  kind: 'roll' | 'move' | 'capture' | 'home' | 'ladder' | 'snake' | 'chaos' | 'win' | 'system';
}

export interface ActiveMatchState {
  matchId: string;
  roomCode?: string;
  isOnline: boolean;
  engine: EngineType;
  modeId: GameModeId;
  modeTitle: string;
  boardTheme: BoardThemeId;
  rules: CustomRules;
  players: PlayerSlot[];
  currentTurnIndex: number;
  turnPhase: 'WAITING_ROLL' | 'ROLLING' | 'SELECTING_TOKEN' | 'ANIMATING' | 'FINISHED';
  diceValue: number | null;
  consecutiveSixes: number;
  legalTokenIds: number[];
  winnerIds: string[]; // player IDs in finish order
  winningTeam?: 'A' | 'B';
  turnTimeLeft: number;
  matchTimeLeft: number;
  turnCount: number;
  chaosEvent: ChaosEvent;
  lastCaptureAt?: {
    row: number;
    col: number;
    color: PlayerColor;
    id: number;
  };
  lastLadderOrSnake?: {
    from: number;
    to: number;
    type: 'ladder' | 'snake';
    playerColor: PlayerColor;
    id: number;
  };
  events: MatchEventLog[];
}

export interface ChatEmoteMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderColor?: PlayerColor;
  kind: 'quick_chat' | 'emote' | 'sticker';
  content: string;
  timestamp: number;
}

export interface MatchHistoryItem {
  id: string;
  date: string;
  modeTitle: string;
  engine: EngineType;
  result: 'WIN' | 'LOSS';
  placement: number;
  playerCount: number;
  captures: number;
  xpEarned: number;
  coinsEarned: number;
  opponents: string[];
}

export interface MissionItem {
  id: string;
  title: string;
  description: string;
  period: 'daily' | 'weekly';
  progress: number;
  target: number;
  rewardCoins: number;
  rewardGems: number;
  rewardXp: number;
  claimed: boolean;
}

export interface AchievementItem {
  id: string;
  title: string;
  description: string;
  badgeLabel: string;
  progress: number;
  target: number;
  rewardGems: number;
  unlocked: boolean;
  claimed: boolean;
}

export interface FriendItem {
  id: string;
  name: string;
  tag: string;
  avatarId: string;
  frameId: ProfileFrameId;
  level: number;
  status: 'online' | 'in_match' | 'offline';
  customStatus: string;
  following: boolean;
  blocked: boolean;
}

export interface FriendRequestItem {
  id: string;
  fromName: string;
  fromTag: string;
  avatarId: string;
  level: number;
}

export interface TournamentMatch {
  id: string;
  round: number; // 0 = QF, 1 = SF, 2 = Final
  slotA: string;
  slotB: string;
  winner?: string;
  isUserMatch?: boolean;
}

export interface TournamentItem {
  id: string;
  title: string;
  category: 'daily' | 'weekly' | 'knockout' | 'leaderboard' | 'private';
  mode: GameModeId;
  entryCoins: number;
  prizeCoins: number;
  prizeGems: number;
  prizeBadge: string;
  playersJoined: number;
  maxPlayers: number;
  startsInLabel: string;
  registered: boolean;
  completed?: boolean;
  userWon?: boolean;
  bracket: TournamentMatch[];
}

export interface UserSettings {
  masterVolume: number;
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  vibration: boolean;
  theme: 'dark' | 'light';
  language: 'en' | 'es' | 'hi' | 'fr';
  reducedMotion: boolean;
  highContrastTokens: boolean;
  autoMoveSingleOption: boolean;
  allowFriendRequests: boolean;
  allowVoiceInvites: boolean;
  showOnlineStatus: boolean;
  notificationsEnabled: boolean;
}

export interface UserProfile {
  id: string;
  username: string;
  tag: string;
  country: string;
  customStatus: string;
  level: number;
  xp: number;
  xpToNext: number;
  coins: number;
  gems: number;
  wins: number;
  losses: number;
  totalMatches: number;
  currentStreak: number;
  bestStreak: number;
  dailyStreakDay: number;
  lastDailyClaimDate: string | null;
  equippedAvatar: string;
  equippedFrame: ProfileFrameId;
  equippedDice: DiceSkinId;
  equippedBoard: BoardThemeId;
  unlockedAvatars: string[];
  unlockedFrames: ProfileFrameId[];
  unlockedDice: DiceSkinId[];
  unlockedBoards: BoardThemeId[];
  unlockedBadges: string[];
  blockedUserIds: string[];
  mutedUserIds: string[];
}

export interface PublicRoomSummary {
  roomCode: string;
  hostName: string;
  modeId: GameModeId;
  modeTitle: string;
  engine: EngineType;
  maxPlayers: number;
  currentPlayers: number;
  status: 'lobby' | 'playing';
  isPrivate: boolean;
}
