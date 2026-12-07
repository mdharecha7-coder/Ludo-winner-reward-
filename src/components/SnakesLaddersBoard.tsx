import React from 'react';
import { BOARD_THEMES, PLAYER_COLOR_META } from '../data/catalog';
import { getSnakeSquareCoord, SNAKES_AND_LADDERS_LINKS } from '../game/snakesEngine';
import type { ActiveMatchState } from '../types/game';

interface SnakesLaddersBoardProps {
  state: ActiveMatchState;
  highContrast: boolean;
}

const CELL = 60; // 10 * 60 = 600 viewBox

function squareCenter(square: number): { x: number; y: number } {
  const { row, col } = getSnakeSquareCoord(square);
  return {
    x: col * CELL + CELL / 2,
    y: row * CELL + CELL / 2,
  };
}

export const SnakesLaddersBoard: React.FC<SnakesLaddersBoardProps> = ({ state, highContrast }) => {
  const theme = BOARD_THEMES.find((t) => t.id === state.boardTheme) ?? BOARD_THEMES[0];

  const ladders = SNAKES_AND_LADDERS_LINKS.filter((l) => l.type === 'ladder');
  const snakes = SNAKES_AND_LADDERS_LINKS.filter((l) => l.type === 'snake');

  return (
    <div className="relative w-full aspect-square max-w-[560px] mx-auto select-none">
      <svg
        viewBox="0 0 600 600"
        className="w-full h-full rounded-2xl shadow-[0_20px_60px_rgba(2,6,23,0.65)] border border-slate-700/80"
        style={{ background: theme.boardBg }}
        role="img"
        aria-label="Snakes and Ladders 1 to 100 board"
      >
        {/* 100 Serpentine Grid Cells */}
        {Array.from({ length: 100 }, (_, i) => i + 1).map((sq) => {
          const { row, col } = getSnakeSquareCoord(sq);
          const isAlt = (row + col) % 2 === 0;
          const isGoal = sq === 100;
          const isStart = sq === 1;
          const fill = isGoal
            ? '#B45309'
            : isStart
              ? '#1D4ED8'
              : isAlt
                ? theme.cellBg
                : theme.safeCellBg;

          return (
            <g key={`sq_${sq}`}>
              <rect
                x={col * CELL}
                y={row * CELL}
                width={CELL}
                height={CELL}
                fill={fill}
                stroke={theme.cellStroke}
                strokeWidth={1.2}
              />
              <text
                x={col * CELL + 7}
                y={row * CELL + 17}
                fill={isGoal || isStart ? '#FEF3C7' : '#94A3B8'}
                fontSize="12"
                fontWeight="700"
                style={{ fontFamily: 'JetBrains Mono, monospace' }}
              >
                {sq}
              </text>
              {isGoal && (
                <text
                  x={col * CELL + 30}
                  y={row * CELL + 44}
                  textAnchor="middle"
                  fill="#FDE047"
                  fontSize="18"
                >
                  ★
                </text>
              )}
            </g>
          );
        })}

        {/* 8 Golden Glowing Ladders */}
        {ladders.map((ladder) => {
          const p1 = squareCenter(ladder.from);
          const p2 = squareCenter(ladder.to);
          const dx = p2.x - p1.x;
          const dy = p2.y - p1.y;
          const len = Math.hypot(dx, dy) || 1;
          const nx = (-dy / len) * 9;
          const ny = (dx / len) * 9;
          const rungs = Math.max(4, Math.floor(len / 24));

          return (
            <g key={`lad_${ladder.from}_${ladder.to}`} opacity={0.9}>
              {/* Left & Right Rails */}
              <line
                x1={p1.x + nx}
                y1={p1.y + ny}
                x2={p2.x + nx}
                y2={p2.y + ny}
                stroke={ladder.color}
                strokeWidth={3.5}
                strokeLinecap="round"
              />
              <line
                x1={p1.x - nx}
                y1={p1.y - ny}
                x2={p2.x - nx}
                y2={p2.y - ny}
                stroke={ladder.color}
                strokeWidth={3.5}
                strokeLinecap="round"
              />
              {/* Rungs */}
              {Array.from({ length: rungs }).map((_, idx) => {
                const t = (idx + 1) / (rungs + 1);
                const rx = p1.x + dx * t;
                const ry = p1.y + dy * t;
                return (
                  <line
                    key={idx}
                    x1={rx + nx}
                    y1={ry + ny}
                    x2={rx - nx}
                    y2={ry - ny}
                    stroke="#FEF08A"
                    strokeWidth={2.5}
                    strokeLinecap="round"
                  />
                );
              })}
            </g>
          );
        })}

        {/* 8 Curved Cyber-Serpents */}
        {snakes.map((snake, idx) => {
          const head = squareCenter(snake.from);
          const tail = squareCenter(snake.to);
          const midX = (head.x + tail.x) / 2;
          const midY = (head.y + tail.y) / 2;
          const curve = idx % 2 === 0 ? 44 : -44;
          const c1x = (head.x + midX) / 2 + curve;
          const c1y = (head.y + midY) / 2 - curve * 0.35;
          const c2x = (tail.x + midX) / 2 - curve;
          const c2y = (tail.y + midY) / 2 + curve * 0.35;

          const pathD = `M ${head.x} ${head.y} C ${c1x} ${c1y}, ${c2x} ${c2y}, ${tail.x} ${tail.y}`;

          return (
            <g key={`snk_${snake.from}_${snake.to}`} opacity={0.92}>
              {/* Outer serpent body */}
              <path
                d={pathD}
                fill="none"
                stroke="#020617"
                strokeWidth={11}
                strokeLinecap="round"
              />
              <path
                d={pathD}
                fill="none"
                stroke={snake.color}
                strokeWidth={7.5}
                strokeLinecap="round"
              />
              <path
                d={pathD}
                fill="none"
                stroke="#ffffff"
                strokeOpacity={0.35}
                strokeWidth={2.5}
                strokeDasharray="6 10"
                strokeLinecap="round"
              />
              {/* Serpent Head */}
              <circle cx={head.x} cy={head.y} r={9} fill={snake.color} stroke="#020617" strokeWidth={2} />
              <circle cx={head.x - 3} cy={head.y - 2} r={2} fill="#FEF08A" />
              <circle cx={head.x + 3} cy={head.y - 2} r={2} fill="#FEF08A" />
            </g>
          );
        })}

        {/* Player Pawns */}
        {state.players.map((player, idx) => {
          const center = squareCenter(player.snakePosition);
          const meta = PLAYER_COLOR_META[player.color];
          const sameSquarePeers = state.players.filter((p) => p.snakePosition === player.snakePosition);
          const localIdx = sameSquarePeers.findIndex((p) => p.id === player.id);
          const ox = sameSquarePeers.length > 1 ? (localIdx % 2 === 0 ? -10 : 10) : 0;
          const oy = sameSquarePeers.length > 2 ? (localIdx < 2 ? -8 : 8) : 0;
          const isTurn = state.currentTurnIndex === idx && state.turnPhase !== 'FINISHED';

          return (
            <g
              key={player.id}
              transform={`translate(${center.x + ox}, ${center.y + oy})`}
              style={{ transition: 'transform 380ms cubic-bezier(0.22, 1, 0.36, 1)' }}
            >
              {isTurn && (
                <circle
                  r={20}
                  fill={meta.hex}
                  fillOpacity={0.25}
                  stroke="#ffffff"
                  strokeWidth={2.5}
                  className="animate-token-pulse"
                />
              )}
              <ellipse cx={0} cy={13} rx={12} ry={5} fill="rgba(0,0,0,0.45)" />
              <circle r={14} fill={meta.hex} stroke="#ffffff" strokeWidth={2.5} />
              <text
                y={4}
                textAnchor="middle"
                fill="#ffffff"
                fontSize={highContrast ? '11' : '10'}
                fontWeight="800"
                style={{ fontFamily: 'Outfit, sans-serif' }}
              >
                {highContrast ? meta.symbol : player.name.slice(0, 1).toUpperCase()}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
};
