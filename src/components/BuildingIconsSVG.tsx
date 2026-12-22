import React, { useId } from 'react';
import { TileType } from '../types/game';

/**
 * Pure <g> shapes for each isometric building tier (coordinate space 0..80 x 0..72).
 * Shared cleanly between standalone <BuildingTierSVG> and <TileIsometricPreviewSVG>
 * with zero nested-<svg> layout bugs.
 */
const BuildingTierShapes: React.FC<{
  tier: 0 | 1 | 2 | 3 | 4;
  accentColor: string;
  uid: string;
}> = ({ tier, accentColor, uid }) => {
  if (tier === 0) {
    // Đất — Isometric grass plot with waving flag
    return (
      <g>
        <ellipse cx="40" cy="56" rx="22" ry="9" fill="#0F172A" opacity="0.16" />
        <polygon points="40,42 62,53 40,64 18,53" fill="#86EFAC" stroke="#166534" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="40,42 62,53 40,59 18,53" fill="#4ADE80" opacity="0.6" />
        <line x1="39" y1="53" x2="39" y2="14" stroke="#334155" strokeWidth="3.2" strokeLinecap="round" />
        <circle cx="39" cy="13" r="2.8" fill="#FACC15" stroke="#78350F" strokeWidth="1.2" />
        <path
          d="M40 16 C48 14, 54 20, 62 18 L60 33 C52 35, 46 29, 40 31 Z"
          fill={accentColor}
          stroke="#14532D"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M43 20 C48 19, 53 23, 58 22" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
      </g>
    );
  }

  if (tier === 1) {
    // Nhà Cấp 1 — Cute isometric cottage villa
    return (
      <g>
        <ellipse cx="40" cy="58" rx="24" ry="9" fill="#0F172A" opacity="0.18" />
        <polygon points="20,40 40,51 40,63 20,52" fill="#FFFDF5" stroke="#2B1D16" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="40,51 60,40 60,52 40,63" fill="#E6D8C3" stroke="#2B1D16" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="27,48 33,51 33,59 27,56" fill="#92400E" stroke="#2B1D16" strokeWidth="1.3" />
        <polygon points="46,51 53,47 53,53 46,57" fill="#38BDF8" stroke="#1E3A8A" strokeWidth="1.3" />
        <polygon points="16,40 40,25 40,51" fill={accentColor} stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="40,25 64,40 40,51" fill={accentColor} stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" opacity="0.82" />
        <polygon points="40,25 64,40 40,51" fill="#000000" opacity="0.18" />
        <line x1="40" y1="26" x2="22" y2="38" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
        <polygon points="48,26 54,29 54,36 48,33" fill="#D97706" stroke="#2B1D16" strokeWidth="1.5" />
      </g>
    );
  }

  if (tier === 2) {
    // Nhà Cấp 2 — Isometric mid-rise townhouse / apartment block
    return (
      <g>
        <ellipse cx="40" cy="60" rx="24" ry="8.5" fill="#0F172A" opacity="0.18" />
        <polygon points="21,26 40,36 40,63 21,53" fill="#F8FAFC" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="40,36 59,26 59,53 40,63" fill="#CBD5E1" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="40,16 61,26 40,36 19,26" fill={accentColor} stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="40,19 54,26 40,33 26,26" fill="#FFFFFF" opacity="0.32" />
        {[0, 1, 2].map((row) => (
          <g key={`l-${row}`}>
            <polygon
              points={`25,${32 + row * 8} 30,${34.5 + row * 8} 30,${38.5 + row * 8} 25,${36 + row * 8}`}
              fill="#38BDF8"
              stroke="#0369A1"
              strokeWidth="1"
            />
            <polygon
              points={`33,${36 + row * 8} 37,${38 + row * 8} 37,${42 + row * 8} 33,${40 + row * 8}`}
              fill="#38BDF8"
              stroke="#0369A1"
              strokeWidth="1"
            />
          </g>
        ))}
        {[0, 1, 2].map((row) => (
          <g key={`r-${row}`}>
            <polygon
              points={`43,${38 + row * 8} 48,${35.5 + row * 8} 48,${39.5 + row * 8} 43,${42 + row * 8}`}
              fill="#0284C7"
              stroke="#0C4A6E"
              strokeWidth="1"
            />
            <polygon
              points={`51,${34 + row * 8} 55,${32 + row * 8} 55,${36 + row * 8} 51,${38 + row * 8}`}
              fill="#0284C7"
              stroke="#0C4A6E"
              strokeWidth="1"
            />
          </g>
        ))}
      </g>
    );
  }

  if (tier === 3) {
    // Nhà Cấp 3 — Tall luxury isometric hotel tower with domed crown
    return (
      <g>
        <ellipse cx="40" cy="62" rx="23" ry="8" fill="#0F172A" opacity="0.2" />
        <polygon points="18,46 40,57 40,65 18,54" fill="#E2E8F0" stroke="#1E293B" strokeWidth="1.8" />
        <polygon points="40,57 62,46 62,54 40,65" fill="#94A3B8" stroke="#1E293B" strokeWidth="1.8" />
        <polygon points="24,18 40,26 40,60 24,52" fill="#F1F5F9" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <polygon points="40,26 56,18 56,52 40,60" fill="#94A3B8" stroke="#1E293B" strokeWidth="2" strokeLinejoin="round" />
        <path
          d="M24 18 C24 8, 56 8, 56 18 L40 26 Z"
          fill={accentColor}
          stroke="#1E293B"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <path d="M29 15 C34 10, 46 10, 51 15" stroke="#FFFFFF" strokeWidth="1.8" strokeLinecap="round" opacity="0.45" />
        <line x1="40" y1="5" x2="40" y2="12" stroke="#FACC15" strokeWidth="2.4" strokeLinecap="round" />
        {[0, 1, 2, 3].map((row) => (
          <g key={`t-${row}`}>
            <line
              x1="27"
              y1={24 + row * 7.5}
              x2="37"
              y2={29 + row * 7.5}
              stroke="#0EA5E9"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <line
              x1="43"
              y1={29 + row * 7.5}
              x2="53"
              y2={24 + row * 7.5}
              stroke="#0369A1"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
          </g>
        ))}
      </g>
    );
  }

  // Tier 4: Kỳ Quan — Ornate Imperial Red & Gold Pagoda Landmark
  return (
    <g>
      <defs>
        <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FEF08A" />
          <stop offset="50%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="62" rx="26" ry="9" fill="#78350F" opacity="0.24" />
      <polygon points="40,46 65,57 40,67 15,57" fill="#E7D9C1" stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="24,42 40,50 40,60 24,52" fill="#DC2626" stroke="#450A0A" strokeWidth="1.8" />
      <polygon points="40,50 56,42 56,52 40,60" fill="#991B1B" stroke="#450A0A" strokeWidth="1.8" />
      <polygon points="30,48 35,50.5 35,57 30,54.5" fill="#FDE047" stroke="#78350F" strokeWidth="1.2" />
      <polygon points="15,41 40,31 65,41 40,51" fill={`url(#${uid}-gold)`} stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="29,28 40,34 40,42 29,36" fill="#EF4444" stroke="#450A0A" strokeWidth="1.7" />
      <polygon points="40,34 51,28 51,36 40,42" fill="#B91C1C" stroke="#450A0A" strokeWidth="1.7" />
      <polygon points="21,28 40,18 59,28 40,35" fill={`url(#${uid}-gold)`} stroke="#451A03" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="36,19 40,6 44,19" fill="#FACC15" stroke="#78350F" strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="40" cy="6" r="2.6" fill="#FEF9C3" stroke="#92400E" strokeWidth="1.2" />
    </g>
  );
};

/**
 * Standalone Isometric 3D-style miniature building/land tier illustration.
 */
export const BuildingTierSVG: React.FC<{
  tier: 0 | 1 | 2 | 3 | 4;
  accentColor?: string;
  className?: string;
}> = ({ tier, accentColor = '#22C55E', className = 'w-14 h-14' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 80 72" className={className} aria-hidden="true" fill="none">
      <BuildingTierShapes tier={tier} accentColor={accentColor} uid={uid} />
    </svg>
  );
};

/**
 * Standalone Isometric Tropical Beach Island Resort illustration for Beach tiles.
 */
export const BeachIslandSVG: React.FC<{ className?: string }> = ({
  className = 'w-20 h-16',
}) => (
  <svg viewBox="0 0 110 86" className={className} aria-hidden="true" fill="none">
    <ellipse cx="55" cy="62" rx="46" ry="18" fill="#38BDF8" stroke="#0369A1" strokeWidth="2.4" />
    <ellipse cx="55" cy="59" rx="34" ry="12" fill="#7DD3FC" opacity="0.6" />
    <ellipse cx="55" cy="56" rx="25" ry="10" fill="#FDE68A" stroke="#D97706" strokeWidth="1.8" />
    {/* Cute Beach Umbrella */}
    <line x1="39" y1="56" x2="36" y2="39" stroke="#78350F" strokeWidth="2.2" strokeLinecap="round" />
    <path d="M26 41 C28 31, 44 31, 46 41 Z" fill="#F43F5E" stroke="#881337" strokeWidth="1.6" />
    <path d="M32 41 C34 32, 38 32, 40 41 Z" fill="#FFFDF7" />
    {/* Palm Tree */}
    <path d="M56 55 Q60 35 67 22" stroke="#92400E" strokeWidth="4.8" strokeLinecap="round" />
    <path
      d="M67 22 Q50 14 40 26 M67 22 Q82 14 91 27 M67 22 Q62 8 52 12 M67 22 Q79 9 86 17"
      stroke="#16A34A"
      strokeWidth="4.4"
      strokeLinecap="round"
    />
    <circle cx="65" cy="25" r="2.8" fill="#78350F" />
    <circle cx="69" cy="27" r="2.8" fill="#78350F" />
  </svg>
);

/**
 * Circular embossed metallic medallion overlapping the top-left corner of 360mobi modals.
 */
export const CityMedallionSVG: React.FC<{
  tileType: TileType;
  accentColor: string;
  className?: string;
}> = ({ tileType, accentColor, className = 'w-14 h-14' }) => {
  const uid = useId().replace(/:/g, '');
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true" fill="none">
      <defs>
        <linearGradient id={`${uid}-ring`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#FFFDF7" />
          <stop offset="45%" stopColor="#D6D3D1" />
          <stop offset="100%" stopColor="#57534E" />
        </linearGradient>
        <radialGradient id={`${uid}-inner`} cx="40%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFBEB" />
          <stop offset="55%" stopColor="#E7DEC8" />
          <stop offset="100%" stopColor="#A89A82" />
        </radialGradient>
      </defs>
      <circle cx="32" cy="32" r="30" fill={`url(#${uid}-ring)`} stroke="#2B1D16" strokeWidth="2.8" />
      <circle cx="32" cy="32" r="24.5" fill={`url(#${uid}-inner)`} stroke="#785B3C" strokeWidth="1.8" />
      {tileType === 'beach' ? (
        <g>
          <ellipse cx="32" cy="43" rx="16" ry="7" fill="#38BDF8" stroke="#0369A1" strokeWidth="1.6" />
          <ellipse cx="32" cy="41" rx="10" ry="4.5" fill="#FDE68A" />
          <path d="M31 40 Q33 28 36 22" stroke="#92400E" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M36 22 Q26 17 21 24 M36 22 Q45 17 49 25 M36 22 Q34 12 28 14 M36 22 Q43 13 46 18" stroke="#16A34A" strokeWidth="3" strokeLinecap="round" />
        </g>
      ) : (
        <g>
          <polygon points="32,42 47,48 32,54 17,48" fill="#4ADE80" stroke="#14532D" strokeWidth="1.6" />
          <polygon points="22,35 32,40 32,48 22,43" fill="#FFFDF7" stroke="#2B1D16" strokeWidth="1.5" />
          <polygon points="32,40 42,35 42,43 32,48" fill="#D6C7B2" stroke="#2B1D16" strokeWidth="1.5" />
          <polygon points="18,34 32,26 46,34 32,40" fill={accentColor} stroke="#2B1D16" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="24,25 32,16 40,25 32,29" fill="#22C55E" stroke="#14532D" strokeWidth="1.6" strokeLinejoin="round" />
          <line x1="32" y1="11" x2="32" y2="17" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      )}
      <path d="M16 17 A21 21 0 0 1 39 11" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" opacity="0.65" />
    </svg>
  );
};

/**
 * Miniature Isometric City Block Preview Window (Left column of 360mobi Inspect Card).
 * Renders the exact building tier directly via <g transform> (zero nested-SVG bugs).
 */
export const TileIsometricPreviewSVG: React.FC<{
  tileType: TileType;
  houses: number;
  accentColor: string;
  buildingColor?: string;
  className?: string;
}> = ({
  tileType,
  houses,
  accentColor,
  buildingColor,
  className = 'w-full h-full',
}) => {
  const uid = useId().replace(/:/g, '');
  const tier = Math.max(0, Math.min(4, houses)) as 0 | 1 | 2 | 3 | 4;
  const roofColor = buildingColor ?? accentColor;

  return (
    <svg
      viewBox="0 0 176 208"
      preserveAspectRatio="xMidYMid slice"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      <defs>
        <linearGradient id={`${uid}-sky`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#E6EDF5" />
          <stop offset="55%" stopColor="#CED8E3" />
          <stop offset="100%" stopColor="#B4C0CE" />
        </linearGradient>
      </defs>

      <rect x="0" y="0" width="176" height="208" fill={`url(#${uid}-sky)`} />

      {/* Neighboring Isometric City Streets & Sidewalks */}
      <polygon points="-20,114 94,50 198,106 84,170" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2" />
      <polygon points="-20,128 84,184 84,170 -20,114" fill={accentColor} opacity="0.88" stroke="#334155" strokeWidth="1.5" />
      <polygon points="84,170 198,106 198,122 84,184" fill="#94A3B8" stroke="#475569" strokeWidth="1.5" />

      {/* Distant Gray Miniature Blocks */}
      <g opacity="0.55">
        <polygon points="10,48 38,32 66,48 38,64" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
        <polygon points="10,48 38,64 38,82 10,66" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.2" />
        <polygon points="38,64 66,48 66,66 38,82" fill="#94A3B8" stroke="#64748B" strokeWidth="1.2" />

        <polygon points="124,140 152,124 176,138 148,154" fill="#CBD5E1" stroke="#64748B" strokeWidth="1.2" />
        <polygon points="124,140 148,154 148,184 124,170" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.2" />
        <polygon points="148,154 176,138 176,168 148,184" fill="#94A3B8" stroke="#64748B" strokeWidth="1.2" />
      </g>

      {/* Main Highlighted Tile Plot Diamond (center: 88, 104) */}
      <polygon
        points="88,72 146,104 88,136 30,104"
        fill="#FFFBEB"
        stroke={accentColor}
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <polygon points="88,78 136,104 88,130 40,104" fill={accentColor} opacity="0.18" />

      {/* Center Featured 3D Building / Special Landmark — centered cleanly at (88, 104) */}
      {tileType === 'property' ? (
        <g transform="translate(30, 22) scale(1.45)">
          <BuildingTierShapes tier={tier} accentColor={roofColor} uid={`${uid}-p`} />
        </g>
      ) : tileType === 'beach' ? (
        <g>
          <ellipse cx="88" cy="108" rx="46" ry="21" fill="#38BDF8" stroke="#0369A1" strokeWidth="2.5" />
          <ellipse cx="88" cy="104" rx="28" ry="12" fill="#FDE68A" stroke="#D97706" strokeWidth="1.6" />
          <path d="M84 102 Q88 72 96 58" stroke="#92400E" strokeWidth="6" strokeLinecap="round" />
          <path d="M96 58 Q74 48 62 64 M96 58 Q116 48 126 66 M96 58 Q90 38 78 42 M96 58 Q112 40 120 50" stroke="#16A34A" strokeWidth="5.5" strokeLinecap="round" />
          <circle cx="94" cy="62" r="3.5" fill="#78350F" />
          <circle cx="99" cy="64" r="3.5" fill="#78350F" />
        </g>
      ) : tileType === 'worldcup' ? (
        <g>
          <ellipse cx="88" cy="118" rx="30" ry="12" fill="#F59E0B" opacity="0.3" />
          <path d="M68 64 H108 L101 92 C98 101, 78 101, 75 92 Z" fill="#FACC15" stroke="#78350F" strokeWidth="3" />
          <path d="M69 70 C56 70, 56 88, 73 88" stroke="#D97706" strokeWidth="4" fill="none" />
          <path d="M107 70 C120 70, 120 88, 103 88" stroke="#D97706" strokeWidth="4" fill="none" />
          <rect x="82" y="98" width="12" height="14" fill="#D97706" stroke="#78350F" strokeWidth="2" />
          <rect x="70" y="111" width="36" height="10" rx="3" fill="#92400E" stroke="#451A03" strokeWidth="2" />
        </g>
      ) : tileType === 'travel' ? (
        <g>
          <ellipse cx="88" cy="114" rx="38" ry="14" fill="#0EA5E9" opacity="0.25" />
          <path d="M52 102 L86 84 L78 58 L92 54 L104 80 L126 70 C132 68, 134 74, 128 78 L106 90 L112 114 L100 118 L90 96 L60 110 Z" fill="#FFFDF7" stroke="#0369A1" strokeWidth="2.8" strokeLinejoin="round" />
        </g>
      ) : (
        <g transform="translate(30, 22) scale(1.45)">
          <BuildingTierShapes tier={0} accentColor={accentColor} uid={`${uid}-s`} />
        </g>
      )}
    </svg>
  );
};

/**
 * Tilted Green Banknote Icon for the golden-orange 360mobi "Mua" button.
 */
export const CashNoteSVG: React.FC<{ className?: string }> = ({
  className = 'w-7 h-5',
}) => (
  <svg viewBox="0 0 36 26" className={className} aria-hidden="true" fill="none">
    <g transform="rotate(-12 18 13)">
      <rect x="3" y="4" width="30" height="18" rx="3" fill="#86EFAC" stroke="#14532D" strokeWidth="2" />
      <rect x="6" y="7" width="24" height="12" rx="1.5" fill="#22C55E" opacity="0.5" />
      <circle cx="18" cy="13" r="4.5" fill="#DCFCE7" stroke="#14532D" strokeWidth="1.4" />
      <circle cx="9.5" cy="13" r="1.5" fill="#14532D" />
      <circle cx="26.5" cy="13" r="1.5" fill="#14532D" />
    </g>
  </svg>
);
