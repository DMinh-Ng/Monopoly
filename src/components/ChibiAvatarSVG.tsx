import React from 'react';
import { TokenIconId } from '../types/game';

interface ChibiAvatarSVGProps {
  icon: TokenIconId;
  color: string;
  className?: string;
}

/**
 * Illustrated Vector SVG Cartoon Chibi Portrait matching each 3D character on the board.
 * Used across Corner HUD medallions and Setup screen (zero raw emojis).
 */
export const ChibiAvatarSVG: React.FC<ChibiAvatarSVGProps> = ({
  icon,
  color,
  className = 'w-11 h-11',
}) => {
  const hairColor =
    icon === 'gem'
      ? '#6B21A8'
      : icon === 'ship'
        ? '#27272A'
        : icon === 'rocket'
          ? '#7C4A22'
          : '#4A2B18';

  return (
    <svg
      viewBox="0 0 64 64"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      {/* Warm sky/sunburst portrait backdrop */}
      <defs>
        <radialGradient id={`bg-${icon}`} cx="50%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="100%" stopColor={color} stopOpacity="0.48" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill={`url(#bg-${icon})`} />

      {/* Chibi Shoulders & Outfit */}
      <path
        d="M14 60 C16 46, 48 46, 50 60 Z"
        fill={color}
        stroke="#2B1D16"
        strokeWidth="2.2"
      />
      <path d="M24 49 L32 55 L40 49" fill="#FFFDF7" stroke="#2B1D16" strokeWidth="1.6" />

      {/* Back Hair / Twin Buns */}
      {icon === 'gem' && (
        <>
          <circle cx="15" cy="24" r="7.5" fill={hairColor} stroke="#2B1D16" strokeWidth="2" />
          <circle cx="49" cy="24" r="7.5" fill={hairColor} stroke="#2B1D16" strokeWidth="2" />
        </>
      )}
      <circle cx="32" cy="31" r="18" fill={hairColor} stroke="#2B1D16" strokeWidth="2.2" />

      {/* Chibi Face */}
      <circle cx="32" cy="34" r="15.5" fill="#FFE2C4" stroke="#2B1D16" strokeWidth="2" />

      {/* Cute Bangs */}
      <path
        d="M16.5 31 C18 20, 46 20, 47.5 31 C43 26, 37 25, 32 27.5 C27 25, 21 26, 16.5 31 Z"
        fill={hairColor}
      />

      {/* Rosy Cheeks */}
      <ellipse cx="22.5" cy="38.5" rx="3" ry="1.8" fill="#FB7185" opacity="0.65" />
      <ellipse cx="41.5" cy="38.5" rx="3" ry="1.8" fill="#FB7185" opacity="0.65" />

      {/* Glossy Expressive Cartoon Eyes */}
      <circle cx="25.5" cy="35" r="2.8" fill="#1E1B18" />
      <circle cx="38.5" cy="35" r="2.8" fill="#1E1B18" />
      <circle cx="26.5" cy="33.8" r="1.05" fill="#FFFFFF" />
      <circle cx="39.5" cy="33.8" r="1.05" fill="#FFFFFF" />

      {/* Cheerful Smile */}
      <path
        d="M28.5 40.5 Q32 44 35.5 40.5"
        stroke="#9A3412"
        strokeWidth="2.1"
        strokeLinecap="round"
        fill="none"
      />

      {/* Distinct Character Hats / Accessories */}
      {icon === 'crown' && (
        <path
          d="M21 21 L23 11 L28.5 16 L32 9.5 L35.5 16 L41 11 L43 21 Z"
          fill="#FBBF24"
          stroke="#78350F"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}

      {icon === 'rocket' && (
        <g>
          <path
            d="M15 27 C17 14, 47 14, 49 27 Z"
            fill="#8B5A2B"
            stroke="#2B1D16"
            strokeWidth="2"
          />
          <circle cx="25.5" cy="22.5" r="4.8" fill="#38BDF8" stroke="#F59E0B" strokeWidth="2.2" />
          <circle cx="38.5" cy="22.5" r="4.8" fill="#38BDF8" stroke="#F59E0B" strokeWidth="2.2" />
          <line x1="30.5" y1="22.5" x2="33.5" y2="22.5" stroke="#F59E0B" strokeWidth="2.2" />
        </g>
      )}

      {icon === 'car' && (
        <g>
          <path
            d="M16 25 C18 14, 46 14, 48 25 Z"
            fill={color}
            stroke="#2B1D16"
            strokeWidth="2"
          />
          <path
            d="M20 24 Q35 20 51 24 Q44 28 20 26 Z"
            fill="#FFFDF7"
            stroke="#2B1D16"
            strokeWidth="1.8"
          />
        </g>
      )}

      {icon === 'ship' && (
        <g>
          <path
            d="M18 22 L21 13 L43 13 L46 22 Z"
            fill="#FFFDF7"
            stroke="#2B1D16"
            strokeWidth="2"
          />
          <rect x="20" y="21" width="24" height="4" rx="2" fill="#1E293B" />
          <circle cx="32" cy="17.5" r="2.2" fill="#F59E0B" />
        </g>
      )}

      {icon === 'gem' && (
        <polygon
          points="32,11 37,18 32,22 27,18"
          fill="#F472B6"
          stroke="#831843"
          strokeWidth="1.8"
        />
      )}

      {icon === 'compass' && (
        <g>
          <ellipse cx="32" cy="22" rx="20" ry="4.5" fill="#D4A373" stroke="#2B1D16" strokeWidth="2" />
          <path
            d="M20 21 C22 12, 42 12, 44 21 Z"
            fill="#E6CCB2"
            stroke="#2B1D16"
            strokeWidth="2"
          />
          <rect x="21" y="18.5" width="22" height="3" fill={color} />
        </g>
      )}

      {(icon === 'flame' || icon === 'star') && (
        <g>
          <path
            d="M18 23 C20 13, 46 12, 46 23 Z"
            fill={color}
            stroke="#2B1D16"
            strokeWidth="2"
          />
          <circle cx="34" cy="13" r="3" fill="#FDE047" stroke="#78350F" strokeWidth="1.4" />
        </g>
      )}
    </svg>
  );
};
