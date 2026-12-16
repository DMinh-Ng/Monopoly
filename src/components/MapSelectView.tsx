import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Globe2,
  Landmark,
  Palmtree,
  Sparkles,
} from 'lucide-react';
import { MapId } from '../types/game';

interface MapSelectViewProps {
  initialMapId?: MapId;
  onSelectMap: (mapId: MapId) => void;
  onHoverMap?: (mapId: MapId) => void;
  onBack: () => void;
}

export const MapSelectView: React.FC<MapSelectViewProps> = ({
  initialMapId = 'vn',
  onSelectMap,
  onHoverMap,
  onBack,
}) => {
  const [selectedMap, setSelectedMap] = useState<MapId>(initialMapId);

  const handleChoose = (id: MapId) => {
    setSelectedMap(id);
    onHoverMap?.(id);
  };

  return (
    <div className="relative z-10 w-full max-w-3xl px-4 py-4">
      {/* Top Header Bar */}
      <div className="flex items-center justify-between gap-3 mb-5 sm:mb-7">
        <button
          type="button"
          onClick={onBack}
          className="game-wood-pill inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-2xl text-[#FFF8EB] hover:text-amber-300 transition cursor-pointer text-sm font-extrabold"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Quay lại
        </button>

        <div className="game-wood-pill px-4 py-2 rounded-full">
          <h2 className="font-display text-sm sm:text-base font-black text-[#FEF08A] tracking-wide">
            Chọn Bản Đồ
          </h2>
        </div>

        <div className="w-[88px] hidden sm:block" aria-hidden="true" />
      </div>

      {/* Two Premium Miniature Postcard Cards with Interactive Selected State */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-7">
        {/* Postcard 3D: Bản đồ Việt Nam */}
        <button
          type="button"
          aria-pressed={selectedMap === 'vn'}
          onClick={() => handleChoose('vn')}
          onDoubleClick={() => onSelectMap('vn')}
          onMouseEnter={() => onHoverMap?.('vn')}
          className={`${
            selectedMap === 'vn'
              ? 'game-clay-card-selected -translate-y-1.5 scale-[1.015]'
              : 'game-clay-card hover:-translate-y-1.5 hover:-rotate-[0.6deg]'
          } group relative overflow-hidden rounded-3xl p-4 sm:p-5 flex flex-col items-center justify-between gap-4 transition-all duration-300 cursor-pointer text-left`}
        >
          {/* Selected Check Medallion */}
          {selectedMap === 'vn' && (
            <span
              className="absolute top-3 left-3 z-20 w-8 h-8 rounded-full bg-amber-400 border-2 border-[#FFF8EB] text-[#3B1D06] flex items-center justify-center shadow-lg animate-modal-pop"
              aria-label="Đang chọn Việt Nam"
            >
              <Check className="w-5 h-5 stroke-[3]" aria-hidden="true" />
            </span>
          )}

          <div className="relative w-full h-40 sm:h-48 rounded-2xl bg-gradient-to-b from-[#7DD3FC] via-[#FEF3C7] to-[#FDE68A] border-2 border-[#D4B078] flex items-center justify-center overflow-hidden shadow-inner">
            <svg
              viewBox="0 0 240 130"
              className="w-56 h-36 drop-shadow-[0_6px_10px_rgba(43,29,22,0.28)] group-hover:scale-105 transition-transform duration-300"
              aria-hidden="true"
            >
              {/* Soft clouds & warm sun */}
              <circle cx="122" cy="36" r="24" fill="#FBBF24" opacity="0.72" />
              <ellipse cx="44" cy="28" rx="18" ry="7" fill="#FFFFFF" opacity="0.82" />
              <ellipse cx="196" cy="24" rx="16" ry="6" fill="#FFFFFF" opacity="0.78" />
              {/* Distant hills */}
              <path d="M0 98 Q 52 72, 110 96 T 240 94 L 240 130 L 0 130 Z" fill="#86EFAC" />
              {/* Landmark 81 */}
              <rect x="160" y="22" width="13" height="76" rx="2.5" fill="#0284C7" />
              <rect x="151" y="42" width="11" height="56" rx="2" fill="#38BDF8" />
              <rect x="171" y="38" width="11" height="60" rx="2" fill="#7DD3FC" />
              <polygon points="166.5,8 163,22 170,22" fill="#F59E0B" />
              {/* Khuê Văn Các / Tháp Rùa */}
              <rect x="86" y="66" width="44" height="30" rx="3" fill="#F1DCB8" stroke="#78350F" strokeWidth="1.5" />
              <polygon points="80,66 108,46 136,66" fill="#DC2626" />
              <rect x="95" y="48" width="26" height="18" rx="2" fill="#B91C1C" />
              <circle cx="108" cy="57" r="4.5" fill="#FDE047" />
              <polygon points="90,48 108,33 126,48" fill="#991B1B" />
              {/* Golden Dragon Bridge */}
              <path d="M22 94 Q 50 66, 78 94" stroke="#F59E0B" strokeWidth="7" fill="none" strokeLinecap="round" />
              <circle cx="76" cy="86" r="4.5" fill="#FBBF24" />
              {/* Tropical Island */}
              <ellipse cx="206" cy="96" rx="20" ry="7" fill="#FDE68A" />
              <rect x="204" y="76" width="3.5" height="19" rx="1.5" fill="#92400E" />
              <ellipse cx="206" cy="76" rx="11" ry="4.5" fill="#16A34A" />
              {/* Sea waves */}
              <path
                d="M0 104 Q 42 94, 80 104 T 160 104 T 240 104 L 240 130 L 0 130 Z"
                fill="#0EA5E9"
              />
            </svg>

            <div className="absolute top-3 right-3 flex items-center gap-1.5">
              <span className="font-num px-2.5 py-0.5 rounded-full bg-amber-400 border-2 border-[#FFF8EB] text-[#3B1D06] text-[11px] font-black shadow">
                32 Ô
              </span>
              <span className="font-num px-2.5 py-0.5 rounded-full bg-emerald-500 border-2 border-[#FFF8EB] text-white text-[11px] font-black shadow">
                10M
              </span>
            </div>
            <Palmtree
              className="absolute bottom-3 left-3 w-5 h-5 text-emerald-800 drop-shadow"
              aria-hidden="true"
            />
          </div>

          <div className="w-full flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-amber-100 border-2 border-amber-300 flex items-center justify-center text-amber-700 shrink-0">
                <Landmark className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="font-display text-xl sm:text-2xl font-black text-[#2B1D16]">
                Việt Nam
              </span>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wide transition ${
                selectedMap === 'vn'
                  ? 'bg-amber-400 text-[#3B1D06]'
                  : 'bg-[#E8D6B7] text-[#5C4332]'
              }`}
            >
              {selectedMap === 'vn' ? 'Đã chọn' : 'Chọn'}
            </span>
          </div>
        </button>

        {/* Postcard 3D: Bản đồ Thế Giới */}
        <button
          type="button"
          aria-pressed={selectedMap === 'world'}
          onClick={() => handleChoose('world')}
          onDoubleClick={() => onSelectMap('world')}
          onMouseEnter={() => onHoverMap?.('world')}
          className={`${
            selectedMap === 'world'
              ? 'game-clay-card-selected -translate-y-1.5 scale-[1.015]'
              : 'game-clay-card hover:-translate-y-1.5 hover:rotate-[0.6deg]'
          } group relative overflow-hidden rounded-3xl p-4 sm:p-5 flex flex-col items-center justify-between gap-4 transition-all duration-300 cursor-pointer text-left`}
        >
          {/* Selected Check Medallion */}
          {selectedMap === 'world' && (
            <span
              className="absolute top-3 left-3 z-20 w-8 h-8 rounded-full bg-amber-400 border-2 border-[#FFF8EB] text-[#3B1D06] flex items-center justify-center shadow-lg animate-modal-pop"
              aria-label="Đang chọn Thế Giới"
            >
              <Check className="w-5 h-5 stroke-[3]" aria-hidden="true" />
            </span>
          )}

          <div className="relative w-full h-40 sm:h-48 rounded-2xl bg-gradient-to-b from-[#60A5FA] via-[#DBEAFE] to-[#BAE6FD] border-2 border-[#D4B078] flex items-center justify-center overflow-hidden shadow-inner">
            <svg
              viewBox="0 0 240 130"
              className="w-56 h-36 drop-shadow-[0_6px_10px_rgba(43,29,22,0.28)] group-hover:scale-105 transition-transform duration-300"
              aria-hidden="true"
            >
              <circle cx="120" cy="36" r="24" fill="#FDE047" opacity="0.72" />
              <ellipse cx="48" cy="24" rx="18" ry="6" fill="#FFFFFF" opacity="0.82" />
              <ellipse cx="192" cy="28" rx="16" ry="6" fill="#FFFFFF" opacity="0.78" />
              {/* Colosseum */}
              <rect x="16" y="72" width="38" height="28" rx="4" fill="#E6C296" stroke="#92400E" strokeWidth="1.5" />
              <rect x="22" y="80" width="6" height="10" rx="3" fill="#78350F" />
              <rect x="32" y="80" width="6" height="10" rx="3" fill="#78350F" />
              <rect x="42" y="80" width="6" height="10" rx="3" fill="#78350F" />
              {/* Big Ben */}
              <rect x="64" y="42" width="20" height="60" rx="2.5" fill="#D9A359" />
              <polygon points="64,42 74,20 84,42" fill="#334155" />
              <circle cx="74" cy="56" r="6" fill="#FFFBEB" />
              {/* Eiffel Tower */}
              <polygon points="122,12 100,102 113,102 122,68 131,102 144,102" fill="#0369A1" />
              <rect x="108" y="66" width="28" height="5" rx="2" fill="#F59E0B" />
              <rect x="114" y="44" width="16" height="4" rx="2" fill="#FBBF24" />
              {/* Statue of Liberty */}
              <rect x="168" y="48" width="17" height="54" rx="3" fill="#14B8A6" />
              <circle cx="176.5" cy="40" r="7.5" fill="#2DD4BF" />
              <rect x="184" y="25" width="4" height="22" rx="2" fill="#2DD4BF" />
              <circle cx="186" cy="22" r="4.5" fill="#F59E0B" />
              {/* Meadow horizon */}
              <path
                d="M0 100 Q 60 92, 120 100 T 240 100 L 240 130 L 0 130 Z"
                fill="#22C55E"
              />
            </svg>

            <div className="absolute top-3 right-3 flex items-center gap-1.5">
              <span className="font-num px-2.5 py-0.5 rounded-full bg-sky-500 border-2 border-[#FFF8EB] text-white text-[11px] font-black shadow">
                32 Ô
              </span>
              <span className="font-num px-2.5 py-0.5 rounded-full bg-emerald-500 border-2 border-[#FFF8EB] text-white text-[11px] font-black shadow">
                10M
              </span>
            </div>
            <Sparkles
              className="absolute bottom-3 left-3 w-5 h-5 text-amber-600 drop-shadow"
              aria-hidden="true"
            />
          </div>

          <div className="w-full flex items-center justify-between px-1">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-sky-100 border-2 border-sky-300 flex items-center justify-center text-sky-700 shrink-0">
                <Globe2 className="w-5 h-5" aria-hidden="true" />
              </div>
              <span className="font-display text-xl sm:text-2xl font-black text-[#2B1D16]">
                Thế Giới
              </span>
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-black uppercase tracking-wide transition ${
                selectedMap === 'world'
                  ? 'bg-amber-400 text-[#3B1D06]'
                  : 'bg-[#E8D6B7] text-[#5C4332]'
              }`}
            >
              {selectedMap === 'world' ? 'Đã chọn' : 'Chọn'}
            </span>
          </div>
        </button>
      </div>

      {/* Prominent Confirmation CTA */}
      <div className="mt-6 flex justify-center">
        <button
          type="button"
          onClick={() => onSelectMap(selectedMap)}
          className="game-btn-emerald group w-full sm:w-auto sm:min-w-[260px] min-h-[54px] px-8 py-3.5 rounded-2xl font-display font-black text-base tracking-wide inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>
            Tiếp tục · {selectedMap === 'vn' ? 'Việt Nam' : 'Thế Giới'}
          </span>
          <ChevronRight
            className="w-5 h-5 transition-transform group-hover:translate-x-1"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  );
};
