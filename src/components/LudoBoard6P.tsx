import React, { useMemo } from 'react';
import { BOARD_THEMES, PLAYER_COLOR_META } from '../data/catalog';
import {
  getLudo6TokenPoint,
  HEX_GEOMETRY,
  LUDO6_COLORS,
} from '../game/ludo6Engine';
import type { ActiveMatchState } from '../types/game';

interface LudoBoard6PProps {
  state: ActiveMatchState;
  canInteract: boolean;
  highContrast: boolean;
  onSelectToken: (tokenId: number) => void;
}

export const LudoBoard6P: React.FC<LudoBoard6PProps> = ({
  state,
  canInteract,
  highContrast,
  onSelectToken,
}) => {
  const theme = BOARD_THEMES.find((t) => t.id === state.boardTheme) ?? BOARD_THEMES[0];
  const activePlayer = state.players[state.currentTurnIndex];

  const hexCenterPoints = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i < 6; i++) {
      const deg = -150 + i * 60 + 30;
      const rad = (deg * Math.PI) / 180;
      pts.push(`${(300 + Math.cos(rad) * 66).toFixed(1)},${(300 + Math.sin(rad) * 66).toFixed(1)}`);
    }
    return pts.join(' ');
  }, []);

  const renderedTokens = useMemo(() => {
    const groups = new Map<
      string,
      Array<{ playerId: string; color: typeof LUDO6_COLORS[number]; tokenId: number; x: number; y: number; isLegal: boolean }>
    >();

    for (const player of state.players) {
      for (const token of player.tokens) {
        const pt = getLudo6TokenPoint(player.color, token.id, token.progress);
        const key = `${Math.round(pt.x)},${Math.round(pt.y)}`;
        const isLegal =
          canInteract &&
          state.turnPhase === 'SELECTING_TOKEN' &&
          activePlayer?.id === player.id &&
          state.legalTokenIds.includes(token.id);
        const list = groups.get(key) ?? [];
        list.push({ playerId: player.id, color: player.color, tokenId: token.id, x: pt.x, y: pt.y, isLegal });
        groups.set(key, list);
      }
    }

    const items: Array<{
      key: string;
      color: typeof LUDO6_COLORS[number];
      tokenId: number;
      x: number;
      y: number;
      scale: number;
      isLegal: boolean;
    }> = [];

    for (const grp of groups.values()) {
      const count = grp.length;
      grp.forEach((item, i) => {
        let ox = 0;
        let oy = 0;
        let scale = 1;
        if (count > 1) {
          const angle = (i / count) * Math.PI * 2;
          ox = Math.cos(angle) * 6.5;
          oy = Math.sin(angle) * 6.5;
          scale = 0.8;
        }
        items.push({
          key: `${item.playerId}_${item.tokenId}`,
          color: item.color,
          tokenId: item.tokenId,
          x: item.x + ox,
          y: item.y + oy,
          scale,
          isLegal: item.isLegal,
        });
      });
    }

    return items.sort((a, b) => Number(a.isLegal) - Number(b.isLegal));
  }, [activePlayer?.id, canInteract, state.legalTokenIds, state.players, state.turnPhase]);

  return (
    <div className="relative w-full aspect-square max-w-[560px] mx-auto select-none">
      <svg
        viewBox="0 0 600 600"
        className="w-full h-full rounded-2xl shadow-[0_20px_60px_rgba(2,6,23,0.65)] border border-slate-700/80"
        style={{ background: theme.boardBg }}
        role="img"
        aria-label="6-Player Hexagonal Ludo Board"
      >
        {/* Outer Subtle Hex Aura */}
        <circle cx={300} cy={300} r={284} fill="none" stroke={theme.cellStroke} strokeWidth={1.5} strokeDasharray="6 6" />

        {/* 6 Base Yards placed cleanly in the outer wedges */}
        {LUDO6_COLORS.map((color) => {
          const yard = HEX_GEOMETRY.baseYards[color];
          const meta = PLAYER_COLOR_META[color];
          const slotPlayer = state.players.find((p) => p.color === color);
          const isTurn = activePlayer?.color === color && state.turnPhase !== 'FINISHED';

          return (
            <g key={`hex_yard_${color}`}>
              <circle
                cx={yard.cx}
                cy={yard.cy}
                r={40}
                fill={meta.hex}
                fillOpacity={slotPlayer ? 0.24 : 0.08}
                stroke={isTurn ? '#ffffff' : meta.hex}
                strokeWidth={isTurn ? 3 : 2}
              />
              {yard.slots.map((slot, sIdx) => (
                <circle
                  key={`slot_${color}_${sIdx}`}
                  cx={slot.x}
                  cy={slot.y}
                  r={10}
                  fill={theme.yardInnerBg}
                  stroke={meta.hex}
                  strokeWidth={1.5}
                />
              ))}
              {slotPlayer && (
                <text
                  x={yard.cx}
                  y={yard.cy + 53}
                  textAnchor="middle"
                  fill={meta.lightHex}
                  fontSize="10"
                  fontWeight="700"
                  style={{ fontFamily: 'Outfit, sans-serif' }}
                >
                  {slotPlayer.name.slice(0, 10)}
                </text>
              )}
            </g>
          );
        })}

        {/* 78 Main Outer Track Cells */}
        {HEX_GEOMETRY.mainTrack.map((cell, idx) => {
          const fill = cell.isStartColor
            ? PLAYER_COLOR_META[cell.isStartColor].hex
            : cell.isStar
              ? theme.safeCellBg
              : theme.cellBg;

          return (
            <g key={`hex_track_${idx}`}>
              <circle
                cx={cell.x}
                cy={cell.y}
                r={10.5}
                fill={fill}
                stroke={cell.isStar ? '#fbbf24' : theme.cellStroke}
                strokeWidth={cell.isStar ? 1.8 : 1.1}
              />
              {cell.isStar && (
                <circle cx={cell.x} cy={cell.y} r={3} fill={cell.isStartColor ? '#ffffff' : '#fbbf24'} />
              )}
            </g>
          );
        })}

        {/* 6 Colored Home Columns */}
        {LUDO6_COLORS.map((color) =>
          HEX_GEOMETRY.homeColumns[color].map((pt, idx) => (
            <circle
              key={`hex_hc_${color}_${idx}`}
              cx={pt.x}
              cy={pt.y}
              r={10}
              fill={PLAYER_COLOR_META[color].hex}
              fillOpacity={0.85}
              stroke="#ffffff"
              strokeOpacity={0.35}
              strokeWidth={1.2}
            />
          ))
        )}

        {/* Center Hexagonal Home Crown */}
        <polygon
          points={hexCenterPoints}
          fill="#0F172A"
          stroke="#F59E0B"
          strokeWidth={3}
        />
        {LUDO6_COLORS.map((color, i) => {
          const a1 = ((-150 + i * 60 - 30) * Math.PI) / 180;
          const a2 = ((-150 + i * 60 + 30) * Math.PI) / 180;
          const x1 = 300 + Math.cos(a1) * 64;
          const y1 = 300 + Math.sin(a1) * 64;
          const x2 = 300 + Math.cos(a2) * 64;
          const y2 = 300 + Math.sin(a2) * 64;
          return (
            <polygon
              key={`hex_tri_${color}`}
              points={`300,300 ${x1.toFixed(1)},${y1.toFixed(1)} ${x2.toFixed(1)},${y2.toFixed(1)}`}
              fill={PLAYER_COLOR_META[color].hex}
              fillOpacity={0.78}
              stroke={theme.boardBg}
              strokeWidth={1.5}
            />
          );
        })}
        <circle cx={300} cy={300} r={16} fill="#090F24" stroke="#FBBF24" strokeWidth={2.5} />
        <text x={300} y={304} textAnchor="middle" fill="#FBBF24" fontSize="11" fontWeight="800">
          6P
        </text>

        {/* All Tokens */}
        {renderedTokens.map((t) => {
          const meta = PLAYER_COLOR_META[t.color];
          return (
            <g
              key={t.key}
              transform={`translate(${t.x}, ${t.y}) scale(${t.scale})`}
              onClick={() => t.isLegal && onSelectToken(t.tokenId)}
              style={{
                transition: 'transform 240ms cubic-bezier(0.22, 1, 0.36, 1)',
                cursor: t.isLegal ? 'pointer' : 'default',
              }}
            >
              {t.isLegal && (
                <circle
                  r={16}
                  fill={meta.hex}
                  fillOpacity={0.3}
                  stroke="#ffffff"
                  strokeWidth={2.5}
                  className="animate-token-pulse"
                />
              )}
              <circle r={9.5} fill={meta.hex} stroke="#ffffff" strokeWidth={2} />
              <circle r={4} fill={meta.darkHex} />
              {highContrast && (
                <text y={3} textAnchor="middle" fill="#ffffff" fontSize="7" fontWeight="800">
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
