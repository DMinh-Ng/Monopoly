import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Building2,
  Coins,
  Crown,
  FastForward,
  KeyRound,
  Lock,
  LogOut,
  Palmtree,
  Plane,
  Skull,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { COLOR_GROUP_META, COLOR_GROUP_ORDER, MAPS } from '../data/maps';
import { PeerConnectionStatus } from '../network/peerMultiplayer';
import {
  calculateNetWorth,
  formatMoney,
  getOwnedTiles,
  getTileRentMultiplier,
  JAIL_FINE,
  LANDMARK_LEVEL,
  ownsFullGroup,
} from '../engine/rules';
import {
  CashPopup,
  GameState,
  Player,
  PropertyState,
  SpeechBubble,
  TileDefinition,
} from '../types/game';
import { Board3DScene, CameraPulseEvent } from './board3d/Board3DScene';
import { ChibiAvatarSVG } from './ChibiAvatarSVG';
import { TitleDeedCard } from './TitleDeedCard';

interface GameBoardViewProps {
  state: GameState;
  humanId: string;
  botSpeed: 1 | 2;
  soundEnabled: boolean;
  statusMessage: string;
  popups: CashPopup[];
  bubbles: SpeechBubble[];
  cameraPulse: CameraPulseEvent | null;
  inspectedTileId: number | null;
  canHumanManage: boolean;
  canTrade: boolean;
  onlineInfo?: {
    roomCode: string;
    connectionStatus: PeerConnectionStatus;
    disconnectedPlayerIds: string[];
  } | null;
  onToggleSpeed: () => void;
  onToggleSound: () => void;
  onOpenRules: () => void;
  onExitToHome: () => void;
  onRollDice: () => void;
  onPayJailFine: () => void;
  onUseJailCard: () => void;
  onEndTurn: () => void;
  onOpenDebtModal: () => void;
  onOpenManage: () => void;
  onOpenTrade: () => void;
  onSelectTile: (tileId: number | null) => void;
  onSelectTravelTile: (tileId: number) => void;
  onSelectWorldCupTile: (tileId: number) => void;
  onSelectBoostTile: (tileId: number) => void;
}

const CornerPlayerCard: React.FC<{
  seatNumber: number;
  player: Player;
  isCurrentTurn: boolean;
  isDisconnected?: boolean;
  tiles: TileDefinition[];
  properties: Record<number, PropertyState>;
  popups: CashPopup[];
  bubble?: SpeechBubble;
  isBottomCorner: boolean;
  isRightCorner: boolean;
  onInspectTile: (tileId: number) => void;
}> = ({
  seatNumber,
  player,
  isCurrentTurn,
  isDisconnected = false,
  tiles,
  properties,
  popups,
  bubble,
  isBottomCorner,
  isRightCorner,
  onInspectTile,
}) => {
  const owned = getOwnedTiles(player.id, tiles, properties);
  const netWorth = calculateNetWorth(player, tiles, properties);
  const playerPopups = popups.filter((p) => p.playerId === player.id);

  const sortedOwned = [...owned].sort((a, b) => {
    const rank = (t: TileDefinition) => {
      if (t.type === 'property' && t.group) {
        return COLOR_GROUP_ORDER.indexOf(t.group);
      }
      return 10;
    };
    return rank(a) - rank(b) || a.id - b.id;
  });

  return (
    <div
      className={`pointer-events-auto relative w-[166px] sm:w-[228px] rounded-2xl p-1.5 sm:p-2 transition-all duration-200 ${
        player.bankrupt
          ? 'game-hud-plate opacity-50 grayscale'
          : isCurrentTurn
            ? 'game-hud-plate-active scale-[1.02]'
            : 'game-hud-plate'
      }`}
    >
      {/* Short Bot Speech Bubble */}
      {bubble && (
        <div
          className={`pointer-events-none absolute left-2 right-2 z-40 flex justify-center ${
            isBottomCorner ? '-top-9' : '-bottom-9'
          }`}
        >
          <div className="px-3 py-1 rounded-xl bg-[#FFF9EE] border-2 border-[#D4B078] text-[11px] font-extrabold text-[#2B1D16] shadow-lg whitespace-nowrap animate-modal-pop">
            {bubble.text}
          </div>
        </div>
      )}

      {/* Floating Cash Delta Popups */}
      <div className="pointer-events-none absolute -top-4 right-3 z-30 flex flex-col items-end">
        {playerPopups.map((p) => (
          <span
            key={p.id}
            className={`animate-float-cash font-display text-sm font-black px-2.5 py-0.5 rounded-full shadow-lg border-2 ${
              p.amount >= 0
                ? 'bg-emerald-500 text-white border-emerald-200'
                : 'bg-rose-500 text-white border-rose-200'
            }`}
          >
            {p.amount >= 0 ? `+${formatMoney(p.amount)}` : formatMoney(p.amount)}
          </span>
        ))}
      </div>

      {/* Main Commercial Game Plaque Row */}
      <div
        className={`flex items-center gap-2 ${
          isRightCorner ? 'flex-row-reverse text-right' : 'flex-row text-left'
        }`}
      >
        {/* Framed Chibi Portrait Medallion + Seat Number Orb */}
        <div className="relative shrink-0">
          <div
            className="w-12 h-12 rounded-xl overflow-hidden border-[2.5px] shadow-md flex items-center justify-center bg-[#FFF8EB]"
            style={{
              borderColor: isCurrentTurn ? '#FDE047' : player.color,
            }}
          >
            <ChibiAvatarSVG
              icon={player.icon}
              color={player.color}
              className="w-11 h-11"
            />
          </div>
          {/* Signature Glossy Numbered Seat Orb (1, 2, 3, 4) */}
          <div
            className={`absolute -bottom-1.5 ${
              isRightCorner ? '-left-1.5' : '-right-1.5'
            } w-6 h-6 rounded-full flex items-center justify-center font-display text-xs font-black text-white border-2 border-[#FFF8EB] shadow-md`}
            style={{
              background: `linear-gradient(180deg, ${player.color} 0%, #1e1b18 165%)`,
            }}
          >
            {seatNumber}
          </div>
        </div>

        {/* Name Banner + Cash / Total Assets */}
        <div className="min-w-0 flex-1">
          <div
            className={`flex items-center gap-1.5 px-2 py-0.5 rounded-lg mb-1 ${
              isRightCorner ? 'justify-end flex-row-reverse' : 'justify-between'
            }`}
            style={{
              background: `linear-gradient(90deg, ${player.color}DD, ${player.color}88)`,
            }}
          >
            <span className="font-display font-black text-xs text-white drop-shadow-[0_1px_1px_rgba(0,0,0,0.65)] truncate">
              {player.name}
            </span>
            <div className="flex items-center gap-1 shrink-0">
              {isCurrentTurn && !player.bankrupt && (
                <span className="px-1.5 py-0.2 rounded-full bg-[#FEF08A] text-[#451A03] text-[9px] font-black uppercase tracking-wide shadow">
                  Lượt
                </span>
              )}
              {isDisconnected && !player.bankrupt && (
                <WifiOff
                  className="w-3 h-3 text-rose-200 animate-pulse"
                  aria-label="Mất kết nối"
                />
              )}
              {player.bankrupt && <Skull className="w-3.5 h-3.5 text-white" />}
              {player.inJail && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-black text-amber-100 bg-black/30 px-1 rounded">
                  <Lock className="w-2.5 h-2.5" />
                  {player.jailTurns}/3
                </span>
              )}
              {player.pendingTravel && (
                <Plane className="w-3.5 h-3.5 text-white animate-pulse" />
              )}
              {player.jailFreeCards > 0 && (
                <KeyRound className="w-3.5 h-3.5 text-amber-100" />
              )}
            </div>
          </div>

          {!player.bankrupt ? (
            <div className="px-1 space-y-0.5">
              <div
                className={`flex items-baseline justify-between gap-1 ${
                  isRightCorner ? 'flex-row-reverse' : ''
                }`}
              >
                <span className="text-[10px] font-bold text-[#D9C2A3]">
                  Tiền
                </span>
                <span
                  className={`font-display text-sm font-black leading-none ${
                    player.cash < 0
                      ? 'text-rose-400'
                      : player.cash < 600
                        ? 'text-amber-300'
                        : 'text-emerald-300'
                  }`}
                >
                  {formatMoney(player.cash)}
                </span>
              </div>
              <div
                className={`flex items-baseline justify-between gap-1 ${
                  isRightCorner ? 'flex-row-reverse' : ''
                }`}
              >
                <span className="text-[10px] font-semibold text-[#BFA582]">
                  Tổng
                </span>
                <span className="font-display text-[11px] font-extrabold text-[#FFF7E6] leading-none">
                  {formatMoney(netWorth)}
                </span>
              </div>
            </div>
          ) : (
            <div className="px-1 text-[11px] font-black text-rose-300 uppercase">
              Phá sản
            </div>
          )}
        </div>
      </div>

      {/* Compact Owned Property Badges (Vector icons, zero emoji) */}
      {!player.bankrupt && sortedOwned.length > 0 && (
        <div
          className={`mt-1.5 pt-1.5 border-t border-[#C99846]/30 flex flex-wrap gap-1 ${
            isRightCorner ? 'justify-end' : 'justify-start'
          }`}
        >
          {sortedOwned.map((t) => {
            const st = properties[t.id];
            const dotColor =
              t.type === 'property' && t.group
                ? COLOR_GROUP_META[t.group].hex
                : '#0284C7';
            const fullMono =
              t.type === 'property' &&
              t.group &&
              ownsFullGroup(player.id, t.group, tiles, properties);
            const isLandmark = (st?.houses ?? 0) >= LANDMARK_LEVEL;

            return (
              <button
                key={t.id}
                type="button"
                onClick={() => onInspectTile(t.id)}
                title={t.name}
                aria-label={`Xem thông tin ${t.name}`}
                className={`h-4 min-w-[16px] px-1 rounded flex items-center justify-center text-[9px] font-black transition hover:scale-110 cursor-pointer text-white shadow-sm ${
                  fullMono || isLandmark ? 'ring-1.5 ring-amber-300' : ''
                }`}
                style={{ backgroundColor: dotColor }}
              >
                {t.type === 'beach' ? (
                  <Palmtree className="w-2.5 h-2.5" aria-hidden="true" />
                ) : isLandmark ? (
                  <Crown className="w-2.5 h-2.5 text-amber-200" aria-hidden="true" />
                ) : st?.houses ? (
                  st.houses
                ) : (
                  ''
                )}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

export const GameBoardView: React.FC<GameBoardViewProps> = ({
  state,
  humanId,
  botSpeed,
  soundEnabled,
  statusMessage,
  popups,
  bubbles,
  cameraPulse,
  inspectedTileId,
  canHumanManage,
  canTrade,
  onlineInfo,
  onToggleSpeed,
  onToggleSound,
  onOpenRules,
  onExitToHome,
  onRollDice,
  onPayJailFine,
  onUseJailCard,
  onEndTurn,
  onOpenDebtModal,
  onOpenManage,
  onOpenTrade,
  onSelectTile,
  onSelectTravelTile,
  onSelectWorldCupTile,
  onSelectBoostTile,
}) => {
  const currentPlayer = state.players[state.currentPlayerIndex];
  const human = state.players.find((p) => p.id === humanId)!;
  const isHumanTurn = currentPlayer?.id === humanId && !currentPlayer.bankrupt;
  const isHumanTravelMode = isHumanTurn && state.turnPhase === 'await_travel';
  const isHumanWorldCupMode = isHumanTurn && state.turnPhase === 'await_worldcup';
  const isHumanBoostMode = isHumanTurn && state.turnPhase === 'await_boost';
  const isHumanOwnTilePickMode = isHumanWorldCupMode || isHumanBoostMode;

  const recentLogs = state.logs.slice(0, 2);
  const latestLogId = recentLogs[0]?.id ?? '';

  const [logVisible, setLogVisible] = useState(true);
  useEffect(() => {
    if (!latestLogId) return;
    setLogVisible(true);
    const t = window.setTimeout(() => setLogVisible(false), 4200);
    return () => window.clearTimeout(t);
  }, [latestLogId]);

  // Symmetric 4 corners matching 360mobi seats & 3D cash stack anchors:
  // 1: Bottom-Right (You), 2: Bottom-Left (Bot 1), 3: Top-Left (Bot 2), 4: Top-Right (Bot 3)
  const cornerPositions = [
    'bottom-3 right-3',
    'bottom-3 left-3',
    'top-3 left-3',
    'top-3 right-3',
  ];

  const inspectedTile =
    inspectedTileId !== null ? state.tiles[inspectedTileId] : null;
  const inspectedProp =
    inspectedTileId !== null ? state.properties[inspectedTileId] : undefined;
  const inspectedOwner = inspectedProp?.ownerId
    ? state.players.find((p) => p.id === inspectedProp.ownerId)
    : null;

  const handleBoardTileClick = (tileId: number) => {
    if (isHumanTravelMode) {
      if (tileId !== 24) onSelectTravelTile(tileId);
      return;
    }
    if (isHumanWorldCupMode) {
      const prop = state.properties[tileId];
      if (prop?.ownerId === humanId) {
        onSelectWorldCupTile(tileId);
      }
      return;
    }
    if (isHumanBoostMode) {
      const prop = state.properties[tileId];
      if (prop?.ownerId === humanId) {
        onSelectBoostTile(tileId);
      }
      return;
    }
    onSelectTile(tileId);
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden select-none">
      {/* FULL-SCREEN 32-TILE 9x9 DIAMOND MINIATURE WORLD 3D CANVAS */}
      <Board3DScene
        state={state}
        botSpeed={botSpeed}
        travelMode={isHumanTravelMode}
        worldCupMode={isHumanOwnTilePickMode}
        worldCupOwnerId={isHumanOwnTilePickMode ? humanId : null}
        cameraPulse={cameraPulse}
        onSelectTile={handleBoardTileClick}
      />

      {/* FLOATING COMMERCIAL MOBILE GAME HUD LAYER */}
      <div className="pointer-events-none fixed inset-0 z-20">
        {/* TOP-CENTER SYMMETRIC WOODEN TURN + UTILITY BAR & AUTO-FADING EVENT TOAST */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex flex-col items-center gap-1.5 max-w-[440px]"
        >
          <div className="pointer-events-auto game-wood-pill rounded-full px-2.5 py-1 flex items-center gap-1.5 text-xs">
            <span className="px-1.5 py-0.5 rounded-md bg-amber-400 text-[#3B1D06] text-[10px] font-black tracking-wide">
              {onlineInfo ? onlineInfo.roomCode : MAPS[state.mapId].badge}
            </span>
            {onlineInfo && (
              onlineInfo.connectionStatus === 'connected' ? (
                <Wifi className="w-3.5 h-3.5 text-emerald-300" aria-label="Đang kết nối" />
              ) : (
                <WifiOff className="w-3.5 h-3.5 text-amber-300 animate-pulse" aria-label="Đang kết nối lại" />
              )
            )}
            {currentPlayer && (
              <span className="inline-flex items-center gap-1.5 font-display font-black text-[#FFF8EB] pr-1">
                <span
                  className="w-2.5 h-2.5 rounded-full border border-white/80"
                  style={{ backgroundColor: currentPlayer.color }}
                />
                <span className="max-w-[90px] truncate">{currentPlayer.name}</span>
              </span>
            )}
            <span className="text-[11px] text-[#E5C99C] font-bold pr-1 border-r border-[#C99846]/40">
              L{state.turnNumber}
            </span>

            <button
              type="button"
              onClick={onToggleSpeed}
              title="Tốc độ Bot"
              aria-label={`Tốc độ Bot ${botSpeed}x`}
              className={`inline-flex items-center gap-0.5 min-h-[30px] px-2 rounded-full text-[11px] font-extrabold transition cursor-pointer ${
                botSpeed === 2
                  ? 'bg-amber-400 text-[#3B1D06]'
                  : 'text-[#F5E6CC] hover:bg-white/10'
              }`}
            >
              <FastForward className="w-3 h-3" aria-hidden="true" />
              {botSpeed}x
            </button>

            <button
              type="button"
              onClick={onToggleSound}
              title="Âm thanh"
              aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#F5E6CC] hover:bg-white/10 transition cursor-pointer"
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-[#A68B6B]" aria-hidden="true" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenRules}
              title="Luật chơi"
              aria-label="Mở luật chơi"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#F5E6CC] hover:bg-white/10 hover:text-amber-300 transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={onExitToHome}
              title="Thoát về trang chủ"
              aria-label="Thoát về trang chủ"
              className="w-8 h-8 rounded-full flex items-center justify-center text-[#F5E6CC] hover:bg-rose-500/25 hover:text-rose-200 transition cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>

          <div
            className={`flex flex-col items-center gap-0.5 text-center transition-opacity duration-500 ${
              logVisible ? 'opacity-100' : 'opacity-0'
            }`}
          >
            {recentLogs.map((entry, idx) => (
              <div
                key={entry.id}
                style={{ opacity: idx === 0 ? 1 : 0.72 }}
                className="px-3 py-0.5 rounded-full bg-[#2B1D16]/85 border border-[#C99846]/50 text-[11px] font-bold shadow-md truncate max-w-[330px]"
              >
                <span
                  className={
                    entry.tone === 'positive'
                      ? 'text-emerald-300'
                      : entry.tone === 'negative'
                        ? 'text-rose-300'
                        : entry.tone === 'highlight'
                          ? 'text-amber-300'
                          : 'text-[#FFF7E6]'
                  }
                >
                  {entry.text}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 4 NUMBERED CORNER PLAYER PLAQUES (1, 2, 3, 4) */}
        {state.players.map((p, idx) => {
          const activeBubble = [...bubbles]
            .reverse()
            .find((b) => b.playerId === p.id);
          return (
            <div key={p.id} className={`absolute ${cornerPositions[idx]}`}>
              <CornerPlayerCard
                seatNumber={idx + 1}
                player={p}
                isCurrentTurn={!p.bankrupt && currentPlayer?.id === p.id}
                isDisconnected={Boolean(
                  onlineInfo?.disconnectedPlayerIds.includes(p.id),
                )}
                tiles={state.tiles}
                properties={state.properties}
                popups={popups}
                bubble={activeBubble}
                isBottomCorner={idx <= 1}
                isRightCorner={idx === 0 || idx === 3}
                onInspectTile={(id) => onSelectTile(id)}
              />
            </div>
          );
        })}

        {/* IN-BOARD LOWER CENTER: CHUNKY 3D CARTOON PHYSICAL "ĐỔ" BUTTON */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-[61%] left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-2.5"
        >
          {isHumanTravelMode && (
            <div className="pointer-events-auto game-wood-pill rounded-full px-5 py-2 border-2 border-sky-400 text-[#FFF8EB] font-display font-black text-xs flex items-center gap-2 shadow-xl animate-bounce">
              <Plane className="w-4 h-4 text-sky-300" aria-hidden="true" />
              Chọn ô bất kỳ để bay tới
            </div>
          )}

          {isHumanWorldCupMode && (
            <div className="pointer-events-auto game-wood-pill rounded-full px-5 py-2 border-2 border-amber-400 text-[#FFF8EB] font-display font-black text-xs flex items-center gap-2 shadow-xl animate-bounce">
              <Trophy className="w-4 h-4 text-amber-300" aria-hidden="true" />
              Triển Lãm · Chọn 1 ô ×2
            </div>
          )}

          {isHumanBoostMode && (
            <div className="pointer-events-auto game-wood-pill rounded-full px-5 py-2 border-2 border-pink-400 text-[#FFF8EB] font-display font-black text-xs flex items-center gap-2 shadow-xl animate-bounce">
              <Sparkles className="w-4 h-4 text-pink-300" aria-hidden="true" />
              Đội Giá · Chọn 1 ô ×2
            </div>
          )}

          {isHumanTurn && state.turnPhase === 'await_roll' && (
            <button
              type="button"
              onClick={onRollDice}
              aria-label="Tung xúc xắc"
              className="pointer-events-auto game-btn-roll w-24 h-24 sm:w-28 sm:h-28 rounded-full font-display text-white font-black text-2xl sm:text-3xl tracking-wider cursor-pointer flex flex-col items-center justify-center select-none"
            >
              <span className="drop-shadow-[0_2px_2px_rgba(80,7,36,0.75)]">ĐỔ</span>
            </button>
          )}

          {/* Jail Quick Escape Pills under ĐỔ when stuck on Hoang Đảo */}
          {isHumanTurn &&
            state.turnPhase === 'await_roll' &&
            human.inJail && (
              <div className="pointer-events-auto flex items-center gap-2">
                <button
                  type="button"
                  disabled={human.cash < JAIL_FINE}
                  onClick={onPayJailFine}
                  className="game-btn-gold inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full font-display font-black text-xs disabled:opacity-40 cursor-pointer"
                >
                  <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                  Trả {formatMoney(JAIL_FINE)}
                </button>
                {human.jailFreeCards > 0 && (
                  <button
                    type="button"
                    onClick={onUseJailCard}
                    className="game-btn-emerald inline-flex items-center gap-1.5 min-h-[38px] px-3.5 rounded-full font-display font-black text-xs cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                    Thẻ Thoát
                  </button>
                )}
              </div>
            )}

          {isHumanTurn && state.turnPhase === 'turn_end' && (
            <button
              type="button"
              onClick={onEndTurn}
              className="pointer-events-auto game-btn-emerald min-h-[48px] px-8 py-3 rounded-full font-display font-black text-sm tracking-wide cursor-pointer"
            >
              XONG LƯỢT
            </button>
          )}

          {state.turnPhase === 'debt_resolution' &&
            state.debt?.playerId === humanId && (
              <button
                type="button"
                onClick={onOpenDebtModal}
                className="pointer-events-auto px-6 py-3 rounded-full bg-gradient-to-b from-rose-400 to-rose-600 border-2 border-rose-100 border-b-4 border-b-rose-900 text-white font-display font-black text-sm shadow-xl cursor-pointer"
              >
                Trả nợ ({formatMoney(human.cash)})
              </button>
            )}

          {(!isHumanTurn ||
            state.turnPhase === 'rolling' ||
            state.turnPhase === 'moving') && (
            <div className="game-wood-pill px-4 py-1.5 rounded-full text-xs font-extrabold text-[#FEF08A]">
              {statusMessage}
            </div>
          )}
        </div>

        {/* BOTTOM-CENTER WARM WOOD & GOLD QUICK DOCK (Tài sản & Giao dịch) */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="pointer-events-auto absolute bottom-3 left-1/2 -translate-x-1/2 z-30 game-wood-pill rounded-full px-2 py-1.5 flex items-center gap-1.5"
        >
          <button
            type="button"
            disabled={!canHumanManage}
            onClick={onOpenManage}
            className="whitespace-nowrap inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-full bg-[#FFF7E6]/10 hover:bg-emerald-500/25 border border-[#C99846]/45 text-[#FFF7E6] text-xs font-extrabold transition disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <Building2 className="w-3.5 h-3.5 text-emerald-300" aria-hidden="true" />
            Tài sản
          </button>

          <button
            type="button"
            disabled={!canHumanManage || !canTrade}
            onClick={onOpenTrade}
            className="whitespace-nowrap inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-full bg-[#FFF7E6]/10 hover:bg-amber-400/25 border border-[#C99846]/45 text-[#FFF7E6] text-xs font-extrabold transition disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
          >
            <ArrowLeftRight className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
            Giao dịch
          </button>
        </div>
      </div>

      {/* CLICKED TILE TITLE DEED MODAL (Spring Pop-in) */}
      {inspectedTile && !isHumanTravelMode && !isHumanOwnTilePickMode && (
        <div
          className="fixed inset-0 z-40 bg-[#2B1D16]/45 backdrop-blur-[2px] flex items-center justify-center p-4"
          onClick={() => onSelectTile(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="animate-modal-pop"
          >
            <TitleDeedCard
              tile={inspectedTile}
              property={inspectedProp}
              owner={inspectedOwner}
              isWorldCupHost={state.worldCupTileId === inspectedTile.id}
              rentMultiplier={getTileRentMultiplier(
                inspectedTile,
                state.properties,
                state.tiles,
                state.worldCupTileId,
              )}
              onClose={() => onSelectTile(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
