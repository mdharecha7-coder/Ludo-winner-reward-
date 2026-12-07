import type { AIDifficulty, ActiveMatchState, PlayerColor4 } from '../types/game';
import {
  getEffectiveStepDistance,
  getLudo4TrackIndex,
  LUDO4_HOME_PROGRESS,
  LUDO4_SAFE_INDICES,
  LUDO4_TRACK_LENGTH,
} from './ludoEngine';
import {
  getLudo6TrackIndex,
  LUDO6_HOME_PROGRESS,
  LUDO6_SAFE_INDICES,
  LUDO6_TRACK_LENGTH,
} from './ludo6Engine';

/**
 * Computes the best legal token move for AI players across Easy, Medium, Hard, and Expert difficulties.
 */
export function chooseAIMove(state: ActiveMatchState): number | null {
  if (state.legalTokenIds.length === 0 || state.diceValue === null) return null;
  if (state.legalTokenIds.length === 1) return state.legalTokenIds[0];

  const player = state.players[state.currentTurnIndex];
  const difficulty: AIDifficulty = player.aiDifficulty ?? 'medium';

  if (difficulty === 'easy') {
    const idx = Math.floor(Math.random() * state.legalTokenIds.length);
    return state.legalTokenIds[idx];
  }

  const is6P = state.engine === 'ludo6';
  const homeProgress = is6P ? LUDO6_HOME_PROGRESS : LUDO4_HOME_PROGRESS;
  const trackLen = is6P ? LUDO6_TRACK_LENGTH : LUDO4_TRACK_LENGTH;
  const safeSet = is6P ? LUDO6_SAFE_INDICES : LUDO4_SAFE_INDICES;
  const stepDist = is6P
    ? state.diceValue
    : getEffectiveStepDistance(state.diceValue, state.chaosEvent);

  const getTrackIdx = (color: typeof player.color, prog: number): number | null =>
    is6P ? getLudo6TrackIndex(color, prog) : getLudo4TrackIndex(color as PlayerColor4, prog);

  const opponentPositions: number[] = [];
  for (const other of state.players) {
    if (other.id === player.id) continue;
    if (state.rules.teamMode && other.team && player.team && other.team === player.team) continue;
    for (const t of other.tokens) {
      const idx = getTrackIdx(other.color, t.progress);
      if (idx !== null) opponentPositions.push(idx);
    }
  }

  let bestTokenId = state.legalTokenIds[0];
  let bestScore = -Infinity;

  for (const tokenId of state.legalTokenIds) {
    const token = player.tokens.find((t) => t.id === tokenId);
    if (!token) continue;

    let score = 0;
    const currentIdx = getTrackIdx(player.color, token.progress);
    const nextProgress = token.progress === -1 ? 0 : Math.min(homeProgress, token.progress + stepDist);
    const nextIdx = getTrackIdx(player.color, nextProgress);

    // 1. Finishing a token home is huge
    if (nextProgress === homeProgress) {
      score += 120;
    }

    // 2. Entering home stretch (un-capturable)
    if (token.progress <= (is6P ? 76 : 50) && nextProgress > (is6P ? 76 : 50)) {
      score += 70;
    }

    // 3. Deploying from base
    if (token.progress === -1) {
      score += difficulty === 'expert' ? 68 : 55;
    }

    // 4. Capturing an opponent!
    if (nextIdx !== null && (!state.rules.safeStarsEnabled || !safeSet.has(nextIdx))) {
      const canCapture = opponentPositions.includes(nextIdx);
      if (canCapture) {
        score += difficulty === 'expert' ? 145 : 105;
      }
    }

    // 5. Landing on a safe star
    if (nextIdx !== null && state.rules.safeStarsEnabled && safeSet.has(nextIdx)) {
      score += difficulty === 'medium' ? 22 : 42;
    }

    // 6. Hard / Expert: Threat evaluation (distance behind from opponents)
    if (difficulty === 'hard' || difficulty === 'expert') {
      const countThreatsAt = (pos: number | null): number => {
        if (pos === null) return 0;
        if (state.rules.safeStarsEnabled && safeSet.has(pos)) return 0;
        let threats = 0;
        for (const oppPos of opponentPositions) {
          const distBehind = (pos - oppPos + trackLen) % trackLen;
          if (distBehind >= 1 && distBehind <= 6) {
            threats += 1;
          }
        }
        return threats;
      };

      const oldThreats = countThreatsAt(currentIdx);
      const newThreats = countThreatsAt(nextIdx);
      score += (oldThreats - newThreats) * (difficulty === 'expert' ? 38 : 24);

      // Don't leave a safe tile into immediate danger unless capturing
      if (currentIdx !== null && safeSet.has(currentIdx) && newThreats > 0) {
        score -= 35;
      }

      // Advance tokens further along to push toward home
      score += nextProgress * (difficulty === 'expert' ? 0.55 : 0.3);
    } else {
      // Medium slight progress bonus + tiny jitter
      score += nextProgress * 0.25 + Math.random() * 8;
    }

    if (score > bestScore) {
      bestScore = score;
      bestTokenId = tokenId;
    }
  }

  return bestTokenId;
}
