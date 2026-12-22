import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Coins,
  FastForward,
  KeyRound,
  Lock,
  LogOut,
  Plane,
  Settings,
  Skull,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { PeerConnectionStatus } from '../network/peerMultiplayer';
import {
  calculateNetWorth,
  formatMoney,
  getTileRentMultiplier,
  JAIL_FINE,
} from '../engine/rules';
import {
  CashPopup,
  GameState,
  Player,
  PropertyState,
  SpeechBubble,
  TileDefinition,
} from '../types/game';
import {
  clearBgTimeout,
  setBgTimeout,
} from '../engine/backgroundTimer';
import {
  Board3DScene,
  CameraPulseEvent,
  PlayerMoveTiming,
} from './board3d/Board3DScene';
import { CHARACTER_CARD_META, ChibiAvatarSVG } from './ChibiAvatarSVG';
import { TitleDeedCard } from './TitleDeedCard';

interface GameBoardViewProps {
  state: GameState;
  humanId: string;
  botSpeed: 1 | 2;
  soundEnabled: boolean;
  popups: CashPopup[];
  bubbles: SpeechBubble[];
  cameraPulse: CameraPulseEvent | null;
  playerMoveTimingRef?: React.MutableRefObject<Record<string, PlayerMoveTiming>>;
  inspectedTileId: number | null;
  canHumanManage: boolean;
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
  onOpenDebtModal: () => void;
  onSellAsset?: (tileIndex: number, levelsToSell: number, sellLand: boolean) => void;
  onSelectTile: (tileId: number | null) => void;
  onSelectTravelTile: (tileId: number) => void;
  onSelectWorldCupTile: (tileId: number) => void;
  onSelectBoostTile: (tileId: number) => void;
}

interface PlayerColorTheme {
  crestFrom: string;
  crestMid: string;
  crestTo: string;
  crestSlash: string;
  nameFrom: string;
  nameTo: string;
  nameText: string;
}

const PLAYER_COLOR_THEMES: Record<string, PlayerColorTheme> = {
  '#38bdf8': {
    crestFrom: '#1D4ED8',
    crestMid: '#0284C7',
    crestTo: '#0EA5E9',
    crestSlash: '#38BDF8',
    nameFrom: '#0284C7',
    nameTo: '#22D3EE',
    nameText: '#082F49',
  },
  '#f59e0b': {
    crestFrom: '#92400E',
    crestMid: '#D97706',
    crestTo: '#F59E0B',
    crestSlash: '#FDE047',
    nameFrom: '#D97706',
    nameTo: '#FACC15',
    nameText: '#451A03',
  },
  '#f43f5e': {
    crestFrom: '#881337',
    crestMid: '#E11D48',
    crestTo: '#F43F5E',
    crestSlash: '#FDA4AF',
    nameFrom: '#BE123C',
    nameTo: '#FB7185',
    nameText: '#FFF1F2',
  },
  '#10b981': {
    crestFrom: '#065F46',
    crestMid: '#059669',
    crestTo: '#10B981',
    crestSlash: '#6EE7B7',
    nameFrom: '#047857',
    nameTo: '#34D399',
    nameText: '#022C22',
  },
  '#a855f7': {
    crestFrom: '#4C1D95',
    crestMid: '#7C3AED',
    crestTo: '#9333EA',
    crestSlash: '#D8B4FE',
    nameFrom: '#6D28D9',
    nameTo: '#C084FC',
    nameText: '#FAF5FF',
  },
  '#fb7185': {
    crestFrom: '#831843',
    crestMid: '#DB2777',
    crestTo: '#EC4899',
    crestSlash: '#FBCFE8',
    nameFrom: '#BE185D',
    nameTo: '#F472B6',
    nameText: '#FFF1F2',
  },
};

function getPlayerColorTheme(hex: string): PlayerColorTheme {
  const key = hex.toLowerCase();
  if (PLAYER_COLOR_THEMES[key]) return PLAYER_COLOR_THEMES[key];
  return {
    crestFrom: '#1D4ED8',
    crestMid: hex,
    crestTo: hex,
    crestSlash: '#FFFFFF',
    nameFrom: hex,
    nameTo: hex,
    nameText: '#FFFFFF',
  };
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
}) => {
  const netWorth = calculateNetWorth(player, tiles, properties);
  const playerPopups = popups.filter((p) => p.playerId === player.id);
  const theme = getPlayerColorTheme(player.color);
  const cardMeta = CHARACTER_CARD_META[player.icon] ?? CHARACTER_CARD_META.crown;

  const portraitCaption = player.bankrupt
    ? 'Phá sản'
    : player.inJail
      ? 'Hoang đảo'
      : null;

  const frameBorderStyle = isCurrentTurn && !player.bankrupt
    ? 'linear-gradient(180deg, #FEF08A 0%, #FACC15 45%, #D97706 100%)'
    : `linear-gradient(180deg, ${cardMeta.frameEdge} 0%, ${cardMeta.frameFrom} 38%, ${cardMeta.frameTo} 100%)`;

  const ribbonBgStyle = player.bankrupt
    ? 'linear-gradient(180deg, #9F1239 0%, #4C0519 100%)'
    : isCurrentTurn
      ? 'linear-gradient(180deg, #F59E0B 0%, #B45309 100%)'
      : `linear-gradient(180deg, ${cardMeta.frameFrom} 0%, ${cardMeta.frameTo} 100%)`;

  return (
    <div
      className={`pointer-events-auto relative w-[calc(50vw-8px)] max-w-[206px] sm:w-[306px] sm:max-w-none md:w-[334px] lg:w-[368px] select-none transition-transform duration-200 ${
        player.bankrupt
          ? 'opacity-55 grayscale'
          : isCurrentTurn
            ? 'sm:scale-[1.03]'
            : ''
      }`}
    >
      {/* Short Bot Speech Bubble */}
      {bubble && (
        <div
          className={`pointer-events-none absolute left-1 right-1 z-40 flex justify-center ${
            isBottomCorner ? '-top-9 sm:-top-11' : '-bottom-9 sm:-bottom-11'
          }`}
        >
          <div className="px-3 py-1 rounded-xl bg-[#FFF9EE] border-2 border-[#D4B078] text-[11px] sm:text-xs font-extrabold text-[#2B1D16] shadow-lg whitespace-nowrap animate-modal-pop">
            {bubble.text}
          </div>
        </div>
      )}

      {/* Floating Cash Delta Popups */}
      <div
        className={`pointer-events-none absolute z-30 flex flex-col ${
          isBottomCorner ? '-top-5' : '-bottom-5'
        } ${isRightCorner ? 'right-2 items-end' : 'left-2 items-start'}`}
      >
        {playerPopups.map((p) => (
          <span
            key={p.id}
            className={`animate-float-cash font-num text-xs sm:text-base font-black px-2.5 py-0.5 rounded-full shadow-lg border-2 ${
              p.amount >= 0
                ? 'bg-emerald-500 text-white border-emerald-200'
                : 'bg-rose-500 text-white border-rose-200'
            }`}
          >
            {p.amount >= 0 ? `+${formatMoney(p.amount)}` : formatMoney(p.amount)}
          </span>
        ))}
      </div>

      {/* 360mobi Commercial Angled HUD Assembly */}
      <div
        className={`hud360-shell flex items-end gap-1 sm:gap-1.5 ${
          isCurrentTurn && !player.bankrupt ? 'hud360-shell-active' : ''
        } ${isRightCorner ? 'flex-row' : 'flex-row-reverse'}`}
      >
        {/* LEFT/INNER WING: Slanted Stats & Seat Crest */}
        <div className="min-w-0 flex-1 flex flex-col">
          {/* Slanted Trapezoidal Stats + Nameplate + Seat Number Crest */}
          <div
            className={`relative h-[52px] sm:h-[78px] lg:h-[92px] flex flex-col overflow-hidden border-y border-white/20 ${
              isRightCorner ? 'hud360-body-right' : 'hud360-body-left'
            }`}
          >
            {/* Upper 65%: Dark Translucent Glass Cash & Total Assets Panel */}
            <div
              className={`flex-1 flex flex-col justify-center gap-[2px] sm:gap-1 ${
                isRightCorner
                  ? 'hud360-glass-right pl-[44px] sm:pl-[66px] lg:pl-[82px] pr-2 sm:pr-3'
                  : 'hud360-glass-left pr-[44px] sm:pr-[66px] lg:pr-[82px] pl-2 sm:pl-3'
              }`}
            >
              {!player.bankrupt ? (
                <>
                  {/* Cash Row */}
                  <div
                    className={`flex items-baseline justify-end gap-1.5 sm:gap-2.5 ${
                      isRightCorner ? 'flex-row' : 'flex-row-reverse'
                    }`}
                  >
                    <span
                      className={`font-num text-[14px] sm:text-[21px] lg:text-[25px] font-black leading-none tracking-tight drop-shadow-[0_1.5px_2px_rgba(0,0,0,0.9)] ${
                        player.cash < 0
                          ? 'text-rose-300'
                          : player.cash < 600
                            ? 'text-orange-300'
                            : 'text-[#FDE047]'
                      }`}
                    >
                      {formatMoney(player.cash)}
                    </span>
                    <span className="text-[9px] sm:text-[12px] lg:text-[13px] font-extrabold text-white/95 whitespace-nowrap drop-shadow-[0_1px_1px_rgba(0,0,0,0.85)]">
                      Tiền mặt
                    </span>
                  </div>

                  {/* Total Assets Row */}
                  <div
                    className={`flex items-baseline justify-end gap-1.5 sm:gap-2.5 ${
                      isRightCorner ? 'flex-row' : 'flex-row-reverse'
                    }`}
                  >
                    <span className="font-num text-[11px] sm:text-[15px] lg:text-[17px] font-extrabold leading-none text-[#FEF08A]/90 drop-shadow-[0_1px_1.5px_rgba(0,0,0,0.85)]">
                      {formatMoney(netWorth)}
                    </span>
                    <span className="text-[9px] sm:text-[11px] lg:text-[12px] font-bold text-slate-200/85 whitespace-nowrap">
                      Tài sản
                    </span>
                  </div>
                </>
              ) : (
                <div
                  className={`text-xs sm:text-sm lg:text-base font-black text-rose-300 uppercase tracking-wide ${
                    isRightCorner ? 'text-right' : 'text-left'
                  }`}
                >
                  Phá sản
                </div>
              )}
            </div>

            {/* Lower 35%: Glossy Colored Nameplate Strip */}
            <div
              className={`h-[18px] sm:h-[26px] lg:h-[31px] flex items-center gap-1.5 border-t border-white/25 ${
                isRightCorner
                  ? 'justify-end pl-[42px] sm:pl-[62px] lg:pl-[76px] pr-2 sm:pr-3'
                  : 'justify-end flex-row-reverse pr-[42px] sm:pr-[62px] lg:pr-[76px] pl-2 sm:pl-3'
              }`}
              style={{
                background: isRightCorner
                  ? `linear-gradient(90deg, ${theme.nameFrom} 0%, ${theme.nameTo} 100%)`
                  : `linear-gradient(270deg, ${theme.nameFrom} 0%, ${theme.nameTo} 100%)`,
              }}
            >
              {/* Status Badges */}
              <div className="flex items-center gap-1 shrink-0">
                {isCurrentTurn && !player.bankrupt && (
                  <span className="px-1.5 py-[1px] rounded-full bg-[#FEF08A] text-[#451A03] text-[8px] sm:text-[10px] font-black uppercase tracking-wide shadow border border-amber-700/30">
                    Lượt
                  </span>
                )}
                {isDisconnected && !player.bankrupt && (
                  <WifiOff
                    className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-rose-100 animate-pulse drop-shadow"
                    aria-label="Mất kết nối"
                  />
                )}
                {player.bankrupt && (
                  <Skull className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white" />
                )}
                {player.inJail && (
                  <span
                    title="Hoang đảo"
                    aria-label="Đang ở Hoang đảo"
                    className="inline-flex items-center justify-center text-amber-100 bg-black/45 p-0.5 rounded-full"
                  >
                    <Lock className="w-2.5 h-2.5" aria-hidden="true" />
                  </span>
                )}
                {player.pendingTravel && (
                  <Plane className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-white animate-pulse drop-shadow" />
                )}
                {player.jailFreeCards > 0 && (
                  <KeyRound className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-amber-100 drop-shadow" />
                )}
              </div>

              <span
                className="font-display font-black text-[11px] sm:text-[15px] lg:text-[17px] leading-none truncate"
                style={{
                  color: theme.nameText,
                  textShadow:
                    theme.nameText.startsWith('#FFF') || theme.nameText.startsWith('#FAF')
                      ? '0 1px 2px rgba(0,0,0,0.6)'
                      : '0 1px 0 rgba(255,255,255,0.4)',
                }}
              >
                {player.name}
              </span>
            </div>

            {/* Slanted Inner Seat Number Crest (1, 2, 3, 4) Overlaying the Inner Bevel */}
            <div
              className={`absolute inset-y-0 w-[44px] sm:w-[66px] lg:w-[82px] flex items-center justify-center overflow-hidden ${
                isRightCorner
                  ? 'left-0 hud360-crest-right'
                  : 'right-0 hud360-crest-left'
              }`}
              style={{
                background: `linear-gradient(155deg, ${theme.crestFrom} 0%, ${theme.crestMid} 58%, ${theme.crestTo} 100%)`,
              }}
            >
              {/* Glossy Lower-Corner Specular Light Slash */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 bottom-0 h-[42%] opacity-60"
                style={{
                  background: `linear-gradient(${isRightCorner ? '155deg' : '205deg'}, transparent 32%, ${theme.crestSlash} 100%)`,
                }}
              />
              {/* Subtle Top Rim Highlight */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-white/45"
              />
              <span
                className={`font-num hud360-seat-num relative z-10 text-[24px] sm:text-[34px] lg:text-[42px] font-black leading-none ${
                  isRightCorner ? '-translate-x-[2px]' : 'translate-x-[2px]'
                }`}
              >
                {seatNumber}
              </span>
            </div>
          </div>
        </div>

        {/* OUTER CORNER: Collectible 3D Character Card Portrait Frame */}
        <div
          className="hud360-portrait-card relative shrink-0 w-[50px] h-[64px] sm:w-[78px] sm:h-[96px] lg:w-[94px] lg:h-[112px] rounded-[11px] sm:rounded-[14px] p-[2.5px] sm:p-[3px]"
          style={{ background: frameBorderStyle }}
        >
          <div className="relative w-full h-full rounded-[8.5px] sm:rounded-[11px] overflow-hidden bg-[#1B1824] flex flex-col">
            {/* Full-Bleed Rich 3D-Shaded Character Bust */}
            <div className="relative flex-1 overflow-hidden">
              <ChibiAvatarSVG
                icon={player.icon}
                color={player.color}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Bottom Status Mini Ribbon (only shown when stuck on Hoang đảo or Bankrupt) */}
            {portraitCaption && (
              <div
                className="h-[13px] sm:h-[17px] lg:h-[19px] px-1 flex items-center justify-center border-t border-white/30"
                style={{ background: ribbonBgStyle }}
              >
                <span className="font-display font-black text-[7.5px] sm:text-[9.5px] lg:text-[10.5px] leading-none text-white tracking-tight truncate drop-shadow-[0_1px_1px_rgba(0,0,0,0.75)]">
                  {portraitCaption}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

interface DiceBannerState {
  id: number;
  d1: number;
  d2: number;
  color: string;
  fading: boolean;
}

export const GameBoardView: React.FC<GameBoardViewProps> = ({
  state,
  humanId,
  botSpeed,
  soundEnabled,
  popups,
  bubbles,
  cameraPulse,
  playerMoveTimingRef,
  inspectedTileId,
  canHumanManage,
  onlineInfo,
  onToggleSpeed,
  onToggleSound,
  onOpenRules,
  onExitToHome,
  onRollDice,
  onPayJailFine,
  onUseJailCard,
  onOpenDebtModal,
  onSellAsset,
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

  const [settingsOpen, setSettingsOpen] = useState(false);
  const [diceBanner, setDiceBanner] = useState<DiceBannerState | null>(null);
  const [firstTurnBanner, setFirstTurnBanner] = useState<{
    name: string;
    color: string;
    fading: boolean;
  } | null>(null);

  const shownMatchIntroRef = useRef<string | null>(null);
  const introFadeTimerRef = useRef<number | null>(null);
  const introClearTimerRef = useRef<number | null>(null);

  const dismissFirstTurnBanner = () => {
    if (introFadeTimerRef.current !== null) {
      clearBgTimeout(introFadeTimerRef.current);
      introFadeTimerRef.current = null;
    }
    if (introClearTimerRef.current !== null) {
      clearBgTimeout(introClearTimerRef.current);
      introClearTimerRef.current = null;
    }
    setFirstTurnBanner(null);
  };

  useEffect(() => {
    return () => {
      if (introFadeTimerRef.current !== null) {
        clearBgTimeout(introFadeTimerRef.current);
      }
      if (introClearTimerRef.current !== null) {
        clearBgTimeout(introClearTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const matchKey =
      state.matchId ?? `t${state.turnNumber}-${state.players[0]?.id ?? 'p'}`;
    if (
      state.turnNumber === 1 &&
      state.turnPhase === 'await_roll' &&
      !state.winnerId &&
      currentPlayer &&
      shownMatchIntroRef.current !== matchKey
    ) {
      shownMatchIntroRef.current = matchKey;
      if (introFadeTimerRef.current !== null) {
        clearBgTimeout(introFadeTimerRef.current);
      }
      if (introClearTimerRef.current !== null) {
        clearBgTimeout(introClearTimerRef.current);
      }
      setFirstTurnBanner({
        name: currentPlayer.name,
        color: currentPlayer.color,
        fading: false,
      });
      introFadeTimerRef.current = setBgTimeout(() => {
        introFadeTimerRef.current = null;
        setFirstTurnBanner((prev) => (prev ? { ...prev, fading: true } : prev));
      }, 2600);
      introClearTimerRef.current = setBgTimeout(() => {
        introClearTimerRef.current = null;
        setFirstTurnBanner(null);
      }, 3000);
    }
    // Only trigger once per new matchId (timers managed via refs so re-renders never cancel them)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.matchId]);

  // Force-dismiss immediately as soon as any dice are rolled or turn leaves initial await_roll
  useEffect(() => {
    if (
      firstTurnBanner &&
      (state.turnPhase !== 'await_roll' ||
        cameraPulse?.kind === 'dice' ||
        state.winnerId !== null)
    ) {
      dismissFirstTurnBanner();
    }
  }, [firstTurnBanner, state.turnPhase, cameraPulse, state.winnerId]);

  const rollStateRef = useRef<'idle' | 'rolling' | 'landed'>('idle');
  const diceAtRollStartRef = useRef<[number, number]>(state.dice);
  const rollerColorRef = useRef<string>(currentPlayer?.color ?? '#38bdf8');
  const lastDicePulseIdRef = useRef<number | null>(
    cameraPulse?.kind === 'dice' ? cameraPulse.id : null,
  );
  const bannerSeqRef = useRef(0);
  const fadeTimerRef = useRef<number | null>(null);
  const clearTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (!settingsOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSettingsOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen]);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current !== null) clearBgTimeout(fadeTimerRef.current);
      if (clearTimerRef.current !== null) clearBgTimeout(clearTimerRef.current);
    };
  }, []);

  useEffect(() => {
    const activeColor = currentPlayer?.color ?? '#38bdf8';

    const showDiceBanner = (
      d1: number,
      d2: number,
      color: string,
      startedAtMs?: number,
    ) => {
      if (fadeTimerRef.current !== null) clearBgTimeout(fadeTimerRef.current);
      if (clearTimerRef.current !== null) clearBgTimeout(clearTimerRef.current);

      const elapsed =
        startedAtMs !== undefined ? Math.max(0, performance.now() - startedAtMs) : 0;
      if (elapsed >= 2300) {
        setDiceBanner(null);
        return;
      }

      const id = ++bannerSeqRef.current;
      setDiceBanner({ id, d1, d2, color, fading: elapsed >= 1750 });

      const fadeDelay = Math.max(0, 1750 - elapsed);
      const clearDelay = Math.max(0, 2300 - elapsed);

      if (fadeDelay > 0) {
        fadeTimerRef.current = setBgTimeout(() => {
          setDiceBanner((prev) => (prev && prev.id === id ? { ...prev, fading: true } : prev));
        }, fadeDelay);
      }
      clearTimerRef.current = setBgTimeout(() => {
        setDiceBanner((prev) => (prev && prev.id === id ? null : prev));
      }, clearDelay);
    };

    if (state.turnPhase === 'rolling') {
      if (rollStateRef.current === 'idle') {
        rollStateRef.current = 'rolling';
        diceAtRollStartRef.current = state.dice;
        rollerColorRef.current = activeColor;
        if (fadeTimerRef.current !== null) clearBgTimeout(fadeTimerRef.current);
        if (clearTimerRef.current !== null) clearBgTimeout(clearTimerRef.current);
        setDiceBanner(null);
      } else if (
        rollStateRef.current === 'rolling' &&
        state.dice !== diceAtRollStartRef.current
      ) {
        rollStateRef.current = 'landed';
        showDiceBanner(state.dice[0], state.dice[1], rollerColorRef.current);
      }
    } else {
      if (rollStateRef.current === 'rolling') {
        rollStateRef.current = 'idle';
        showDiceBanner(state.dice[0], state.dice[1], rollerColorRef.current);
      } else if (rollStateRef.current === 'landed') {
        rollStateRef.current = 'idle';
      } else if (
        cameraPulse?.kind === 'dice' &&
        cameraPulse.id !== lastDicePulseIdRef.current
      ) {
        showDiceBanner(
          state.dice[0],
          state.dice[1],
          activeColor,
          cameraPulse.startedAtMs,
        );
      }
    }

    if (cameraPulse?.kind === 'dice') {
      lastDicePulseIdRef.current = cameraPulse.id;
    }
  }, [state.turnPhase, state.dice, cameraPulse, currentPlayer?.color]);

  // Responsive Non-Overlapping 4 Corner Anchors:
  // Mobile (<640px): Top cards sit neatly BELOW top gear button (top-[52px]),
  //                  Bottom cards sit cleanly flush to the bottom edge.
  // Desktop (>=640px): True 4 corners matching 360mobi seats & 3D cash stacks.
  const cornerPositions = [
    'bottom-2 right-2 sm:bottom-3 sm:right-3',
    'bottom-2 left-2 sm:bottom-3 sm:left-3',
    'top-[52px] left-2 sm:top-3 sm:left-3',
    'top-[52px] right-2 sm:top-3 sm:right-3',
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
    <div className="relative w-screen h-[100dvh] overflow-hidden select-none">
      {/* FULL-SCREEN 32-TILE 9x9 DIAMOND MINIATURE WORLD 3D CANVAS */}
      <Board3DScene
        state={state}
        botSpeed={botSpeed}
        travelMode={isHumanTravelMode}
        worldCupMode={isHumanOwnTilePickMode}
        worldCupOwnerId={isHumanOwnTilePickMode ? humanId : null}
        cameraPulse={cameraPulse}
        playerMoveTimingRef={playerMoveTimingRef}
        onSelectTile={handleBoardTileClick}
      />

      {/* FLOATING COMMERCIAL MOBILE GAME HUD LAYER */}
      <div className="pointer-events-none fixed inset-0 z-20">
        {/* CLICK-AWAY BACKDROP WHEN SETTINGS MENU IS OPEN */}
        {settingsOpen && (
          <div
            className="pointer-events-auto fixed inset-0 z-30"
            onClick={() => setSettingsOpen(false)}
            aria-hidden="true"
          />
        )}

        {/* TOP-CENTER COMPACT SETTINGS (GEAR) BUTTON & DROPDOWN MENU */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-2 sm:top-3 left-1/2 -translate-x-1/2 z-40 flex flex-col items-center"
        >
          <button
            type="button"
            onClick={() => setSettingsOpen((prev) => !prev)}
            title="Cài đặt"
            aria-label="Mở menu cài đặt"
            aria-expanded={settingsOpen}
            aria-haspopup="menu"
            className="pointer-events-auto game-wood-pill w-10 h-10 sm:w-11 sm:h-11 rounded-full flex items-center justify-center text-[#FFF8EB] hover:text-amber-300 transition cursor-pointer"
          >
            <Settings
              className={`w-5 h-5 transition-transform duration-200 ${
                settingsOpen ? 'rotate-90 text-amber-300' : ''
              }`}
              aria-hidden="true"
            />
          </button>

          {settingsOpen && (
            <div
              role="menu"
              aria-label="Menu cài đặt"
              className="pointer-events-auto mt-2 w-[224px] rounded-2xl game-wood-pill p-2 flex flex-col gap-1 text-xs animate-modal-pop"
            >
              {onlineInfo && (
                <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-black/25 border border-[#C99846]/35">
                  <span className="inline-flex items-center gap-1.5 font-bold text-[#E5C99C]">
                    {onlineInfo.connectionStatus === 'connected' ? (
                      <Wifi className="w-3.5 h-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
                    ) : (
                      <WifiOff className="w-3.5 h-3.5 text-amber-300 animate-pulse shrink-0" aria-hidden="true" />
                    )}
                    Mã phòng
                  </span>
                  <span className="font-num px-2 py-0.5 rounded-md bg-amber-400 text-[#3B1D06] text-[11px] font-black tracking-wider">
                    {onlineInfo.roomCode}
                  </span>
                </div>
              )}

              <button
                type="button"
                role="menuitem"
                onClick={onToggleSpeed}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[#FFF8EB] hover:bg-white/10 transition cursor-pointer font-bold"
              >
                <span className="inline-flex items-center gap-2">
                  <FastForward className="w-4 h-4 text-amber-300 shrink-0" aria-hidden="true" />
                  Tốc độ Bot
                </span>
                <span
                  className={`font-num px-2 py-0.5 rounded-full text-[11px] font-black ${
                    botSpeed === 2
                      ? 'bg-amber-400 text-[#3B1D06]'
                      : 'bg-white/15 text-[#FFF8EB]'
                  }`}
                >
                  {botSpeed}x
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={onToggleSound}
                className="w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-[#FFF8EB] hover:bg-white/10 transition cursor-pointer font-bold"
              >
                <span className="inline-flex items-center gap-2">
                  {soundEnabled ? (
                    <Volume2 className="w-4 h-4 text-emerald-300 shrink-0" aria-hidden="true" />
                  ) : (
                    <VolumeX className="w-4 h-4 text-[#A68B6B] shrink-0" aria-hidden="true" />
                  )}
                  Âm thanh
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-black ${
                    soundEnabled
                      ? 'bg-emerald-500/25 text-emerald-200'
                      : 'bg-white/10 text-[#C7B299]'
                  }`}
                >
                  {soundEnabled ? 'Bật' : 'Tắt'}
                </span>
              </button>

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setSettingsOpen(false);
                  onOpenRules();
                }}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-[#FFF8EB] hover:bg-white/10 hover:text-amber-200 transition cursor-pointer font-bold"
              >
                <BookOpen className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
                Luật chơi
              </button>

              <div className="h-px bg-[#C99846]/30 my-0.5" />

              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setSettingsOpen(false);
                  onExitToHome();
                }}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl text-rose-200 hover:bg-rose-500/25 transition cursor-pointer font-extrabold"
              >
                <LogOut className="w-4 h-4 text-rose-300 shrink-0" aria-hidden="true" />
                Thoát ván
              </button>
            </div>
          )}
        </div>

        {/* MATCH START FIRST-PLAYER ANNOUNCEMENT (1.2s) */}
        {firstTurnBanner && !state.winnerId && (
          <div
            aria-live="polite"
            className={`pointer-events-none absolute top-[44%] left-1/2 -translate-x-1/2 -translate-y-1/2 z-40 transition-all duration-350 ${
              firstTurnBanner.fading
                ? 'opacity-0 scale-95 -translate-y-1'
                : 'opacity-100 scale-100'
            }`}
          >
            <div
              className="animate-modal-pop game-wood-pill px-5 sm:px-6 py-2.5 rounded-full border-[2.5px] flex items-center gap-2.5 shadow-[0_12px_30px_rgba(0,0,0,0.52)]"
              style={{
                borderColor: firstTurnBanner.color,
                boxShadow: `0 0 24px ${firstTurnBanner.color}AA, 0 10px 26px rgba(0,0,0,0.5)`,
              }}
            >
              <span
                className="w-3.5 h-3.5 rounded-full border-2 border-white shrink-0 shadow"
                style={{ backgroundColor: firstTurnBanner.color }}
              />
              <span className="font-display font-black text-sm sm:text-lg text-[#FFF8EB] whitespace-nowrap drop-shadow">
                {firstTurnBanner.name} đi trước!
              </span>
            </div>
          </div>
        )}

        {/* COLOR-THEMED CIRCULAR DICE TOTAL MEDALLION AT TOP-CENTER */}
        {diceBanner && (() => {
          const total = diceBanner.d1 + diceBanner.d2;
          const isDouble = diceBanner.d1 === diceBanner.d2;
          const c = diceBanner.color;
          return (
            <div
              aria-live="polite"
              className={`pointer-events-none absolute top-[116px] sm:top-[64px] left-1/2 -translate-x-1/2 z-30 transition-all duration-500 ${
                diceBanner.fading
                  ? 'opacity-0 -translate-y-2 scale-95'
                  : 'opacity-100 translate-y-0 scale-100'
              }`}
            >
              <div
                key={diceBanner.id}
                className="animate-dice-total-pop flex flex-col items-center"
              >
                <div
                  className={`relative w-[74px] h-[74px] sm:w-[92px] sm:h-[92px] rounded-full border-[3.5px] sm:border-[4px] border-white flex items-center justify-center ${
                    isDouble
                      ? 'ring-[4px] ring-amber-300 animate-dice-double-shine'
                      : ''
                  }`}
                  style={{
                    background: `radial-gradient(circle at 32% 26%, rgba(255,255,255,0.45) 0%, ${c} 42%, rgba(15,23,42,0.72) 130%)`,
                    backgroundColor: c,
                    boxShadow: isDouble
                      ? `0 0 28px rgba(250, 204, 21, 0.95), 0 0 18px ${c}, 0 8px 20px rgba(0, 0, 0, 0.45), inset 0 3px 6px rgba(255, 255, 255, 0.55)`
                      : `0 0 22px ${c}CC, 0 8px 18px rgba(0, 0, 0, 0.42), inset 0 3px 6px rgba(255, 255, 255, 0.5)`,
                  }}
                >
                  {/* Glossy specular highlight crescent */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1.5 left-3 right-3 h-5 rounded-full bg-gradient-to-b from-white/55 to-transparent"
                  />
                  <span className="font-num font-black leading-none tracking-tight text-[38px] sm:text-[50px] dice-badge-num relative z-10">
                    {total}
                  </span>
                </div>

                {isDouble && (
                  <span className="-mt-3 relative z-20 px-3.5 py-0.5 rounded-full bg-gradient-to-b from-[#FEF08A] via-[#FACC15] to-[#D97706] border-2 border-white text-[#3B1706] font-display font-black text-xs sm:text-sm uppercase tracking-wider shadow-[0_4px_12px_rgba(0,0,0,0.45)] whitespace-nowrap">
                    ĐÔI!
                  </span>
                )}
              </div>
            </div>
          );
        })()}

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
              />
            </div>
          );
        })}

        {/* IN-BOARD LOWER CENTER: CHUNKY 3D CARTOON PHYSICAL "ĐỔ" BUTTON */}
        <div
          onPointerDown={(e) => e.stopPropagation()}
          className="absolute top-[58%] sm:top-[60%] left-1/2 -translate-x-1/2 -translate-y-1/2 z-30 flex flex-col items-center gap-2"
        >
          {isHumanTravelMode && (
            <div className="pointer-events-auto game-wood-pill rounded-full px-4 sm:px-5 py-2 border-2 border-sky-400 text-[#FFF8EB] font-display font-black text-xs flex items-center gap-2 shadow-xl animate-bounce">
              <Plane className="w-4 h-4 text-sky-300" aria-hidden="true" />
              Chọn ô bay tới
            </div>
          )}

          {isHumanWorldCupMode && (
            <div className="pointer-events-auto game-wood-pill rounded-full px-4 sm:px-5 py-2 border-2 border-amber-400 text-[#FFF8EB] font-display font-black text-xs flex items-center gap-2 shadow-xl animate-bounce">
              <Trophy className="w-4 h-4 text-amber-300" aria-hidden="true" />
              Triển Lãm · Chọn ô ×2
            </div>
          )}

          {isHumanBoostMode && (
            <div className="pointer-events-auto game-wood-pill rounded-full px-4 sm:px-5 py-2 border-2 border-pink-400 text-[#FFF8EB] font-display font-black text-xs flex items-center gap-2 shadow-xl animate-bounce">
              <Sparkles className="w-4 h-4 text-pink-300" aria-hidden="true" />
              Đội Giá · Chọn ô ×2
            </div>
          )}

          {isHumanTurn && state.turnPhase === 'await_roll' && (
            <div className="relative flex items-center justify-center">
              <span
                className="pointer-events-none absolute -inset-2 rounded-full border-[3px] border-amber-300/80 animate-roll-halo"
                aria-hidden="true"
              />
              <button
                type="button"
                onClick={onRollDice}
                aria-label="Tung xúc xắc"
                className="pointer-events-auto relative game-btn-roll w-20 h-20 sm:w-24 sm:h-24 rounded-full font-display text-white font-black text-xl sm:text-2xl tracking-wider cursor-pointer flex flex-col items-center justify-center select-none"
              >
                <span className="drop-shadow-[0_2px_2px_rgba(80,7,36,0.75)]">
                  ĐỔ
                </span>
              </button>
            </div>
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
                  className="game-btn-gold font-num inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-full font-black text-xs disabled:opacity-40 cursor-pointer"
                >
                  <Coins className="w-3.5 h-3.5" aria-hidden="true" />
                  Trả {formatMoney(JAIL_FINE)}
                </button>
                {human.jailFreeCards > 0 && (
                  <button
                    type="button"
                    onClick={onUseJailCard}
                    className="game-btn-emerald inline-flex items-center gap-1.5 min-h-[42px] px-3.5 rounded-full font-display font-black text-xs cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5" aria-hidden="true" />
                    Thẻ Thoát
                  </button>
                )}
              </div>
            )}

          {state.turnPhase === 'debt_resolution' &&
            state.debt?.playerId === humanId && (
              <button
                type="button"
                onClick={onOpenDebtModal}
                className="pointer-events-auto game-btn-crimson font-num min-h-[48px] px-6 py-3 rounded-full font-black text-sm cursor-pointer"
              >
                Trả nợ ({formatMoney(human.cash)})
              </button>
            )}
        </div>
      </div>

      {/* CLICKED TILE TITLE DEED MODAL (360mobi Inspect Card) */}
      {inspectedTile && !isHumanTravelMode && !isHumanOwnTilePickMode && (
        <div
          className="fixed inset-0 z-40 bg-[#2B1D16]/48 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4"
          onClick={() => onSelectTile(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[476px] animate-modal-pop"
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
              distanceSteps={
                human
                  ? (inspectedTile.id - human.position + state.tiles.length) %
                    state.tiles.length
                  : null
              }
              canSell={Boolean(
                canHumanManage &&
                  onSellAsset &&
                  inspectedOwner?.id === humanId,
              )}
              onSellAsset={
                onSellAsset
                  ? (tileIndex, levelsToSell, sellLand) => {
                      onSellAsset(tileIndex, levelsToSell, sellLand);
                      if (sellLand) onSelectTile(null);
                    }
                  : undefined
              }
              onClose={() => onSelectTile(null)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
