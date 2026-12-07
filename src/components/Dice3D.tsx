import React from 'react';
import { DICE_SKINS } from '../data/catalog';
import type { DiceSkinId } from '../types/game';

interface Dice3DProps {
  value: number | null;
  rolling: boolean;
  skinId: DiceSkinId;
  size?: number;
  disabled?: boolean;
  highlight?: boolean;
  onRoll?: () => void;
  label?: string;
}

// 3x3 grid pip layout for faces 1..6
const PIP_LAYOUT: Record<number, number[]> = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// Rotation angles so the exact rolled face faces the viewer
const FACE_ROTATION: Record<number, string> = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(-90deg) rotateY(0deg)',
  3: 'rotateX(0deg) rotateY(-90deg)',
  4: 'rotateX(0deg) rotateY(90deg)',
  5: 'rotateX(90deg) rotateY(0deg)',
  6: 'rotateX(180deg) rotateY(0deg)',
};

export const Dice3D: React.FC<Dice3DProps> = ({
  value,
  rolling,
  skinId,
  size = 64,
  disabled = false,
  highlight = false,
  onRoll,
  label = 'Roll Dice',
}) => {
  const skin = DICE_SKINS.find((s) => s.id === skinId) ?? DICE_SKINS[0];
  const half = size / 2;
  const shownValue = value ?? 6;
  const isSixLanded = !rolling && value === 6;

  const faceTransforms: Record<number, string> = {
    1: `rotateY(0deg) translateZ(${half}px)`,
    2: `rotateX(90deg) translateZ(${half}px)`,
    3: `rotateY(90deg) translateZ(${half}px)`,
    4: `rotateY(-90deg) translateZ(${half}px)`,
    5: `rotateX(-90deg) translateZ(${half}px)`,
    6: `rotateY(180deg) translateZ(${half}px)`,
  };

  const renderFace = (faceNum: number) => {
    const activePips = PIP_LAYOUT[faceNum];
    const pipColor = faceNum === 6 ? skin.sixPipColor : skin.pipColor;
    const pipSize = Math.max(5, Math.round(size * 0.165));

    return (
      <div
        key={faceNum}
        className="dice-face rounded-xl border"
        style={{
          transform: faceTransforms[faceNum],
          background: skin.faceBg,
          borderColor: skin.borderColor,
          boxShadow: `inset 0 0 10px rgba(0,0,0,0.22)`,
        }}
      >
        {Array.from({ length: 9 }).map((_, cellIdx) => {
          const hasPip = activePips.includes(cellIdx);
          return (
            <span
              key={cellIdx}
              style={{
                width: pipSize,
                height: pipSize,
                borderRadius: '9999px',
                backgroundColor: hasPip ? pipColor : 'transparent',
                boxShadow: hasPip ? `0 0 6px ${pipColor}88` : 'none',
              }}
            />
          );
        })}
      </div>
    );
  };

  return (
    <button
      type="button"
      onClick={onRoll}
      disabled={disabled || rolling || !onRoll}
      aria-label={label}
      className={`relative flex items-center justify-center rounded-2xl p-2 transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-400 ${
        onRoll && !disabled
          ? 'cursor-pointer hover:scale-105 active:scale-95'
          : 'cursor-default'
      }`}
      style={{
        width: size + 24,
        height: size + 24,
      }}
    >
      {/* Active Turn Glow Ring */}
      {highlight && !rolling && (
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-2xl border-2 border-amber-400/80 animate-token-pulse pointer-events-none"
          style={{ boxShadow: '0 0 24px rgba(245, 158, 11, 0.35)' }}
        />
      )}

      {/* Special 6 Landing Shockwave */}
      {isSixLanded && (
        <span
          key={`six_${shownValue}`}
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-2 border-amber-300 animate-six-burst pointer-events-none"
        />
      )}

      <div
        className="dice-scene"
        style={{
          width: size,
          height: size,
          filter: `drop-shadow(${skin.glowShadow})`,
        }}
      >
        <div
          className={`dice-cube ${rolling ? 'is-rolling' : ''}`}
          style={{
            width: size,
            height: size,
            transform: rolling ? undefined : FACE_ROTATION[shownValue],
          }}
        >
          {[1, 2, 3, 4, 5, 6].map(renderFace)}
        </div>
      </div>
    </button>
  );
};
