import React, { useMemo } from 'react';
import { BOARD_THEMES, PLAYER_COLOR_META } from '../data/catalog';
import {
  getLudo4TokenCoord,
  LUDO4_HOME_COLUMNS,
  LUDO4_MAIN_TRACK,
  LUDO4_SAFE_INDICES,
  LUDO4_START_OFFSET,
} from '../game/ludoEngine';
import type { ActiveMatchState, PlayerColor4 } from '../types/game';

interface LudoBoard4PProps {
  state: ActiveMatchState;
  canInteract: boolean;
  highContrast: boolean;
  onSelectToken: (tokenId: number) => void;
}

const CELL = 40; // 15 * 40 = 600 viewBox
const BOARD_SIZE = 15 * CELL;

const COLOR_ORDER: PlayerColor4[] = ['red', 'green', 'yellow', 'blue'];

function starPoints(cx: number, cy: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (-90 + i * 36) * (Math.PI / 180);
    pts.push(`${(cx + Math.cos(angle) * r).toFixed(1)},${(cy + Math.sin(angle) * r).toFixed(1)}`);
  }
  return pts.join(' ');
}

export const LudoBoard4P: React.FC<LudoBoard4PProps> = ({
  state,
  canInteract,
  highContrast,
  onSelectToken,
}) => {
  const theme = BOARD_THEMES.find((t) => t.id === state.boardTheme) ?? BOARD_THEMES[0];
  const activePlayer = state.players[state.currentTurnIndex];

  // Map every token to its exact pixel position + smart offset when tokens share a cell
  const renderedTokens = useMemo(() => {
    const groups = new Map<string, Array<{ playerId: string; color: PlayerColor4; tokenId: number; progress: number; row: number; col: number; isLegal: boolean }>>();

    for (const player of state.players) {
      const color = player.color as PlayerColor4;
      for (const token of player.tokens) {
        const [row, col] = getLudo4TokenCoord(color, token.id, token.progress);
        const key = `${row.toFixed(2)},${col.toFixed(2)}`;
        const isLegal =
          canInteract &&
          state.turnPhase === 'SELECTING_TOKEN' &&
          activePlayer?.id === player.id &&
          state.legalTokenIds.includes(token.id);

        const list = groups.get(key) ?? [];
        list.push({
          playerId: player.id,
          color,
          tokenId: token.id,
          progress: token.progress,
          row,
          col,
          isLegal,
        });
        groups.set(key, list);
      }
    }

    const items: Array<{
      key: string;
      playerId: string;
      color: PlayerColor4;
      tokenId: number;
      x: number;
      y: number;
      scale: number;
      isLegal: boolean;
    }> = [];

    for (const group of groups.values()) {
      const count = group.length;
      group.forEach((item, idx) => {
        let ox = 0;
        let oy = 0;
        let scale = 1;
        if (count === 2) {
          ox = idx === 0 ? -7 : 7;
          scale = 0.86;
        } else if (count === 3) {
          const offsets = [
            [-7, -5],
            [7, -5],
            [0, 7],
          ];
          ox = offsets[idx][0];
          oy = offsets[idx][1];
          scale = 0.8;
        } else if (count >= 4) {
          const angle = (idx / count) * Math.PI * 2;
          ox = Math.cos(angle) * 8;
          oy = Math.sin(angle) * 8;
          scale = 0.74;
        }
        items.push({
          key: `${item.playerId}_${item.tokenId}`,
          playerId: item.playerId,
          color: item.color,
          tokenId: item.tokenId,
          x: (item.col + 0.5) * CELL + ox,
          y: (item.row + 0.5) * CELL + oy,
          scale,
          isLegal: item.isLegal,
        });
      });
    }

    // Draw legal clickable tokens on top so they are always easy to tap
    return items.sort((a, b) => Number(a.isLegal) - Number(b.isLegal));
  }, [activePlayer?.id, canInteract, state.legalTokenIds, state.players, state.turnPhase]);

  const yards: Array<{ color: PlayerColor4; x: number; y: number }> = [
    { color: 'red', x: 0, y: 0 },
    { color: 'green', x: 9 * CELL, y: 0 },
    { color: 'yellow', x: 9 * CELL, y: 9 * CELL },
    { color: 'blue', x: 0, y: 9 * CELL },
  ];

  const startCellByTrackIdx: Record<number, PlayerColor4> = {
    [LUDO4_START_OFFSET.red]: 'red',
    [LUDO4_START_OFFSET.green]: 'green',
    [LUDO4_START_OFFSET.yellow]: 'yellow',
    [LUDO4_START_OFFSET.blue]: 'blue',
  };

  return (
    <div className="relative w-full aspect-square max-w-[560px] mx-auto select-none">
      <svg
        viewBox={`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`}
        className="w-full h-full rounded-2xl shadow-[0_20px_60px_rgba(2,6,23,0.65)] border border-slate-700/80"
        style={{ background: theme.boardBg }}
        role="img"
        aria-label="Ludo 4-player game board"
      >
        {/* Outer Track Cells (52 cells) */}
        {LUDO4_MAIN_TRACK.map(([row, col], idx) => {
          const startColor = startCellByTrackIdx[idx];
          const isSafe = state.rules.safeStarsEnabled && LUDO4_SAFE_INDICES.has(idx);
          const fill = startColor
            ? PLAYER_COLOR_META[startColor].hex
            : isSafe
              ? theme.safeCellBg
              : theme.cellBg;

          return (
            <g key={`track_${idx}`}>
              <rect
                x={col * CELL}
                y={row * CELL}
                width={CELL}
                height={CELL}
                fill={fill}
                fillOpacity={startColor ? 0.88 : 1}
                stroke={theme.cellStroke}
                strokeWidth={1.25}
              />
              {isSafe && (
                <polygon
                  points={starPoints(col * CELL + CELL / 2, row * CELL + CELL / 2, 11, 5)}
                  fill={startColor ? '#ffffff' : '#fbbf24'}
                  fillOpacity={startColor ? 0.9 : 0.85}
                />
              )}
            </g>
          );
        })}

        {/* 4 Colored Home Columns (5 cells each) */}
        {COLOR_ORDER.map((color) =>
          LUDO4_HOME_COLUMNS[color].map(([row, col], idx) => (
            <g key={`hc_${color}_${idx}`}>
              <rect
                x={col * CELL}
                y={row * CELL}
                width={CELL}
                height={CELL}
                fill={PLAYER_COLOR_META[color].hex}
                fillOpacity={0.82}
                stroke={theme.cellStroke}
                strokeWidth={1.25}
              />
              <circle
                cx={col * CELL + CELL / 2}
                cy={row * CELL + CELL / 2}
                r={3.5}
                fill="#ffffff"
                fillOpacity={0.35}
              />
            </g>
          ))
        )}

        {/* 4 Corner Home Yards */}
        {yards.map(({ color, x, y }) => {
          const meta = PLAYER_COLOR_META[color];
          const slotPlayer = state.players.find((p) => p.color === color);
          const isCurrentTurn = activePlayer?.color === color && state.turnPhase !== 'FINISHED';

          return (
            <g key={`yard_${color}`}>
              <rect
                x={x + 2}
                y={y + 2}
                width={6 * CELL - 4}
                height={6 * CELL - 4}
                rx={14}
                fill={meta.hex}
                fillOpacity={slotPlayer ? 0.9 : 0.28}
                stroke={isCurrentTurn ? '#ffffff' : meta.darkHex}
                strokeWidth={isCurrentTurn ? 3.5 : 2}
              />
              {/* Inner Yard Well */}
              <rect
                x={x + 34}
                y={y + 34}
                width={6 * CELL - 68}
                height={6 * CELL - 68}
                rx={16}
                fill={theme.yardInnerBg}
                stroke={meta.lightHex}
                strokeOpacity={0.35}
                strokeWidth={1.5}
              />
              {/* 4 Circular Token Pads */}
              {[
                [1.65, 1.65],
                [1.65, 3.35],
                [3.35, 1.65],
                [3.35, 3.35],
              ].map(([dr, dc], sIdx) => (
                <circle
                  key={`pad_${color}_${sIdx}`}
                  cx={x + (dc + 0.5) * CELL}
                  cy={y + (dr + 0.5) * CELL}
                  r={18}
                  fill={meta.hex}
                  fillOpacity={0.18}
                  stroke={meta.hex}
                  strokeWidth={2}
                />
              ))}
              {/* Player Name Label inside Yard */}
              {slotPlayer && (
                <text
                  x={x + 3 * CELL}
                  y={y + 22}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="12"
                  fontWeight="700"
                  style={{ fontFamily: 'Outfit, sans-serif' }}
                >
                  {slotPlayer.name.slice(0, 14)}
                  {slotPlayer.team ? ` · T${slotPlayer.team}` : ''}
                </text>
              )}
            </g>
          );
        })}

        {/* Central 3x3 Home Crown Triangles */}
        <g>
          {/* Red Left Triangle */}
          <polygon
            points={`${6 * CELL},${6 * CELL} ${7.5 * CELL},${7.5 * CELL} ${6 * CELL},${9 * CELL}`}
            fill={PLAYER_COLOR_META.red.hex}
            stroke={theme.boardBg}
            strokeWidth={2}
          />
          {/* Green Top Triangle */}
          <polygon
            points={`${6 * CELL},${6 * CELL} ${9 * CELL},${6 * CELL} ${7.5 * CELL},${7.5 * CELL}`}
            fill={PLAYER_COLOR_META.green.hex}
            stroke={theme.boardBg}
            strokeWidth={2}
          />
          {/* Yellow Right Triangle */}
          <polygon
            points={`${9 * CELL},${6 * CELL} ${9 * CELL},${9 * CELL} ${7.5 * CELL},${7.5 * CELL}`}
            fill={PLAYER_COLOR_META.yellow.hex}
            stroke={theme.boardBg}
            strokeWidth={2}
          />
          {/* Blue Bottom Triangle */}
          <polygon
            points={`${6 * CELL},${9 * CELL} ${7.5 * CELL},${7.5 * CELL} ${9 * CELL},${9 * CELL}`}
            fill={PLAYER_COLOR_META.blue.hex}
            stroke={theme.boardBg}
            strokeWidth={2}
          />
          {/* Center Crown Emblem */}
          <circle
            cx={7.5 * CELL}
            cy={7.5 * CELL}
            r={16}
            fill="#0B132B"
            stroke="#FBBF24"
            strokeWidth={2.5}
          />
          <polygon
            points={starPoints(7.5 * CELL, 7.5 * CELL, 10, 4.5)}
            fill="#FBBF24"
          />
        </g>

        {/* Capture Explosion Ring */}
        {state.lastCaptureAt && (
          <g
            key={`cap_${state.lastCaptureAt.id}`}
            transform={`translate(${(state.lastCaptureAt.col + 0.5) * CELL}, ${(state.lastCaptureAt.row + 0.5) * CELL})`}
            className="pointer-events-none"
          >
            <circle
              r={22}
              fill="none"
              stroke={PLAYER_COLOR_META[state.lastCaptureAt.color].lightHex}
              strokeWidth={4}
              className="animate-six-burst"
            />
          </g>
        )}

        {/* All Active Tokens */}
        {renderedTokens.map((t) => {
          const meta = PLAYER_COLOR_META[t.color];
          return (
            <g
              key={t.key}
              transform={`translate(${t.x}, ${t.y}) scale(${t.scale})`}
              onClick={() => t.isLegal && onSelectToken(t.tokenId)}
              style={{
                transition: 'transform 260ms cubic-bezier(0.22, 1, 0.36, 1)',
                cursor: t.isLegal ? 'pointer' : 'default',
              }}
              role={t.isLegal ? 'button' : undefined}
              tabIndex={t.isLegal ? 0 : undefined}
              aria-label={t.isLegal ? `Move ${meta.name} token ${t.tokenId + 1}` : undefined}
              onKeyDown={(e) => {
                if (t.isLegal && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onSelectToken(t.tokenId);
                }
              }}
            >
              {/* Legal Move Luminous Ring */}
              {t.isLegal && (
                <circle
                  r={21}
                  fill={meta.hex}
                  fillOpacity={0.28}
                  stroke="#ffffff"
                  strokeWidth={3}
                  className="animate-token-pulse"
                />
              )}

              {/* Pawn Drop Shadow */}
              <ellipse cx={0} cy={12} rx={12} ry={5} fill="rgba(0,0,0,0.45)" />

              {/* Pawn Outer Body */}
              <circle
                r={14}
                fill={meta.hex}
                stroke="#ffffff"
                strokeWidth={t.isLegal ? 3 : 2}
              />

              {/* Gloss Highlight */}
              <circle cx={-3.5} cy={-4} r={4.5} fill="#ffffff" fillOpacity={0.4} />

              {/* Inner Core / High-Contrast Symbol */}
              <circle r={6.5} fill={meta.darkHex} fillOpacity={0.7} />
              {highContrast && (
                <text
                  y={3.5}
                  textAnchor="middle"
                  fill="#ffffff"
                  fontSize="9"
                  fontWeight="800"
                >
                  {meta.symbol}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
};
