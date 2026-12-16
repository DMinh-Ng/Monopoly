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

          <div className="relative w-full h-40 sm:h-48 rounded-2xl border-2 border-[#D4B078] overflow-hidden shadow-inner bg-sky-200">
            <img
              src="/ui/map-vietnam.svg"
              alt="Minh họa 3D Bản đồ Việt Nam"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />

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

          <div className="relative w-full h-40 sm:h-48 rounded-2xl border-2 border-[#D4B078] overflow-hidden shadow-inner bg-sky-200">
            <img
              src="/ui/map-world.svg"
              alt="Minh họa 3D Bản đồ Thế Giới"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />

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
