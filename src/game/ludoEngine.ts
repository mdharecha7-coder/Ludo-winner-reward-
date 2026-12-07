import type {
  ActiveMatchState,
  ChaosEvent,
  CustomRules,
  PlayerColor4,
  PlayerSlot,
} from '../types/game';

/**
 * Exact 52-cell clockwise outer loop coordinates (row, col) on a 15x15 Ludo board.
 * Index 0 is Red's start tile (6,1).
 */
export const LUDO4_MAIN_TRACK: ReadonlyArray<readonly [number, number]> = [
  [6, 1], [6, 2], [6, 3], [6, 4], [6, 5],
  [5, 6], [4, 6], [3, 6], [2, 6], [1, 6], [0, 6],
  [0, 7], [0, 8],
  [1, 8], [2, 8], [3, 8], [4, 8], [5, 8],
  [6, 9], [6, 10], [6, 11], [6, 12], [6, 13], [6, 14],
  [7, 14], [8, 14],
  [8, 13], [8, 12], [8, 11], [8, 10], [8, 9],
  [9, 8], [10, 8], [11, 8], [12, 8], [13, 8], [14, 8],
  [14, 7], [14, 6],
  [13, 6], [12, 6], [11, 6], [10, 6], [9, 6],
  [8, 5], [8, 4], [8, 3], [8, 2], [8, 1], [8, 0],
  [7, 0], [6, 0],
];

export const LUDO4_START_OFFSET: Record<PlayerColor4, number> = {
  red: 0,
  green: 13,
  yellow: 26,
  blue: 39,
};

export const LUDO4_SAFE_INDICES = new Set<number>([0, 8, 13, 21, 26, 34, 39, 47]);

export const LUDO4_HOME_COLUMNS: Record<PlayerColor4, ReadonlyArray<readonly [number, number]>> = {
  red: [
    [7, 1], [7, 2], [7, 3], [7, 4], [7, 5],
  ],
  green: [
    [1, 7], [2, 7], [3, 7], [4, 7], [5, 7],
  ],
  yellow: [
    [7, 13], [7, 12], [7, 11], [7, 10], [7, 9],
  ],
  blue: [
    [13, 7], [12, 7], [11, 7], [10, 7], [9, 7],
  ],
};

export const LUDO4_BASE_SLOTS: Record<PlayerColor4, ReadonlyArray<readonly [number, number]>> = {
  red: [
    [1.65, 1.65], [1.65, 3.35], [3.35, 1.65], [3.35, 3.35],
  ],
  green: [
    [1.65, 10.65], [1.65, 12.35], [3.35, 10.65], [3.35, 12.35],
  ],
  yellow: [
    [10.65, 10.65], [10.65, 12.35], [12.35, 10.65], [12.35, 12.35],
  ],
  blue: [
    [10.65, 1.65], [10.65, 3.35], [12.35, 1.65], [12.35, 3.35],
  ],
};

export const LUDO4_HOME_SLOTS: Record<PlayerColor4, readonly [number, number]> = {
  red: [7, 6.18],
  green: [6.18, 7],
  yellow: [7, 7.82],
  blue: [7.82, 7],
};

export const LUDO4_HOME_PROGRESS = 56;
export const LUDO4_TRACK_LENGTH = 52;

export function getLudo4TrackIndex(color: PlayerColor4, progress: number): number | null {
  if (progress < 0 || progress > 50) return null;
  return (LUDO4_START_OFFSET[color] + progress) % LUDO4_TRACK_LENGTH;
}

export function getLudo4TokenCoord(
  color: PlayerColor4,
  tokenId: number,
  progress: number
): [number, number] {
  if (progress < 0) {
    const [r, c] = LUDO4_BASE_SLOTS[color][tokenId] ?? LUDO4_BASE_SLOTS[color][0];
    return [r, c];
  }
  if (progress <= 50) {
    const idx = (LUDO4_START_OFFSET[color] + progress) % LUDO4_TRACK_LENGTH;
    const [r, c] = LUDO4_MAIN_TRACK[idx];
    return [r, c];
  }
  if (progress <= 55) {
    const [r, c] = LUDO4_HOME_COLUMNS[color][progress - 51];
    return [r, c];
  }
  const [r, c] = LUDO4_HOME_SLOTS[color];
  return [r, c];
}

export function getEffectiveStepDistance(diceValue: number, chaosEvent: ChaosEvent): number {
  if (chaosEvent.type === 'TURBO_PLUS_ONE' && chaosEvent.turnsRemaining > 0) {
    return diceValue + 1;
  }
  return diceValue;
}

export function getLudo4LegalTokenIds(
  player: PlayerSlot,
  diceValue: number,
  rules: CustomRules,
  chaosEvent: ChaosEvent
): number[] {
  const effectiveMove = getEffectiveStepDistance(diceValue, chaosEvent);
  const canLuckyExit = chaosEvent.type === 'LUCKY_EXIT' && chaosEvent.turnsRemaining > 0 && diceValue >= 5;
  const legal: number[] = [];

  for (const token of player.tokens) {
    if (token.progress === LUDO4_HOME_PROGRESS) continue;
    if (token.progress === -1) {
      if (diceValue === 6 || canLuckyExit) {
        legal.push(token.id);
      }
      continue;
    }
    const target = token.progress + effectiveMove;
    if (rules.exactHomeEntry) {
      if (target <= LUDO4_HOME_PROGRESS) {
        legal.push(token.id);
      }
    } else {
      legal.push(token.id);
    }
  }
  return legal;
}

export function rollChaosModifier(turnCount: number, rngVal: number): ChaosEvent {
  if (turnCount > 0 && turnCount % 5 === 0) {
    const options: ChaosEvent[] = [
      {
        type: 'SHIELD_ROUND',
        title: 'Quantum Shield',
        description: 'All tiles are safe from captures for 4 turns.',
        turnsRemaining: 4,
      },
      {
        type: 'TURBO_PLUS_ONE',
        title: 'Overdrive +1',
        description: 'Every movement on the board gains +1 bonus step for 4 turns.',
        turnsRemaining: 4,
      },
      {
        type: 'LUCKY_EXIT',
        title: 'Open Gate',
        description: 'Roll a 5 or 6 to deploy tokens out of base for 4 turns.',
        turnsRemaining: 4,
      },
      {
        type: 'DOUBLE_BONUS',
        title: 'Surge Bonus',
        description: 'Landing on any star tile grants an extra roll for 4 turns.',
        turnsRemaining: 4,
      },
    ];
    return options[Math.floor(rngVal * options.length) % options.length];
  }
  return { type: 'NONE', title: '', description: '', turnsRemaining: 0 };
}

export function findNextActivePlayerIndex(players: PlayerSlot[], currentIndex: number): number {
  const n = players.length;
  for (let offset = 1; offset <= n; offset++) {
    const idx = (currentIndex + offset) % n;
    if (players[idx].finishedOrder === null) {
      return idx;
    }
  }
  return currentIndex;
}

export function checkTeamWin(players: PlayerSlot[], rules: CustomRules): 'A' | 'B' | undefined {
  if (!rules.teamMode) return undefined;
  const teamA = players.filter((p) => p.team === 'A');
  const teamB = players.filter((p) => p.team === 'B');
  if (teamA.length > 0 && teamA.every((p) => p.finishedOrder !== null)) return 'A';
  if (teamB.length > 0 && teamB.every((p) => p.finishedOrder !== null)) return 'B';
  return undefined;
}

export function applyLudo4DiceRoll(
  state: ActiveMatchState,
  diceValue: number
): ActiveMatchState {
  const player = state.players[state.currentTurnIndex];
  if (!player || state.turnPhase === 'FINISHED') return state;

  const nextSixes = diceValue === 6 ? state.consecutiveSixes + 1 : 0;
  const updatedPlayers = state.players.map((p, idx) =>
    idx === state.currentTurnIndex
      ? { ...p, sixesRolled: p.sixesRolled + (diceValue === 6 ? 1 : 0) }
      : p
  );

  // Three consecutive sixes rule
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
          id: `ev_${Date.now()}_${Math.random()}`,
          timestamp: Date.now(),
          text: `${player.name} rolled three 6s in a row — turn forfeited!`,
          color: player.color,
          kind: 'roll',
        },
        ...state.events.slice(0, 24),
      ],
    };
  }

  const legal = getLudo4LegalTokenIds(
    updatedPlayers[state.currentTurnIndex],
    diceValue,
    state.rules,
    state.chaosEvent
  );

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
          id: `ev_${Date.now()}_${Math.random()}`,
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
        id: `ev_${Date.now()}_${Math.random()}`,
        timestamp: Date.now(),
        text: `${player.name} rolled a ${diceValue}!`,
        color: player.color,
        kind: 'roll',
      },
      ...state.events.slice(0, 24),
    ],
  };
}

export function applyLudo4TokenMove(
  state: ActiveMatchState,
  tokenId: number,
  rngVal = Math.random()
): { nextState: ActiveMatchState; captured: boolean; reachedHome: boolean; playerWon: boolean } {
  if (state.turnPhase !== 'SELECTING_TOKEN' || state.diceValue === null) {
    return { nextState: state, captured: false, reachedHome: false, playerWon: false };
  }
  if (!state.legalTokenIds.includes(tokenId)) {
    return { nextState: state, captured: false, reachedHome: false, playerWon: false };
  }

  const activePlayer = state.players[state.currentTurnIndex];
  const color = activePlayer.color as PlayerColor4;
  const token = activePlayer.tokens.find((t) => t.id === tokenId);
  if (!token) return { nextState: state, captured: false, reachedHome: false, playerWon: false };

  const stepDistance = getEffectiveStepDistance(state.diceValue, state.chaosEvent);
  const newProgress =
    token.progress === -1
      ? 0
      : Math.min(LUDO4_HOME_PROGRESS, token.progress + stepDistance);

  const reachedHome = newProgress === LUDO4_HOME_PROGRESS;
  const landedTrackIdx = getLudo4TrackIndex(color, newProgress);
  const shieldActive = state.chaosEvent.type === 'SHIELD_ROUND' && state.chaosEvent.turnsRemaining > 0;
  const isSafeCell =
    shieldActive ||
    (state.rules.safeStarsEnabled && landedTrackIdx !== null && LUDO4_SAFE_INDICES.has(landedTrackIdx));

  let captured = false;
  let capturedName = '';
  let captureCoord: [number, number] | undefined;

  const updatedPlayers: PlayerSlot[] = state.players.map((p, idx) => {
    if (idx === state.currentTurnIndex) {
      return {
        ...p,
        tokens: p.tokens.map((t) => (t.id === tokenId ? { ...t, progress: newProgress } : t)),
      };
    }

    // Check captures against non-teammate opponents
    if (landedTrackIdx !== null && !isSafeCell) {
      const sameTeam = state.rules.teamMode && p.team && activePlayer.team && p.team === activePlayer.team;
      if (!sameTeam) {
        let hitOpponent = false;
        const newTokens = p.tokens.map((oppToken) => {
          const oppIdx = getLudo4TrackIndex(p.color as PlayerColor4, oppToken.progress);
          if (oppIdx === landedTrackIdx) {
            hitOpponent = true;
            return { ...oppToken, progress: -1 };
          }
          return oppToken;
        });
        if (hitOpponent) {
          captured = true;
          capturedName = p.name;
          captureCoord = [LUDO4_MAIN_TRACK[landedTrackIdx][0], LUDO4_MAIN_TRACK[landedTrackIdx][1]];
          return { ...p, tokens: newTokens };
        }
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

  if (movedPlayer.tokens.every((t) => t.progress === LUDO4_HOME_PROGRESS) && movedPlayer.finishedOrder === null) {
    const order = winnerIds.length + 1;
    updatedPlayers[state.currentTurnIndex] = {
      ...movedPlayer,
      finishedOrder: order,
    };
    winnerIds.push(movedPlayer.id);
    playerWon = true;
  }

  const winningTeam = checkTeamWin(updatedPlayers, state.rules);
  const activeRemaining = updatedPlayers.filter((p) => p.finishedOrder === null);
  const matchFinished = Boolean(winningTeam) || activeRemaining.length <= 1;

  if (matchFinished && !winningTeam && activeRemaining.length === 1) {
    const lastPlayer = activeRemaining[0];
    const lastIdx = updatedPlayers.findIndex((p) => p.id === lastPlayer.id);
    if (lastIdx >= 0) {
      updatedPlayers[lastIdx] = {
        ...updatedPlayers[lastIdx],
        finishedOrder: winnerIds.length + 1,
      };
      winnerIds.push(lastPlayer.id);
    }
  }

  const landedOnStarBonus =
    state.chaosEvent.type === 'DOUBLE_BONUS' &&
    state.chaosEvent.turnsRemaining > 0 &&
    landedTrackIdx !== null &&
    LUDO4_SAFE_INDICES.has(landedTrackIdx);

  const grantBonusRoll =
    !matchFinished &&
    !playerWon &&
    ((state.diceValue === 6 && state.rules.bonusRollOnSix) ||
      (captured && state.rules.bonusRollOnCapture) ||
      reachedHome ||
      landedOnStarBonus);

  const nextTurnIndex = matchFinished
    ? state.currentTurnIndex
    : grantBonusRoll
      ? state.currentTurnIndex
      : findNextActivePlayerIndex(updatedPlayers, state.currentTurnIndex);

  // Update Chaos Mode state
  const nextTurnCount = state.turnCount + 1;
  let nextChaos = state.chaosEvent;
  if (state.rules.chaosMode && !matchFinished) {
    if (state.chaosEvent.turnsRemaining > 1) {
      nextChaos = { ...state.chaosEvent, turnsRemaining: state.chaosEvent.turnsRemaining - 1 };
    } else if (state.chaosEvent.turnsRemaining === 1) {
      nextChaos = { type: 'NONE', title: '', description: '', turnsRemaining: 0 };
    } else {
      nextChaos = rollChaosModifier(nextTurnCount, rngVal);
    }
  }

  const newEvents = [...state.events];
  if (captured) {
    newEvents.unshift({
      id: `ev_cap_${Date.now()}_${Math.random()}`,
      timestamp: Date.now(),
      text: `${activePlayer.name} captured ${capturedName}'s token! Bonus roll!`,
      color: activePlayer.color,
      kind: 'capture',
    });
  } else if (reachedHome) {
    newEvents.unshift({
      id: `ev_home_${Date.now()}_${Math.random()}`,
      timestamp: Date.now(),
      text: `${activePlayer.name} brought a token HOME!`,
      color: activePlayer.color,
      kind: 'home',
    });
  }
  if (playerWon) {
    newEvents.unshift({
      id: `ev_win_${Date.now()}_${Math.random()}`,
      timestamp: Date.now(),
      text: `${activePlayer.name} completed all 4 tokens!`,
      color: activePlayer.color,
      kind: 'win',
    });
  }
  if (nextChaos.type !== 'NONE' && nextChaos.title !== state.chaosEvent.title) {
    newEvents.unshift({
      id: `ev_chaos_${Date.now()}_${Math.random()}`,
      timestamp: Date.now(),
      text: `Chaos Event: ${nextChaos.title} — ${nextChaos.description}`,
      kind: 'chaos',
    });
  }

  const nextState: ActiveMatchState = {
    ...state,
    players: updatedPlayers,
    currentTurnIndex: nextTurnIndex,
    turnPhase: matchFinished ? 'FINISHED' : 'WAITING_ROLL',
    diceValue: matchFinished ? state.diceValue : null,
    consecutiveSixes: grantBonusRoll && state.diceValue === 6 ? state.consecutiveSixes : 0,
    legalTokenIds: [],
    winnerIds,
    winningTeam,
    turnTimeLeft: state.rules.turnTimerSeconds,
    turnCount: nextTurnCount,
    chaosEvent: nextChaos,
    lastCaptureAt:
      captured && captureCoord
        ? { row: captureCoord[0], col: captureCoord[1], color: activePlayer.color, id: Date.now() }
        : state.lastCaptureAt,
    events: newEvents.slice(0, 28),
  };

  return { nextState, captured, reachedHome, playerWon };
}

export function getPlayerScoreProgress(player: PlayerSlot): number {
  return player.tokens.reduce((acc, t) => acc + (t.progress < 0 ? 0 : t.progress + 1), 0);
}
