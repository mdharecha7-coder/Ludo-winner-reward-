import type { ActiveMatchState } from '../types/game';
import { findNextActivePlayerIndex } from './ludoEngine';

export interface BoardLink {
  from: number;
  to: number;
  type: 'ladder' | 'snake';
  color: string;
}

export const SNAKES_AND_LADDERS_LINKS: BoardLink[] = [
  // 8 Golden Ladders
  { from: 4, to: 25, type: 'ladder', color: '#F59E0B' },
  { from: 13, to: 46, type: 'ladder', color: '#FBBF24' },
  { from: 33, to: 49, type: 'ladder', color: '#F59E0B' },
  { from: 42, to: 63, type: 'ladder', color: '#FBBF24' },
  { from: 50, to: 69, type: 'ladder', color: '#F59E0B' },
  { from: 62, to: 81, type: 'ladder', color: '#FBBF24' },
  { from: 74, to: 92, type: 'ladder', color: '#F59E0B' },
  { from: 21, to: 39, type: 'ladder', color: '#FDE047' },

  // 8 Cyber Serpents
  { from: 27, to: 5, type: 'snake', color: '#10B981' },
  { from: 40, to: 3, type: 'snake', color: '#EF4444' },
  { from: 43, to: 18, type: 'snake', color: '#A855F7' },
  { from: 54, to: 31, type: 'snake', color: '#06B6D4' },
  { from: 66, to: 45, type: 'snake', color: '#10B981' },
  { from: 76, to: 58, type: 'snake', color: '#F43F5E' },
  { from: 89, to: 53, type: 'snake', color: '#8B5CF6' },
  { from: 99, to: 41, type: 'snake', color: '#EF4444' },
];

export const LINK_MAP = new Map<number, BoardLink>(
  SNAKES_AND_LADDERS_LINKS.map((link) => [link.from, link])
);

/**
 * Converts square 1..100 into (row 0..9 top-to-bottom, col 0..9 left-to-right)
 * using classic serpentine (boustrophedon) numbering where 1 is bottom-left and 100 is top-left.
 */
export function getSnakeSquareCoord(square: number): { row: number; col: number } {
  const clamped = Math.max(1, Math.min(100, square));
  const zeroBased = clamped - 1;
  const rowFromBottom = Math.floor(zeroBased / 10);
  const posInRow = zeroBased % 10;
  const col = rowFromBottom % 2 === 0 ? posInRow : 9 - posInRow;
  const row = 9 - rowFromBottom;
  return { row, col };
}

export function applySnakesDiceRoll(
  state: ActiveMatchState,
  diceValue: number
): {
  nextState: ActiveMatchState;
  triggered?: 'ladder' | 'snake';
  won: boolean;
} {
  const player = state.players[state.currentTurnIndex];
  if (!player || state.turnPhase === 'FINISHED') {
    return { nextState: state, won: false };
  }

  const startPos = player.snakePosition;
  let landingPos = startPos + diceValue;
  let bounced = false;

  if (landingPos > 100) {
    if (state.rules.exactHomeEntry) {
      landingPos = startPos; // Stay put if overshoot
      bounced = true;
    } else {
      landingPos = 100 - (landingPos - 100);
    }
  }

  let finalPos = landingPos;
  let triggered: 'ladder' | 'snake' | undefined;
  let linkTriggered: BoardLink | undefined;

  if (!bounced) {
    const link = LINK_MAP.get(landingPos);
    if (link) {
      finalPos = link.to;
      triggered = link.type;
      linkTriggered = link;
    }
  }

  const updatedPlayers = state.players.map((p, idx) =>
    idx === state.currentTurnIndex
      ? {
          ...p,
          snakePosition: finalPos,
          sixesRolled: p.sixesRolled + (diceValue === 6 ? 1 : 0),
        }
      : p
  );

  const winnerIds = [...state.winnerIds];
  let won = false;

  if (finalPos === 100 && updatedPlayers[state.currentTurnIndex].finishedOrder === null) {
    updatedPlayers[state.currentTurnIndex] = {
      ...updatedPlayers[state.currentTurnIndex],
      finishedOrder: winnerIds.length + 1,
    };
    winnerIds.push(player.id);
    won = true;
  }

  const remaining = updatedPlayers.filter((p) => p.finishedOrder === null);
  const matchFinished = won && (remaining.length <= 1 || state.players.length <= 2 || winnerIds.length >= 1);

  if (matchFinished) {
    // Rank remaining players by highest square position
    const sortedRest = [...remaining].sort((a, b) => b.snakePosition - a.snakePosition);
    for (const p of sortedRest) {
      const idx = updatedPlayers.findIndex((up) => up.id === p.id);
      if (idx >= 0) {
        updatedPlayers[idx] = { ...updatedPlayers[idx], finishedOrder: winnerIds.length + 1 };
        winnerIds.push(p.id);
      }
    }
  }

  const bonusRoll = !matchFinished && !won && diceValue === 6 && state.rules.bonusRollOnSix;
  const nextTurnIndex = matchFinished
    ? state.currentTurnIndex
    : bonusRoll
      ? state.currentTurnIndex
      : findNextActivePlayerIndex(updatedPlayers, state.currentTurnIndex);

  const events = [...state.events];
  if (won) {
    events.unshift({
      id: `sn_win_${Date.now()}_${Math.random()}`,
      timestamp: Date.now(),
      text: `${player.name} rolled ${diceValue} and reached Square 100!`,
      color: player.color,
      kind: 'win',
    });
  } else if (linkTriggered) {
    events.unshift({
      id: `sn_link_${Date.now()}_${Math.random()}`,
      timestamp: Date.now(),
      text:
        linkTriggered.type === 'ladder'
          ? `${player.name} climbed a ladder from ${linkTriggered.from} to ${linkTriggered.to}!`
          : `${player.name} slid down a serpent from ${linkTriggered.from} to ${linkTriggered.to}!`,
      color: player.color,
      kind: linkTriggered.type,
    });
  } else if (bounced) {
    events.unshift({
      id: `sn_bnc_${Date.now()}_${Math.random()}`,
      timestamp: Date.now(),
      text: `${player.name} rolled ${diceValue} — needs exact ${100 - startPos} to reach 100.`,
      color: player.color,
      kind: 'roll',
    });
  } else {
    events.unshift({
      id: `sn_mv_${Date.now()}_${Math.random()}`,
      timestamp: Date.now(),
      text: `${player.name} rolled ${diceValue} → square ${finalPos}${bonusRoll ? ' (Bonus roll!)' : ''}`,
      color: player.color,
      kind: 'move',
    });
  }

  return {
    nextState: {
      ...state,
      players: updatedPlayers,
      currentTurnIndex: nextTurnIndex,
      turnPhase: matchFinished ? 'FINISHED' : 'WAITING_ROLL',
      diceValue,
      legalTokenIds: [],
      winnerIds,
      turnTimeLeft: state.rules.turnTimerSeconds,
      turnCount: state.turnCount + 1,
      lastLadderOrSnake: linkTriggered
        ? {
            from: linkTriggered.from,
            to: linkTriggered.to,
            type: linkTriggered.type,
            playerColor: player.color,
            id: Date.now(),
          }
        : state.lastLadderOrSnake,
      events: events.slice(0, 28),
    },
    triggered,
    won,
  };
}
