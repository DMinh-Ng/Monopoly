import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Building2,
  Check,
  Coins,
  Crown,
  HelpCircle,
  Home,
  Lock,
  Plane,
  ShieldCheck,
  Skull,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { COLOR_GROUP_META, COLOR_GROUP_ORDER } from '../data/maps';
import {
  BEACH_RENTS,
  calculateBuyoutCost,
  calculateMaxLiquidatableCash,
  canInitialPurchase,
  canSellProperty,
  formatMoney,
  getBuildCostBetween,
  getInitialPurchaseCost,
  getLevelBuildCost,
  getMaxInitialHouses,
  getOwnedTiles,
  getSellAssetOptions,
  getSellPropertyRefund,
  getUpgradeOptions,
  isFullBuildUnlocked,
  LANDMARK_LEVEL,
  ownsFullGroup,
} from '../engine/rules';
import {
  ActiveCardModal,
  DebtContext,
  Player,
  PropertyState,
  TileDefinition,
} from '../types/game';
import {
  BeachIslandSVG,
  BuildingTierSVG,
  CashNoteSVG,
  CityMedallionSVG,
} from './BuildingIconsSVG';

/* Shared 360mobi Carved-Wood + Parchment Modal Shell for Buy / Upgrade / Buyout */
const PropertyActionModalShell: React.FC<{
  tile: TileDefinition;
  subtitleBadge?: React.ReactNode;
  onClose: () => void;
  children: React.ReactNode;
}> = ({ tile, subtitleBadge, onClose, children }) => {
  const groupMeta = tile.group ? COLOR_GROUP_META[tile.group] : null;
  const headerBg = groupMeta
    ? groupMeta.hex
    : tile.type === 'beach'
      ? '#0284C7'
      : '#C2591A';

  return (
    <div className="fixed inset-0 z-50 bg-[#2B1D16]/58 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-4">
      <div className="modal360-frame relative w-full max-w-[448px] rounded-[20px] p-[6px] sm:p-[7px] animate-modal-pop select-none">
        {/* Top-Left Embossed City Medallion */}
        <div className="pointer-events-none absolute -top-2.5 -left-2.5 z-20 drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)]">
          <CityMedallionSVG
            tileType={tile.type}
            accentColor={headerBg}
            className="w-12 h-12 sm:w-14 sm:h-14"
          />
        </div>

        {/* Colored Carved-Wood Header */}
        <div
          className="relative rounded-t-[13px] pl-12 sm:pl-14 pr-2 py-2 sm:py-2.5 flex items-center justify-between gap-2 border-2 border-[#3A220F] shadow-[inset_0_2px_0_rgba(255,255,255,0.35),inset_0_-3px_6px_rgba(0,0,0,0.28)]"
          style={{
            background: `linear-gradient(180deg, ${headerBg} 0%, ${headerBg}DD 68%, #2B180B 145%)`,
          }}
        >
          <div className="flex-1 min-w-0 flex items-center justify-center gap-2">
            <h3 className="font-display font-black text-white text-lg sm:text-xl leading-tight truncate drop-shadow-[0_2px_2px_rgba(35,16,5,0.85)]">
              {tile.name}
            </h3>
            {subtitleBadge}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng và bỏ qua"
            className="modal360-close-btn w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center cursor-pointer shrink-0"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5 stroke-[3]" aria-hidden="true" />
          </button>
        </div>

        {/* Cream Parchment Paper Body */}
        <div className="modal360-paper rounded-b-[13px] mt-[3px] p-3 sm:p-4 text-[#2B1D16] space-y-2.5 sm:space-y-3">
          {children}
        </div>
      </div>
    </div>
  );
};

/* Reusable 360mobi Isometric Tier Card (Đất / Nhà Cấp 1..3 / Kỳ Quan) */
const BuildTierCard: React.FC<{
  tier: 0 | 1 | 2 | 3 | 4;
  label: string;
  priceLabel: string;
  accentColor: string;
  checked?: boolean;
  mandatory?: boolean;
  alreadyOwned?: boolean;
  lockedLabel?: string | null;
  disabled?: boolean;
  onClick?: () => void;
}> = ({
  tier,
  label,
  priceLabel,
  accentColor,
  checked = false,
  mandatory = false,
  alreadyOwned = false,
  lockedLabel = null,
  disabled = false,
  onClick,
}) => {
  const isHighlighted = checked || mandatory;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`modal360-tier-card relative rounded-xl overflow-hidden flex flex-col text-center cursor-pointer disabled:cursor-not-allowed ${
        disabled && !alreadyOwned && !mandatory ? 'opacity-55' : ''
      } ${isHighlighted ? 'modal360-tier-card-active' : ''}`}
    >
      {/* Caramel/Amber Top Title Strip */}
      <div
        className="w-full py-1 px-0.5 text-[10px] sm:text-[11px] font-display font-black text-white leading-tight truncate drop-shadow-[0_1px_1px_rgba(59,29,6,0.75)]"
        style={{
          background:
            tier === 4
              ? 'linear-gradient(180deg, #F59E0B 0%, #B45309 100%)'
              : 'linear-gradient(180deg, #D99B52 0%, #B8742A 100%)',
        }}
      >
        {label}
      </div>

      {/* Sky-Blue Miniature Isometric Illustration Window */}
      <div className="relative flex-1 min-h-[66px] sm:min-h-[76px] bg-gradient-to-b from-[#DCEEFF] via-[#EAF4FF] to-[#D4E6F8] flex items-center justify-center px-1 py-1.5">
        <BuildingTierSVG
          tier={tier}
          accentColor={accentColor}
          className="w-12 h-11 sm:w-14 sm:h-12 drop-shadow-[0_2px_2px_rgba(15,23,42,0.22)]"
        />

        {/* Mandatory "Cần" Badge (Đất on first purchase) */}
        {mandatory && (
          <span className="absolute inset-x-1.5 bottom-1 py-[1px] rounded-md bg-[#4B443E]/92 border border-[#D4B078]/70 text-[#FFF8EB] text-[9px] sm:text-[10px] font-black shadow">
            Cần
          </span>
        )}

        {/* Already Built Badge (on Upgrade / Buyout) */}
        {alreadyOwned && !mandatory && (
          <span className="absolute inset-x-1 bottom-1 py-[1px] rounded-md bg-emerald-700/92 border border-emerald-200/70 text-white text-[9px] font-black shadow">
            Đã xây
          </span>
        )}

        {/* Lap-Lock Badge ("Vòng 2") */}
        {lockedLabel && !alreadyOwned && (
          <span className="absolute inset-x-1 bottom-1 py-[1px] rounded-md bg-[#3B2A1A]/90 border border-amber-300/60 text-amber-200 text-[9px] font-black inline-flex items-center justify-center gap-0.5 shadow">
            <Lock className="w-2.5 h-2.5 shrink-0" aria-hidden="true" />
            {lockedLabel}
          </span>
        )}

        {/* Classic Red 360mobi Checkmark Badge */}
        {checked && !mandatory && !alreadyOwned && (
          <span className="absolute bottom-1 left-1 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-gradient-to-b from-rose-500 to-red-700 border-[1.5px] border-white text-white flex items-center justify-center shadow-md">
            <Check className="w-3.5 h-3.5 stroke-[3.5]" aria-hidden="true" />
          </span>
        )}
      </div>

      {/* Cream-Gold Bottom Price Strip */}
      <div className="w-full py-1 px-1 bg-gradient-to-b from-[#FCE8B2] to-[#F4D484] border-t border-[#D4A754] font-num text-[11px] sm:text-xs font-black text-[#8A2C0F] leading-none">
        {priceLabel}
      </div>
    </button>
  );
};

/* 1. 360MOBI BUY PROPERTY MODAL ("XÂY NHÀ") */
interface BuyModalProps {
  tile: TileDefinition;
  player: Player;
  onBuy: (housesToBuild: number) => void;
  onSkip: () => void;
}

export const BuyPropertyModal: React.FC<BuyModalProps> = ({
  tile,
  player,
  onBuy,
  onSkip,
}) => {
  const isProp = tile.type === 'property';
  const [selectedHouses, setSelectedHouses] = useState(0);
  const maxAllowed = getMaxInitialHouses(player.passStartCount);
  const accentColor = tile.group
    ? COLOR_GROUP_META[tile.group].hex
    : '#0284C7';

  const totalCost = getInitialPurchaseCost(tile, selectedHouses);
  const canAfford = canInitialPurchase(
    tile,
    selectedHouses,
    player.cash,
    player.passStartCount,
  );
  const remainingCash = player.cash - totalCost;
  const resultingRent =
    isProp && tile.rents
      ? tile.rents[selectedHouses]
      : tile.type === 'beach'
        ? BEACH_RENTS[1]
        : 0;

  const handleToggleTier = (tier: number) => {
    if (tier === 0) {
      setSelectedHouses(0);
      return;
    }
    if (selectedHouses === tier) {
      setSelectedHouses(tier - 1);
    } else {
      setSelectedHouses(tier);
    }
  };

  return (
    <PropertyActionModalShell tile={tile} onClose={onSkip}>
      {isProp ? (
        <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
          {([0, 1, 2, 3] as const).map((tier) => {
            const tierIndividualCost =
              tier === 0 ? (tile.price ?? 0) : getLevelBuildCost(tile, tier);
            const cumulativeCost = getInitialPurchaseCost(tile, tier);
            const lockedByLap = tier > maxAllowed;
            const affordable = player.cash >= cumulativeCost;
            const disabled = tier > 0 && (lockedByLap || !affordable);

            return (
              <BuildTierCard
                key={tier}
                tier={tier}
                label={tier === 0 ? 'Đất' : `Nhà Cấp ${tier}`}
                priceLabel={formatMoney(tierIndividualCost)}
                accentColor={accentColor}
                mandatory={tier === 0}
                checked={tier > 0 && selectedHouses >= tier}
                lockedLabel={lockedByLap ? 'Vòng 2' : null}
                disabled={disabled}
                onClick={() => handleToggleTier(tier)}
              />
            );
          })}
        </div>
      ) : (
        /* Visual-First Isometric Beach Island Card (Zero Extra Text) */
        <div className="flex justify-center">
          <div className="modal360-tier-card modal360-tier-card-active w-[156px] rounded-xl overflow-hidden flex flex-col text-center">
            <div
              className="w-full py-1 px-2 text-xs font-display font-black text-white leading-tight drop-shadow-[0_1px_1px_rgba(7,89,133,0.75)]"
              style={{
                background: 'linear-gradient(180deg, #38BDF8 0%, #0284C7 100%)',
              }}
            >
              Bãi Biển
            </div>
            <div className="relative h-[86px] bg-gradient-to-b from-[#DCEEFF] via-[#EAF4FF] to-[#BAE6FD] flex items-center justify-center">
              <BeachIslandSVG className="w-24 h-20 drop-shadow-sm" />
              <span className="absolute inset-x-4 bottom-1 py-[1px] rounded-md bg-[#4B443E]/92 border border-[#D4B078]/70 text-[#FFF8EB] text-[10px] font-black shadow">
                Cần
              </span>
            </div>
            <div className="w-full py-1 px-2 bg-gradient-to-b from-[#FCE8B2] to-[#F4D484] border-t border-[#D4A754] font-num text-xs font-black text-[#8A2C0F]">
              {formatMoney(tile.price ?? 0)}
            </div>
          </div>
        </div>
      )}

      {/* 360mobi Summary Strips ("Phí xây" & "Tiền còn lại") */}
      <div className="space-y-1.5">
        <div className="rounded-full bg-[#E8E2D4] border border-[#D3C8B2] px-4 py-1.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold text-[#3B2614]">
          <span>{isProp ? 'Phí xây' : 'Giá mua'}</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#7A634A]" aria-hidden="true" />
          <span className="font-num font-black text-[#2B180B]">
            {formatMoney(totalCost)}
          </span>
        </div>

        <div className="rounded-full bg-[#FBE8B6] border border-[#E2BF71] px-4 py-1.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold text-[#4A2E10]">
          <span>Tiền còn lại</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#9A7130]" aria-hidden="true" />
          <span
            className={`font-num font-black ${
              remainingCash < 0 ? 'text-rose-700' : 'text-emerald-800'
            }`}
          >
            {formatMoney(remainingCash)}
          </span>
        </div>
      </div>

      {/* Hero Golden-Orange 360mobi "Mua" CTA Button */}
      <div className="pt-0.5 flex flex-col items-center gap-2">
        <button
          type="button"
          disabled={!canAfford}
          onClick={() => onBuy(selectedHouses)}
          className="modal360-buy-btn w-full max-w-[280px] min-h-[52px] px-5 py-2.5 rounded-2xl flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <span className="font-display font-black text-sm sm:text-base text-white drop-shadow-[0_1.5px_1px_rgba(59,25,4,0.95)]">
            Mua
          </span>
          <CashNoteSVG className="w-8 h-6 shrink-0 drop-shadow-sm" />
          <span className="font-num font-black text-xl sm:text-2xl text-[#3B1904] tracking-tight drop-shadow-[0_1px_0_rgba(255,250,220,0.7)]">
            {formatMoney(totalCost)}
          </span>
        </button>

        {/* Bottom Resulting Rent Preview ("Phí ➔ ...") */}
        <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold text-[#4A321F]">
          <span>Phí</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#8C7055]" aria-hidden="true" />
          <span className="font-num font-black text-[#2B180B]">
            {formatMoney(resultingRent)}
          </span>
        </div>
      </div>
    </PropertyActionModalShell>
  );
};

/* 2. 360MOBI UPGRADE MODAL (Lap-gated: unlocks Level 3 & Kỳ Quan when passStartCount >= 1) */
interface UpgradeModalProps {
  tile: TileDefinition;
  property: PropertyState;
  player: Player;
  onUpgrade: (targetHouses: number) => void;
  onSkip: () => void;
}

export const UpgradePropertyModal: React.FC<UpgradeModalProps> = ({
  tile,
  property,
  player,
  onUpgrade,
  onSkip,
}) => {
  const unlocked = isFullBuildUnlocked(player.passStartCount);
  const options = getUpgradeOptions(
    tile,
    property.houses,
    player.cash,
    player.passStartCount,
  );
  const accentColor = tile.group
    ? COLOR_GROUP_META[tile.group].hex
    : '#22C55E';

  const defaultTarget = options[0]?.targetHouses ?? null;
  const [selectedTarget, setSelectedTarget] = useState<number | null>(
    defaultTarget,
  );

  const validOption =
    options.find((o) => o.targetHouses === selectedTarget) ?? null;
  const upgradeCost = validOption
    ? validOption.cost
    : selectedTarget
      ? getBuildCostBetween(tile, property.houses, selectedTarget)
      : 0;
  const remainingCash = player.cash - upgradeCost;
  const resultingRent =
    tile.rents && selectedTarget !== null
      ? tile.rents[Math.min(selectedTarget, LANDMARK_LEVEL)]
      : tile.rents?.[Math.min(property.houses, LANDMARK_LEVEL)] ?? 0;

  return (
    <PropertyActionModalShell
      tile={tile}
      subtitleBadge={
        <span className="px-2 py-0.5 rounded-full bg-amber-300 text-[#3B1D06] text-[10px] font-black uppercase shadow shrink-0">
          Nâng cấp
        </span>
      }
      onClose={onSkip}
    >
      {/* 4 Isometric Upgrade Tier Cards (Nhà Cấp 1, Nhà Cấp 2, Nhà Cấp 3, Kỳ Quan) */}
      <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
        {([1, 2, 3, 4] as const).map((lvl) => {
          const alreadyOwned = property.houses >= lvl;
          const lockedByLap = lvl >= 3 && !unlocked;
          const lockedNeedThreeHouses =
            lvl === 4 && unlocked && property.houses < 3;
          const matchingOpt = options.find((o) => o.targetHouses === lvl);
          const isChecked =
            !alreadyOwned &&
            selectedTarget !== null &&
            lvl <= selectedTarget;
          const disabled =
            alreadyOwned ||
            lockedByLap ||
            lockedNeedThreeHouses ||
            !matchingOpt;

          const lockedLabel = lockedByLap
            ? 'Vòng 2'
            : lockedNeedThreeHouses
              ? 'Cần đủ 3 nhà'
              : null;

          return (
            <BuildTierCard
              key={lvl}
              tier={lvl}
              label={lvl === 4 ? 'Kỳ Quan' : `Nhà Cấp ${lvl}`}
              priceLabel={formatMoney(getLevelBuildCost(tile, lvl))}
              accentColor={accentColor}
              alreadyOwned={alreadyOwned}
              checked={isChecked}
              lockedLabel={lockedLabel}
              disabled={disabled}
              onClick={() => {
                if (matchingOpt) {
                  setSelectedTarget(lvl);
                }
              }}
            />
          );
        })}
      </div>

      {/* Summary Strips */}
      <div className="space-y-1.5">
        <div className="rounded-full bg-[#E8E2D4] border border-[#D3C8B2] px-4 py-1.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold text-[#3B2614]">
          <span>Phí xây</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#7A634A]" aria-hidden="true" />
          <span className="font-num font-black text-[#2B180B]">
            {validOption ? formatMoney(upgradeCost) : '—'}
          </span>
        </div>

        <div className="rounded-full bg-[#FBE8B6] border border-[#E2BF71] px-4 py-1.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold text-[#4A2E10]">
          <span>Tiền còn lại</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#9A7130]" aria-hidden="true" />
          <span
            className={`font-num font-black ${
              remainingCash < 0 ? 'text-rose-700' : 'text-emerald-800'
            }`}
          >
            {formatMoney(remainingCash)}
          </span>
        </div>
      </div>

      {/* Golden-Orange CTA Button */}
      <div className="pt-0.5 flex flex-col items-center gap-2">
        {validOption ? (
          <button
            type="button"
            onClick={() => onUpgrade(validOption.targetHouses)}
            className="modal360-buy-btn w-full max-w-[280px] min-h-[52px] px-5 py-2.5 rounded-2xl flex items-center justify-center gap-2.5 cursor-pointer"
          >
            <span className="font-display font-black text-sm sm:text-base text-white drop-shadow-[0_1.5px_1px_rgba(59,25,4,0.95)]">
              {validOption.isLandmark ? 'Xây Kỳ Quan' : 'Nâng cấp'}
            </span>
            <CashNoteSVG className="w-8 h-6 shrink-0 drop-shadow-sm" />
            <span className="font-num font-black text-xl sm:text-2xl text-[#3B1904] tracking-tight drop-shadow-[0_1px_0_rgba(255,250,220,0.7)]">
              {formatMoney(validOption.cost)}
            </span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onSkip}
            className="game-btn-cream w-full max-w-[240px] min-h-[46px] px-5 py-2 rounded-2xl font-display font-black text-sm cursor-pointer"
          >
            Đóng
          </button>
        )}

        <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold text-[#4A321F]">
          <span>Phí mới</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#8C7055]" aria-hidden="true" />
          <span className="font-num font-black text-[#2B180B]">
            {formatMoney(resultingRent)}
          </span>
        </div>
      </div>
    </PropertyActionModalShell>
  );
};

/* 3. 360MOBI BUYOUT MODAL (1.5x) */
interface BuyoutModalProps {
  tile: TileDefinition;
  property: PropertyState;
  owner: Player;
  buyer: Player;
  onBuyout: () => void;
  onSkip: () => void;
}

export const BuyoutModal: React.FC<BuyoutModalProps> = ({
  tile,
  property,
  owner,
  buyer,
  onBuyout,
  onSkip,
}) => {
  const buyoutCost = calculateBuyoutCost(tile, property.houses);
  const canAfford = buyer.cash >= buyoutCost;
  const remainingCash = buyer.cash - buyoutCost;
  const accentColor = tile.group
    ? COLOR_GROUP_META[tile.group].hex
    : '#F59E0B';
  const currentRent =
    tile.rents?.[Math.min(property.houses, LANDMARK_LEVEL)] ?? 0;

  return (
    <PropertyActionModalShell
      tile={tile}
      subtitleBadge={
        <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black uppercase shadow shrink-0">
          Mua lại ×1.5
        </span>
      }
      onClose={onSkip}
    >
      {/* Current Owner Banner */}
      <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-[#EFE7D6] border border-[#D4C3A3] text-xs">
        <span className="font-bold text-[#5C4332]">Chủ hiện tại</span>
        <span className="inline-flex items-center gap-1.5 font-display font-black text-[#2B1D16]">
          <span
            className="w-3 h-3 rounded-full border border-black/25"
            style={{ backgroundColor: owner.color }}
          />
          {owner.name}
        </span>
      </div>

      {/* Current Built Tiers Preview */}
      <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
        {([0, 1, 2, 3] as const).map((tier) => {
          const built = property.houses >= tier;
          const cost =
            tier === 0 ? (tile.price ?? 0) : getLevelBuildCost(tile, tier);
          return (
            <BuildTierCard
              key={tier}
              tier={tier}
              label={tier === 0 ? 'Đất' : `Nhà Cấp ${tier}`}
              priceLabel={formatMoney(cost)}
              accentColor={accentColor}
              alreadyOwned={built}
              disabled
            />
          );
        })}
      </div>

      {/* Summary Strips */}
      <div className="space-y-1.5">
        <div className="rounded-full bg-[#E8E2D4] border border-[#D3C8B2] px-4 py-1.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold text-[#3B2614]">
          <span>Phí mua lại</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#7A634A]" aria-hidden="true" />
          <span className="font-num font-black text-[#B91C1C]">
            {formatMoney(buyoutCost)}
          </span>
        </div>

        <div className="rounded-full bg-[#FBE8B6] border border-[#E2BF71] px-4 py-1.5 flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold text-[#4A2E10]">
          <span>Tiền còn lại</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#9A7130]" aria-hidden="true" />
          <span
            className={`font-num font-black ${
              remainingCash < 0 ? 'text-rose-700' : 'text-emerald-800'
            }`}
          >
            {formatMoney(remainingCash)}
          </span>
        </div>
      </div>

      {/* Golden-Orange "Mua lại" Button */}
      <div className="pt-0.5 flex flex-col items-center gap-2">
        <button
          type="button"
          disabled={!canAfford}
          onClick={onBuyout}
          className="modal360-buy-btn w-full max-w-[280px] min-h-[52px] px-5 py-2.5 rounded-2xl flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <span className="font-display font-black text-sm sm:text-base text-white drop-shadow-[0_1.5px_1px_rgba(59,25,4,0.95)]">
            Mua lại
          </span>
          <CashNoteSVG className="w-8 h-6 shrink-0 drop-shadow-sm" />
          <span className="font-num font-black text-xl sm:text-2xl text-[#3B1904] tracking-tight drop-shadow-[0_1px_0_rgba(255,250,220,0.7)]">
            {formatMoney(buyoutCost)}
          </span>
        </button>

        <div className="flex items-center justify-center gap-2 text-xs sm:text-sm font-extrabold text-[#4A321F]">
          <span>Phí hiện tại</span>
          <ArrowRight className="w-3.5 h-3.5 text-[#8C7055]" aria-hidden="true" />
          <span className="font-num font-black text-[#2B180B]">
            {formatMoney(currentRent)}
          </span>
        </div>
      </div>
    </PropertyActionModalShell>
  );
};

/* 4. CHANCE / COMMUNITY CARD MODAL */
interface CardModalProps {
  activeCard: ActiveCardModal;
  player: Player;
  isHuman: boolean;
  onConfirm: () => void;
}

export const CardModal: React.FC<CardModalProps> = ({
  activeCard,
  player,
  isHuman,
  onConfirm,
}) => {
  const isChance = activeCard.card.deck === 'chance';
  return (
    <div className="fixed inset-0 z-50 bg-[#2B1D16]/55 backdrop-blur-[3px] flex items-center justify-center p-4">
      <div
        className={`w-full max-w-[320px] game-clay-card rounded-3xl p-5 text-center animate-modal-pop border-[3px] ${
          isChance ? 'border-amber-500' : 'border-sky-500'
        }`}
      >
        <div className="flex justify-center mb-3">
          <div
            className={`w-14 h-14 rounded-2xl flex items-center justify-center shadow-md border-2 ${
              isChance
                ? 'bg-gradient-to-b from-amber-300 to-amber-500 border-amber-100 text-[#3B1D06]'
                : 'bg-gradient-to-b from-sky-400 to-sky-600 border-sky-200 text-white'
            }`}
          >
            {isChance ? (
              <HelpCircle className="w-7 h-7" aria-hidden="true" />
            ) : (
              <Sparkles className="w-7 h-7" aria-hidden="true" />
            )}
          </div>
        </div>

        <div
          className={`text-xs font-black uppercase tracking-wider ${
            isChance ? 'text-amber-700' : 'text-sky-700'
          }`}
        >
          {isChance ? 'Cơ Hội' : 'Khí Vận'} · {player.name}
        </div>
        <h3 className="mt-1 font-display text-xl font-black text-[#2B1D16]">
          {activeCard.card.title}
        </h3>
        <p className="mt-1.5 text-xs font-semibold text-[#5C4332]">
          {activeCard.card.description}
        </p>

        <button
          type="button"
          onClick={onConfirm}
          className={`mt-4 w-full min-h-[46px] py-2.5 rounded-2xl font-display font-black text-sm transition cursor-pointer ${
            isChance ? 'game-btn-gold' : 'game-btn-sky'
          }`}
        >
          {isHuman ? 'Xác nhận' : '...'}
        </button>
      </div>
    </div>
  );
};

/* 5. PROPERTY MANAGER & DEBT RESOLUTION MODAL (Flexible Sell Levels OR Full Land — 100% Refund) */
interface PropertyManagerModalProps {
  player: Player;
  tiles: TileDefinition[];
  properties: Record<number, PropertyState>;
  debt: DebtContext | null;
  onSellAsset: (
    tileIndex: number,
    levelsToSell: number,
    sellLand: boolean,
  ) => void;
  onResolveDebt?: () => void;
  onDeclareBankrupt?: () => void;
  onClose: () => void;
}

export const PropertyManagerModal: React.FC<PropertyManagerModalProps> = ({
  player,
  tiles,
  properties,
  debt,
  onSellAsset,
  onResolveDebt,
  onDeclareBankrupt,
  onClose,
}) => {
  const [expandedTileId, setExpandedTileId] = useState<number | null>(null);
  const isDebtMode = Boolean(debt && debt.playerId === player.id);
  const owned = getOwnedTiles(player.id, tiles, properties);
  const canRecover = calculateMaxLiquidatableCash(player, tiles, properties) >= 0;

  const grouped = useMemo(() => {
    return [...owned].sort((a, b) => {
      const rank = (t: TileDefinition) =>
        t.type === 'property' && t.group
          ? COLOR_GROUP_ORDER.indexOf(t.group)
          : 10;
      return rank(a) - rank(b) || a.id - b.id;
    });
  }, [owned]);

  return (
    <div className="fixed inset-0 z-50 bg-[#2B1D16]/60 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-xl max-h-[88dvh] game-clay-card rounded-3xl flex flex-col overflow-hidden animate-modal-pop">
        <div className="game-modal-header px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {isDebtMode ? (
              <AlertTriangle className="w-5 h-5 text-rose-300 shrink-0" aria-hidden="true" />
            ) : (
              <Building2 className="w-5 h-5 text-amber-300 shrink-0" aria-hidden="true" />
            )}
            <h3 className="font-display text-sm sm:text-base font-black truncate">
              {isDebtMode
                ? `Trả nợ · ${formatMoney(player.cash)}`
                : 'Tài Sản Của Bạn'}
            </h3>
            {!isDebtMode && (
              <span className="font-num px-2.5 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-300/50 text-xs font-black text-emerald-200 shrink-0">
                {formatMoney(player.cash)}
              </span>
            )}
          </div>
          {!isDebtMode && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng quản lý tài sản"
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {isDebtMode && (
          <div className="mx-4 sm:mx-5 mt-3 p-3 rounded-2xl bg-[#F3E6D0] border-2 border-[#D4B078] flex items-center justify-between gap-2 text-xs">
            <span
              className={`font-num ${
                player.cash >= 0
                  ? 'text-emerald-800 font-black'
                  : 'text-rose-700 font-black'
              }`}
            >
              {player.cash >= 0
                ? 'Đủ tiền trả nợ!'
                : canRecover
                  ? `Cần thêm ${formatMoney(-player.cash)}`
                  : 'Không đủ tài sản'}
            </span>
            {player.cash >= 0 ? (
              <button
                type="button"
                onClick={onResolveDebt}
                className="game-btn-emerald min-h-[42px] px-4 py-1.5 rounded-xl font-display font-black cursor-pointer"
              >
                Xong
              </button>
            ) : !canRecover ? (
              <button
                type="button"
                onClick={onDeclareBankrupt}
                className="game-btn-crimson min-h-[42px] px-4 py-1.5 rounded-xl font-display font-black cursor-pointer inline-flex items-center gap-1"
              >
                <Skull className="w-3.5 h-3.5" aria-hidden="true" /> Phá sản
              </button>
            ) : null}
          </div>
        )}

        <div className="p-3.5 sm:p-4 overflow-y-auto thin-scroll space-y-2 flex-1">
          {grouped.length === 0 ? (
            <div className="text-center py-8 text-[#8C7055] text-xs font-bold">
              Chưa có tài sản
            </div>
          ) : (
            grouped.map((tile) => {
              const st = properties[tile.id];
              const groupMeta = tile.group
                ? COLOR_GROUP_META[tile.group]
                : null;
              const isMono =
                tile.type === 'property' &&
                tile.group &&
                ownsFullGroup(player.id, tile.group, tiles, properties);
              const isLandmark = (st?.houses ?? 0) >= LANDMARK_LEVEL;
              const sellOk = canSellProperty(player.id, tile.id, tiles, properties);
              const houses = st?.houses ?? 0;
              const refundAll = getSellPropertyRefund(tile, houses);
              const sellOptions = getSellAssetOptions(tile, houses);
              const isExpanded = expandedTileId === tile.id;

              return (
                <div
                  key={tile.id}
                  className="rounded-2xl bg-[#FFFDF7] border-2 border-[#E2CCA8] px-3 py-2.5 flex flex-col gap-2 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className="w-3.5 h-9 rounded-lg shrink-0 border border-black/15"
                        style={{
                          backgroundColor: groupMeta ? groupMeta.hex : '#0284C7',
                        }}
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 text-xs font-black text-[#2B1D16]">
                          <span className="truncate">{tile.name}</span>
                          {isMono && (
                            <span className="font-num px-1.5 rounded bg-amber-200 text-amber-900 text-[9px] font-black shrink-0">
                              ×2
                            </span>
                          )}
                          {isLandmark && (
                            <Crown className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                          )}
                        </div>
                        <div className="font-num text-[11px] font-bold text-[#6F5643]">
                          {formatMoney(tile.price ?? 0)}
                          {houses > 0
                            ? ` · ${isLandmark ? 'Kỳ Quan' : `${houses} Nhà`}`
                            : ' · Đất trống'}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      {sellOk && !isExpanded && (
                        <button
                          type="button"
                          onClick={() => setExpandedTileId(tile.id)}
                          className="font-num inline-flex items-center gap-1 min-h-[40px] px-3 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 border-2 border-rose-300 text-rose-800 text-xs font-black transition cursor-pointer"
                        >
                          <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                          {houses > 0
                            ? `Bán (+${formatMoney(sellOptions[0]?.refund ?? refundAll)}~${formatMoney(refundAll)})`
                            : `Bán (+${formatMoney(refundAll)})`}
                        </button>
                      )}

                      {sellOk && isExpanded && (
                        <button
                          type="button"
                          onClick={() => setExpandedTileId(null)}
                          aria-label="Đóng tùy chọn bán"
                          className="game-btn-cream w-9 h-9 rounded-xl flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  {sellOk && isExpanded && (
                    <div className="pt-1.5 border-t border-dashed border-[#D8C5A5] flex flex-wrap gap-1.5">
                      {sellOptions.map((opt) => (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => {
                            onSellAsset(tile.id, opt.levelsToSell, opt.sellLand);
                            if (opt.sellLand) setExpandedTileId(null);
                          }}
                          className={`font-num inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-black transition cursor-pointer ${
                            opt.sellLand
                              ? 'game-btn-crimson'
                              : 'bg-amber-100 hover:bg-amber-200 border-2 border-amber-400 text-[#451A03]'
                          }`}
                        >
                          {opt.sellLand && (
                            <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                          )}
                          <span>{opt.label}</span>
                          <span className="opacity-95">
                            +{formatMoney(opt.refund)}
                          </span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

/* 6. ULTRA-CONCISE QUICK RULES MODAL */
export const QuickRulesModal: React.FC<{ onClose: () => void }> = ({
  onClose,
}) => {
  const rules = [
    {
      icon: <Home className="w-4 h-4 text-emerald-600" aria-hidden="true" />,
      label: 'Xây theo vòng',
      text: 'Vòng 1 tối đa 2 nhà · Vòng 2+ mở Nhà 3, cần đủ 3 nhà để lên Kỳ Quan.',
    },
    {
      icon: <ShieldCheck className="w-4 h-4 text-rose-600" aria-hidden="true" />,
      label: 'Mua lại 1.5×',
      text: 'Mua lại ô 0–3 nhà rồi nâng cấp khóa đất ngay trong lượt.',
    },
    {
      icon: <Plane className="w-4 h-4 text-sky-600" aria-hidden="true" />,
      label: 'Nhân phí ×2',
      text: 'Đủ cụm màu ×2 · Triển Lãm ×2 · Thẻ Đội Giá ×2.',
    },
    {
      icon: <Trophy className="w-4 h-4 text-amber-600" aria-hidden="true" />,
      label: 'Thắng ngay',
      text: '3 Cụm màu · Trọn 1 Cạnh · 4 Bãi Biển · Phá sản đối thủ.',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-[#2B1D16]/60 backdrop-blur-[3px] flex items-center justify-center p-4">
      <div className="w-full max-w-md game-clay-card rounded-3xl overflow-hidden animate-modal-pop">
        <div className="game-modal-header px-5 py-3.5 flex items-center justify-between">
          <h3 className="font-display text-sm font-black flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-amber-300" aria-hidden="true" />
            Luật Chơi Nhanh
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng luật chơi"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
        <div className="p-4 space-y-2">
          {rules.map((r) => (
            <div
              key={r.label}
              className="rounded-2xl bg-[#FFFDF7] border-2 border-[#E2CCA8] px-3.5 py-2.5 flex items-start gap-2.5"
            >
              <div className="mt-0.5 shrink-0">{r.icon}</div>
              <div className="text-xs leading-relaxed">
                <strong className="text-[#2B1D16]">{r.label}:</strong>{' '}
                <span className="text-[#5C4332] font-medium">{r.text}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
