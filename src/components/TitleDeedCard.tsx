import React from 'react';
import {
  Crown,
  Home,
  Palmtree,
  Plane,
  ShieldCheck,
  Trophy,
  X,
} from 'lucide-react';
import { COLOR_GROUP_META } from '../data/maps';
import {
  BEACH_RENTS,
  calculateBuyoutCost,
  formatMoney,
  getLevelBuildCost,
  GO_BONUS,
  JAIL_FINE,
  LANDMARK_LEVEL,
} from '../engine/rules';
import { Player, PropertyState, TileDefinition } from '../types/game';

interface TitleDeedCardProps {
  tile: TileDefinition;
  property?: PropertyState;
  owner?: Player | null;
  isWorldCupHost?: boolean;
  rentMultiplier?: number;
  compact?: boolean;
  onClose?: () => void;
}

export const TitleDeedCard: React.FC<TitleDeedCardProps> = ({
  tile,
  property,
  owner,
  isWorldCupHost = false,
  rentMultiplier = 1,
  compact = false,
  onClose,
}) => {
  const groupMeta = tile.group ? COLOR_GROUP_META[tile.group] : null;
  const headerBg = groupMeta
    ? groupMeta.hex
    : tile.type === 'beach'
      ? '#0284C7'
      : tile.type === 'worldcup'
        ? '#D97706'
        : tile.type === 'travel'
          ? '#0EA5E9'
          : '#5C3D2E';

  const isLandmark = (property?.houses ?? 0) >= LANDMARK_LEVEL;

  return (
    <div
      className={`game-clay-card rounded-3xl overflow-hidden ${
        compact ? 'w-full text-xs' : 'w-full max-w-[332px] text-sm'
      }`}
    >
      {/* Colorful Glossy Toy-Block Header */}
      <div
        className="px-4 py-3 flex items-center justify-between gap-2 border-b-[3px] border-[#2B1D16]/20 shadow-[inset_0_2px_0_rgba(255,255,255,0.35)]"
        style={{ backgroundColor: headerBg }}
      >
        <div className="min-w-0">
          <div className="font-display font-black text-white truncate text-base leading-tight flex items-center gap-1.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]">
            {tile.name}
            {rentMultiplier > 1 && (
              <span className="font-num inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-amber-300 text-[#3B1D06] text-[10px] font-black shadow">
                {isWorldCupHost && (
                  <Trophy className="w-2.5 h-2.5" aria-hidden="true" />
                )}
                ×{rentMultiplier}
              </span>
            )}
          </div>
          {tile.price !== undefined && (
            <div className="font-num text-xs font-black text-amber-100 mt-0.5 drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]">
              {formatMoney(tile.price)}
            </div>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thẻ thông tin"
            className="w-9 h-9 rounded-xl bg-black/25 hover:bg-black/40 text-white flex items-center justify-center transition cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Warm Cream Numeric Body (High Contrast #2B1D16 on #FFF9EE) */}
      <div className="p-3.5 space-y-2">
        {owner && (
          <div className="flex items-center justify-between gap-2 text-xs pb-2 border-b border-[#E2CCA8]">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-[#2B1D16] truncate">
              <span
                className="w-3 h-3 rounded-full inline-block border border-[#2B1D16]/25 shrink-0"
                style={{ backgroundColor: owner.color }}
              />
              <span className="truncate">{owner.name}</span>
            </span>
            {isLandmark || tile.type === 'beach' ? (
              <span className="inline-flex items-center gap-1 text-amber-700 font-extrabold text-[11px] shrink-0">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" /> Cấm mua lại
              </span>
            ) : (
              <span className="font-num text-sky-700 font-extrabold text-[11px] shrink-0">
                Mua lại: {formatMoney(calculateBuyoutCost(tile, property?.houses ?? 0))}
              </span>
            )}
          </div>
        )}

        {tile.type === 'property' && tile.rents && (
          <div className="space-y-1 text-xs">
            <div className="flex justify-between px-1 text-[#5C4332]">
              <span>Đất trống</span>
              <span className="font-num font-black text-[#2B1D16]">
                {formatMoney(tile.rents[0])}
              </span>
            </div>
            <div className="flex justify-between px-1 text-[#5C4332]">
              <span>Đủ cụm (mọi cấp)</span>
              <span className="font-num font-black text-amber-700">×2</span>
            </div>
            {[1, 2, 3].map((lvl) => (
              <div
                key={lvl}
                className={`flex justify-between px-2 py-1 rounded-xl ${
                  property?.houses === lvl
                    ? 'bg-emerald-100 text-emerald-900 font-extrabold border border-emerald-300'
                    : 'text-[#4A3425]'
                }`}
              >
                <span className="inline-flex items-center gap-1.5 font-semibold">
                  <Home className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                  {lvl} Nhà
                </span>
                <span className="font-num font-black">
                  {formatMoney(tile.rents![lvl])}
                </span>
              </div>
            ))}
            <div
              className={`flex justify-between px-2 py-1 rounded-xl ${
                isLandmark
                  ? 'bg-amber-200/85 text-[#451A03] font-black border border-amber-400'
                  : 'bg-amber-50 text-amber-900 font-bold'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <Crown className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                Kỳ Quan
              </span>
              <span className="font-num font-black">
                {formatMoney(tile.rents[4])}
              </span>
            </div>

            <div className="font-num pt-2 border-t border-[#E2CCA8] grid grid-cols-2 gap-x-2 gap-y-0.5 text-[11px] font-bold text-[#6F5643]">
              <span>Cấp 1: {formatMoney(getLevelBuildCost(tile, 1))}</span>
              <span>Cấp 2: {formatMoney(getLevelBuildCost(tile, 2))}</span>
              <span>Cấp 3: {formatMoney(getLevelBuildCost(tile, 3))}</span>
              <span>Kỳ Quan: {formatMoney(getLevelBuildCost(tile, 4))}</span>
            </div>
          </div>
        )}

        {tile.type === 'beach' && (
          <div className="space-y-2 text-xs">
            <div className="flex items-center gap-1.5 text-sky-800 font-extrabold">
              <Palmtree className="w-4 h-4 text-sky-600" aria-hidden="true" />
              Bãi Biển · Đủ 4 ô thắng ngay
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[#3B2618]">
              {[
                ['1 Ô', formatMoney(BEACH_RENTS[1])],
                ['2 Ô', formatMoney(BEACH_RENTS[2])],
                ['3 Ô', formatMoney(BEACH_RENTS[3])],
                ['4 Ô', formatMoney(BEACH_RENTS[4])],
              ].map(([k, v]) => (
                <div
                  key={k}
                  className="flex justify-between px-2.5 py-1.5 rounded-xl bg-[#F3E6D0] border border-[#E2CCA8]"
                >
                  <span className="font-bold">{k}</span>
                  <strong className="font-num font-black text-amber-800">
                    {v}
                  </strong>
                </div>
              ))}
            </div>
          </div>
        )}

        {tile.type === 'go' && (
          <div className="text-center font-num font-black text-emerald-700 text-base py-1">
            +{formatMoney(GO_BONUS)}
          </div>
        )}
        {tile.type === 'worldcup' && (
          <div className="flex items-center justify-center gap-1.5 font-extrabold text-amber-800 text-xs py-1">
            <Trophy className="w-4 h-4 text-amber-600" aria-hidden="true" /> Chọn 1 ô ×2 tiền thuê
          </div>
        )}
        {tile.type === 'travel' && (
          <div className="flex items-center justify-center gap-1.5 font-extrabold text-sky-800 text-xs py-1">
            <Plane className="w-4 h-4 text-sky-600" aria-hidden="true" /> Lượt sau bay tới ô bất kỳ
          </div>
        )}
        {tile.type === 'tax' && (
          <div className="text-center font-num font-black text-rose-600 text-base py-1">
            -{formatMoney(tile.taxAmount ?? 800)}
          </div>
        )}
        {(tile.type === 'chance' || tile.type === 'community') && (
          <div className="text-center font-extrabold text-amber-800 text-xs py-1">
            {tile.type === 'chance' ? 'Rút thẻ Cơ Hội' : 'Rút thẻ Khí Vận'}
          </div>
        )}
        {tile.type === 'jail' && (
          <div className="font-num text-center font-extrabold text-[#5C4332] text-xs py-1">
            Hoang Đảo · Tung đôi / {formatMoney(JAIL_FINE)}
          </div>
        )}
      </div>
    </div>
  );
};
