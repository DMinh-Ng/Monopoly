import React, { useId } from 'react';
import { TokenIconId } from '../types/game';

export interface CharacterCardMeta {
  title: string;
  frameFrom: string;
  frameTo: string;
  frameEdge: string;
  backdropGlow: string;
  hairBase: string;
  hairDark: string;
  hairHighlight: string;
  eyeColor: string;
}

export const CHARACTER_CARD_META: Record<TokenIconId, CharacterCardMeta> = {
  crown: {
    title: 'Vua Đất',
    frameFrom: '#22C55E',
    frameTo: '#15803D',
    frameEdge: '#86EFAC',
    backdropGlow: '#F59E0B',
    hairBase: '#5C3317',
    hairDark: '#2E1608',
    hairHighlight: '#9A5B2F',
    eyeColor: '#451A03',
  },
  rocket: {
    title: 'Phi Công',
    frameFrom: '#0EA5E9',
    frameTo: '#0369A1',
    frameEdge: '#7DD3FC',
    backdropGlow: '#38BDF8',
    hairBase: '#6D3E1C',
    hairDark: '#3A1E0B',
    hairHighlight: '#B06E3A',
    eyeColor: '#0C4A6E',
  },
  car: {
    title: 'Tay Đua',
    frameFrom: '#EF4444',
    frameTo: '#B91C1C',
    frameEdge: '#FCA5A5',
    backdropGlow: '#FB7185',
    hairBase: '#3B2314',
    hairDark: '#1C0F08',
    hairHighlight: '#7C4A2B',
    eyeColor: '#3B1D0A',
  },
  ship: {
    title: 'Đô Đốc',
    frameFrom: '#10B981',
    frameTo: '#047857',
    frameEdge: '#6EE7B7',
    backdropGlow: '#14B8A6',
    hairBase: '#27272A',
    hairDark: '#0F172A',
    hairHighlight: '#52525B',
    eyeColor: '#1E3A5F',
  },
  gem: {
    title: 'Quý Cô',
    frameFrom: '#A855F7',
    frameTo: '#6D28D9',
    frameEdge: '#D8B4FE',
    backdropGlow: '#E879F9',
    hairBase: '#7E22CE',
    hairDark: '#4C1D95',
    hairHighlight: '#C084FC',
    eyeColor: '#6B21A8',
  },
  compass: {
    title: 'Thám Hiểm',
    frameFrom: '#D97706',
    frameTo: '#92400E',
    frameEdge: '#FDE68A',
    backdropGlow: '#F59E0B',
    hairBase: '#78350F',
    hairDark: '#451A03',
    hairHighlight: '#B45309',
    eyeColor: '#14532D',
  },
  flame: {
    title: 'Hỏa Long',
    frameFrom: '#F97316',
    frameTo: '#C2410C',
    frameEdge: '#FDBA74',
    backdropGlow: '#FB923C',
    hairBase: '#9A3412',
    hairDark: '#431407',
    hairHighlight: '#EA580C',
    eyeColor: '#7C2D12',
  },
  star: {
    title: 'Ngôi Sao',
    frameFrom: '#EC4899',
    frameTo: '#BE185D',
    frameEdge: '#F9A8D4',
    backdropGlow: '#F472B6',
    hairBase: '#581C87',
    hairDark: '#2E1065',
    hairHighlight: '#A855F7',
    eyeColor: '#831843',
  },
};

interface ChibiAvatarSVGProps {
  icon: TokenIconId;
  color: string;
  className?: string;
}

/**
 * Richly shaded 3D-style game character card bust portrait matching each 3D board token.
 * Features volumetric lighting, expressive faces, dynamic poses, and ornate headgear.
 */
export const ChibiAvatarSVG: React.FC<ChibiAvatarSVGProps> = ({
  icon,
  color,
  className = 'w-11 h-11',
}) => {
  const uid = useId().replace(/:/g, '');
  const meta = CHARACTER_CARD_META[icon] ?? CHARACTER_CARD_META.crown;
  const isFeminine = icon === 'gem' || icon === 'star';
  const isWinking = icon === 'car' || icon === 'star';

  return (
    <svg
      viewBox="0 0 120 124"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      <defs>
        {/* Dramatic warm-studio radial backdrop matching commercial mobile card portraits */}
        <radialGradient id={`${uid}-bg`} cx="50%" cy="42%" r="68%">
          <stop offset="0%" stopColor="#FFF7DB" stopOpacity="0.96" />
          <stop offset="38%" stopColor={meta.backdropGlow} stopOpacity="0.58" />
          <stop offset="76%" stopColor="#3B3345" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#1B1824" />
        </radialGradient>

        {/* Volumetric 3D skin shading */}
        <radialGradient id={`${uid}-skin`} cx="44%" cy="35%" r="62%">
          <stop offset="0%" stopColor="#FFF0DC" />
          <stop offset="52%" stopColor="#FFD3AE" />
          <stop offset="86%" stopColor="#F2AE80" />
          <stop offset="100%" stopColor="#D68859" />
        </radialGradient>

        {/* Hair 3D sheen gradient */}
        <linearGradient id={`${uid}-hair`} x1="25%" y1="10%" x2="75%" y2="95%">
          <stop offset="0%" stopColor={meta.hairHighlight} />
          <stop offset="48%" stopColor={meta.hairBase} />
          <stop offset="100%" stopColor={meta.hairDark} />
        </linearGradient>

        {/* Outfit shading */}
        <linearGradient id={`${uid}-coat`} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor={color} />
          <stop offset="65%" stopColor={color} stopOpacity="0.88" />
          <stop offset="100%" stopColor="#1E1B2E" />
        </linearGradient>

        {/* Gold metallic gradient for hats, crowns & emblems */}
        <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF9C3" />
          <stop offset="35%" stopColor="#FACC15" />
          <stop offset="75%" stopColor="#D97706" />
          <stop offset="100%" stopColor="#78350F" />
        </linearGradient>

        {/* Glossy studio bottom vignette */}
        <linearGradient id={`${uid}-vig`} x1="0%" y1="65%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#0F101A" stopOpacity="0.52" />
        </linearGradient>

        {/* Eye iris gradient */}
        <radialGradient id={`${uid}-iris`} cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor={meta.hairHighlight} />
          <stop offset="45%" stopColor={meta.eyeColor} />
          <stop offset="100%" stopColor="#120E0D" />
        </radialGradient>
      </defs>

      {/* Studio Portrait Backdrop */}
      <rect x="0" y="0" width="120" height="124" fill={`url(#${uid}-bg)`} />

      {/* Subtle Diagonal Sunburst Light Beams */}
      <g opacity="0.22">
        <polygon points="60,52 0,0 26,0" fill="#FFFBEB" />
        <polygon points="60,52 94,0 120,0" fill="#FFFBEB" />
        <polygon points="60,52 120,38 120,66" fill="#FDE68A" />
        <polygon points="60,52 0,38 0,66" fill="#FDE68A" />
      </g>

      {/* Soft Bokeh Sparkles */}
      <circle cx="18" cy="24" r="2.2" fill="#FEF08A" opacity="0.7" />
      <circle cx="104" cy="28" r="1.8" fill="#FFFFFF" opacity="0.65" />
      <circle cx="101" cy="74" r="2.6" fill="#FDE68A" opacity="0.45" />

      {/* Back Hair Volume */}
      {icon === 'gem' && (
        <g>
          <circle cx="27" cy="41" r="16" fill={`url(#${uid}-hair)`} stroke="#2B1510" strokeWidth="2.4" />
          <circle cx="93" cy="41" r="16" fill={`url(#${uid}-hair)`} stroke="#2B1510" strokeWidth="2.4" />
          <path d="M18 33 Q24 27 33 32" stroke="#E9D5FF" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
          <path d="M87 32 Q96 27 102 33" stroke="#E9D5FF" strokeWidth="2.4" strokeLinecap="round" opacity="0.7" />
          {/* Golden Hair Bands */}
          <path d="M35 45 Q40 49 38 55" stroke={`url(#${uid}-gold)`} strokeWidth="3.5" strokeLinecap="round" />
          <path d="M85 45 Q80 49 82 55" stroke={`url(#${uid}-gold)`} strokeWidth="3.5" strokeLinecap="round" />
        </g>
      )}
      {isFeminine && (
        <path
          d="M27 56 C22 76, 26 98, 36 105 L84 105 C94 98, 98 76, 93 56 Z"
          fill={`url(#${uid}-hair)`}
          stroke="#2B1510"
          strokeWidth="2.4"
        />
      )}

      {/* Dynamic Shoulders & Layered Character Outfit */}
      <g>
        {/* Main Coat/Jacket */}
        <path
          d="M18 124 C20 96, 36 86, 60 86 C84 86, 100 96, 102 124 Z"
          fill={`url(#${uid}-coat)`}
          stroke="#23140E"
          strokeWidth="2.6"
        />
        {/* Jacket Center V-Shirt */}
        <path
          d="M44 89 L60 112 L76 89 C70 86, 50 86, 44 89 Z"
          fill="#FFFDF7"
          stroke="#23140E"
          strokeWidth="2"
        />
        {/* Crisp Lapels & Gold Trim */}
        <path d="M44 89 L53 108 L40 104 Z" fill={color} stroke="#23140E" strokeWidth="1.8" />
        <path d="M76 89 L67 108 L80 104 Z" fill={color} stroke="#23140E" strokeWidth="1.8" />
        {/* Tie / Bow / Scarf Accent */}
        {icon === 'gem' || icon === 'star' ? (
          <g>
            <circle cx="52" cy="95" r="2.2" fill="#FFFDF7" stroke="#CBD5E1" strokeWidth="0.9" />
            <circle cx="56" cy="97.5" r="2.2" fill="#FFFDF7" stroke="#CBD5E1" strokeWidth="0.9" />
            <circle cx="60" cy="98.5" r="2.5" fill="#F472B6" stroke="#831843" strokeWidth="0.9" />
            <circle cx="64" cy="97.5" r="2.2" fill="#FFFDF7" stroke="#CBD5E1" strokeWidth="0.9" />
            <circle cx="68" cy="95" r="2.2" fill="#FFFDF7" stroke="#CBD5E1" strokeWidth="0.9" />
          </g>
        ) : icon === 'rocket' ? (
          <path
            d="M43 89 C52 95, 68 95, 77 89 C79 97, 73 104, 65 103 L72 117 L56 115 L55 101 C47 101, 41 96, 43 89 Z"
            fill="#FFFDF7"
            stroke="#334155"
            strokeWidth="1.8"
          />
        ) : (
          <path
            d="M57 93 L63 93 L65 108 L60 113 L55 108 Z"
            fill={`url(#${uid}-gold)`}
            stroke="#451A03"
            strokeWidth="1.4"
          />
        )}
        {/* Shoulder Gold Epaulets for Captain / Tycoon */}
        {(icon === 'ship' || icon === 'crown') && (
          <>
            <rect x="25" y="92" width="14" height="5.5" rx="2.5" fill={`url(#${uid}-gold)`} stroke="#451A03" strokeWidth="1.4" transform="rotate(-14 32 95)" />
            <rect x="81" y="92" width="14" height="5.5" rx="2.5" fill={`url(#${uid}-gold)`} stroke="#451A03" strokeWidth="1.4" transform="rotate(14 88 95)" />
          </>
        )}
        {/* Glossy Shoulder Rim Highlight */}
        <path d="M26 105 C30 94, 38 91, 43 90" stroke="#FFFFFF" strokeWidth="2.2" strokeLinecap="round" opacity="0.45" />
      </g>

      {/* Shaded Neck */}
      <rect x="52" y="79" width="16" height="14" rx="6" fill="#E8A97C" stroke="#2B1510" strokeWidth="2" />
      <path d="M53 84 Q60 90 67 84" fill="#B97349" opacity="0.55" />

      {/* Expressive Cute Ears with Inner Shadow */}
      <g>
        <ellipse cx="30" cy="61" rx="6.5" ry="8.5" fill={`url(#${uid}-skin)`} stroke="#2B1510" strokeWidth="2.2" />
        <path d="M28 58 Q30 61 29 65" stroke="#C57B50" strokeWidth="1.8" strokeLinecap="round" />
        <ellipse cx="90" cy="61" rx="6.5" ry="8.5" fill={`url(#${uid}-skin)`} stroke="#2B1510" strokeWidth="2.2" />
        <path d="M92 58 Q90 61 91 65" stroke="#C57B50" strokeWidth="1.8" strokeLinecap="round" />
      </g>

      {/* Main Hair Base Crown */}
      <ellipse cx="60" cy="51" rx="34" ry="31" fill={`url(#${uid}-hair)`} stroke="#2B1510" strokeWidth="2.5" />

      {/* Sculpted 3D Cartoon Head / Face */}
      <path
        d="M32 54 C32 34, 88 34, 88 54 C88 73, 76 87, 60 87 C44 87, 32 73, 32 54 Z"
        fill={`url(#${uid}-skin)`}
        stroke="#2B1510"
        strokeWidth="2.4"
      />
      {/* Warm Forehead & Cheek Specular Highlights */}
      <ellipse cx="52" cy="48" rx="9" ry="4" fill="#FFF9F0" opacity="0.45" />
      <ellipse cx="42" cy="67" rx="7.5" ry="4.5" fill="#FB7185" opacity="0.42" />
      <ellipse cx="78" cy="67" rx="7.5" ry="4.5" fill="#FB7185" opacity="0.42" />
      <circle cx="40" cy="65.5" r="1.5" fill="#FFFDF7" opacity="0.7" />
      <circle cx="80" cy="65.5" r="1.5" fill="#FFFDF7" opacity="0.7" />

      {/* Expressive Eyebrows */}
      <path d="M40 50 Q46.5 46.5 53 49.5" stroke={meta.hairDark} strokeWidth="2.8" strokeLinecap="round" />
      <path d="M67 49.5 Q73.5 46.5 80 50" stroke={meta.hairDark} strokeWidth="2.8" strokeLinecap="round" />

      {/* Glossy 3D Expressive Cartoon Eyes */}
      {/* Left Eye */}
      <g>
        <ellipse cx="47.5" cy="59.5" rx="6.6" ry="7.4" fill="#FFFFFF" stroke="#23140E" strokeWidth="1.8" />
        <ellipse cx="48.2" cy="60.2" rx="4.5" ry="5.4" fill={`url(#${uid}-iris)`} />
        <circle cx="48.3" cy="60.4" r="2.3" fill="#120E0D" />
        <circle cx="46.2" cy="57.4" r="2.1" fill="#FFFFFF" />
        <circle cx="50.3" cy="62.2" r="1" fill="#FFFFFF" opacity="0.9" />
        <path d="M40.5 56 Q47.5 50.5 54.5 56" stroke="#23140E" strokeWidth="2.4" strokeLinecap="round" />
      </g>

      {/* Right Eye (Wink for Car/Star, Big Sparkle for others) */}
      {isWinking ? (
        <g>
          <path d="M66 59.5 Q72.5 53.5 79.5 59.5" stroke="#23140E" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M77.5 57.5 L81.5 56" stroke="#23140E" strokeWidth="2" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <ellipse cx="72.5" cy="59.5" rx="6.6" ry="7.4" fill="#FFFFFF" stroke="#23140E" strokeWidth="1.8" />
          <ellipse cx="71.8" cy="60.2" rx="4.5" ry="5.4" fill={`url(#${uid}-iris)`} />
          <circle cx="71.7" cy="60.4" r="2.3" fill="#120E0D" />
          <circle cx="69.8" cy="57.4" r="2.1" fill="#FFFFFF" />
          <circle cx="73.8" cy="62.2" r="1" fill="#FFFFFF" opacity="0.9" />
          <path d="M65.5 56 Q72.5 50.5 79.5 56" stroke="#23140E" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      )}

      {/* Sculpted Cute Nose */}
      <path d="M58.5 64.5 Q60 67.5 62 65.5" stroke="#C57B50" strokeWidth="2" strokeLinecap="round" />
      <circle cx="59.5" cy="63.8" r="1.4" fill="#FFF6EA" opacity="0.85" />

      {/* Big Joyful 360mobi-Style Charismatic Grin (Bright Teeth + Warm Shading) */}
      <g>
        <path
          d="M47.5 71 C53 74, 67 74, 72.5 71 C71.5 80.5, 66 83.2, 60 83.2 C54 83.2, 48.5 80.5, 47.5 71 Z"
          fill="#991B1B"
          stroke="#450A0A"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
        {/* Gleaming Upper Teeth */}
        <path
          d="M49 71.8 C54 74.3, 66 74.3, 71 71.8 L69.8 76.4 C64 77.6, 56 77.6, 50.2 76.4 Z"
          fill="#FFFFFF"
        />
        {/* Warm Tongue */}
        <ellipse cx="60" cy="80.6" rx="5.8" ry="2.2" fill="#FB7185" />
      </g>

      {/* Layered Sculpted Front Bangs + Glossy Hair Highlight */}
      <path
        d="M28 53 C28 31, 92 31, 92 53 C86 43, 79 40, 72 45 C68 38, 61 37, 55 44 C49 38, 41 40, 35 46 C32 48, 30 50, 28 53 Z"
        fill={`url(#${uid}-hair)`}
        stroke="#2B1510"
        strokeWidth="2.2"
        strokeLinejoin="round"
      />
      {/* Specular Anime/3D Hair Ring Highlight */}
      <path
        d="M39 40 C48 34, 72 34, 81 40"
        stroke="#FFFFFF"
        strokeWidth="2.8"
        strokeLinecap="round"
        opacity="0.34"
      />

      {/* Playful Lively Hand Gesture in Foreground (Gives Dynamic 360mobi Energy!) */}
      <g>
        {/* Left Pointing / Lucky Hand */}
        <path
          d="M12 87 C15 84, 24 85, 28 89 C32 92, 31 99, 25 100 L15 98 C11 96, 9 91, 12 87 Z"
          fill={`url(#${uid}-skin)`}
          stroke="#2B1510"
          strokeWidth="2"
        />
        <path
          d="M14 88 L4 83 C2 82, 1 85, 3 87 L13 92"
          fill={`url(#${uid}-skin)`}
          stroke="#2B1510"
          strokeWidth="1.9"
          strokeLinecap="round"
        />
        {/* Lucky Coin Held on Right Corner */}
        <circle cx="101" cy="103" r="9.5" fill={`url(#${uid}-gold)`} stroke="#78350F" strokeWidth="2" />
        <circle cx="101" cy="103" r="6" fill="none" stroke="#FEF9C3" strokeWidth="1.3" strokeDasharray="3 2" />
        <path d="M98 100 L104 106 M104 100 L98 106" stroke="#92400E" strokeWidth="1.4" opacity="0.6" />
      </g>

      {/* Ornate Character-Specific Signature Headgear */}
      {icon === 'crown' && (
        <g>
          {/* Royal Crimson Velvet Cap + Gleaming Gold Crown */}
          <path d="M40 33 C45 20, 75 20, 80 33 Z" fill="#DC2626" stroke="#450A0A" strokeWidth="2" />
          <path
            d="M35 37 L38 16 L50 26 L60 11 L70 26 L82 16 L85 37 Z"
            fill={`url(#${uid}-gold)`}
            stroke="#451A03"
            strokeWidth="2.3"
            strokeLinejoin="round"
          />
          <rect x="35" y="34" width="50" height="7" rx="3" fill={`url(#${uid}-gold)`} stroke="#451A03" strokeWidth="2" />
          {/* Crown Jewels */}
          <circle cx="60" cy="37.5" r="3.2" fill="#EF4444" stroke="#FEF08A" strokeWidth="1.2" />
          <circle cx="46" cy="37.5" r="2.2" fill="#38BDF8" stroke="#FEF08A" strokeWidth="1" />
          <circle cx="74" cy="37.5" r="2.2" fill="#34D399" stroke="#FEF08A" strokeWidth="1" />
          <circle cx="60" cy="10.5" r="3" fill="#FEF08A" stroke="#78350F" strokeWidth="1.3" />
        </g>
      )}

      {icon === 'rocket' && (
        <g>
          {/* Vintage Stitched Leather Aviator Helmet + Glossy Flight Goggles */}
          <path
            d="M27 46 C28 17, 92 17, 93 46 C86 38, 34 38, 27 46 Z"
            fill="#92582C"
            stroke="#2B1510"
            strokeWidth="2.4"
          />
          <path d="M60 21 L60 40" stroke="#5A3315" strokeWidth="2.2" strokeDasharray="3 2" />
          {/* Goggle Strap */}
          <rect x="27" y="30" width="66" height="8" rx="3" fill="#451A03" />
          {/* Brass Goggle Frames + Sky Glass Lenses */}
          <circle cx="46" cy="34" r="10.5" fill={`url(#${uid}-gold)`} stroke="#451A03" strokeWidth="2.2" />
          <circle cx="74" cy="34" r="10.5" fill={`url(#${uid}-gold)`} stroke="#451A03" strokeWidth="2.2" />
          <circle cx="46" cy="34" r="7.2" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.6" />
          <circle cx="74" cy="34" r="7.2" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.6" />
          <path d="M41 31 Q45 28 49 30" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" opacity="0.85" />
          <path d="M69 31 Q73 28 77 30" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" opacity="0.85" />
          <rect x="56" y="31.5" width="8" height="4.5" rx="1.5" fill={`url(#${uid}-gold)`} stroke="#451A03" strokeWidth="1.4" />
        </g>
      )}

      {icon === 'car' && (
        <g>
          {/* Sporty Racing Cap with White Stripe & Curved Glossy Visor */}
          <path
            d="M29 41 C31 16, 89 16, 91 41 Z"
            fill={color}
            stroke="#23140E"
            strokeWidth="2.4"
          />
          <path d="M54 19 L66 19 L69 39 L51 39 Z" fill="#FFFDF7" opacity="0.92" />
          <circle cx="60" cy="28" r="5" fill={`url(#${uid}-gold)`} stroke="#78350F" strokeWidth="1.4" />
          <path
            d="M27 39 C44 31, 86 31, 102 41 C89 48, 42 46, 27 39 Z"
            fill="#FFFDF7"
            stroke="#23140E"
            strokeWidth="2.2"
          />
          <path d="M35 39 C54 35, 80 35, 94 40" stroke={color} strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}

      {icon === 'ship' && (
        <g>
          {/* Crisp White Naval Captain Peaked Cap with Gold Anchor Crest */}
          <path
            d="M28 33 L35 14 C50 10, 70 10, 85 14 L92 33 Z"
            fill="#FFFDF7"
            stroke="#1E293B"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          {/* Navy Band & Gold Braid */}
          <rect x="33" y="31" width="54" height="8" rx="2" fill="#0F172A" stroke="#1E293B" strokeWidth="1.6" />
          <line x1="34" y1="32.5" x2="86" y2="32.5" stroke="#FACC15" strokeWidth="2.2" />
          {/* Lacquered Visor */}
          <path d="M33 38 C48 44, 72 44, 87 38 C76 47, 44 47, 33 38 Z" fill="#1E293B" stroke="#0F172A" strokeWidth="1.8" />
          {/* Gold Captain Crest */}
          <circle cx="60" cy="23" r="6" fill={`url(#${uid}-gold)`} stroke="#78350F" strokeWidth="1.5" />
          <circle cx="60" cy="23" r="2.2" fill="#FFFDF7" />
        </g>
      )}

      {icon === 'gem' && (
        <g>
          {/* Sparkling Diamond Tiara */}
          <path
            d="M41 36 L47 22 L54 29 L60 15 L66 29 L73 22 L79 36 Z"
            fill="#E0F2FE"
            stroke="#6D28D9"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <polygon points="60,15 66,25 60,33 54,25" fill="#F472B6" stroke="#831843" strokeWidth="1.6" />
          <polygon points="60,18 63,24 60,27 57,24" fill="#FBCFE8" />
          {/* Sparkle Flare */}
          <path d="M60 9 L60 15 M57 12 L63 12" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      )}

      {icon === 'compass' && (
        <g>
          {/* Adventurer Safari Hat with Colored Band */}
          <ellipse cx="60" cy="36" rx="41" ry="9" fill="#D4A373" stroke="#3B2314" strokeWidth="2.4" />
          <path
            d="M36 35 C38 14, 82 14, 84 35 Z"
            fill="#E6CCB2"
            stroke="#3B2314"
            strokeWidth="2.4"
          />
          <path d="M37 30 Q60 35 83 30 L84 35 Q60 40 36 35 Z" fill={color} stroke="#3B2314" strokeWidth="1.6" />
          <rect x="55" y="29" width="10" height="7" rx="1.8" fill={`url(#${uid}-gold)`} stroke="#451A03" strokeWidth="1.4" />
        </g>
      )}

      {(icon === 'flame' || icon === 'star') && (
        <g>
          {/* Stylish Tilted Champion / Superstar Beret */}
          <path
            d="M27 38 C28 16, 86 12, 93 34 C79 39, 41 42, 27 38 Z"
            fill={color}
            stroke="#23140E"
            strokeWidth="2.4"
          />
          <path d="M38 25 C50 18, 72 17, 83 24" stroke="#FFFFFF" strokeWidth="2.6" strokeLinecap="round" opacity="0.32" />
          <circle cx="62" cy="16" r="4" fill={color} stroke="#23140E" strokeWidth="1.8" />
          {/* Golden Star / Flame Emblem Pin */}
          <polygon
            points="72,22 74.5,27 80,27.5 76,31 77,36.5 72,33.8 67,36.5 68,31 64,27.5 69.5,27"
            fill={`url(#${uid}-gold)`}
            stroke="#78350F"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Subtle Bottom Card Vignette for Depth */}
      <rect x="0" y="76" width="120" height="48" fill={`url(#${uid}-vig)`} />
    </svg>
  );
};
