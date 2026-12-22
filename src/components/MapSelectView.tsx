import React, { useState } from 'react';
import { ArrowLeft, Check, ChevronRight } from 'lucide-react';
import { MapId } from '../types/game';

interface MapSelectViewProps {
  initialMapId?: MapId;
  onSelectMap: (mapId: MapId) => void;
  onHoverMap?: (mapId: MapId) => void;
  onBack: () => void;
}

const MAP_CARDS: { id: MapId; name: string; image: string }[] = [
  {
    id: 'vn',
    name: 'Việt Nam',
    image: '/assets/map-vn.jpg',
  },
  {
    id: 'world',
    name: 'Thế Giới',
    image: '/assets/map-world.jpg',
  },
];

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
    <>
      {/* Top-Left Fixed Back Button */}
      <button
        type="button"
        onClick={onBack}
        className="fixed top-4 left-4 sm:top-6 sm:left-6 z-30 game-wood-pill inline-flex items-center gap-2 min-h-[44px] px-4 py-2 rounded-2xl text-[#FFF8EB] hover:text-amber-300 active:translate-y-0.5 transition cursor-pointer text-sm font-extrabold"
      >
        <ArrowLeft className="w-4 h-4 stroke-[2.6]" aria-hidden="true" />
        <span>Quay lại</span>
      </button>

      <div className="relative z-10 w-full max-w-[820px] px-4 pt-12 sm:pt-4 pb-4 flex flex-col items-center select-none">
        {/* Centered 3D Carved-Gold Title Matching Home "CỜ TỶ PHÚ" Logo */}
        <header className="mb-5 sm:mb-7 flex flex-col items-center animate-modal-pop">
          <h2 className="sr-only">Chọn Bản Đồ</h2>
          <svg
            viewBox="0 0 600 96"
            className="w-[290px] sm:w-[440px] h-auto overflow-visible"
            style={{
              filter:
                'drop-shadow(0 6px 0 rgba(78, 34, 8, 0.92)) drop-shadow(0 14px 22px rgba(24, 12, 4, 0.45))',
            }}
            aria-hidden="true"
          >
            <defs>
              <linearGradient id="map-title-gold" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFDF2" />
                <stop offset="32%" stopColor="#FFE885" />
                <stop offset="72%" stopColor="#F5B226" />
                <stop offset="100%" stopColor="#DA820C" />
              </linearGradient>
            </defs>

            <text
              x="300"
              y="72"
              textAnchor="middle"
              fill="#472006"
              stroke="#472006"
              strokeWidth="18"
              strokeLinejoin="round"
              paintOrder="stroke fill"
              fontFamily="'Nunito', 'Be Vietnam Pro', system-ui, sans-serif"
              fontSize="58"
              fontWeight="900"
              letterSpacing="1.5"
            >
              CHỌN BẢN ĐỒ
            </text>
            <text
              x="300"
              y="68"
              textAnchor="middle"
              fill="url(#map-title-gold)"
              stroke="#FFFBEB"
              strokeWidth="2.5"
              strokeLinejoin="round"
              paintOrder="stroke fill"
              fontFamily="'Nunito', 'Be Vietnam Pro', system-ui, sans-serif"
              fontSize="58"
              fontWeight="900"
              letterSpacing="1.5"
            >
              CHỌN BẢN ĐỒ
            </text>
          </svg>
        </header>

        {/* Two Clean Tactile 3D Floating-Island Cards (Zero Extra Badges / Zero Clutter) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 sm:gap-7 w-full">
          {MAP_CARDS.map((card) => {
            const isSelected = selectedMap === card.id;
            return (
              <button
                key={card.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleChoose(card.id)}
                onDoubleClick={() => onSelectMap(card.id)}
                onMouseEnter={() => onHoverMap?.(card.id)}
                className={`group relative rounded-[26px] p-[6px] transition-all duration-200 cursor-pointer text-center ${
                  isSelected
                    ? 'bg-gradient-to-b from-[#FEF08A] via-[#F59E0B] to-[#B45309] -translate-y-1.5 scale-[1.02] shadow-[0_0_0_3px_rgba(253,224,71,0.55),0_18px_36px_rgba(32,16,4,0.48),0_6px_0_#78350F]'
                    : 'bg-gradient-to-b from-[#FFFDF7] via-[#E8D7B8] to-[#C2A476] hover:-translate-y-1 shadow-[0_14px_30px_rgba(20,12,6,0.4),0_5px_0_#6B4E2B]'
                }`}
              >
                {/* Single Crisp Checkmark Badge at Top-Right on Selected Card */}
                {isSelected && (
                  <span
                    className="absolute -top-2.5 -right-2.5 z-20 w-10 h-10 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#D97706] border-[3px] border-[#FFFDF7] text-[#3B1D06] flex items-center justify-center shadow-[0_6px_14px_rgba(69,26,3,0.45)] animate-modal-pop"
                    aria-label={`Đang chọn ${card.name}`}
                  >
                    <Check className="w-5 h-5 stroke-[3.5]" aria-hidden="true" />
                  </span>
                )}

                {/* Inner Tactile Cream Card Body */}
                <div className="rounded-[20px] overflow-hidden bg-gradient-to-b from-[#FFFDF7] to-[#F3E6CE] border-2 border-[#5C3D1E]/35">
                  {/* Full-Bleed 3D Floating Island Preview */}
                  <div className="relative w-full aspect-[16/10] overflow-hidden bg-sky-300">
                    <img
                      src={card.image}
                      alt={card.name}
                      className="w-full h-full object-cover object-center scale-[1.06] group-hover:scale-[1.11] transition-transform duration-300"
                    />
                  </div>

                  {/* Clean Map Title Footer */}
                  <div className="py-3.5 sm:py-4 px-4 flex items-center justify-center border-t-2 border-[#DFC79E]">
                    <span className="font-display text-2xl sm:text-[26px] font-black tracking-tight text-[#2B1D16]">
                      {card.name}
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Single Prominent 3D Tactile "Tiếp tục >" CTA */}
        <div className="mt-7 sm:mt-8 flex justify-center w-full">
          <div className="p-[5px] rounded-[22px] bg-gradient-to-b from-[#F5FFF9] to-[#B7E4C7] shadow-[0_12px_26px_rgba(12,48,26,0.38),0_4px_0_#14532D] w-full sm:w-auto">
            <button
              type="button"
              onClick={() => onSelectMap(selectedMap)}
              className="group relative w-full sm:min-w-[260px] min-h-[60px] px-8 py-3.5 rounded-[17px] border-t-2 border-t-[#D1FAE5]/90 border-b-[6px] border-b-[#14532D] bg-gradient-to-b from-[#4ADE80] via-[#22C55E] to-[#15803D] text-white font-display font-black text-xl tracking-tight inline-flex items-center justify-center gap-2 shadow-[inset_0_2px_0_rgba(255,255,255,0.65)] transition-all duration-100 hover:brightness-105 hover:-translate-y-0.5 active:translate-y-1 active:border-b-[2px] cursor-pointer overflow-hidden"
            >
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-1.5 h-3.5 rounded-full bg-gradient-to-b from-white/50 to-white/0"
              />
              <span className="relative z-10 drop-shadow-[0_2px_0_rgba(16,66,32,0.85)]">
                Tiếp tục
              </span>
              <ChevronRight
                className="relative z-10 w-6 h-6 stroke-[3] transition-transform group-hover:translate-x-1 drop-shadow-[0_2px_0_rgba(16,66,32,0.85)]"
                aria-hidden="true"
              />
            </button>
          </div>
        </div>
      </div>
    </>
  );
};
