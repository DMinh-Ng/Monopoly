import React, { useEffect, useState } from 'react';
import {
  Coins,
  Dices,
  MapPin,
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
  getSellAssetOptions,
  GO_BONUS,
  JAIL_FINE,
  LANDMARK_LEVEL,
} from '../engine/rules';
import { Player, PropertyState, TileDefinition } from '../types/game';
import {
  BuildingTierSVG,
  CityMedallionSVG,
  TileIsometricPreviewSVG,
} from './BuildingIconsSVG';

const TIER_LABELS: Record<number, string> = {
  0: 'Đất',
  1: 'Nhà Cấp 1',
  2: 'Nhà Cấp 2',
  3: 'Nhà Cấp 3',
  4: 'Kỳ Quan',
};

const TIER_SHORT_LABELS: Record<number, string> = {
  0: 'Đất',
  1: 'Cấp 1',
  2: 'Cấp 2',
  3: 'Cấp 3',
  4: 'Kỳ Quan',
};

interface TitleDeedCardProps {
  tile: TileDefinition;
  property?: PropertyState;
  owner?: Player | null;
  isWorldCupHost?: boolean;
  rentMultiplier?: number;
  /** Number of steps clockwise from the current human player to this tile */
  distanceSteps?: number | null;
  compact?: boolean;
  canSell?: boolean;
  onSellAsset?: (
    tileIndex: number,
    levelsToSell: number,
    sellLand: boolean,
  ) => void;
  onClose?: () => void;
}

export const TitleDeedCard: React.FC<TitleDeedCardProps> = ({
  tile,
  property,
  owner,
  isWorldCupHost = false,
  rentMultiplier = 1,
  distanceSteps = null,
  compact = false,
  canSell = false,
  onSellAsset,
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
          : tile.type === 'tax'
            ? '#DC2626'
            : '#C2591A';

  const houses = property?.houses ?? 0;
  const [previewTier, setPreviewTier] = useState<number>(houses);
  const [showSellPanel, setShowSellPanel] = useState(false);

  useEffect(() => {
    setPreviewTier(houses);
    setShowSellPanel(false);
  }, [tile.id, houses]);

  const sellOptions = canSell ? getSellAssetOptions(tile, houses) : [];

  const isLandmark = houses >= LANDMARK_LEVEL;
  const shownTier = Math.max(0, Math.min(LANDMARK_LEVEL, previewTier));
  const baseRent =
    tile.type === 'property' && tile.rents
      ? tile.rents[shownTier]
      : tile.type === 'beach'
        ? BEACH_RENTS[1]
        : 0;
  const effectiveRent = baseRent * Math.max(1, rentMultiplier);
  const buyoutCost =
    tile.type === 'property' ? calculateBuyoutCost(tile, houses) : 0;

  const propertyRows =
    tile.type === 'property'
      ? ([
          { level: 0 as const, label: 'Đất', cost: tile.price ?? 0 },
          { level: 1 as const, label: 'Nhà Cấp 1', cost: getLevelBuildCost(tile, 1) },
          { level: 2 as const, label: 'Nhà Cấp 2', cost: getLevelBuildCost(tile, 2) },
          { level: 3 as const, label: 'Nhà Cấp 3', cost: getLevelBuildCost(tile, 3) },
          { level: 4 as const, label: 'Kỳ Quan', cost: getLevelBuildCost(tile, 4) },
        ])
      : [];

  return (
    <div
      className={`modal360-frame relative rounded-[20px] p-[6px] sm:p-[7px] select-none ${
        compact ? 'w-full text-xs' : 'w-full max-w-[476px] text-sm'
      }`}
    >
      {/* Overlapping Top-Left Embossed City Medallion */}
      <div className="pointer-events-none absolute -top-2.5 -left-2.5 z-20 drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]">
        <CityMedallionSVG
          tileType={tile.type}
          accentColor={headerBg}
          className="w-12 h-12 sm:w-14 sm:h-14"
        />
      </div>

      {/* Colored Wood-Framed Header Bar */}
      <div
        className="relative rounded-t-[13px] pl-12 sm:pl-14 pr-2 py-2 sm:py-2.5 flex items-center justify-between gap-2 border-2 border-[#3A220F] shadow-[inset_0_2px_0_rgba(255,255,255,0.35),inset_0_-3px_6px_rgba(0,0,0,0.28)]"
        style={{
          background: `linear-gradient(180deg, ${headerBg} 0%, ${headerBg}DD 68%, #2B180B 145%)`,
        }}
      >
        <div className="flex-1 min-w-0 text-center flex items-center justify-center gap-1.5">
          <h3 className="font-display font-black text-white text-base sm:text-xl leading-tight truncate drop-shadow-[0_2px_2px_rgba(35,16,5,0.8)]">
            {tile.name}
          </h3>
          {rentMultiplier > 1 && (
            <span className="font-num inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-amber-300 text-[#3B1D06] text-[11px] font-black shadow border border-amber-700/40 shrink-0">
              {isWorldCupHost && (
                <Trophy className="w-3 h-3" aria-hidden="true" />
              )}
              ×{rentMultiplier}
            </span>
          )}
        </div>

        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thẻ thông tin"
            className="modal360-close-btn w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5 stroke-[3]" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Cream Parchment Paper Body (2-Column 360mobi Layout) */}
      <div className="modal360-paper rounded-b-[13px] mt-[3px] p-2.5 sm:p-3.5 text-[#2B1D16]">
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 sm:gap-3 items-stretch">
          {/* LEFT COLUMN: Isometric Tile Preview + Distance Badge + Tier Tag + Owner Pill */}
          <div className="sm:col-span-5 relative rounded-xl overflow-hidden border-2 border-[#7A5D3B] bg-[#DCE5EE] min-h-[168px] sm:min-h-[244px] shadow-inner flex flex-col justify-between">
            <TileIsometricPreviewSVG
              tileType={tile.type}
              houses={shownTier}
              accentColor={headerBg}
              buildingColor={owner?.color ?? headerBg}
              className="absolute inset-0 w-full h-full"
            />

            {/* Top Badges: Distance ("Cách X ô") & Current Shown Building Tier */}
            <div className="relative z-10 p-1.5 flex items-center justify-between gap-1">
              {distanceSteps !== null && (
                <span className="whitespace-nowrap inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#4A321F]/92 border border-[#D4B078]/70 text-[#FFF8EB] text-[10px] font-extrabold shadow-md">
                  <Dices className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
                  <span className="font-num">
                    {distanceSteps === 0 ? 'Tại đây' : `Cách ${distanceSteps} ô`}
                  </span>
                </span>
              )}

              {tile.type === 'property' && (
                <span className="whitespace-nowrap px-2 py-0.5 rounded-lg bg-[#2B1D16]/85 border border-amber-300/60 text-amber-200 text-[10px] font-black shadow-md ml-auto">
                  {TIER_SHORT_LABELS[shownTier]}
                </span>
              )}
            </div>

            {/* Bottom Owner / Status Carved Plaque */}
            <div className="relative z-10 p-2 mt-auto">
              <div className="w-full px-2.5 py-1.5 rounded-xl bg-gradient-to-b from-[#A06D3E] to-[#6E4521] border-2 border-[#3A210D] shadow-[0_3px_6px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,232,190,0.45)] flex items-center justify-center gap-1.5 text-[#FFF8EB]">
                {owner ? (
                  <>
                    <span
                      className="w-3 h-3 rounded-full border border-white/90 shrink-0 shadow"
                      style={{ backgroundColor: owner.color }}
                    />
                    <span className="font-display font-black text-xs truncate drop-shadow-[0_1px_1px_rgba(0,0,0,0.7)]">
                      {owner.name}
                    </span>
                  </>
                ) : (
                  <>
                    <MapPin className="w-3.5 h-3.5 text-rose-300 shrink-0" aria-hidden="true" />
                    <span className="font-display font-black text-[11px] truncate drop-shadow-[0_1px_1px_rgba(0,0,0,0.7)]">
                      {tile.type === 'property' || tile.type === 'beach'
                        ? 'Đất trống'
                        : tile.shortName}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: Visual Building-Tier Table & Tolls */}
          <div className="sm:col-span-7 flex flex-col justify-between gap-2">
            {tile.type === 'property' && tile.rents && (
              <>
                <div className="rounded-xl overflow-hidden border border-[#CFC3AD] bg-[#FBF8F0]">
                  <div className="grid grid-cols-12 px-2.5 py-1 bg-[#DED7C8] text-[11px] font-extrabold text-[#4A3828]">
                    <span className="col-span-7">Tòa nhà</span>
                    <span className="col-span-5 text-right">Giá</span>
                  </div>
                  <div className="divide-y divide-dotted divide-[#D3C7B2]">
                    {propertyRows.map((row) => {
                      const isBuiltLevel = Boolean(owner) && houses === row.level;
                      const isPreviewed = shownTier === row.level;
                      return (
                        <button
                          key={row.level}
                          type="button"
                          onClick={() => setPreviewTier(row.level)}
                          className={`w-full grid grid-cols-12 items-center text-xs text-left transition cursor-pointer ${
                            isPreviewed
                              ? 'bg-amber-100/95 font-black text-[#451A03]'
                              : 'text-[#3B2A1A] hover:bg-amber-50/70'
                          }`}
                        >
                          <span className="col-span-7 px-2 py-1 font-bold flex items-center gap-1.5 min-w-0">
                            <BuildingTierSVG
                              tier={row.level}
                              accentColor={owner?.color ?? headerBg}
                              className="w-6 h-5 shrink-0"
                            />
                            <span className="truncate">{row.label}</span>
                            {isBuiltLevel && (
                              <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                            )}
                          </span>
                          <span className="col-span-5 font-num font-black text-right px-2.5 py-1.5 bg-[#FEF3C7]/65 text-[#9A3412]">
                            {formatMoney(row.cost)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Buyout Price ("Phí mua lại") */}
                <div className="rounded-xl overflow-hidden border border-[#CFC3AD] bg-[#FBF8F0] text-center">
                  <div className="px-2 py-0.5 bg-[#DED7C8] text-[11px] font-extrabold text-[#4A3828]">
                    Phí mua lại
                  </div>
                  <div className="py-1.5 px-2">
                    {isLandmark ? (
                      <span className="inline-flex items-center gap-1 text-xs font-black text-amber-800">
                        <ShieldCheck className="w-3.5 h-3.5 text-amber-600" aria-hidden="true" />
                        Cấm mua lại
                      </span>
                    ) : (
                      <span className="font-num text-sm sm:text-base font-black text-[#B91C1C]">
                        {formatMoney(buyoutCost)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Current / Previewed Toll ("Phí hiện tại") */}
                <div className="rounded-xl overflow-hidden border-2 border-[#BFA988] bg-gradient-to-b from-[#EDE2CE] to-[#DFCFAF] text-center shadow-inner">
                  <div className="px-2 py-0.5 bg-[#D4C3A3] text-[11px] font-black text-[#3B2614] flex items-center justify-center gap-1.5">
                    <span>
                      {shownTier === houses
                        ? 'Phí hiện tại'
                        : `Phí (${TIER_LABELS[shownTier]})`}
                    </span>
                    {rentMultiplier > 1 && (
                      <span className="font-num px-1.5 py-[1px] rounded bg-amber-400 text-[#3B1D06] text-[10px]">
                        ×{rentMultiplier}
                      </span>
                    )}
                  </div>
                  <div className="py-1.5 px-2">
                    <span className="font-num text-base sm:text-lg font-black text-[#4A1D0B]">
                      {formatMoney(effectiveRent)}
                    </span>
                  </div>
                </div>
              </>
            )}

            {tile.type === 'beach' && (
              <>
                <div className="rounded-xl overflow-hidden border border-[#CFC3AD] bg-[#FBF8F0]">
                  <div className="grid grid-cols-12 px-2.5 py-1 bg-[#DED7C8] text-[11px] font-extrabold text-[#4A3828]">
                    <span className="col-span-7 flex items-center gap-1">
                      <Palmtree className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
                      Bãi Biển
                    </span>
                    <span className="col-span-5 text-right">Phí</span>
                  </div>
                  <div className="divide-y divide-dotted divide-[#D3C7B2]">
                    {[1, 2, 3, 4].map((cnt) => (
                      <div
                        key={cnt}
                        className="grid grid-cols-12 items-center text-xs text-[#3B2A1A]"
                      >
                        <span className="col-span-7 px-2.5 py-1.5 font-bold">
                          ▸ {cnt} Ô
                        </span>
                        <span className="col-span-5 font-num font-black text-right px-2.5 py-1.5 bg-[#FEF3C7]/65 text-[#9A3412]">
                          {formatMoney(BEACH_RENTS[cnt])}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl overflow-hidden border-2 border-[#BFA988] bg-gradient-to-b from-[#EDE2CE] to-[#DFCFAF] text-center">
                  <div className="px-2 py-0.5 bg-[#D4C3A3] text-[11px] font-black text-[#3B2614]">
                    Giá mua
                  </div>
                  <div className="py-1.5 px-2 font-num text-base sm:text-lg font-black text-[#4A1D0B]">
                    {formatMoney(tile.price ?? 0)}
                  </div>
                </div>
              </>
            )}

            {tile.type !== 'property' && tile.type !== 'beach' && (
              <div className="flex-1 rounded-xl border border-[#CFC3AD] bg-[#FBF8F0] p-4 flex flex-col items-center justify-center text-center gap-2">
                {tile.type === 'go' && (
                  <div className="font-num font-black text-emerald-700 text-2xl">
                    +{formatMoney(GO_BONUS)}
                  </div>
                )}
                {tile.type === 'worldcup' && (
                  <>
                    <Trophy className="w-8 h-8 text-amber-500" aria-hidden="true" />
                    <div className="font-display font-black text-amber-900 text-sm">
                      ×2 Thuê
                    </div>
                  </>
                )}
                {tile.type === 'travel' && (
                  <>
                    <Plane className="w-8 h-8 text-sky-600" aria-hidden="true" />
                    <div className="font-display font-black text-sky-900 text-sm">
                      Bay tự do
                    </div>
                  </>
                )}
                {tile.type === 'tax' && (
                  <div className="font-num font-black text-rose-600 text-2xl">
                    -{formatMoney(tile.taxAmount ?? 800)}
                  </div>
                )}
                {(tile.type === 'chance' || tile.type === 'community') && (
                  <div className="font-display font-black text-amber-900 text-base">
                    {tile.type === 'chance' ? 'Cơ Hội' : 'Khí Vận'}
                  </div>
                )}
                {tile.type === 'jail' && (
                  <div className="font-num font-black text-[#4A321F] text-base">
                    {formatMoney(JAIL_FINE)}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Flexible Asset Selling Bar when inspecting own property during your turn */}
        {canSell && owner && onSellAsset && sellOptions.length > 0 && (
          <div className="mt-2.5 pt-2.5 border-t-2 border-dashed border-[#CBB795]">
            {!showSellPanel ? (
              <button
                type="button"
                onClick={() => setShowSellPanel(true)}
                className="w-full min-h-[40px] px-3.5 py-2 rounded-xl bg-rose-100 hover:bg-rose-200 border-2 border-rose-300 text-rose-900 font-display font-black text-xs sm:text-sm inline-flex items-center justify-center gap-1.5 transition cursor-pointer"
              >
                <Coins className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {houses > 0
                    ? 'Bán nhà / Bán đất (hoàn 100%)'
                    : 'Bán đứt đất (hoàn 100%)'}
                </span>
              </button>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-black text-[#4A321F]">
                  <span>Chọn mức bán (hoàn 100%):</span>
                  <button
                    type="button"
                    onClick={() => setShowSellPanel(false)}
                    className="text-[#7A5D3B] hover:text-[#2B1D16] underline cursor-pointer"
                  >
                    Hủy
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {sellOptions.map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() =>
                        onSellAsset(tile.id, opt.levelsToSell, opt.sellLand)
                      }
                      className={`font-num inline-flex items-center gap-1 min-h-[36px] px-2.5 py-1 rounded-xl text-xs font-black transition cursor-pointer ${
                        opt.sellLand
                          ? 'game-btn-crimson'
                          : 'bg-amber-100 hover:bg-amber-200 border-2 border-amber-400 text-[#451A03]'
                      }`}
                    >
                      <span>{opt.label}</span>
                      <span>+{formatMoney(opt.refund)}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
