import type {
  ActiveMatchState,
  CustomRules,
  PlayerColor6,
  PlayerSlot,
} from '../types/game';
import { findNextActivePlayerIndex } from './ludoEngine';

export const LUDO6_COLORS: PlayerColor6[] = ['red', 'green', 'yellow', 'blue', 'purple', 'cyan'];

export const LUDO6_TRACK_LENGTH = 78; // 13 cells per arm * 6 arms
export const LUDO6_HOME_PROGRESS = 82; // 0..76 on track (77 cells), 77..81 home stretch (5 cells), 82 home

export const LUDO6_START_OFFSET: Record<PlayerColor6, number> = {
  red: 8,
  green: 21,
  yellow: 34,
  blue: 47,
  purple: 60,
  cyan: 73,
};

// 12 safe cells: each arm's start cell (k*13 + 8) and star cell (k*13 + 3)
export const LUDO6_SAFE_INDICES = new Set<number>([
  3, 8, 16, 21, 29, 34, 42, 47, 55, 60, 68, 73,
]);

export interface HexPoint {
  x: number;
  y: number;
  armIndex: number;
  isStar?: boolean;
  isStartColor?: PlayerColor6;
}

/**
 * Generates exact 2D SVG coordinates in a 600x600 viewBox for all 78 outer track cells,
 * 6 home stretches (5 cells each), 6 base yards (4 slots each), and 6 home arrival points.
 */
export function buildHexBoardGeometry() {
  const cx = 300;
  const cy = 300;
  const innerRadius = 86;
  const stepSize = 31;
  const laneSpacing = 24;

  const armAnglesDeg = [-150, -90, -30, 30, 90, 150];

  const polarCell = (armIdx: number, step: number, lane: number): { x: number; y: number } => {
    const rad = (armAnglesDeg[armIdx] * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    // Clockwise perpendicular vector
    const px = -dy;
    const py = dx;
    const r = innerRadius + (step - 1) * stepSize;
    return {
      x: cx + dx * r + px * (lane * laneSpacing),
      y: cy + dy * r + py * (lane * laneSpacing),
    };
  };

  const mainTrack: HexPoint[] = [];
  for (let arm = 0; arm < 6; arm++) {
    // 6 outgoing cells on left lane (-1), steps 1..6
    for (let step = 1; step <= 6; step++) {
      const idx = arm * 13 + (step - 1);
      const pt = polarCell(arm, step, -1);
      mainTrack.push({
        ...pt,
        armIndex: arm,
        isStar: LUDO6_SAFE_INDICES.has(idx),
      });
    }
    // Tip cell (lane 0, step 6) = arm home entry turn
    const tip = polarCell(arm, 6, 0);
    mainTrack.push({
      ...tip,
      armIndex: arm,
      isStar: false,
    });
    // 6 incoming cells on right lane (+1), steps 6..1
    for (let step = 6; step >= 1; step--) {
      const idx = arm * 13 + 7 + (6 - step);
      const pt = polarCell(arm, step, 1);
      mainTrack.push({
        ...pt,
        armIndex: arm,
        isStar: LUDO6_SAFE_INDICES.has(idx),
        isStartColor: idx === LUDO6_START_OFFSET[LUDO6_COLORS[arm]] ? LUDO6_COLORS[arm] : undefined,
      });
    }
  }

  const homeColumns: Record<PlayerColor6, Array<{ x: number; y: number }>> = {
    red: [],
    green: [],
    yellow: [],
    blue: [],
    purple: [],
    cyan: [],
  };

  const baseYards: Record<PlayerColor6, { cx: number; cy: number; slots: Array<{ x: number; y: number }> }> = {
    red: { cx: 0, cy: 0, slots: [] },
    green: { cx: 0, cy: 0, slots: [] },
    yellow: { cx: 0, cy: 0, slots: [] },
    blue: { cx: 0, cy: 0, slots: [] },
    purple: { cx: 0, cy: 0, slots: [] },
    cyan: { cx: 0, cy: 0, slots: [] },
  };

  const homeGoals: Record<PlayerColor6, { x: number; y: number }> = {
    red: { x: 0, y: 0 },
    green: { x: 0, y: 0 },
    yellow: { x: 0, y: 0 },
    blue: { x: 0, y: 0 },
    purple: { x: 0, y: 0 },
    cyan: { x: 0, y: 0 },
  };

  for (let arm = 0; arm < 6; arm++) {
    const color = LUDO6_COLORS[arm];
    for (let step = 5; step >= 1; step--) {
      homeColumns[color].push(polarCell(arm, step, 0));
    }

    // Place home yard nicely in the wedge between arm and arm+1
    const wedgeDeg = armAnglesDeg[arm] + 30;
    const wRad = (wedgeDeg * Math.PI) / 180;
    const yardR = 202;
    const yx = cx + Math.cos(wRad) * yardR;
    const yy = cy + Math.sin(wRad) * yardR;
    const off = 15;
    baseYards[color] = {
      cx: yx,
      cy: yy,
      slots: [
        { x: yx - off, y: yy - off },
        { x: yx + off, y: yy - off },
        { x: yx - off, y: yy + off },
        { x: yx + off, y: yy + off },
      ],
    };

    const gRad = (armAnglesDeg[arm] * Math.PI) / 180;
    homeGoals[color] = {
      x: cx + Math.cos(gRad) * 34,
      y: cy + Math.sin(gRad) * 34,
    };
  }

  return { mainTrack, homeColumns, baseYards, homeGoals, armAnglesDeg };
}

export const HEX_GEOMETRY = buildHexBoardGeometry();

export function getLudo6TrackIndex(color: PlayerColor6, progress: number): number | null {
  if (progress < 0 || progress > 76) return null;
  return (LUDO6_START_OFFSET[color] + progress) % LUDO6_TRACK_LENGTH;
}

export function getLudo6TokenPoint(
  color: PlayerColor6,
  tokenId: number,
  progress: number
): { x: number; y: number } {
  if (progress < 0) {
    return HEX_GEOMETRY.baseYards[color].slots[tokenId] ?? HEX_GEOMETRY.baseYards[color].slots[0];
  }
  if (progress <= 76) {
    const idx = (LUDO6_START_OFFSET[color] + progress) % LUDO6_TRACK_LENGTH;
    return HEX_GEOMETRY.mainTrack[idx];
  }
  if (progress <= 81) {
    return HEX_GEOMETRY.homeColumns[color][progress - 77];
  }
  return HEX_GEOMETRY.homeGoals[color];
}

export function getLudo6LegalTokenIds(
  player: PlayerSlot,
  diceValue: number,
  rules: CustomRules
): number[] {
  const legal: number[] = [];
  for (const token of player.tokens) {
    if (token.progress === LUDO6_HOME_PROGRESS) continue;
    if (token.progress === -1) {
      if (diceValue === 6) legal.push(token.id);
      continue;
    }
    const target = token.progress + diceValue;
    if (!rules.exactHomeEntry || target <= LUDO6_HOME_PROGRESS) {
      legal.push(token.id);
    }
  }
  return legal;
}

export function applyLudo6DiceRoll(state: ActiveMatchState, diceValue: number): ActiveMatchState {
  const player = state.players[state.currentTurnIndex];
  if (!player || state.turnPhase === 'FINISHED') return state;

  const nextSixes = diceValue === 6 ? state.consecutiveSixes + 1 : 0;
  const updatedPlayers = state.players.map((p, idx) =>
    idx === state.currentTurnIndex
      ? { ...p, sixesRolled: p.sixesRolled + (diceValue === 6 ? 1 : 0) }
      : p
  );

  if (state.rules.threeSixesPenalty && nextSixes >= 3) {
    const nextIdx = findNextActivePlayerIndex(updatedPlayers, state.currentTurnIndex);
    return {
      ...state,
      players: updatedPlayers,
      diceValue,
      consecutiveSixes: 0,
      legalTokenIds: [],
      currentTurnIndex: nextIdx,
      turnPhase: 'WAITING_ROLL',
      turnTimeLeft: state.rules.turnTimerSeconds,
      turnCount: state.turnCount + 1,
      events: [
        {
          id: `ev6_${Date.now()}_${Math.random()}`,
          timestamp: Date.now(),
          text: `${player.name} rolled three 6s — turn skipped!`,
          color: player.color,
          kind: 'roll',
        },
        ...state.events.slice(0, 24),
      ],
    };
  }

  const legal = getLudo6LegalTokenIds(updatedPlayers[state.currentTurnIndex], diceValue, state.rules);
  if (legal.length === 0) {
    const nextIdx = findNextActivePlayerIndex(updatedPlayers, state.currentTurnIndex);
    return {
      ...state,
      players: updatedPlayers,
      diceValue,
      consecutiveSixes: 0,
      legalTokenIds: [],
      currentTurnIndex: nextIdx,
      turnPhase: 'WAITING_ROLL',
      turnTimeLeft: state.rules.turnTimerSeconds,
      turnCount: state.turnCount + 1,
      events: [
        {
          id: `ev6_${Date.now()}_${Math.random()}`,
          timestamp: Date.now(),
          text: `${player.name} rolled ${diceValue} — no legal moves.`,
          color: player.color,
          kind: 'roll',
        },
        ...state.events.slice(0, 24),
      ],
    };
  }

  return {
    ...state,
    players: updatedPlayers,
    diceValue,
    consecutiveSixes: nextSixes,
    legalTokenIds: legal,
    turnPhase: 'SELECTING_TOKEN',
    events: [
      {
        id: `ev6_${Date.now()}_${Math.random()}`,
        timestamp: Date.now(),
        text: `${player.name} rolled ${diceValue}!`,
        color: player.color,
        kind: 'roll',
      },
      ...state.events.slice(0, 24),
    ],
  };
}

export function applyLudo6TokenMove(
  state: ActiveMatchState,
  tokenId: number
): { nextState: ActiveMatchState; captured: boolean; reachedHome: boolean; playerWon: boolean } {
  if (state.turnPhase !== 'SELECTING_TOKEN' || state.diceValue === null) {
    return { nextState: state, captured: false, reachedHome: false, playerWon: false };
  }
  if (!state.legalTokenIds.includes(tokenId)) {
    return { nextState: state, captured: false, reachedHome: false, playerWon: false };
  }

  const activePlayer = state.players[state.currentTurnIndex];
  const color = activePlayer.color;
  const token = activePlayer.tokens.find((t) => t.id === tokenId);
  if (!token) return { nextState: state, captured: false, reachedHome: false, playerWon: false };

  const newProgress =
    token.progress === -1
      ? 0
      : Math.min(LUDO6_HOME_PROGRESS, token.progress + state.diceValue);

  const reachedHome = newProgress === LUDO6_HOME_PROGRESS;
  const landedIdx = getLudo6TrackIndex(color, newProgress);
  const isSafe = state.rules.safeStarsEnabled && landedIdx !== null && LUDO6_SAFE_INDICES.has(landedIdx);

  let captured = false;
  let capturedName = '';

  const updatedPlayers: PlayerSlot[] = state.players.map((p, idx) => {
    if (idx === state.currentTurnIndex) {
      return {
        ...p,
        tokens: p.tokens.map((t) => (t.id === tokenId ? { ...t, progress: newProgress } : t)),
      };
    }
    if (landedIdx !== null && !isSafe) {
      let hit = false;
      const nextTokens = p.tokens.map((opp) => {
        const oppIdx = getLudo6TrackIndex(p.color, opp.progress);
        if (oppIdx === landedIdx) {
          hit = true;
          return { ...opp, progress: -1 };
        }
        return opp;
      });
      if (hit) {
        captured = true;
        capturedName = p.name;
        return { ...p, tokens: nextTokens };
      }
    }
    return p;
  });

  if (captured) {
    updatedPlayers[state.currentTurnIndex] = {
      ...updatedPlayers[state.currentTurnIndex],
      captures: updatedPlayers[state.currentTurnIndex].captures + 1,
    };
  }

  const winnerIds = [...state.winnerIds];
  const movedPlayer = updatedPlayers[state.currentTurnIndex];
  let playerWon = false;

  if (movedPlayer.tokens.every((t) => t.progress === LUDO6_HOME_PROGRESS) && movedPlayer.finishedOrder === null) {
    updatedPlayers[state.currentTurnIndex] = {
      ...movedPlayer,
      finishedOrder: winnerIds.length + 1,
    };
    winnerIds.push(movedPlayer.id);
    playerWon = true;
  }

  const remaining = updatedPlayers.filter((p) => p.finishedOrder === null);
  const matchFinished = remaining.length <= 1;
  if (matchFinished && remaining.length === 1) {
    const idx = updatedPlayers.findIndex((p) => p.id === remaining[0].id);
    if (idx >= 0) {
      updatedPlayers[idx] = { ...updatedPlayers[idx], finishedOrder: winnerIds.length + 1 };
      winnerIds.push(remaining[0].id);
    }
  }

  const bonusRoll =
    !matchFinished &&
    !playerWon &&
    ((state.diceValue === 6 && state.rules.bonusRollOnSix) ||
      (captured && state.rules.bonusRollOnCapture) ||
      reachedHome);

  const nextIdx = matchFinished
    ? state.currentTurnIndex
    : bonusRoll
      ? state.currentTurnIndex
      : findNextActivePlayerIndex(updatedPlayers, state.currentTurnIndex);

  const newEvents = [...state.events];
  if (captured) {
    newEvents.unshift({
      id: `ev6_cap_${Date.now()}_${Math.random()}`,
      timestamp: Date.now(),
      text: `${activePlayer.name} captured ${capturedName}! Bonus roll!`,
      color: activePlayer.color,
      kind: 'capture',
    });
  } else if (reachedHome) {
    newEvents.unshift({
      id: `ev6_home_${Date.now()}_${Math.random()}`,
      timestamp: Date.now(),
      text: `${activePlayer.name} scored a token HOME!`,
      color: activePlayer.color,
      kind: 'home',
    });
  }

  return {
    nextState: {
      ...state,
      players: updatedPlayers,
      currentTurnIndex: nextIdx,
      turnPhase: matchFinished ? 'FINISHED' : 'WAITING_ROLL',
      diceValue: matchFinished ? state.diceValue : null,
      consecutiveSixes: bonusRoll && state.diceValue === 6 ? state.consecutiveSixes : 0,
      legalTokenIds: [],
      winnerIds,
      turnTimeLeft: state.rules.turnTimerSeconds,
      turnCount: state.turnCount + 1,
      events: newEvents.slice(0, 28),
    },
    captured,
    reachedHome,
    playerWon,
  };
}
