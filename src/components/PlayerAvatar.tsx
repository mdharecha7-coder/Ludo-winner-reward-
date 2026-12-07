import React, { useState } from 'react';
import { AVATARS, PROFILE_FRAMES } from '../data/catalog';
import type { ProfileFrameId } from '../types/game';

interface PlayerAvatarProps {
  avatarId: string;
  frameId?: ProfileFrameId;
  name?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  speaking?: boolean;
  className?: string;
}

const SIZE_MAP = {
  xs: 'w-7 h-7 text-[10px]',
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-16 h-16 text-lg',
  xl: 'w-20 h-20 text-xl',
};

export const PlayerAvatar: React.FC<PlayerAvatarProps> = ({
  avatarId,
  frameId = 'none',
  name,
  size = 'md',
  speaking = false,
  className = '',
}) => {
  const [imgError, setImgError] = useState(false);
  const avatar = AVATARS.find((a) => a.id === avatarId) ?? AVATARS[0];
  const frame = PROFILE_FRAMES.find((f) => f.id === frameId) ?? PROFILE_FRAMES[0];

  const initials = name
    ? name.slice(0, 2).toUpperCase()
    : avatar.initials;

  return (
    <div
      className={`relative shrink-0 rounded-full overflow-hidden flex items-center justify-center font-display font-bold select-none transition-transform ${SIZE_MAP[size]} ${frame.ringStyle} ${speaking ? 'ring-emerald-400 scale-105' : ''} ${className}`}
      style={{
        background: `linear-gradient(135deg, ${avatar.accent}33, #0f172a)`,
      }}
    >
      {avatar.image && !imgError ? (
        <img
          src={avatar.image}
          alt={name ? `${name} avatar` : avatar.name}
          referrerPolicy="no-referrer"
          onError={() => setImgError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span style={{ color: avatar.accent }}>{initials}</span>
      )}
    </div>
  );
};
