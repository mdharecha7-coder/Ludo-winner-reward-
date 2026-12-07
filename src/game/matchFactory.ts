import type {
  AIDifficulty,
  ActiveMatchState,
  BoardThemeId,
  CustomRules,
  DiceSkinId,
  EngineType,
  GameModeId,
  PlayerColor,
  PlayerSlot,
  ProfileFrameId,
} from '../types/game';

export interface CreateMatchOptions {
  modeId: GameModeId;
  modeTitle: string;
  engine: EngineType;
  rules: CustomRules;
  boardTheme: BoardThemeId;
  isOnline?: boolean;
  roomCode?: string;
  players: Array<{
    id: string;
    name: string;
    color?: PlayerColor;
    avatarId: string;
    frameId: ProfileFrameId;
    diceSkin: DiceSkinId;
    isAI: boolean;
    aiDifficulty?: AIDifficulty;
    team?: 'A' | 'B';
    connected?: boolean;
    ready?: boolean;
  }>;
}

export function getDefaultColorsForCount(engine: EngineType, count: number): PlayerColor[] {
  if (engine === 'ludo6') {
    return ['red', 'green', 'yellow', 'blue', 'purple', 'cyan'].slice(0, Math.max(2, Math.min(6, count))) as PlayerColor[];
  }
  if (count === 2) {
    // Opposite corners on 4-player board for fair balanced distance
    return ['red', 'yellow'];
  }
  if (count === 3) {
    return ['red', 'green', 'yellow'];
  }
  return ['red', 'green', 'yellow', 'blue'];
}

export function createMatchState(opts: CreateMatchOptions): ActiveMatchState {
  const defaultColors = getDefaultColorsForCount(opts.engine, opts.players.length);
  const quickStart = Math.max(0, Math.min(4, opts.rules.quickStartTokens || 0));

  const players: PlayerSlot[] = opts.players.map((p, idx) => {
    const color = p.color ?? defaultColors[idx] ?? 'red';
    const team: 'A' | 'B' | undefined = opts.rules.teamMode
      ? p.team ?? (idx % 2 === 0 ? 'A' : 'B')
      : undefined;

    return {
      id: p.id,
      name: p.name,
      color,
      avatarId: p.avatarId,
      frameId: p.frameId,
      diceSkin: p.diceSkin,
      isAI: p.isAI,
      aiDifficulty: p.aiDifficulty,
      team,
      connected: p.connected ?? true,
      ready: p.ready ?? true,
      tokens: [0, 1, 2, 3].map((tokenId) => ({
        id: tokenId,
        progress: tokenId < quickStart ? 0 : -1,
      })),
      snakePosition: 1,
      finishedOrder: null,
      captures: 0,
      sixesRolled: 0,
    };
  });

  return {
    matchId: `m_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    roomCode: opts.roomCode,
    isOnline: Boolean(opts.isOnline),
    engine: opts.engine,
    modeId: opts.modeId,
    modeTitle: opts.modeTitle,
    boardTheme: opts.boardTheme,
    rules: { ...opts.rules },
    players,
    currentTurnIndex: 0,
    turnPhase: 'WAITING_ROLL',
    diceValue: null,
    consecutiveSixes: 0,
    legalTokenIds: [],
    winnerIds: [],
    turnTimeLeft: opts.rules.turnTimerSeconds,
    matchTimeLeft: opts.rules.matchTimeLimitSeconds,
    turnCount: 0,
    chaosEvent: { type: 'NONE', title: '', description: '', turnsRemaining: 0 },
    events: [
      {
        id: `ev_start_${Date.now()}`,
        timestamp: Date.now(),
        text: `${opts.modeTitle} started! ${players[0]?.name ?? 'Player 1'} rolls first.`,
        color: players[0]?.color,
        kind: 'system',
      },
    ],
  };
}
