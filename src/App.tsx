import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BuyoutModal,
  BuyPropertyModal,
  CardModal,
  PropertyManagerModal,
  QuickRulesModal,
  UpgradePropertyModal,
} from './components/ActionModals';
import { AuthModal } from './components/AuthModal';
import { Background3DCanvas } from './components/board3d/Background3DCanvas';
import {
  CameraPulseEvent,
  PlayerMoveTiming,
} from './components/board3d/Board3DScene';
import { clearBgTimeout, setBgTimeout } from './engine/backgroundTimer';
import { GameBoardView } from './components/GameBoardView';
import { GuestProfileData } from './components/LandingView';
import { StartFlow } from './components/StartFlow';
import { VictoryModal } from './components/VictoryModal';
import {
  PLAYER_COLOR_OPTIONS,
  TOKEN_ICON_OPTIONS,
} from './components/TokenIcon';
import { BOARD_LENGTH, createDeck, MAPS } from './data/maps';
import {
  botChooseAssetToSell,
  botChooseHighlightTile,
  botChooseTravelTarget,
  botDecideBuyout,
  botDecideInitialPurchase,
  botDecideJailAction,
  botDecideUpgrade,
} from './engine/botAI';
import {
  calculateBuyoutCost,
  calculateNetWorth,
  calculateRent,
  calculateRepairCost,
  canBuyoutTile,
  canInitialPurchase,
  checkVictory,
  createInitialProperties,
  findNearestTileOfType,
  formatMoney,
  getInitialPurchaseCost,
  getOwnedTiles,
  getUpgradeOptions,
  GO_BONUS,
  isFirstTurnJailSkipped,
  isPurchasable,
  JAIL_FINE,
  JAIL_TILE,
  LANDMARK_LEVEL,
  liquidateToPayDebt,
  MAX_JAIL_TURNS,
  rollDicePair,
  sellPropertyLevels,
  STARTING_CASH,
} from './engine/rules';
import { sound } from './engine/sound';
import { useSupabaseAccount } from './hooks/useSupabaseAccount';
import {
  PeerConnectionStatus,
  PeerMultiplayerManager,
} from './network/peerMultiplayer';
import {
  BotPersonality,
  CashPopup,
  GameLogEntry,
  GameSetupConfig,
  GameState,
  MapId,
  Player,
  PropertyState,
  SpeechBubble,
  TokenIconId,
} from './types/game';
import { RoomSnapshot } from './types/multiplayer';

const HUMAN_ID = 'player-human';
const BOT_NAMES = ['Bot Minh', 'Bot Lan', 'Bot Khôi'];
const STORAGE_KEY = 'co-ty-phu-360mobi-state-v3';

interface SavedSessionV2 {
  version: 'v3-sell-direct';
  setupConfig: GameSetupConfig;
  gameState: GameState;
}

function isMatchingCurrentTiles(state: GameState): boolean {
  const latest = MAPS[state.mapId]?.tiles;
  if (!latest || state.tiles?.length !== latest.length) return false;
  return (
    state.tiles[1]?.price === latest[1].price &&
    state.tiles[29]?.name === latest[29].name &&
    state.tiles[31]?.price === latest[31].price
  );
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function createInitialGameState(config: GameSetupConfig): GameState {
  const tiles = MAPS[config.mapId].tiles;
  const availableColors = PLAYER_COLOR_OPTIONS.map((c) => c.hex).filter(
    (hex) => hex !== config.playerColor,
  );
  const availableIcons = TOKEN_ICON_OPTIONS.map((i) => i.id).filter(
    (id) => id !== config.playerIcon,
  );

  const players: Player[] = [
    {
      id: HUMAN_ID,
      name: config.playerName,
      isBot: false,
      color: config.playerColor,
      icon: config.playerIcon,
      cash: STARTING_CASH,
      position: 0,
      passStartCount: 0,
      inJail: false,
      jailTurns: 0,
      jailFreeCards: 0,
      pendingTravel: false,
      bankrupt: false,
    },
  ];

  for (let i = 0; i < config.botCount; i++) {
    players.push({
      id: `bot-${i + 1}`,
      name: BOT_NAMES[i] ?? `Bot ${i + 1}`,
      isBot: true,
      personality: config.botPersonality,
      color: availableColors[i % availableColors.length],
      icon: availableIcons[i % availableIcons.length],
      cash: STARTING_CASH,
      position: 0,
      passStartCount: 0,
      inJail: false,
      jailTurns: 0,
      jailFreeCards: 0,
      pendingTravel: false,
      bankrupt: false,
    });
  }

  const firstPlayerIndex = Math.floor(Math.random() * players.length);
  const firstPlayer = players[firstPlayerIndex];

  return {
    mapId: config.mapId,
    tiles,
    properties: createInitialProperties(tiles),
    players,
    currentPlayerIndex: firstPlayerIndex,
    turnPhase: 'await_roll',
    dice: [5, 2],
    consecutiveDoubles: 0,
    rolledDoublesThisTurn: false,
    worldCupTileId: null,
    pendingBuyTileId: null,
    pendingUpgradeTileId: null,
    pendingBuyoutTileId: null,
    activeCard: null,
    debt: null,
    chanceDeck: createDeck('chance', config.mapId),
    communityDeck: createDeck('community', config.mapId),
    logs: [
      {
        id: makeId('log'),
        text: `${firstPlayer.name} đi trước!`,
        tone: 'highlight',
      },
    ],
    winnerId: null,
    winnerReason: null,
    turnNumber: 1,
    matchId: makeId('match'),
  };
}

function prependLog(
  logs: GameLogEntry[],
  text: string,
  tone: GameLogEntry['tone'] = 'neutral',
): GameLogEntry[] {
  return [{ id: makeId('log'), text, tone }, ...logs].slice(0, 30);
}

function getNextActivePlayerIndex(
  players: Player[],
  fromIndex: number,
): number {
  const n = players.length;
  for (let offset = 1; offset <= n; offset++) {
    const idx = (fromIndex + offset) % n;
    if (!players[idx].bankrupt) return idx;
  }
  return fromIndex;
}

function applyVictoryIfReached(state: GameState): GameState {
  const victory = checkVictory(state.players, state.tiles, state.properties);
  if (!victory) return state;
  sound.playVictory();
  return {
    ...state,
    winnerId: victory.winnerId,
    winnerReason: victory.reason,
    turnPhase: 'game_over',
    pendingBuyTileId: null,
    pendingUpgradeTileId: null,
    pendingBuyoutTileId: null,
    activeCard: null,
    debt: null,
  };
}

function executeBankruptcy(
  state: GameState,
  bankruptId: string,
  _creditorId: string | null,
  reason: string,
): GameState {
  const bankruptPlayer = state.players.find((p) => p.id === bankruptId);
  if (!bankruptPlayer || bankruptPlayer.bankrupt) return state;

  const nextProperties: Record<number, PropertyState> = { ...state.properties };
  let nextWorldCup = state.worldCupTileId;

  // On bankruptcy, sell/return all properties & houses back to bank (never transfer to creditor)
  for (const key of Object.keys(nextProperties)) {
    const tileId = Number(key);
    const prop = nextProperties[tileId];
    if (prop.ownerId === bankruptId) {
      nextProperties[tileId] = {
        ownerId: null,
        houses: 0,
        rentBoost: 1,
      };
      if (nextWorldCup === tileId) nextWorldCup = null;
    }
  }

  const nextPlayers = state.players.map((p) => {
    if (p.id === bankruptId) {
      return {
        ...p,
        cash: 0,
        jailFreeCards: 0,
        inJail: false,
        pendingTravel: false,
        bankrupt: true,
      };
    }
    return p;
  });

  const updated: GameState = {
    ...state,
    players: nextPlayers,
    properties: nextProperties,
    worldCupTileId: nextWorldCup,
    debt: null,
    logs: prependLog(
      state.logs,
      `${bankruptPlayer.name} phá sản (${reason})!`,
      'negative',
    ),
  };

  return applyVictoryIfReached(updated);
}

function liquidateBotIfNeeded(
  state: GameState,
  botId: string,
  creditorId: string | null,
  reason: string,
): { state: GameState; bankrupt: boolean } {
  const bot = state.players.find((p) => p.id === botId);
  if (!bot || bot.cash >= 0) return { state, bankrupt: false };

  const liq = liquidateToPayDebt(
    botId,
    state.tiles,
    state.properties,
    state.players,
    state.worldCupTileId,
    botChooseAssetToSell,
  );

  let nextLogs = state.logs;
  for (const sold of liq.soldTiles) {
    const tileName = state.tiles[sold.tileId]?.shortName ?? `Ô ${sold.tileId}`;
    const logText = sold.soldLand
      ? `${bot.name} bán đứt ${tileName} (+${formatMoney(sold.refund)})`
      : `${bot.name} bán ${sold.soldLevels} nhà tại ${tileName} (+${formatMoney(sold.refund)})`;
    nextLogs = prependLog(nextLogs, logText, 'neutral');
  }

  const working: GameState = {
    ...state,
    properties: liq.properties,
    players: liq.players,
    worldCupTileId: liq.worldCupTileId,
    logs: nextLogs,
  };

  if (liq.stillInDebt) {
    sound.playBankrupt();
    const afterBankrupt = executeBankruptcy(working, botId, creditorId, reason);
    return { state: afterBankrupt, bankrupt: true };
  }

  return { state: working, bankrupt: false };
}

export default function App() {
  // Always open on startup flow (AuthGate / LandingView) instead of auto-resuming an old offline match
  const [setupConfig, setSetupConfig] = useState<GameSetupConfig | null>(null);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [isGuest, setIsGuest] = useState(false);
  const [guestProfile, setGuestProfile] = useState<GuestProfileData>({
    name: 'Khách',
    color: PLAYER_COLOR_OPTIONS[0].hex,
    icon: 'crown',
  });

  const [botSpeed, setBotSpeed] = useState<1 | 2>(1);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [popups, setPopups] = useState<CashPopup[]>([]);
  const [bubbles, setBubbles] = useState<SpeechBubble[]>([]);
  const [cameraPulse, setCameraPulse] = useState<CameraPulseEvent | null>(null);

  const [inspectedTileId, setInspectedTileId] = useState<number | null>(null);
  const [showManageModal, setShowManageModal] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);
  const [homeResetKey, setHomeResetKey] = useState(0);

  // Zero-Server PeerJS Host-Authoritative Online Multiplayer state
  const [onlineStatus, setOnlineStatus] =
    useState<PeerConnectionStatus>('idle');
  const [activeRoom, setActiveRoom] = useState<RoomSnapshot | null>(null);
  const [onlinePlayerId, setOnlinePlayerId] = useState<string | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const [onlineModalReady, setOnlineModalReady] = useState(true);
  const peerMgrRef = useRef<PeerMultiplayerManager | null>(null);
  const prevOnlineStateRef = useRef<GameState | null>(null);
  const onlineArrivalTimerRef = useRef<number | null>(null);
  const onlineArrivalDeadlineRef = useRef<number | null>(null);
  const onlineArrivalFlushRef = useRef<(() => void) | null>(null);
  const playerMoveTimingRef = useRef<Record<string, PlayerMoveTiming>>({});

  const stateRef = useRef<GameState | null>(null);
  stateRef.current = gameState;

  const botSpeedRef = useRef<1 | 2>(1);
  botSpeedRef.current = botSpeed;

  const sessionRef = useRef(0);

  const triggerCameraPulse = useCallback(
    (kind: 'dice' | 'landmark', startedAtMs?: number) => {
      setCameraPulse({
        id: Date.now() + Math.random(),
        kind,
        startedAtMs: startedAtMs ?? performance.now(),
      });
    },
    [],
  );

  const pushCashPopup = useCallback((playerId: string, amount: number) => {
    if (amount === 0) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const id = makeId('pop');
    setPopups((prev) => [...prev, { id, playerId, amount }]);
    setBgTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 1550);
  }, []);

  const pushSpeechBubble = useCallback((playerId: string, text?: string) => {
    if (!text) return;
    if (typeof document !== 'undefined' && document.hidden) return;
    const id = makeId('bub');
    setBubbles((prev) => [
      ...prev.filter((b) => b.playerId !== playerId),
      { id, playerId, text },
    ]);
    setBgTimeout(() => {
      setBubbles((prev) => prev.filter((b) => b.id !== id));
    }, 2400);
  }, []);

  const sleep = useCallback(
    (ms: number) =>
      new Promise<boolean>((resolve) => {
        const mySession = sessionRef.current;
        setBgTimeout(() => {
          resolve(sessionRef.current === mySession);
        }, Math.max(40, Math.round(ms / botSpeedRef.current)));
      }),
    [],
  );

  const sleepExact = useCallback(
    (ms: number) =>
      new Promise<boolean>((resolve) => {
        const mySession = sessionRef.current;
        if (ms <= 0) {
          resolve(sessionRef.current === mySession);
          return;
        }
        setBgTimeout(() => {
          resolve(sessionRef.current === mySession);
        }, Math.round(ms));
      }),
    [],
  );

  const handleToggleSound = () => {
    const next = !soundEnabled;
    sound.enabled = next;
    setSoundEnabled(next);
  };

  const ensurePeerManager = useCallback(() => {
    if (peerMgrRef.current) return peerMgrRef.current;
    const mgr = new PeerMultiplayerManager({
      onStatusChange: (st) => setOnlineStatus(st),
      onRoomChange: (room, playerId, eventAgeMs = 0) => {
        if (!room) {
          prevOnlineStateRef.current = null;
          playerMoveTimingRef.current = {};
          if (onlineArrivalTimerRef.current !== null) {
            clearBgTimeout(onlineArrivalTimerRef.current);
            onlineArrivalTimerRef.current = null;
          }
          onlineArrivalDeadlineRef.current = null;
          onlineArrivalFlushRef.current = null;
          setOnlineModalReady(true);
          setActiveRoom(null);
          setOnlinePlayerId(null);
          setShowManageModal(false);
          return;
        }
        const prevOnline = prevOnlineStateRef.current;
        const nextOnline = room.gameState;
        const safeAgeMs = Math.max(0, eventAgeMs);
        const eventStartPerfMs = performance.now() - safeAgeMs;

        if (!prevOnline || !nextOnline || prevOnline.matchId !== nextOnline.matchId) {
          playerMoveTimingRef.current = {};
        }

        if (prevOnline && nextOnline && prevOnline.matchId === nextOnline.matchId) {
          const rolledThisUpdate =
            prevOnline.turnPhase === 'await_roll' &&
            (prevOnline.dice[0] !== nextOnline.dice[0] ||
              prevOnline.dice[1] !== nextOnline.dice[1] ||
              prevOnline.logs[0]?.id !== nextOnline.logs[0]?.id);

          let maxArrivalMs = 0;
          const pendingCashChanges: { playerId: string; delta: number }[] = [];

          for (const p of nextOnline.players) {
            const oldP = prevOnline.players.find((o) => o.id === p.id);
            if (oldP && p.cash !== oldP.cash) {
              pendingCashChanges.push({
                playerId: p.id,
                delta: p.cash - oldP.cash,
              });
            }
            if (oldP && p.position !== oldP.position) {
              const isFlight = oldP.pendingTravel && !p.pendingTravel;
              if (isFlight) {
                playerMoveTimingRef.current[p.id] = {
                  eventTimeMs: eventStartPerfMs,
                  gateTimeMs: 0,
                };
                maxArrivalMs = Math.max(
                  maxArrivalMs,
                  Math.round(340 / botSpeedRef.current) + 150,
                );
              } else {
                const fwd = (p.position - oldP.position + BOARD_LENGTH) % BOARD_LENGTH;
                const bwd = (oldP.position - p.position + BOARD_LENGTH) % BOARD_LENGTH;
                const steps = bwd > 0 && bwd <= 4 && fwd > 12 ? bwd : fwd;
                const diceWaitMs = rolledThisUpdate
                  ? Math.round(780 / botSpeedRef.current)
                  : 0;
                playerMoveTimingRef.current[p.id] = {
                  eventTimeMs: eventStartPerfMs,
                  gateTimeMs: diceWaitMs > 0 ? eventStartPerfMs + diceWaitMs : 0,
                };
                maxArrivalMs = Math.max(
                  maxArrivalMs,
                  diceWaitMs + steps * Math.round(105 / botSpeedRef.current) + 170,
                );
              }
            }
          }

          const flushCashChanges = () => {
            for (const c of pendingCashChanges) {
              pushCashPopup(c.playerId, c.delta);
              if (c.delta > 0) sound.playCashIn();
              else sound.playCashOut();
            }
          };

          const remainingArrivalMs = Math.max(0, maxArrivalMs - safeAgeMs);

          if (remainingArrivalMs > 0) {
            if (onlineArrivalTimerRef.current !== null) {
              clearBgTimeout(onlineArrivalTimerRef.current);
            }
            setOnlineModalReady(false);
            const finishArrival = () => {
              if (onlineArrivalTimerRef.current !== null) {
                clearBgTimeout(onlineArrivalTimerRef.current);
                onlineArrivalTimerRef.current = null;
              }
              onlineArrivalDeadlineRef.current = null;
              onlineArrivalFlushRef.current = null;
              flushCashChanges();
              setOnlineModalReady(true);
            };
            onlineArrivalDeadlineRef.current = performance.now() + remainingArrivalMs;
            onlineArrivalFlushRef.current = finishArrival;
            onlineArrivalTimerRef.current = setBgTimeout(
              finishArrival,
              remainingArrivalMs,
            );
          } else {
            if (onlineArrivalTimerRef.current !== null) {
              clearBgTimeout(onlineArrivalTimerRef.current);
              onlineArrivalTimerRef.current = null;
            }
            onlineArrivalDeadlineRef.current = null;
            onlineArrivalFlushRef.current = null;
            if (safeAgeMs < 1500) {
              flushCashChanges();
            }
            setOnlineModalReady(true);
          }

          if (rolledThisUpdate) {
            if (safeAgeMs < 400) {
              sound.playDiceRoll();
            }
            triggerCameraPulse('dice', eventStartPerfMs);
          }
          if (
            prevOnline.turnPhase !== 'game_over' &&
            nextOnline.turnPhase === 'game_over'
          ) {
            sound.playVictory();
          }
        }
        prevOnlineStateRef.current = nextOnline;
        setActiveRoom(room);
        setOnlinePlayerId(playerId);
      },
      onError: (message) => {
        setOnlineError(message);
        window.setTimeout(() => setOnlineError(null), 3500);
      },
      onTradeResult: (accepted, reason) => {
        if (!accepted) {
          setOnlineError(reason);
          window.setTimeout(() => setOnlineError(null), 3000);
        }
      },
    });
    peerMgrRef.current = mgr;
    return mgr;
  }, [pushCashPopup, triggerCameraPulse]);

  // Auto-reconnect seamlessly via sessionStorage if Host or Guest refreshed mid-room
  useEffect(() => {
    const mgr = ensurePeerManager();
    mgr.restoreStoredSession();
    const onVisibilityChange = () => {
      if (
        !document.hidden &&
        onlineArrivalDeadlineRef.current !== null &&
        performance.now() >= onlineArrivalDeadlineRef.current
      ) {
        onlineArrivalFlushRef.current?.();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (onlineArrivalTimerRef.current !== null) {
        clearBgTimeout(onlineArrivalTimerRef.current);
        onlineArrivalTimerRef.current = null;
      }
      onlineArrivalDeadlineRef.current = null;
      onlineArrivalFlushRef.current = null;
      peerMgrRef.current?.cleanup(false);
      peerMgrRef.current = null;
    };
  }, [ensurePeerManager]);

  const handleExitLobby = useCallback(() => {
    peerMgrRef.current?.cleanup(true);
    setActiveRoom(null);
    setOnlinePlayerId(null);
    setOnlineError(null);
  }, []);

  const handleStartGame = (config: GameSetupConfig) => {
    sessionRef.current += 1;
    playerMoveTimingRef.current = {};
    const freshState = createInitialGameState(config);
    setSetupConfig(config);
    setGameState(freshState);
    setShowManageModal(false);
    setShowRulesModal(false);
    setInspectedTileId(null);
    setPopups([]);
    setBubbles([]);
    setCameraPulse(null);
  };

  const handleExitToHome = () => {
    sessionRef.current += 1;
    playerMoveTimingRef.current = {};
    peerMgrRef.current?.leaveRoom();
    setGameState(null);
    setSetupConfig(null);
    setActiveRoom(null);
    setOnlinePlayerId(null);
    setOnlineError(null);
    setShowManageModal(false);
    setShowRulesModal(false);
    setInspectedTileId(null);
    setPopups([]);
    setBubbles([]);
    setCameraPulse(null);
    setHomeResetKey((k) => k + 1);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
      window.sessionStorage.removeItem('co-ty-phu-peer-session-v1');
    } catch {
      // ignore storage errors
    }
  };

  // Auto-reset if HMR preserved an older economy state (e.g. old 2M tiles)
  useEffect(() => {
    if (!gameState) return;
    if (!isMatchingCurrentTiles(gameState)) {
      sessionRef.current += 1;
      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }
      if (setupConfig) {
        setGameState(createInitialGameState(setupConfig));
      } else {
        setGameState(null);
      }
    }
  }, [gameState, setupConfig]);

  // Persist active v2 (10M) game state cleanly under STORAGE_KEY
  useEffect(() => {
    try {
      if (!gameState || !setupConfig || gameState.turnPhase === 'game_over') {
        window.localStorage.removeItem(STORAGE_KEY);
        return;
      }
      if (gameState.turnPhase === 'rolling' || gameState.turnPhase === 'moving') {
        return;
      }
      const payload: SavedSessionV2 = {
        version: 'v3-sell-direct',
        setupConfig,
        gameState,
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // ignore quota / private mode errors
    }
  }, [gameState, setupConfig]);

  const advanceToNextPlayer = useCallback((current: GameState): GameState => {
    const checked = applyVictoryIfReached(current);
    if (checked.turnPhase === 'game_over') return checked;

    const nextIdx = getNextActivePlayerIndex(
      checked.players,
      checked.currentPlayerIndex,
    );
    const nextPlayer = checked.players[nextIdx];
    const nextTurnNumber =
      nextIdx <= checked.currentPlayerIndex
        ? checked.turnNumber + 1
        : checked.turnNumber;

    // 360mobi Tile 24 Du Lịch: if next player has pendingTravel, start turn directly in await_travel!
    const nextPhase = nextPlayer?.pendingTravel ? 'await_travel' : 'await_roll';

    return {
      ...checked,
      currentPlayerIndex: nextIdx,
      turnPhase: nextPhase,
      consecutiveDoubles: 0,
      rolledDoublesThisTurn: false,
      pendingBuyTileId: null,
      pendingUpgradeTileId: null,
      pendingBuyoutTileId: null,
      activeCard: null,
      debt: null,
      turnNumber: nextTurnNumber,
    };
  }, []);

  const finalizeAfterLandingAction = useCallback(
    (state: GameState): GameState => {
      if (state.turnPhase === 'debt_resolution') return state;
      const checked = applyVictoryIfReached(state);
      if (checked.turnPhase === 'game_over') return checked;

      const activePlayer = checked.players[checked.currentPlayerIndex];
      if (!activePlayer || activePlayer.bankrupt) {
        return advanceToNextPlayer(checked);
      }

      if (
        checked.rolledDoublesThisTurn &&
        !activePlayer.inJail &&
        !activePlayer.pendingTravel
      ) {
        return {
          ...checked,
          turnPhase: 'await_roll',
          rolledDoublesThisTurn: false,
          pendingBuyTileId: null,
          pendingUpgradeTileId: null,
          pendingBuyoutTileId: null,
          activeCard: null,
          logs: prependLog(
            checked.logs,
            `${activePlayer.name} tung đôi!`,
            'highlight',
          ),
        };
      }

      if (!activePlayer.isBot) {
        return {
          ...checked,
          turnPhase: 'turn_end',
          pendingBuyTileId: null,
          pendingUpgradeTileId: null,
          pendingBuyoutTileId: null,
          activeCard: null,
        };
      }

      return advanceToNextPlayer(checked);
    },
    [advanceToNextPlayer],
  );

  const resolveLanding = useCallback(
    (playerId: string, tileId: number) => {
      const current = stateRef.current;
      if (!current) return;

      const player = current.players.find((p) => p.id === playerId);
      const tile = current.tiles[tileId];
      if (!player || !tile || player.bankrupt) return;

      // 1. Tile 8 Hoang Đảo (Jail) — skipped on turn 1 (not trapped), traps normally from turn 2+
      if (tile.type === 'jail') {
        if (isFirstTurnJailSkipped(current.turnNumber)) {
          if (player.isBot) pushSpeechBubble(playerId, 'Lượt 1 miễn nhốt!');
          setGameState((prev) => {
            if (!prev) return prev;
            return finalizeAfterLandingAction({
              ...prev,
              logs: prependLog(
                prev.logs,
                `${player.name} ghé Hoang Đảo (lượt 1 miễn nhốt)!`,
                'positive',
              ),
            });
          });
          return;
        }
        sound.playJail();
        if (player.isBot) pushSpeechBubble(playerId, 'Kẹt Hoang Đảo!');
        setGameState((prev) => {
          if (!prev) return prev;
          return finalizeAfterLandingAction({
            ...prev,
            consecutiveDoubles: 0,
            rolledDoublesThisTurn: false,
            players: prev.players.map((p) =>
              p.id === playerId ? { ...p, inJail: true, jailTurns: 0 } : p,
            ),
            logs: prependLog(
              prev.logs,
              `${player.name} mắc kẹt Hoang Đảo!`,
              'negative',
            ),
          });
        });
        return;
      }

      // 2. Tile 16 World Cup — pick 1 own property for x2 rent & 3D Golden Trophy!
      if (tile.type === 'worldcup') {
        const ownEligible = getOwnedTiles(
          playerId,
          current.tiles,
          current.properties,
        );

        if (ownEligible.length === 0) {
          setGameState((prev) =>
            prev
              ? finalizeAfterLandingAction({
                  ...prev,
                  logs: prependLog(
                    prev.logs,
                    `${player.name} vào World Cup`,
                    'neutral',
                  ),
                })
              : prev,
          );
          return;
        }

        sound.playCard();
        if (!player.isBot) {
          setGameState((prev) =>
            prev
              ? {
                  ...prev,
                  turnPhase: 'await_worldcup',
                  logs: prependLog(
                    prev.logs,
                    `${player.name} mở World Cup ×2!`,
                    'highlight',
                  ),
                }
              : prev,
          );
        } else {
          const picked = botChooseHighlightTile(
            player,
            current.tiles,
            current.properties,
            current.worldCupTileId,
          );
          if (picked !== null) {
            sound.playBuild();
            triggerCameraPulse('landmark');
            pushSpeechBubble(playerId, 'Lễ Hội ×2!');
            setGameState((prev) =>
              prev
                ? finalizeAfterLandingAction({
                    ...prev,
                    worldCupTileId: picked,
                    logs: prependLog(
                      prev.logs,
                      `${player.name} mở Lễ Hội ×2 tại ${prev.tiles[picked].shortName}`,
                      'highlight',
                    ),
                  })
                : prev,
            );
          } else {
            setGameState((prev) =>
              prev ? finalizeAfterLandingAction(prev) : prev,
            );
          }
        }
        return;
      }

      // 3. Tile 24 Du Lịch — ready to fly to ANY tile on next turn!
      if (tile.type === 'travel') {
        sound.playCard();
        if (player.isBot) pushSpeechBubble(playerId, 'Lượt sau bay!');
        setGameState((prev) => {
          if (!prev) return prev;
          return finalizeAfterLandingAction({
            ...prev,
            rolledDoublesThisTurn: false,
            players: prev.players.map((p) =>
              p.id === playerId ? { ...p, pendingTravel: true } : p,
            ),
            logs: prependLog(
              prev.logs,
              `${player.name} vào Du Lịch (bay lượt sau)`,
              'highlight',
            ),
          });
        });
        return;
      }

      // 4. Tax (Tile 30 — 150M)
      if (tile.type === 'tax') {
        const tax = tile.taxAmount ?? 150;
        sound.playCashOut();
        pushCashPopup(playerId, -tax);

        setGameState((prev) => {
          if (!prev) return prev;
          const updated: GameState = {
            ...prev,
            players: prev.players.map((p) =>
              p.id === playerId ? { ...p, cash: p.cash - tax } : p,
            ),
            logs: prependLog(
              prev.logs,
              `${player.name} nộp thuế -${formatMoney(tax)}`,
              'negative',
            ),
          };
          const afterPlayer = updated.players.find((p) => p.id === playerId)!;
          if (afterPlayer.cash < 0) {
            if (afterPlayer.isBot) {
              const res = liquidateBotIfNeeded(updated, playerId, null, 'Thuế');
              return finalizeAfterLandingAction(res.state);
            }
            return {
              ...updated,
              turnPhase: 'debt_resolution',
              debt: { playerId, creditorId: null, reason: 'Thuế' },
            };
          }
          return finalizeAfterLandingAction(updated);
        });
        return;
      }

      // 5. Chance / Community
      if (tile.type === 'chance' || tile.type === 'community') {
        sound.playCard();
        setGameState((prev) => {
          if (!prev) return prev;
          const isChance = tile.type === 'chance';
          const deck = isChance ? [...prev.chanceDeck] : [...prev.communityDeck];
          const drawn = deck.shift();
          if (!drawn) return finalizeAfterLandingAction(prev);
          if (drawn.effect.kind !== 'jailFree') deck.push(drawn);

          return {
            ...prev,
            chanceDeck: isChance ? deck : prev.chanceDeck,
            communityDeck: isChance ? prev.communityDeck : deck,
            activeCard: { card: drawn, playerId },
            turnPhase: 'card_modal',
            logs: prependLog(
              prev.logs,
              `${player.name}: ${drawn.title}`,
              'highlight',
            ),
          };
        });
        return;
      }

      // 6. Purchasable (City or Beach)
      if (isPurchasable(tile)) {
        const prop = current.properties[tile.id];

        // 6A. Vacant -> Buy (+0..3 houses for cities, no Auction)
        if (!prop || !prop.ownerId) {
          if (!player.isBot) {
            if (player.cash >= (tile.price ?? 0)) {
              setGameState((prev) =>
                prev
                  ? {
                      ...prev,
                      turnPhase: 'await_buy',
                      pendingBuyTileId: tile.id,
                    }
                  : prev,
              );
            } else {
              setGameState((prev) =>
                prev ? finalizeAfterLandingAction(prev) : prev,
              );
            }
          } else {
            const decision = botDecideInitialPurchase(
              player,
              tile,
              current.tiles,
              current.properties,
              current.players,
            );
            if (
              decision.buy &&
              canInitialPurchase(
                tile,
                decision.houses,
                player.cash,
                player.passStartCount,
              )
            ) {
              const cost = getInitialPurchaseCost(tile, decision.houses);
              sound.playBuy();
              pushCashPopup(playerId, -cost);
              pushSpeechBubble(playerId, decision.bubble);

              setGameState((prev) => {
                if (!prev) return prev;
                return finalizeAfterLandingAction({
                  ...prev,
                  properties: {
                    ...prev.properties,
                    [tile.id]: {
                      ownerId: playerId,
                      houses: decision.houses,
                      rentBoost: 1,
                    },
                  },
                  players: prev.players.map((p) =>
                    p.id === playerId ? { ...p, cash: p.cash - cost } : p,
                  ),
                  logs: prependLog(
                    prev.logs,
                    `${player.name} mua ${tile.shortName}${
                      decision.houses > 0 ? ` +${decision.houses} nhà` : ''
                    }`,
                    'positive',
                  ),
                });
              });
            } else {
              setGameState((prev) =>
                prev ? finalizeAfterLandingAction(prev) : prev,
              );
            }
          }
          return;
        }

        // 6B. Own City -> Upgrade up to 3 houses, or 3 -> Mốc 4 Địa danh!
        if (
          prop.ownerId === playerId &&
          tile.type === 'property' &&
          prop.houses < LANDMARK_LEVEL
        ) {
          const opts = getUpgradeOptions(
            tile,
            prop.houses,
            player.cash,
            player.passStartCount,
          );
          if (opts.length > 0) {
            if (!player.isBot) {
              setGameState((prev) =>
                prev
                  ? {
                      ...prev,
                      turnPhase: 'await_upgrade',
                      pendingUpgradeTileId: tile.id,
                    }
                  : prev,
              );
              return;
            }
            const botUp = botDecideUpgrade(player, tile, prop.houses, false);
            if (botUp) {
              const chosen = opts.find(
                (o) => o.targetHouses === botUp.targetHouses,
              );
              if (chosen) {
                sound.playBuild();
                if (chosen.isLandmark) triggerCameraPulse('landmark');
                pushCashPopup(playerId, -chosen.cost);
                pushSpeechBubble(playerId, botUp.bubble);
                setGameState((prev) =>
                  prev
                    ? finalizeAfterLandingAction({
                        ...prev,
                        properties: {
                          ...prev.properties,
                          [tile.id]: {
                            ...prev.properties[tile.id],
                            houses: chosen.targetHouses,
                          },
                        },
                        players: prev.players.map((p) =>
                          p.id === playerId
                            ? { ...p, cash: p.cash - chosen.cost }
                            : p,
                        ),
                        logs: prependLog(
                          prev.logs,
                          chosen.isLandmark
                            ? `${player.name} xây Địa danh ${tile.shortName}!`
                            : `${player.name} nâng ${tile.shortName} (${chosen.targetHouses} nhà)`,
                          'highlight',
                        ),
                      })
                    : prev,
                );
                return;
              }
            }
          }
        }

        // 6C. Opponent's Tile -> Pay Rent FIRST (including World Cup x2), then Buyout 1.5x if city 0..3 houses!
        if (prop.ownerId !== playerId) {
          const owner = current.players.find((p) => p.id === prop.ownerId);
          const rent = calculateRent(
            tile,
            current.properties,
            current.tiles,
            current.worldCupTileId,
          );
          if (owner && !owner.bankrupt && rent > 0) {
            sound.playCashOut();
            pushCashPopup(playerId, -rent);
            pushCashPopup(owner.id, rent);

            setGameState((prev) => {
              if (!prev) return prev;
              const afterRent: GameState = {
                ...prev,
                players: prev.players.map((p) => {
                  if (p.id === playerId) return { ...p, cash: p.cash - rent };
                  if (p.id === owner.id) return { ...p, cash: p.cash + rent };
                  return p;
                }),
                logs: prependLog(
                  prev.logs,
                  `${player.name} trả ${owner.name} ${formatMoney(rent)}`,
                  playerId === HUMAN_ID ? 'negative' : 'neutral',
                ),
              };

              const lander = afterRent.players.find((p) => p.id === playerId)!;
              if (lander.cash < 0) {
                if (lander.isBot) {
                  const res = liquidateBotIfNeeded(
                    afterRent,
                    playerId,
                    owner.id,
                    tile.shortName,
                  );
                  return finalizeAfterLandingAction(res.state);
                }
                return {
                  ...afterRent,
                  turnPhase: 'debt_resolution',
                  debt: {
                    playerId,
                    creditorId: owner.id,
                    reason: tile.shortName,
                  },
                };
              }

              if (
                canBuyoutTile(
                  playerId,
                  tile.id,
                  afterRent.tiles,
                  afterRent.properties,
                  lander.cash,
                )
              ) {
                if (!lander.isBot) {
                  return {
                    ...afterRent,
                    turnPhase: 'await_buyout',
                    pendingBuyoutTileId: tile.id,
                  };
                }
                const botBuyout = botDecideBuyout(
                  lander,
                  tile,
                  afterRent.tiles,
                  afterRent.properties,
                  afterRent.players,
                );
                if (botBuyout.buyout) {
                  const buyoutCost = calculateBuyoutCost(
                    tile,
                    afterRent.properties[tile.id].houses,
                  );
                  sound.playBuy();
                  pushCashPopup(playerId, -buyoutCost);
                  pushCashPopup(owner.id, buyoutCost);
                  pushSpeechBubble(playerId, botBuyout.bubble);

                  let nextProps: Record<number, PropertyState> = {
                    ...afterRent.properties,
                    [tile.id]: {
                      ...afterRent.properties[tile.id],
                      ownerId: playerId,
                    },
                  };
                  let nextPlayers = afterRent.players.map((p) => {
                    if (p.id === playerId) {
                      return { ...p, cash: p.cash - buyoutCost };
                    }
                    if (p.id === owner.id) {
                      return { ...p, cash: p.cash + buyoutCost };
                    }
                    return p;
                  });
                  let nextLogs = prependLog(
                    afterRent.logs,
                    `${lander.name} mua lại ${tile.shortName} (${formatMoney(buyoutCost)})`,
                    'highlight',
                  );

                  // Immediate Same-Turn Upgrade right after Bot Buyout!
                  const botAfterBuyout = nextPlayers.find(
                    (p) => p.id === playerId,
                  )!;
                  const postUp = botDecideUpgrade(
                    botAfterBuyout,
                    tile,
                    nextProps[tile.id].houses,
                    true,
                  );
                  if (postUp) {
                    const postOpts = getUpgradeOptions(
                      tile,
                      nextProps[tile.id].houses,
                      botAfterBuyout.cash,
                      botAfterBuyout.passStartCount,
                    );
                    const chosen = postOpts.find(
                      (o) => o.targetHouses === postUp.targetHouses,
                    );
                    if (chosen) {
                      sound.playBuild();
                      if (chosen.isLandmark) triggerCameraPulse('landmark');
                      pushCashPopup(playerId, -chosen.cost);
                      pushSpeechBubble(playerId, postUp.bubble);
                      nextProps = {
                        ...nextProps,
                        [tile.id]: {
                          ...nextProps[tile.id],
                          houses: chosen.targetHouses,
                        },
                      };
                      nextPlayers = nextPlayers.map((p) =>
                        p.id === playerId
                          ? { ...p, cash: p.cash - chosen.cost }
                          : p,
                      );
                      nextLogs = prependLog(
                        nextLogs,
                        chosen.isLandmark
                          ? `${lander.name} khóa Kỳ Quan ${tile.shortName}!`
                          : `${lander.name} nâng ${tile.shortName} (${chosen.targetHouses} nhà)`,
                        'highlight',
                      );
                    }
                  }

                  return finalizeAfterLandingAction({
                    ...afterRent,
                    properties: nextProps,
                    players: nextPlayers,
                    logs: nextLogs,
                  });
                }
              }

              return finalizeAfterLandingAction(afterRent);
            });
            return;
          }
        }
      }

      setGameState((prev) =>
        prev ? finalizeAfterLandingAction(prev) : prev,
      );
    },
    [
      finalizeAfterLandingAction,
      pushCashPopup,
      pushSpeechBubble,
      triggerCameraPulse,
    ],
  );

  const animateMoveAndLand = useCallback(
    async (playerId: string, steps: number, collectGo: boolean) => {
      const startState = stateRef.current;
      if (!startState) return;
      const startPlayer = startState.players.find((p) => p.id === playerId);
      if (!startPlayer) return;

      delete playerMoveTimingRef.current[playerId];
      setGameState((prev) => (prev ? { ...prev, turnPhase: 'moving' } : prev));

      let pos = startPlayer.position;
      const dir = steps >= 0 ? 1 : -1;
      const total = Math.abs(steps);
      const stepMs = Math.max(40, Math.round(105 / botSpeedRef.current));
      const walkStartMs = performance.now();

      for (let i = 0; i < total; i++) {
        pos = (pos + dir + BOARD_LENGTH) % BOARD_LENGTH;
        const passedGoNow = dir > 0 && collectGo && pos === 0;
        sound.playStep();

        if (passedGoNow) {
          sound.playCashIn();
          pushCashPopup(playerId, GO_BONUS);
        }

        setGameState((prev) => {
          if (!prev) return prev;
          return {
            ...prev,
            players: prev.players.map((p) =>
              p.id === playerId
                ? {
                    ...p,
                    position: pos,
                    passStartCount: passedGoNow
                      ? p.passStartCount + 1
                      : p.passStartCount,
                    cash: passedGoNow ? p.cash + GO_BONUS : p.cash,
                  }
                : p,
            ),
            logs: passedGoNow
              ? prependLog(
                  prev.logs,
                  `${startPlayer.name} qua Xuất Phát +${formatMoney(GO_BONUS)}`,
                  'positive',
                )
              : prev.logs,
          };
        });

        const nextStepDueMs = walkStartMs + (i + 1) * stepMs;
        const remainingMs = nextStepDueMs - performance.now();
        if (remainingMs > 8) {
          const alive = await sleepExact(remainingMs);
          if (!alive) return;
        }
      }

      const alive = await sleep(260);
      if (!alive) return;

      resolveLanding(playerId, pos);
    },
    [pushCashPopup, resolveLanding, sleep, sleepExact],
  );

  const flyPlayerToTile = useCallback(
    async (playerId: string, targetTileId: number) => {
      const current = stateRef.current;
      if (!current) return;
      const player = current.players.find((p) => p.id === playerId);
      if (!player || player.bankrupt) return;

      const passedGo = targetTileId < player.position || targetTileId === 0;
      const targetName =
        current.tiles[targetTileId]?.shortName ?? `Ô ${targetTileId}`;
      sound.playStep();
      if (passedGo) {
        sound.playCashIn();
        pushCashPopup(playerId, GO_BONUS);
      }

      setGameState((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          turnPhase: 'moving',
          players: prev.players.map((p) =>
            p.id === playerId
              ? {
                  ...p,
                  position: targetTileId,
                  pendingTravel: false,
                  passStartCount: passedGo
                    ? p.passStartCount + 1
                    : p.passStartCount,
                  cash: passedGo ? p.cash + GO_BONUS : p.cash,
                }
              : p,
          ),
          logs: prependLog(
            prev.logs,
            passedGo
              ? `${player.name} bay tới ${targetName} (+${formatMoney(GO_BONUS)})`
              : `${player.name} bay tới ${targetName}`,
            passedGo ? 'positive' : 'highlight',
          ),
        };
      });

      const ok = await sleep(480);
      if (!ok) return;
      resolveLanding(playerId, targetTileId);
    },
    [pushCashPopup, resolveLanding, sleep],
  );

  const handleSelectWorldCupTile = (tileId: number) => {
    setGameState((prev) => {
      if (!prev || prev.turnPhase !== 'await_worldcup') return prev;
      const prop = prev.properties[tileId];
      const player = prev.players[prev.currentPlayerIndex];
      if (!prop || prop.ownerId !== player.id) return prev;

      sound.playBuild();
      triggerCameraPulse('landmark');
      return finalizeAfterLandingAction({
        ...prev,
        worldCupTileId: tileId,
        logs: prependLog(
          prev.logs,
          `Lễ Hội ×2 tại ${prev.tiles[tileId].shortName}!`,
          'highlight',
        ),
      });
    });
  };

  const handleSelectBoostTile = (tileId: number) => {
    setGameState((prev) => {
      if (!prev || prev.turnPhase !== 'await_boost') return prev;
      const prop = prev.properties[tileId];
      const player = prev.players[prev.currentPlayerIndex];
      if (!prop || prop.ownerId !== player.id) return prev;

      sound.playBuild();
      triggerCameraPulse('landmark');
      return finalizeAfterLandingAction({
        ...prev,
        properties: {
          ...prev.properties,
          [tileId]: { ...prop, rentBoost: (prop.rentBoost ?? 1) * 2 },
        },
        logs: prependLog(
          prev.logs,
          `Đội Giá ×2 tại ${prev.tiles[tileId].shortName}!`,
          'highlight',
        ),
      });
    });
  };

  const handlePayJailFine = useCallback(() => {
    const current = stateRef.current;
    if (!current || current.turnPhase !== 'await_roll') return;
    const p = current.players[current.currentPlayerIndex];
    if (!p || !p.inJail || p.cash < JAIL_FINE) return;

    sound.playCashOut();
    pushCashPopup(p.id, -JAIL_FINE);
    setGameState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        players: prev.players.map((pl) =>
          pl.id === p.id
            ? { ...pl, cash: pl.cash - JAIL_FINE, inJail: false, jailTurns: 0 }
            : pl,
        ),
        logs: prependLog(
          prev.logs,
          `${p.name} trả ${formatMoney(JAIL_FINE)} rời đảo`,
          'highlight',
        ),
      };
    });
  }, [pushCashPopup]);

  const handleUseJailCard = useCallback(() => {
    const current = stateRef.current;
    if (!current || current.turnPhase !== 'await_roll') return;
    const p = current.players[current.currentPlayerIndex];
    if (!p || !p.inJail || p.jailFreeCards <= 0) return;

    sound.playCard();
    setGameState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        players: prev.players.map((pl) =>
          pl.id === p.id
            ? {
                ...pl,
                jailFreeCards: pl.jailFreeCards - 1,
                inJail: false,
                jailTurns: 0,
              }
            : pl,
        ),
        logs: prependLog(prev.logs, `${p.name} dùng Thẻ Thoát Đảo`, 'positive'),
      };
    });
  }, []);

  const handleRollDice = useCallback(async () => {
    const current = stateRef.current;
    if (!current || current.turnPhase !== 'await_roll') return;
    const player = current.players[current.currentPlayerIndex];
    if (!player || player.bankrupt) return;

    sound.playDiceRoll();
    triggerCameraPulse('dice');
    setGameState((prev) => (prev ? { ...prev, turnPhase: 'rolling' } : prev));

    const alive = await sleep(440);
    if (!alive) return;

    const [d1, d2] = rollDicePair();
    const sum = d1 + d2;
    const isDoubles = d1 === d2;

    const latest = stateRef.current;
    if (!latest) return;
    const freshPlayer = latest.players[latest.currentPlayerIndex];
    if (!freshPlayer) return;

    // In Hoang Đảo (Jail)
    if (freshPlayer.inJail) {
      if (isDoubles) {
        sound.playBuy();
        setGameState((prev) =>
          prev
            ? {
                ...prev,
                dice: [d1, d2],
                rolledDoublesThisTurn: false,
                consecutiveDoubles: 0,
                players: prev.players.map((p) =>
                  p.id === freshPlayer.id
                    ? { ...p, inJail: false, jailTurns: 0 }
                    : p,
                ),
                logs: prependLog(
                  prev.logs,
                  `${freshPlayer.name} tung đôi thoát đảo!`,
                  'positive',
                ),
              }
            : prev,
        );
        const ok = await sleep(520);
        if (!ok) return;
        await animateMoveAndLand(freshPlayer.id, sum, true);
        return;
      }

      const nextJailTurns = freshPlayer.jailTurns + 1;
      if (nextJailTurns >= MAX_JAIL_TURNS) {
        sound.playCashOut();
        pushCashPopup(freshPlayer.id, -JAIL_FINE);
        let aborted = false;
        setGameState((prev) => {
          if (!prev) return prev;
          const updated: GameState = {
            ...prev,
            dice: [d1, d2],
            rolledDoublesThisTurn: false,
            players: prev.players.map((p) =>
              p.id === freshPlayer.id
                ? {
                    ...p,
                    cash: p.cash - JAIL_FINE,
                    inJail: false,
                    jailTurns: 0,
                  }
                : p,
            ),
            logs: prependLog(
              prev.logs,
              `${freshPlayer.name} trả ${formatMoney(JAIL_FINE)} rời đảo`,
              'negative',
            ),
          };
          const after = updated.players.find((p) => p.id === freshPlayer.id)!;
          if (after.cash < 0) {
            if (after.isBot) {
              const res = liquidateBotIfNeeded(
                updated,
                freshPlayer.id,
                null,
                `Phạt ${formatMoney(JAIL_FINE)}`,
              );
              if (res.bankrupt) {
                aborted = true;
                return finalizeAfterLandingAction(res.state);
              }
              return res.state;
            }
            aborted = true;
            return {
              ...updated,
              turnPhase: 'debt_resolution',
              debt: {
                playerId: freshPlayer.id,
                creditorId: null,
                reason: `Phạt ${formatMoney(JAIL_FINE)}`,
              },
            };
          }
          return updated;
        });
        const ok = await sleep(520);
        if (!ok || aborted) return;
        await animateMoveAndLand(freshPlayer.id, sum, true);
        return;
      }

      setGameState((prev) => {
        if (!prev) return prev;
        return finalizeAfterLandingAction({
          ...prev,
          dice: [d1, d2],
          rolledDoublesThisTurn: false,
          players: prev.players.map((p) =>
            p.id === freshPlayer.id ? { ...p, jailTurns: nextJailTurns } : p,
          ),
          logs: prependLog(
            prev.logs,
            `${freshPlayer.name} ở đảo (${nextJailTurns}/3)`,
            'neutral',
          ),
        });
      });
      return;
    }

    // 3 consecutive doubles -> straight to Hoang Đảo!
    if (isDoubles && latest.consecutiveDoubles === 2) {
      sound.playJail();
      setGameState((prev) => {
        if (!prev) return prev;
        return finalizeAfterLandingAction({
          ...prev,
          dice: [d1, d2],
          consecutiveDoubles: 0,
          rolledDoublesThisTurn: false,
          players: prev.players.map((p) =>
            p.id === freshPlayer.id
              ? { ...p, position: JAIL_TILE, inJail: true, jailTurns: 0 }
              : p,
          ),
          logs: prependLog(
            prev.logs,
            `${freshPlayer.name} đôi ×3 → Hoang Đảo!`,
            'negative',
          ),
        });
      });
      return;
    }

    const nextDoublesCount = isDoubles ? latest.consecutiveDoubles + 1 : 0;
    setGameState((prev) =>
      prev
        ? {
            ...prev,
            dice: [d1, d2],
            consecutiveDoubles: nextDoublesCount,
            rolledDoublesThisTurn: isDoubles,
            logs: prependLog(
              prev.logs,
              `${freshPlayer.name} đổ ${d1}+${d2}=${sum}`,
              'neutral',
            ),
          }
        : prev,
    );

    const ok = await sleep(520);
    if (!ok) return;
    await animateMoveAndLand(freshPlayer.id, sum, true);
  }, [
    animateMoveAndLand,
    finalizeAfterLandingAction,
    pushCashPopup,
    sleep,
    triggerCameraPulse,
  ]);

  /* HUMAN BUY / UPGRADE / BUYOUT */
  const handleHumanBuy = (housesToBuild: number) => {
    setGameState((prev) => {
      if (!prev || prev.pendingBuyTileId === null) return prev;
      const tile = prev.tiles[prev.pendingBuyTileId];
      const player = prev.players[prev.currentPlayerIndex];
      if (
        !tile ||
        !player ||
        !canInitialPurchase(tile, housesToBuild, player.cash, player.passStartCount)
      ) {
        return prev;
      }
      const cost = getInitialPurchaseCost(tile, housesToBuild);
      sound.playBuy();
      pushCashPopup(player.id, -cost);
      return finalizeAfterLandingAction({
        ...prev,
        properties: {
          ...prev.properties,
          [tile.id]: {
            ownerId: player.id,
            houses: housesToBuild,
            rentBoost: 1,
          },
        },
        players: prev.players.map((p) =>
          p.id === player.id ? { ...p, cash: p.cash - cost } : p,
        ),
        pendingBuyTileId: null,
        logs: prependLog(
          prev.logs,
          `${player.name} mua ${tile.shortName}${
            housesToBuild > 0 ? ` +${housesToBuild} nhà` : ''
          }`,
          'positive',
        ),
      });
    });
  };

  const handleHumanSkipBuy = () => {
    setGameState((prev) =>
      prev
        ? finalizeAfterLandingAction({ ...prev, pendingBuyTileId: null })
        : prev,
    );
  };

  const handleHumanUpgrade = (targetHouses: number) => {
    setGameState((prev) => {
      if (!prev || prev.pendingUpgradeTileId === null) return prev;
      const tile = prev.tiles[prev.pendingUpgradeTileId];
      const prop = prev.properties[prev.pendingUpgradeTileId];
      const player = prev.players[prev.currentPlayerIndex];
      if (!tile || !prop || !player) return prev;
      const chosen = getUpgradeOptions(
        tile,
        prop.houses,
        player.cash,
        player.passStartCount,
      ).find((o) => o.targetHouses === targetHouses);
      if (!chosen) return prev;

      sound.playBuild();
      if (chosen.isLandmark) {
        triggerCameraPulse('landmark');
        pushSpeechBubble(player.id, 'Kỳ Quan!');
      }
      pushCashPopup(player.id, -chosen.cost);
      return finalizeAfterLandingAction({
        ...prev,
        properties: {
          ...prev.properties,
          [tile.id]: { ...prop, houses: chosen.targetHouses },
        },
        players: prev.players.map((p) =>
          p.id === player.id ? { ...p, cash: p.cash - chosen.cost } : p,
        ),
        pendingUpgradeTileId: null,
        logs: prependLog(
          prev.logs,
          chosen.isLandmark
            ? `${player.name} xây Kỳ Quan ${tile.shortName}!`
            : `${player.name} nâng ${tile.shortName} (${chosen.targetHouses} nhà)`,
          'highlight',
        ),
      });
    });
  };

  const handleHumanSkipUpgrade = () => {
    setGameState((prev) =>
      prev
        ? finalizeAfterLandingAction({ ...prev, pendingUpgradeTileId: null })
        : prev,
    );
  };

  const handleHumanBuyout = () => {
    setGameState((prev) => {
      if (!prev || prev.pendingBuyoutTileId === null) return prev;
      const tileId = prev.pendingBuyoutTileId;
      const tile = prev.tiles[tileId];
      const prop = prev.properties[tileId];
      const buyer = prev.players[prev.currentPlayerIndex];
      if (
        !tile ||
        !prop ||
        !prop.ownerId ||
        !canBuyoutTile(buyer.id, tileId, prev.tiles, prev.properties, buyer.cash)
      ) {
        return prev;
      }

      const oldOwner = prev.players.find((p) => p.id === prop.ownerId)!;
      const cost = calculateBuyoutCost(tile, prop.houses);
      sound.playBuy();
      pushCashPopup(buyer.id, -cost);
      pushCashPopup(oldOwner.id, cost);

      const newCash = buyer.cash - cost;
      const afterBuyout: GameState = {
        ...prev,
        properties: {
          ...prev.properties,
          [tileId]: { ...prop, ownerId: buyer.id },
        },
        players: prev.players.map((p) => {
          if (p.id === buyer.id) return { ...p, cash: newCash };
          if (p.id === oldOwner.id) return { ...p, cash: p.cash + cost };
          return p;
        }),
        pendingBuyoutTileId: null,
        logs: prependLog(
          prev.logs,
          `${buyer.name} mua lại ${tile.shortName} (${formatMoney(cost)})`,
          'highlight',
        ),
      };

      // Check instant Special Victory first (e.g., Buyout completed 3rd Monopoly or Full Edge!)
      const checkedVictory = applyVictoryIfReached(afterBuyout);
      if (checkedVictory.turnPhase === 'game_over') return checkedVictory;

      // Immediately open Upgrade modal for the bought-out tile in the SAME turn so player can lock it!
      const immediateUpgrades = getUpgradeOptions(
        tile,
        prop.houses,
        newCash,
        buyer.passStartCount,
      );
      if (immediateUpgrades.length > 0) {
        return {
          ...afterBuyout,
          turnPhase: 'await_upgrade',
          pendingUpgradeTileId: tileId,
        };
      }

      return finalizeAfterLandingAction(afterBuyout);
    });
  };

  const handleHumanSkipBuyout = () => {
    setGameState((prev) =>
      prev
        ? finalizeAfterLandingAction({ ...prev, pendingBuyoutTileId: null })
        : prev,
    );
  };

  /* APPLY CHANCE / COMMUNITY CARD */
  const handleConfirmCard = useCallback(async () => {
    const current = stateRef.current;
    if (!current || !current.activeCard) return;

    const { card, playerId } = current.activeCard;
    const player = current.players.find((p) => p.id === playerId);
    if (!player) return;

    const effect = card.effect;
    setGameState((prev) => (prev ? { ...prev, activeCard: null } : prev));

    if (effect.kind === 'money') {
      if (effect.amount >= 0) sound.playCashIn();
      else sound.playCashOut();
      pushCashPopup(playerId, effect.amount);

      setGameState((prev) => {
        if (!prev) return prev;
        const updated: GameState = {
          ...prev,
          players: prev.players.map((p) =>
            p.id === playerId ? { ...p, cash: p.cash + effect.amount } : p,
          ),
          logs: prependLog(
            prev.logs,
            `${player.name} ${effect.amount >= 0 ? '+' : ''}${formatMoney(effect.amount)}`,
            effect.amount >= 0 ? 'positive' : 'negative',
          ),
        };
        const after = updated.players.find((p) => p.id === playerId)!;
        if (after.cash < 0) {
          if (after.isBot) {
            const res = liquidateBotIfNeeded(updated, playerId, null, card.title);
            return finalizeAfterLandingAction(res.state);
          }
          return {
            ...updated,
            turnPhase: 'debt_resolution',
            debt: { playerId, creditorId: null, reason: card.title },
          };
        }
        return finalizeAfterLandingAction(updated);
      });
      return;
    }

    if (effect.kind === 'jailFree') {
      sound.playBuy();
      setGameState((prev) =>
        prev
          ? finalizeAfterLandingAction({
              ...prev,
              players: prev.players.map((p) =>
                p.id === playerId
                  ? { ...p, jailFreeCards: p.jailFreeCards + 1 }
                  : p,
              ),
              logs: prependLog(prev.logs, `${player.name} nhận Thẻ Thoát Đảo`, 'positive'),
            })
          : prev,
      );
      return;
    }

    if (effect.kind === 'jail') {
      sound.playJail();
      setGameState((prev) =>
        prev
          ? finalizeAfterLandingAction({
              ...prev,
              consecutiveDoubles: 0,
              rolledDoublesThisTurn: false,
              players: prev.players.map((p) =>
                p.id === playerId
                  ? { ...p, position: JAIL_TILE, inJail: true, jailTurns: 0 }
                  : p,
              ),
              logs: prependLog(prev.logs, `${player.name} ra Hoang Đảo!`, 'negative'),
            })
          : prev,
      );
      return;
    }

    if (effect.kind === 'repairs') {
      const { total } = calculateRepairCost(
        playerId,
        current.tiles,
        current.properties,
        effect.perHouse,
        effect.perLandmark,
      );
      if (total > 0) {
        sound.playCashOut();
        pushCashPopup(playerId, -total);
      }
      setGameState((prev) => {
        if (!prev) return prev;
        const updated: GameState = {
          ...prev,
          players: prev.players.map((p) =>
            p.id === playerId ? { ...p, cash: p.cash - total } : p,
          ),
          logs: prependLog(
            prev.logs,
            `${player.name} bảo trì -${formatMoney(total)}`,
            total > 0 ? 'negative' : 'neutral',
          ),
        };
        const after = updated.players.find((p) => p.id === playerId)!;
        if (after.cash < 0) {
          if (after.isBot) {
            const res = liquidateBotIfNeeded(updated, playerId, null, card.title);
            return finalizeAfterLandingAction(res.state);
          }
          return {
            ...updated,
            turnPhase: 'debt_resolution',
            debt: { playerId, creditorId: null, reason: card.title },
          };
        }
        return finalizeAfterLandingAction(updated);
      });
      return;
    }

    if (effect.kind === 'collectFromAll') {
      const others = current.players.filter(
        (p) => !p.bankrupt && p.id !== playerId,
      );
      const totalGain = others.length * effect.amount;
      sound.playCashIn();
      pushCashPopup(playerId, totalGain);
      others.forEach((o) => pushCashPopup(o.id, -effect.amount));
      setGameState((prev) =>
        prev
          ? finalizeAfterLandingAction({
              ...prev,
              players: prev.players.map((p) => {
                if (p.bankrupt) return p;
                if (p.id === playerId) return { ...p, cash: p.cash + totalGain };
                return { ...p, cash: Math.max(0, p.cash - effect.amount) };
              }),
              logs: prependLog(prev.logs, `${player.name} +${formatMoney(totalGain)}`, 'positive'),
            })
          : prev,
      );
      return;
    }

    if (effect.kind === 'payToAll') {
      const others = current.players.filter(
        (p) => !p.bankrupt && p.id !== playerId,
      );
      const totalCost = others.length * effect.amount;
      sound.playCashOut();
      pushCashPopup(playerId, -totalCost);
      others.forEach((o) => pushCashPopup(o.id, effect.amount));
      setGameState((prev) => {
        if (!prev) return prev;
        const updated: GameState = {
          ...prev,
          players: prev.players.map((p) => {
            if (p.bankrupt) return p;
            if (p.id === playerId) return { ...p, cash: p.cash - totalCost };
            return { ...p, cash: p.cash + effect.amount };
          }),
          logs: prependLog(prev.logs, `${player.name} -${formatMoney(totalCost)}`, 'negative'),
        };
        const after = updated.players.find((p) => p.id === playerId)!;
        if (after.cash < 0) {
          if (after.isBot) {
            const res = liquidateBotIfNeeded(updated, playerId, null, card.title);
            return finalizeAfterLandingAction(res.state);
          }
          return {
            ...updated,
            turnPhase: 'debt_resolution',
            debt: { playerId, creditorId: null, reason: card.title },
          };
        }
        return finalizeAfterLandingAction(updated);
      });
      return;
    }

    if (effect.kind === 'moveTo') {
      const forwardSteps =
        (effect.targetTile - player.position + BOARD_LENGTH) % BOARD_LENGTH;
      const steps = forwardSteps === 0 ? BOARD_LENGTH : forwardSteps;
      await animateMoveAndLand(playerId, steps, effect.collectGo !== false);
      return;
    }

    if (effect.kind === 'moveRelative') {
      await animateMoveAndLand(playerId, effect.steps, false);
      return;
    }

    if (effect.kind === 'nearestBeach') {
      const { targetTile } = findNearestTileOfType(
        player.position,
        'beach',
        current.tiles,
      );
      const steps =
        (targetTile - player.position + BOARD_LENGTH) % BOARD_LENGTH;
      await animateMoveAndLand(playerId, steps, true);
      return;
    }

    if (effect.kind === 'priceBoost') {
      const ownEligible = getOwnedTiles(
        playerId,
        current.tiles,
        current.properties,
      );

      if (ownEligible.length === 0) {
        setGameState((prev) =>
          prev ? finalizeAfterLandingAction(prev) : prev,
        );
        return;
      }

      if (!player.isBot) {
        setGameState((prev) =>
          prev
            ? {
                ...prev,
                turnPhase: 'await_boost',
                logs: prependLog(
                  prev.logs,
                  `${player.name} rút Đội Giá ×2!`,
                  'highlight',
                ),
              }
            : prev,
        );
      } else {
        const picked = botChooseHighlightTile(
          player,
          current.tiles,
          current.properties,
          current.worldCupTileId,
        );
        if (picked !== null) {
          sound.playBuild();
          triggerCameraPulse('landmark');
          pushSpeechBubble(playerId, 'Đội Giá ×2!');
          setGameState((prev) =>
            prev
              ? finalizeAfterLandingAction({
                  ...prev,
                  properties: {
                    ...prev.properties,
                    [picked]: {
                      ...prev.properties[picked],
                      rentBoost: (prev.properties[picked].rentBoost ?? 1) * 2,
                    },
                  },
                  logs: prependLog(
                    prev.logs,
                    `${player.name} Đội Giá ×2 ${prev.tiles[picked].shortName}!`,
                    'highlight',
                  ),
                })
              : prev,
          );
        } else {
          setGameState((prev) =>
            prev ? finalizeAfterLandingAction(prev) : prev,
          );
        }
      }
    }
  }, [
    animateMoveAndLand,
    finalizeAfterLandingAction,
    pushCashPopup,
    pushSpeechBubble,
    triggerCameraPulse,
  ]);

  /* HUMAN PROPERTY MANAGEMENT (FLEXIBLE SELL LEVELS OR FULL LAND) / TRADE */
  const handleSellAsset = (
    tileIndex: number,
    levelsToSell: number,
    sellLand: boolean,
  ) => {
    setGameState((prev) => {
      if (!prev) return prev;
      const human = prev.players.find((p) => p.id === HUMAN_ID);
      if (!human) return prev;
      const res = sellPropertyLevels(
        tileIndex,
        HUMAN_ID,
        { levelsToSell, sellLand },
        prev.tiles,
        prev.properties,
        prev.players,
        prev.worldCupTileId,
      );
      if (!res.sold) return prev;

      const tile = prev.tiles[tileIndex];
      sound.playCashIn();
      pushCashPopup(HUMAN_ID, res.refund);
      const logMsg = res.soldLand
        ? `${human.name} bán đứt ${tile.shortName} (+${formatMoney(res.refund)})`
        : `${human.name} bán ${res.soldLevels} nhà tại ${tile.shortName} (+${formatMoney(res.refund)})`;
      return {
        ...prev,
        properties: res.properties,
        players: res.players,
        worldCupTileId: res.worldCupTileId,
        logs: prependLog(prev.logs, logMsg, 'positive'),
      };
    });
  };

  const handleResolveDebt = () => {
    setGameState((prev) => {
      if (!prev || !prev.debt) return prev;
      const p = prev.players.find((pl) => pl.id === prev.debt!.playerId);
      if (!p || p.cash < 0) return prev;
      return finalizeAfterLandingAction({
        ...prev,
        debt: null,
        turnPhase: 'turn_end',
      });
    });
    setShowManageModal(false);
  };

  const handleDeclareBankrupt = () => {
    sound.playBankrupt();
    setGameState((prev) => {
      if (!prev || !prev.debt) return prev;
      const after = executeBankruptcy(
        prev,
        prev.debt.playerId,
        prev.debt.creditorId,
        prev.debt.reason,
      );
      if (after.turnPhase === 'game_over') return after;
      return advanceToNextPlayer(after);
    });
    setShowManageModal(false);
  };

  const handleEndTurn = useCallback(() => {
    setGameState((prev) => {
      if (!prev || prev.turnPhase !== 'turn_end') return prev;
      return advanceToNextPlayer(prev);
    });
  }, [advanceToNextPlayer]);

  /* FREEZE EVERYTHING IMMEDIATELY WHEN A WINNER IS DECIDED */
  const hasWinner = Boolean(
    activeRoom?.gameState?.winnerId ||
      activeRoom?.gameState?.turnPhase === 'game_over' ||
      gameState?.winnerId ||
      gameState?.turnPhase === 'game_over',
  );
  useEffect(() => {
    if (!hasWinner) return;
    sessionRef.current += 1;
    setShowManageModal(false);
    setShowRulesModal(false);
    setInspectedTileId(null);
  }, [hasWinner]);

  /* AUTO END TURN AFTER HUMAN FINISHES MOVING & MODALS (~0.6s) */
  useEffect(() => {
    const isOnline = Boolean(activeRoom?.gameState && onlinePlayerId);
    const activeState = isOnline ? activeRoom!.gameState : gameState;
    const myId = isOnline ? onlinePlayerId! : HUMAN_ID;
    if (
      !activeState ||
      activeState.winnerId !== null ||
      activeState.turnPhase !== 'turn_end'
    ) {
      return;
    }
    if (isOnline && !onlineModalReady) return;
    if (showManageModal) return;

    const activePlayer = activeState.players[activeState.currentPlayerIndex];
    if (!activePlayer || activePlayer.id !== myId) return;

    const timer = setBgTimeout(() => {
      if (isOnline) {
        peerMgrRef.current?.sendIntent({ type: 'end_turn' });
      } else {
        handleEndTurn();
      }
    }, 600);

    return () => clearBgTimeout(timer);
  }, [
    activeRoom?.gameState,
    onlinePlayerId,
    gameState?.turnPhase,
    gameState?.winnerId,
    gameState?.currentPlayerIndex,
    gameState?.turnNumber,
    showManageModal,
    onlineModalReady,
    handleEndTurn,
  ]);

  /* BOT AUTOMATION EFFECTS */
  useEffect(() => {
    if (
      !gameState ||
      gameState.winnerId !== null ||
      gameState.turnPhase !== 'await_roll'
    ) {
      return;
    }
    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    if (!currentPlayer || currentPlayer.bankrupt || !currentPlayer.isBot) return;

    const isMatchOpeningTurn =
      gameState.turnNumber === 1 && gameState.logs.length <= 1;
    const delayMs = isMatchOpeningTurn
      ? 800
      : Math.round(600 / botSpeed);

    const timer = setBgTimeout(() => {
      const latest = stateRef.current;
      if (
        !latest ||
        latest.winnerId !== null ||
        latest.turnPhase !== 'await_roll'
      ) {
        return;
      }
      const bot = latest.players[latest.currentPlayerIndex];
      if (!bot || !bot.isBot) return;

      if (bot.inJail) {
        const decision = botDecideJailAction(
          bot,
          latest.tiles,
          latest.properties,
        );
        if (decision === 'card') {
          handleUseJailCard();
          return;
        }
        if (decision === 'pay') {
          handlePayJailFine();
          return;
        }
      }

      handleRollDice();
    }, delayMs);

    return () => clearBgTimeout(timer);
  }, [
    gameState?.turnPhase,
    gameState?.winnerId,
    gameState?.currentPlayerIndex,
    gameState?.turnNumber,
    gameState?.matchId,
    gameState?.players[gameState?.currentPlayerIndex ?? 0]?.inJail,
    botSpeed,
    handlePayJailFine,
    handleRollDice,
    handleUseJailCard,
  ]);

  useEffect(() => {
    if (
      !gameState ||
      gameState.winnerId !== null ||
      gameState.turnPhase !== 'card_modal' ||
      !gameState.activeCard
    ) {
      return;
    }
    const drawer = gameState.players.find(
      (p) => p.id === gameState.activeCard!.playerId,
    );
    if (!drawer || !drawer.isBot) return;

    const timer = setBgTimeout(() => {
      const latest = stateRef.current;
      if (!latest || latest.winnerId !== null || latest.turnPhase !== 'card_modal') {
        return;
      }
      handleConfirmCard();
    }, Math.round(1050 / botSpeed));

    return () => clearBgTimeout(timer);
  }, [gameState?.turnPhase, gameState?.winnerId, gameState?.activeCard, botSpeed, handleConfirmCard]);

  useEffect(() => {
    if (
      !gameState ||
      gameState.winnerId !== null ||
      gameState.turnPhase !== 'await_travel'
    ) {
      return;
    }
    const active = gameState.players[gameState.currentPlayerIndex];
    if (!active || !active.isBot) return;

    const timer = setBgTimeout(() => {
      const latest = stateRef.current;
      if (
        !latest ||
        latest.winnerId !== null ||
        latest.turnPhase !== 'await_travel'
      ) {
        return;
      }
      const bot = latest.players[latest.currentPlayerIndex];
      if (!bot || !bot.isBot) return;

      const pick = botChooseTravelTarget(bot, latest.tiles, latest.properties);
      pushSpeechBubble(bot.id, pick.bubble);
      flyPlayerToTile(bot.id, pick.targetTileId);
    }, Math.round(680 / botSpeed));

    return () => clearBgTimeout(timer);
  }, [
    gameState?.turnPhase,
    gameState?.winnerId,
    gameState?.currentPlayerIndex,
    botSpeed,
    flyPlayerToTile,
    pushSpeechBubble,
  ]);

  useEffect(() => {
    const isOnline = Boolean(activeRoom?.gameState && onlinePlayerId);
    if (isOnline && !onlineModalReady) return;
    const activeState = isOnline ? activeRoom!.gameState : gameState;
    const myId = isOnline ? onlinePlayerId! : HUMAN_ID;
    if (
      activeState?.turnPhase === 'debt_resolution' &&
      activeState.debt?.playerId === myId
    ) {
      setShowManageModal(true);
    }
  }, [
    gameState?.turnPhase,
    gameState?.debt,
    activeRoom?.gameState?.turnPhase,
    activeRoom?.gameState?.debt,
    onlinePlayerId,
    onlineModalReady,
  ]);

  const account = useSupabaseAccount();
  const recordedMatchKeyRef = useRef<string | null>(null);

  const isOnlineMatch = Boolean(activeRoom?.gameState && onlinePlayerId);
  const effectiveGameState = isOnlineMatch ? activeRoom!.gameState! : gameState;
  const effectiveMyId = isOnlineMatch ? onlinePlayerId! : HUMAN_ID;

  // Record finished match once to Supabase when signed in & winner is decided
  useEffect(() => {
    if (
      !effectiveGameState ||
      effectiveGameState.turnPhase !== 'game_over' ||
      effectiveGameState.winnerId === null
    ) {
      recordedMatchKeyRef.current = null;
      return;
    }
    if (!account.user) return;

    const matchKey = `${isOnlineMatch ? activeRoom?.roomCode : 'bot'}-${effectiveGameState.mapId}-${effectiveGameState.turnNumber}-${effectiveGameState.winnerId ?? 'none'}`;
    if (recordedMatchKeyRef.current === matchKey) return;
    recordedMatchKeyRef.current = matchKey;

    const me =
      effectiveGameState.players.find((p) => p.id === effectiveMyId) ??
      effectiveGameState.players[0];
    const finalNetWorth = me
      ? calculateNetWorth(me, effectiveGameState.tiles, effectiveGameState.properties)
      : 0;

    void account.recordMatch({
      mode: isOnlineMatch ? 'online' : 'bot',
      mapId: effectiveGameState.mapId,
      won: effectiveGameState.winnerId === effectiveMyId,
      winReason: effectiveGameState.winnerReason,
      turns: effectiveGameState.turnNumber,
      finalNetWorth,
      playerCount: effectiveGameState.players.length,
    });
  }, [
    account,
    activeRoom?.roomCode,
    effectiveGameState,
    effectiveMyId,
    isOnlineMatch,
  ]);

  // Reset guest flag whenever a real user session signs in
  useEffect(() => {
    if (account.user) setIsGuest(false);
  }, [account.user]);

  if (!effectiveGameState) {
    // 1. Checking Supabase session -> minimal loading screen over 3D board (no AuthModal flash)
    if (account.loading) {
      return (
        <div className="relative h-[100dvh] w-screen overflow-hidden flex items-center justify-center">
          <Background3DCanvas mapId="vn" mode="landing" />
          <div className="relative z-10 game-wood-pill px-5 py-3 rounded-full flex items-center gap-3 text-[#FFF8EB] font-display font-black text-sm">
            <span
              className="w-4 h-4 rounded-full border-2 border-amber-300 border-t-transparent animate-spin"
              aria-hidden="true"
            />
            <span>Đang tải...</span>
          </div>
        </div>
      );
    }

    // 2. Signed out (and not yet Guest) -> mandatory locked AuthModal over sharp 3D board
    if (account.configured && !account.user && !isGuest) {
      return (
        <div className="relative h-[100dvh] w-screen overflow-hidden flex items-center justify-center">
          <Background3DCanvas mapId="vn" mode="landing" />
          <AuthModal
            account={account}
            locked
            onClose={() => {}}
            onContinueAsGuest={() => setIsGuest(true)}
          />
        </div>
      );
    }

    // 3. Authenticated or Guest -> straight into LandingView
    return (
      <StartFlow
        key={homeResetKey}
        account={account}
        guestProfile={isGuest && !account.user ? guestProfile : null}
        onUpdateGuestProfile={setGuestProfile}
        onSignedOut={() => {
          setIsGuest(false);
          setHomeResetKey((k) => k + 1);
        }}
        onStartGame={handleStartGame}
        onlineConnectionStatus={onlineStatus}
        activeRoom={activeRoom}
        onlinePlayerId={onlinePlayerId}
        onlineError={onlineError}
        onExitLobby={handleExitLobby}
        onCreateRoom={(params: {
          playerName: string;
          color: string;
          icon: TokenIconId;
          mapId: MapId;
          botPersonality: BotPersonality;
        }) => {
          setOnlineError(null);
          ensurePeerManager().createRoom(params);
        }}
        onJoinRoom={(params: {
          roomCode: string;
          playerName: string;
          color: string;
          icon: TokenIconId;
        }) => {
          setOnlineError(null);
          ensurePeerManager().joinRoom(params);
        }}
        onLeaveRoom={() => {
          peerMgrRef.current?.leaveRoom();
        }}
        onToggleReady={() => {
          peerMgrRef.current?.toggleReady();
        }}
        onAddBot={() => {
          peerMgrRef.current?.addBot();
        }}
        onRemoveBot={(botId) => {
          peerMgrRef.current?.removeBot(botId);
        }}
        onUpdateRoomConfig={(patch) => {
          peerMgrRef.current?.updateConfig(patch);
        }}
        onStartOnlineMatch={() => {
          peerMgrRef.current?.startMatch();
        }}
      />
    );
  }

  const human =
    effectiveGameState.players.find((p) => p.id === effectiveMyId) ??
    effectiveGameState.players[0];
  const currentPlayer =
    effectiveGameState.players[effectiveGameState.currentPlayerIndex];
  const isMyActiveTurn = currentPlayer?.id === effectiveMyId;
  const canHumanManage =
    !human.bankrupt &&
    ((effectiveGameState.turnPhase === 'debt_resolution' &&
      effectiveGameState.debt?.playerId === effectiveMyId) ||
      (isMyActiveTurn &&
        (effectiveGameState.turnPhase === 'await_roll' ||
          effectiveGameState.turnPhase === 'turn_end')));

  const onlineInfo = isOnlineMatch
    ? {
        roomCode: activeRoom!.roomCode,
        connectionStatus: onlineStatus,
        disconnectedPlayerIds: activeRoom!.seats
          .filter((s) => !s.isBot && !s.connected)
          .map((s) => s.playerId),
      }
    : null;

  const handleExitMatch = () => {
    handleExitToHome();
  };

  return (
    <>
      <GameBoardView
        state={effectiveGameState}
        humanId={effectiveMyId}
        botSpeed={botSpeed}
        soundEnabled={soundEnabled}
        popups={popups}
        bubbles={bubbles}
        cameraPulse={cameraPulse}
        playerMoveTimingRef={playerMoveTimingRef}
        inspectedTileId={inspectedTileId}
        canHumanManage={canHumanManage}
        onlineInfo={onlineInfo}
        onToggleSpeed={() => setBotSpeed((s) => (s === 1 ? 2 : 1))}
        onToggleSound={handleToggleSound}
        onOpenRules={() => setShowRulesModal(true)}
        onExitToHome={handleExitMatch}
        onRollDice={() =>
          isOnlineMatch
            ? peerMgrRef.current?.sendIntent({ type: 'roll_dice' })
            : handleRollDice()
        }
        onPayJailFine={() =>
          isOnlineMatch
            ? peerMgrRef.current?.sendIntent({ type: 'pay_jail_fine' })
            : handlePayJailFine()
        }
        onUseJailCard={() =>
          isOnlineMatch
            ? peerMgrRef.current?.sendIntent({ type: 'use_jail_card' })
            : handleUseJailCard()
        }
        onOpenDebtModal={() => setShowManageModal(true)}
        onSellAsset={(tileIndex, levelsToSell, sellLand) =>
          isOnlineMatch
            ? peerMgrRef.current?.sendIntent({
                type: 'SELL_ASSET',
                tileIndex,
                levelsToSell,
                sellLand,
              })
            : handleSellAsset(tileIndex, levelsToSell, sellLand)
        }
        onSelectTile={(id) => setInspectedTileId(id)}
        onSelectTravelTile={(tileId) =>
          isOnlineMatch
            ? peerMgrRef.current?.sendIntent({ type: 'select_travel', tileId })
            : flyPlayerToTile(HUMAN_ID, tileId)
        }
        onSelectWorldCupTile={(tileId) =>
          isOnlineMatch
            ? peerMgrRef.current?.sendIntent({ type: 'select_worldcup', tileId })
            : handleSelectWorldCupTile(tileId)
        }
        onSelectBoostTile={(tileId) =>
          isOnlineMatch
            ? peerMgrRef.current?.sendIntent({ type: 'select_boost', tileId })
            : handleSelectBoostTile(tileId)
        }
      />

      {onlineError && isOnlineMatch && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-full bg-rose-600 border-2 border-rose-200 text-white text-xs font-extrabold shadow-xl">
          {onlineError}
        </div>
      )}

      {(!isOnlineMatch || onlineModalReady) &&
        isMyActiveTurn &&
        effectiveGameState.turnPhase === 'await_buy' &&
        effectiveGameState.pendingBuyTileId !== null && (
          <BuyPropertyModal
            tile={effectiveGameState.tiles[effectiveGameState.pendingBuyTileId]}
            player={human}
            onBuy={(housesToBuild) =>
              isOnlineMatch
                ? peerMgrRef.current?.sendIntent({
                    type: 'buy_property',
                    housesToBuild,
                  })
                : handleHumanBuy(housesToBuild)
            }
            onSkip={() =>
              isOnlineMatch
                ? peerMgrRef.current?.sendIntent({ type: 'skip_buy' })
                : handleHumanSkipBuy()
            }
          />
        )}

      {(!isOnlineMatch || onlineModalReady) &&
        isMyActiveTurn &&
        effectiveGameState.turnPhase === 'await_upgrade' &&
        effectiveGameState.pendingUpgradeTileId !== null && (
          <UpgradePropertyModal
            tile={
              effectiveGameState.tiles[effectiveGameState.pendingUpgradeTileId]
            }
            property={
              effectiveGameState.properties[
                effectiveGameState.pendingUpgradeTileId
              ]
            }
            player={human}
            onUpgrade={(targetHouses) =>
              isOnlineMatch
                ? peerMgrRef.current?.sendIntent({
                    type: 'upgrade_property',
                    targetHouses,
                  })
                : handleHumanUpgrade(targetHouses)
            }
            onSkip={() =>
              isOnlineMatch
                ? peerMgrRef.current?.sendIntent({ type: 'skip_upgrade' })
                : handleHumanSkipUpgrade()
            }
          />
        )}

      {(!isOnlineMatch || onlineModalReady) &&
        isMyActiveTurn &&
        effectiveGameState.turnPhase === 'await_buyout' &&
        effectiveGameState.pendingBuyoutTileId !== null && (
          <BuyoutModal
            tile={
              effectiveGameState.tiles[effectiveGameState.pendingBuyoutTileId]
            }
            property={
              effectiveGameState.properties[
                effectiveGameState.pendingBuyoutTileId
              ]
            }
            owner={
              effectiveGameState.players.find(
                (p) =>
                  p.id ===
                  effectiveGameState.properties[
                    effectiveGameState.pendingBuyoutTileId!
                  ]?.ownerId,
              )!
            }
            buyer={human}
            onBuyout={() =>
              isOnlineMatch
                ? peerMgrRef.current?.sendIntent({ type: 'buyout' })
                : handleHumanBuyout()
            }
            onSkip={() =>
              isOnlineMatch
                ? peerMgrRef.current?.sendIntent({ type: 'skip_buyout' })
                : handleHumanSkipBuyout()
            }
          />
        )}

      {(!isOnlineMatch || onlineModalReady) &&
        effectiveGameState.turnPhase === 'card_modal' &&
        effectiveGameState.activeCard && (
          <CardModal
            activeCard={effectiveGameState.activeCard}
            player={
              effectiveGameState.players.find(
                (p) => p.id === effectiveGameState.activeCard!.playerId,
              )!
            }
            isHuman={effectiveGameState.activeCard.playerId === effectiveMyId}
            onConfirm={() => {
              if (isOnlineMatch) {
                if (effectiveGameState.activeCard?.playerId === effectiveMyId) {
                  peerMgrRef.current?.sendIntent({ type: 'confirm_card' });
                }
              } else {
                handleConfirmCard();
              }
            }}
          />
        )}

      {showManageModal && (
        <PropertyManagerModal
          player={human}
          tiles={effectiveGameState.tiles}
          properties={effectiveGameState.properties}
          debt={effectiveGameState.debt}
          onSellAsset={(tileIndex, levelsToSell, sellLand) =>
            isOnlineMatch
              ? peerMgrRef.current?.sendIntent({
                  type: 'SELL_ASSET',
                  tileIndex,
                  levelsToSell,
                  sellLand,
                })
              : handleSellAsset(tileIndex, levelsToSell, sellLand)
          }
          onResolveDebt={() => {
            if (isOnlineMatch) {
              peerMgrRef.current?.sendIntent({ type: 'resolve_debt' });
              setShowManageModal(false);
            } else {
              handleResolveDebt();
            }
          }}
          onDeclareBankrupt={() => {
            if (isOnlineMatch) {
              peerMgrRef.current?.sendIntent({ type: 'declare_bankrupt' });
              setShowManageModal(false);
            } else {
              handleDeclareBankrupt();
            }
          }}
          onClose={() => setShowManageModal(false)}
        />
      )}

      {showRulesModal && (
        <QuickRulesModal onClose={() => setShowRulesModal(false)} />
      )}

      {effectiveGameState.turnPhase === 'game_over' && (
        <VictoryModal
          players={effectiveGameState.players}
          winnerId={effectiveGameState.winnerId}
          winnerReason={effectiveGameState.winnerReason}
          humanId={effectiveMyId}
          tiles={effectiveGameState.tiles}
          properties={effectiveGameState.properties}
          turnNumber={effectiveGameState.turnNumber}
          onPlayAgain={() => {
            if (isOnlineMatch) {
              peerMgrRef.current?.rematch();
            } else if (setupConfig) {
              handleStartGame(setupConfig);
            }
          }}
          onBackHome={handleExitMatch}
        />
      )}
    </>
  );
}
