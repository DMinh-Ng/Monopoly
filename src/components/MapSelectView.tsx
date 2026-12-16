import React from 'react';
import { ArrowLeft, Globe2, Landmark, Palmtree, Sparkles } from 'lucide-react';
import { MapId } from '../types/game';

interface MapSelectViewProps {
  onSelectMap: (mapId: MapId) => void;
  onHoverMap?: (mapId: MapId) => void;
  onBack: () => void;
}

export const MapSelectView: React.FC<MapSelectViewProps> = ({
  onSelectMap,
  onHoverMap,
  onBack,
}) => {
  return (
    <div className="relative z-10 w-full max-w-3xl px-4">
      <div className="flex items-center justify-between mb-8">
        <button
          type="button"
          onClick={onBack}
          className="game-wood-pill inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-2xl text-[#FFF8EB] hover:text-amber-300 transition cursor-pointer text-sm font-extrabold"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Quay lại
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-7">
        {/* Postcard 3D: Bản đồ Việt Nam */}
        <button
          type="button"
          onClick={() => onSelectMap('vn')}
          onMouseEnter={() => onHoverMap?.('vn')}
          className="game-clay-card group relative overflow-hidden rounded-3xl p-6 flex flex-col items-center justify-between gap-5 transition-all duration-300 hover:-translate-y-2 hover:-rotate-1 hover:scale-[1.02] cursor-pointer"
        >
          <div className="relative w-full h-44 rounded-2xl bg-gradient-to-b from-[#BAE6FD] via-[#FEF3C7] to-[#FDE68A] border-2 border-[#D4B078] flex items-center justify-center overflow-hidden shadow-inner">
            <svg
              viewBox="0 0 220 120"
              className="w-52 h-32 drop-shadow-[0_4px_8px_rgba(43,29,22,0.28)] group-hover:scale-105 transition-transform duration-300"
              aria-hidden="true"
            >
              <circle cx="110" cy="40" r="24" fill="#FBBF24" opacity="0.65" />
              {/* Landmark 81 */}
              <rect x="148" y="24" width="12" height="72" rx="2" fill="#0284C7" />
              <rect x="140" y="42" width="10" height="54" rx="2" fill="#38BDF8" />
              <rect x="158" y="38" width="10" height="58" rx="2" fill="#7DD3FC" />
              <polygon points="154,10 151,24 157,24" fill="#F59E0B" />
              {/* Khuê Văn Các / Tháp Rùa */}
              <rect x="76" y="64" width="42" height="28" rx="2" fill="#E6CFA8" stroke="#78350F" strokeWidth="1.5" />
              <polygon points="70,64 97,46 124,64" fill="#DC2626" />
              <rect x="85" y="48" width="24" height="16" rx="2" fill="#B91C1C" />
              <circle cx="97" cy="56" r="4" fill="#FDE047" />
              <polygon points="81,48 97,34 113,48" fill="#991B1B" />
              {/* Golden Dragon Bridge curve */}
              <path d="M22 92 Q 46 68, 68 92" stroke="#F59E0B" strokeWidth="6" fill="none" strokeLinecap="round" />
              {/* Sea waves */}
              <path
                d="M10 98 Q 45 88, 75 98 T 135 98 T 210 98 L 210 118 L 10 118 Z"
                fill="#0EA5E9"
              />
            </svg>
            <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-amber-400 border-2 border-[#FFF8EB] text-[#3B1D06] text-[11px] font-black tracking-wider shadow">
              32 Ô
            </span>
            <Palmtree className="absolute bottom-3 left-3 w-5 h-5 text-emerald-700" aria-hidden="true" />
          </div>

          <div className="relative flex items-center gap-2.5">
            <Landmark className="w-6 h-6 text-amber-700" aria-hidden="true" />
            <span className="font-display text-2xl font-black text-[#2B1D16] group-hover:text-amber-800 transition">
              Bản đồ Việt Nam
            </span>
          </div>
        </button>

        {/* Postcard 3D: Bản đồ Thế Giới */}
        <button
          type="button"
          onClick={() => onSelectMap('world')}
          onMouseEnter={() => onHoverMap?.('world')}
          className="game-clay-card group relative overflow-hidden rounded-3xl p-6 flex flex-col items-center justify-between gap-5 transition-all duration-300 hover:-translate-y-2 hover:rotate-1 hover:scale-[1.02] cursor-pointer"
        >
          <div className="relative w-full h-44 rounded-2xl bg-gradient-to-b from-[#7DD3FC] via-[#E0F2FE] to-[#BAE6FD] border-2 border-[#D4B078] flex items-center justify-center overflow-hidden shadow-inner">
            <svg
              viewBox="0 0 220 120"
              className="w-52 h-32 drop-shadow-[0_4px_8px_rgba(43,29,22,0.28)] group-hover:scale-105 transition-transform duration-300"
              aria-hidden="true"
            >
              <circle cx="110" cy="40" r="24" fill="#FDE047" opacity="0.65" />
              {/* Eiffel Tower */}
              <polygon points="110,14 90,98 102,98 110,66 118,98 130,98" fill="#0369A1" />
              <rect x="97" y="64" width="26" height="5" rx="2" fill="#F59E0B" />
              <rect x="102" y="44" width="16" height="4" rx="2" fill="#FBBF24" />
              {/* Big Ben */}
              <rect x="46" y="40" width="20" height="58" rx="2" fill="#D9A359" />
              <polygon points="46,40 56,20 66,40" fill="#334155" />
              <circle cx="56" cy="54" r="6" fill="#FFFBEB" />
              {/* Statue of Liberty */}
              <rect x="156" y="46" width="16" height="52" rx="3" fill="#14B8A6" />
              <circle cx="164" cy="38" r="7" fill="#2DD4BF" />
              <rect x="171" y="24" width="4" height="22" rx="2" fill="#2DD4BF" />
              <circle cx="173" cy="21" r="4.5" fill="#F59E0B" />
              {/* Meadow horizon */}
              <rect x="10" y="96" width="200" height="14" rx="6" fill="#22C55E" />
            </svg>
            <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-sky-500 border-2 border-[#FFF8EB] text-white text-[11px] font-black tracking-wider shadow">
              32 Ô
            </span>
            <Sparkles className="absolute bottom-3 left-3 w-5 h-5 text-amber-600" aria-hidden="true" />
          </div>

          <div className="relative flex items-center gap-2.5">
            <Globe2 className="w-6 h-6 text-sky-700" aria-hidden="true" />
            <span className="font-display text-2xl font-black text-[#2B1D16] group-hover:text-sky-800 transition">
              Bản đồ Thế Giới
            </span>
          </div>
        </button>
      </div>
    </div>
  );
};
