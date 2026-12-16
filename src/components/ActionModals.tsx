import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  BookOpen,
  Building2,
  Check,
  Coins,
  Crown,
  HelpCircle,
  Home,
  KeyRound,
  Lock,
  Plane,
  RotateCcw,
  ShieldCheck,
  Skull,
  Sparkles,
  Trophy,
  X,
} from 'lucide-react';
import { COLOR_GROUP_META, COLOR_GROUP_ORDER } from '../data/maps';
import {
  calculateBuyoutCost,
  calculateMaxLiquidatableCash,
  calculateNetWorth,
  canInitialPurchase,
  canSellProperty,
  canTradeTile,
  formatMoney,
  getInitialPurchaseCost,
  getMaxInitialHouses,
  getOwnedTiles,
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
  TradeOffer,
  VictoryReason,
} from '../types/game';
import { ChibiAvatarSVG } from './ChibiAvatarSVG';
import { TitleDeedCard } from './TitleDeedCard';

/* 1. COMPACT BUY MODAL (Warm Claymorphic Card + Tactile Game Buttons) */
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

  const totalCost = getInitialPurchaseCost(tile, selectedHouses);
  const canAfford = canInitialPurchase(
    tile,
    selectedHouses,
    player.cash,
    player.passStartCount,
  );

  return (
    <div className="fixed inset-0 z-50 bg-[#2B1D16]/55 backdrop-blur-[3px] flex items-center justify-center p-4">
      <div className="w-full max-w-[332px] flex flex-col items-center gap-3 animate-modal-pop">
        <TitleDeedCard tile={tile} />

        <div className="w-full game-clay-card rounded-3xl p-3.5 space-y-3">
          {isProp && (
            <div className="grid grid-cols-4 gap-1.5">
              {[0, 1, 2, 3].map((h) => {
                const cost = getInitialPurchaseCost(tile, h);
                const lockedByLap = h > maxAllowed;
                const ok = !lockedByLap && player.cash >= cost;
                const active = selectedHouses === h;
                return (
                  <button
                    key={h}
                    type="button"
                    disabled={!ok}
                    onClick={() => setSelectedHouses(h)}
                    className={`relative min-h-[48px] py-2 px-1 rounded-2xl border-2 text-center transition cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${
                      active
                        ? 'bg-emerald-500 border-emerald-700 text-white font-black shadow-md'
                        : 'bg-[#FFFDF7] border-[#E2CCA8] text-[#3B2618] hover:border-amber-500 font-bold'
                    }`}
                  >
                    <div className="text-[10px]">
                      {h === 0 ? 'Đất' : `${h} Nhà`}
                    </div>
                    <div
                      className={`font-num text-[11px] font-black ${
                        active ? 'text-amber-100' : 'text-amber-800'
                      }`}
                    >
                      {lockedByLap ? 'Vòng 2' : formatMoney(cost)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!canAfford}
              onClick={() => onBuy(selectedHouses)}
              className="game-btn-emerald font-num min-h-[46px] py-2.5 px-3 rounded-2xl font-black text-xs disabled:opacity-40 cursor-pointer"
            >
              Mua · {formatMoney(totalCost)}
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="game-btn-cream min-h-[46px] py-2.5 px-3 rounded-2xl font-display font-black text-xs cursor-pointer"
            >
              Bỏ qua
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* 2. COMPACT UPGRADE MODAL (Lap-gated: unlocks Level 3 & Kỳ Quan when passStartCount >= 1) */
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
  const houseOpts = options.filter((o) => !o.isLandmark);
  const landmarkOpt = options.find((o) => o.isLandmark);

  return (
    <div className="fixed inset-0 z-50 bg-[#2B1D16]/55 backdrop-blur-[3px] flex items-center justify-center p-4">
      <div className="w-full max-w-[332px] flex flex-col items-center gap-3 animate-modal-pop">
        <TitleDeedCard tile={tile} property={property} owner={player} />

        <div className="w-full game-clay-card rounded-3xl p-3.5 space-y-2.5">
          {houseOpts.length > 0 && (
            <div className="grid grid-cols-1 gap-2">
              {houseOpts.map((opt) => (
                <button
                  key={opt.targetHouses}
                  type="button"
                  onClick={() => onUpgrade(opt.targetHouses)}
                  className="game-btn-emerald w-full min-h-[46px] py-2 px-3.5 rounded-2xl font-display font-black text-xs flex items-center justify-between cursor-pointer"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <Home className="w-4 h-4" aria-hidden="true" />
                    Nhà Cấp {opt.targetHouses}
                  </span>
                  <span className="font-num text-amber-100 font-black">
                    {formatMoney(opt.cost)}
                  </span>
                </button>
              ))}
            </div>
          )}

          {landmarkOpt ? (
            <button
              type="button"
              onClick={() => onUpgrade(LANDMARK_LEVEL)}
              className="game-btn-gold font-num w-full min-h-[48px] py-2.5 px-4 rounded-2xl font-black text-sm flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Crown className="w-4 h-4" aria-hidden="true" />
              Kỳ Quan · {formatMoney(landmarkOpt.cost)}
            </button>
          ) : !unlocked ? (
            <div className="w-full py-2.5 px-3 rounded-2xl bg-[#EFE2CC] border border-[#D4B078] text-[#5C4332] text-xs font-bold flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                Cấp 3 &amp; Kỳ Quan
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-200 text-amber-900 text-[10px] font-black">
                Mở vòng 2
              </span>
            </div>
          ) : null}

          <button
            type="button"
            onClick={onSkip}
            className="game-btn-cream w-full min-h-[44px] py-2 rounded-2xl font-display font-black text-xs cursor-pointer"
          >
            Bỏ qua
          </button>
        </div>
      </div>
    </div>
  );
};

/* 3. COMPACT BUYOUT MODAL (1.5x) */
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

  return (
    <div className="fixed inset-0 z-50 bg-[#2B1D16]/55 backdrop-blur-[3px] flex items-center justify-center p-4">
      <div className="w-full max-w-[332px] flex flex-col items-center gap-3 animate-modal-pop">
        <TitleDeedCard tile={tile} property={property} owner={owner} />

        <div className="w-full game-clay-card rounded-3xl p-3.5">
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={!canAfford}
              onClick={onBuyout}
              className="game-btn-gold font-num min-h-[46px] py-2.5 px-3 rounded-2xl font-black text-xs disabled:opacity-40 cursor-pointer"
            >
              Mua lại · {formatMoney(buyoutCost)}
            </button>
            <button
              type="button"
              onClick={onSkip}
              className="game-btn-cream min-h-[46px] py-2.5 px-3 rounded-2xl font-display font-black text-xs cursor-pointer"
            >
              Bỏ qua
            </button>
          </div>
        </div>
      </div>
    </div>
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

/* 5. PROPERTY MANAGER & DEBT RESOLUTION MODAL (Direct Sell Outright — 50% Refund) */
interface PropertyManagerModalProps {
  player: Player;
  tiles: TileDefinition[];
  properties: Record<number, PropertyState>;
  debt: DebtContext | null;
  onSellProperty: (tileId: number) => void;
  onResolveDebt?: () => void;
  onDeclareBankrupt?: () => void;
  onClose: () => void;
}

export const PropertyManagerModal: React.FC<PropertyManagerModalProps> = ({
  player,
  tiles,
  properties,
  debt,
  onSellProperty,
  onResolveDebt,
  onDeclareBankrupt,
  onClose,
}) => {
  const [confirmTileId, setConfirmTileId] = useState<number | null>(null);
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
              const refund = getSellPropertyRefund(tile, st?.houses ?? 0);
              const isConfirming = confirmTileId === tile.id;

              return (
                <div
                  key={tile.id}
                  className="rounded-2xl bg-[#FFFDF7] border-2 border-[#E2CCA8] px-3 py-2.5 flex flex-wrap items-center justify-between gap-2 shadow-sm"
                >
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
                        {st && st.houses > 0
                          ? ` · ${isLandmark ? 'Kỳ Quan' : `${st.houses} Nhà`}`
                          : ''}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {sellOk && !isConfirming && (
                      <button
                        type="button"
                        onClick={() => setConfirmTileId(tile.id)}
                        className="font-num inline-flex items-center gap-1 min-h-[42px] px-3 py-1.5 rounded-xl bg-rose-100 hover:bg-rose-200 border-2 border-rose-300 text-rose-800 text-xs font-black transition cursor-pointer"
                      >
                        <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                        Bán (+{formatMoney(refund)})
                      </button>
                    )}

                    {sellOk && isConfirming && (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmTileId(null);
                            onSellProperty(tile.id);
                          }}
                          className="game-btn-crimson font-num inline-flex items-center gap-1 min-h-[42px] px-3 py-1.5 rounded-xl text-xs font-black cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" aria-hidden="true" />
                          Bán +{formatMoney(refund)}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmTileId(null)}
                          aria-label="Hủy bán đất"
                          className="game-btn-cream w-10 h-10 rounded-xl flex items-center justify-center cursor-pointer"
                        >
                          <X className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

/* 6. COMPACT TRADE MODAL */
interface TradeModalProps {
  human: Player;
  bots: Player[];
  tiles: TileDefinition[];
  properties: Record<number, PropertyState>;
  onSubmitTrade: (offer: TradeOffer) => { accepted: boolean; reason: string };
  onClose: () => void;
}

export const TradeModal: React.FC<TradeModalProps> = ({
  human,
  bots,
  tiles,
  properties,
  onSubmitTrade,
  onClose,
}) => {
  const activeBots = bots.filter((b) => !b.bankrupt);
  const [targetBotId, setTargetBotId] = useState<string>(
    activeBots[0]?.id ?? '',
  );
  const [offerTileIds, setOfferTileIds] = useState<number[]>([]);
  const [requestTileIds, setRequestTileIds] = useState<number[]>([]);
  const [offerCash, setOfferCash] = useState<number>(0);
  const [requestCash, setRequestCash] = useState<number>(0);
  const [offerJailCards, setOfferJailCards] = useState<number>(0);
  const [requestJailCards, setRequestJailCards] = useState<number>(0);
  const [feedback, setFeedback] = useState<{
    accepted: boolean;
    reason: string;
  } | null>(null);

  const targetBot = activeBots.find((b) => b.id === targetBotId);
  const humanTradable = tiles.filter((t) =>
    canTradeTile(human.id, t.id, tiles, properties),
  );
  const botTradable = targetBot
    ? tiles.filter((t) => canTradeTile(targetBot.id, t.id, tiles, properties))
    : [];

  const toggleId = (
    id: number,
    list: number[],
    setter: React.Dispatch<React.SetStateAction<number[]>>,
  ) => {
    setFeedback(null);
    setter(list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);
  };

  const hasContent =
    offerTileIds.length > 0 ||
    requestTileIds.length > 0 ||
    offerCash > 0 ||
    requestCash > 0 ||
    offerJailCards > 0 ||
    requestJailCards > 0;

  const handlePropose = () => {
    if (!targetBot || !hasContent) return;
    const res = onSubmitTrade({
      fromPlayerId: human.id,
      toPlayerId: targetBot.id,
      offerTileIds,
      requestTileIds,
      offerCash,
      requestCash,
      offerJailCards,
      requestJailCards,
    });
    setFeedback(res);
    if (res.accepted) {
      setTimeout(() => onClose(), 800);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#2B1D16]/60 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-4">
      <div className="w-full max-w-xl max-h-[88dvh] game-clay-card rounded-3xl flex flex-col overflow-hidden animate-modal-pop">
        <div className="game-modal-header px-4 sm:px-5 py-3.5 flex items-center justify-between">
          <h3 className="font-display text-sm sm:text-base font-black flex items-center gap-2">
            <ArrowLeftRight className="w-4 h-4 text-amber-300" aria-hidden="true" />
            Giao Dịch
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng giao dịch"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-3.5 sm:p-4 overflow-y-auto thin-scroll space-y-3">
          <div className="flex items-center gap-1.5 flex-wrap">
            {activeBots.map((b) => (
              <button
                key={b.id}
                type="button"
                onClick={() => {
                  setTargetBotId(b.id);
                  setRequestTileIds([]);
                  setRequestCash(0);
                  setRequestJailCards(0);
                  setFeedback(null);
                }}
                className={`font-num inline-flex items-center gap-1.5 min-h-[40px] px-3 py-1.5 rounded-xl border-2 text-xs font-extrabold transition cursor-pointer ${
                  targetBotId === b.id
                    ? 'bg-amber-400 border-amber-600 text-[#3B1D06]'
                    : 'bg-[#FFFDF7] border-[#E2CCA8] text-[#5C4332]'
                }`}
              >
                <span
                  className="w-2.5 h-2.5 rounded-full"
                  style={{ backgroundColor: b.color }}
                />
                {b.name} · {formatMoney(b.cash)}
              </button>
            ))}
          </div>

          {targetBot && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#E2CCA8] p-3 space-y-2.5">
                <div className="font-display text-xs font-black text-amber-800">
                  Bạn đưa
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto thin-scroll pr-1">
                  {humanTradable.length === 0 ? (
                    <div className="text-[11px] text-[#8C7055]">—</div>
                  ) : (
                    humanTradable.map((t) => {
                      const active = offerTileIds.includes(t.id);
                      const col = t.group
                        ? COLOR_GROUP_META[t.group].hex
                        : '#0284C7';
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() =>
                            toggleId(t.id, offerTileIds, setOfferTileIds)
                          }
                          className={`w-full min-h-[38px] flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer ${
                            active
                              ? 'bg-amber-200 border-amber-500 text-[#2B1D16] font-black'
                              : 'bg-[#F8EFE0] border-[#E2CCA8] text-[#4A3425] font-semibold'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: col }}
                            />
                            <span className="truncate">{t.name}</span>
                          </span>
                          <span className="font-num text-[10px] font-bold text-[#6F5643] shrink-0">
                            {formatMoney(t.price ?? 0)}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
                <div>
                  <div className="text-[11px] text-[#5C4332] font-bold flex justify-between mb-1">
                    <span>Tiền</span>
                    <strong className="font-num text-emerald-700">
                      {formatMoney(offerCash)}
                    </strong>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, human.cash)}
                    step={100}
                    value={offerCash}
                    onChange={(e) => {
                      setFeedback(null);
                      setOfferCash(Number(e.target.value));
                    }}
                    className="w-full accent-amber-600"
                  />
                </div>
                {human.jailFreeCards > 0 && (
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[#3B2618] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={offerJailCards > 0}
                      onChange={(e) =>
                        setOfferJailCards(e.target.checked ? 1 : 0)
                      }
                      className="accent-amber-600"
                    />
                    <KeyRound className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    Thẻ Ra Tù
                  </label>
                )}
              </div>

              <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#E2CCA8] p-3 space-y-2.5">
                <div className="font-display text-xs font-black text-sky-800">
                  {targetBot.name} đưa
                </div>
                <div className="space-y-1.5 max-h-36 overflow-y-auto thin-scroll pr-1">
                  {botTradable.length === 0 ? (
                    <div className="text-[11px] text-[#8C7055]">—</div>
                  ) : (
                    botTradable.map((t) => {
                      const active = requestTileIds.includes(t.id);
                      const col = t.group
                        ? COLOR_GROUP_META[t.group].hex
                        : '#0284C7';
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() =>
                            toggleId(t.id, requestTileIds, setRequestTileIds)
                          }
                          className={`w-full min-h-[38px] flex items-center justify-between px-2.5 py-1.5 rounded-xl border text-xs cursor-pointer ${
                            active
                              ? 'bg-sky-200 border-sky-500 text-[#2B1D16] font-black'
                              : 'bg-[#F8EFE0] border-[#E2CCA8] text-[#4A3425] font-semibold'
                          }`}
                        >
                          <span className="flex items-center gap-1.5 truncate">
                            <span
                              className="w-2.5 h-2.5 rounded-sm shrink-0"
                              style={{ backgroundColor: col }}
                            />
                            <span className="truncate">{t.name}</span>
                          </span>
                          <span className="font-num text-[10px] font-bold text-[#6F5643] shrink-0">
                            {formatMoney(t.price ?? 0)}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
                <div>
                  <div className="text-[11px] text-[#5C4332] font-bold flex justify-between mb-1">
                    <span>Tiền</span>
                    <strong className="font-num text-sky-700">
                      {formatMoney(requestCash)}
                    </strong>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={Math.max(0, targetBot.cash)}
                    step={100}
                    value={requestCash}
                    onChange={(e) => {
                      setFeedback(null);
                      setRequestCash(Number(e.target.value));
                    }}
                    className="w-full accent-sky-600"
                  />
                </div>
                {targetBot.jailFreeCards > 0 && (
                  <label className="flex items-center gap-1.5 text-xs font-bold text-[#3B2618] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={requestJailCards > 0}
                      onChange={(e) =>
                        setRequestJailCards(e.target.checked ? 1 : 0)
                      }
                      className="accent-sky-600"
                    />
                    <KeyRound className="w-3.5 h-3.5 text-emerald-600" aria-hidden="true" />
                    Thẻ Ra Tù
                  </label>
                )}
              </div>
            </div>
          )}

          {feedback && (
            <div
              className={`rounded-2xl px-3.5 py-2 text-xs font-black border-2 flex items-center gap-2 ${
                feedback.accepted
                  ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                  : 'bg-rose-100 border-rose-400 text-rose-900'
              }`}
            >
              {feedback.accepted ? (
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
              ) : (
                <X className="w-4 h-4 shrink-0" aria-hidden="true" />
              )}
              <span>{feedback.reason}</span>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="game-btn-cream min-h-[44px] px-4 py-2 rounded-2xl font-display text-xs font-black cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={!hasContent || !targetBot || feedback?.accepted}
              onClick={handlePropose}
              className="game-btn-gold min-h-[44px] px-5 py-2 rounded-2xl font-display font-black text-xs disabled:opacity-40 cursor-pointer"
            >
              Đề nghị
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* 7. ULTRA-CONCISE QUICK RULES MODAL */
export const QuickRulesModal: React.FC<{ onClose: () => void }> = ({
  onClose,
}) => {
  const rules = [
    {
      icon: <Home className="w-4 h-4 text-emerald-600" aria-hidden="true" />,
      label: 'Xây theo vòng',
      text: 'Vòng 1 tối đa 2 nhà · Qua Xuất Phát mở Cấp 3 & Kỳ Quan.',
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

/* 8. GAME OVER MODAL */
const VICTORY_LABELS: Record<VictoryReason, string> = {
  triple_monopoly: '3 CỤM MÀU',
  full_line: 'TRỌN 1 CẠNH',
  all_beaches: 'ĐỦ 4 BÃI BIỂN',
  bankruptcy: 'PHÁ SẢN',
};

interface GameOverModalProps {
  players: Player[];
  winnerId: string | null;
  winnerReason: VictoryReason | null;
  humanId: string;
  tiles: TileDefinition[];
  properties: Record<number, PropertyState>;
  turnNumber: number;
  onPlayAgain: () => void;
  onBackHome: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  players,
  winnerId,
  winnerReason,
  humanId,
  tiles,
  properties,
  turnNumber,
  onPlayAgain,
  onBackHome,
}) => {
  const winner = players.find((p) => p.id === winnerId);
  const humanWon = winnerId === humanId;

  const ranked = [...players].sort((a, b) => {
    if (a.id === winnerId) return -1;
    if (b.id === winnerId) return 1;
    if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
    return (
      calculateNetWorth(b, tiles, properties) -
      calculateNetWorth(a, tiles, properties)
    );
  });

  return (
    <div className="fixed inset-0 z-50 bg-[#2B1D16]/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-sm game-clay-card rounded-3xl overflow-hidden text-center animate-modal-pop">
        <div className="game-modal-header px-5 py-4 flex flex-col items-center">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-b from-amber-300 to-amber-500 border-2 border-amber-100 flex items-center justify-center text-[#3B1D06] shadow-lg mb-2">
            <Trophy className="w-8 h-8" aria-hidden="true" />
          </div>
          {winnerReason && (
            <div className="font-num inline-block px-3 py-0.5 rounded-full bg-amber-400 text-[#3B1D06] text-[10px] font-black tracking-wider mb-1">
              {VICTORY_LABELS[winnerReason]} · Lượt {turnNumber}
            </div>
          )}
          <h2 className="font-display text-2xl font-black text-[#FFF8EB]">
            {humanWon ? 'Chiến Thắng!' : `${winner?.name ?? 'Bot'} Thắng!`}
          </h2>
        </div>

        <div className="p-5">
          <div className="space-y-2 text-left">
            {ranked.map((p, idx) => (
              <div
                key={p.id}
                className="flex items-center justify-between px-3 py-2 rounded-2xl bg-[#FFFDF7] border-2 border-[#E2CCA8] text-xs"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-num font-black text-amber-700 w-5 shrink-0">
                    #{idx + 1}
                  </span>
                  <div
                    className="w-8 h-8 rounded-xl overflow-hidden border-2 shrink-0 bg-[#FFF8EB]"
                    style={{ borderColor: p.color }}
                  >
                    <ChibiAvatarSVG
                      icon={p.icon}
                      color={p.color}
                      className="w-7 h-7"
                    />
                  </div>
                  <span className="font-extrabold text-[#2B1D16] truncate">
                    {p.name}
                  </span>
                </div>
                <span
                  className={
                    p.bankrupt
                      ? 'text-rose-600 font-black shrink-0'
                      : 'font-num text-emerald-700 font-black shrink-0'
                  }
                >
                  {p.bankrupt
                    ? 'Phá sản'
                    : formatMoney(calculateNetWorth(p, tiles, properties))}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-5 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onPlayAgain}
              className="game-btn-gold inline-flex items-center justify-center gap-1.5 min-h-[46px] py-2.5 rounded-2xl font-display font-black text-xs cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" aria-hidden="true" />
              Chơi lại
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="game-btn-cream min-h-[46px] py-2.5 rounded-2xl font-display font-black text-xs cursor-pointer"
            >
              Trang chủ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
