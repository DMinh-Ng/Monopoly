import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BuyoutModal,
  BuyPropertyModal,
  CardModal,
  GameOverModal,
  PropertyManagerModal,
  QuickRulesModal,
  TradeModal,
  UpgradePropertyModal,
} from './components/ActionModals';
import { CameraPulseEvent } from './components/board3d/Board3DScene';
import { GameBoardView } from './components/GameBoardView';
import { StartFlow } from './components/StartFlow';
import {
  PLAYER_COLOR_OPTIONS,
  TOKEN_ICON_OPTIONS,
} from './components/TokenIcon';
import { BOARD_LENGTH, createDeck, MAPS } from './data/maps';
import {
  botChooseHighlightTile,
  botChoosePropertyToSell,
  botChooseTravelTarget,
  botDecideBuyout,
  botDecideInitialPurchase,
  botDecideJailAction,
  botDecideUpgrade,
  botEvaluateTrade,
} from './engine/botAI';
import {
  calculateBuyoutCost,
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
  isPurchasable,
  JAIL_FINE,
  JAIL_TILE,
  LANDMARK_LEVEL,
  liquidateToPayDebt,
  MAX_JAIL_TURNS,
  rollDicePair,
  sellProperty,
  STARTING_CASH,
} from './engine/rules';
import { sound } from './engine/sound';
import {
  ConnectionStatus,
  loadStoredOnlineSession,
  MultiplayerClient,
  saveStoredOnlineSession,
} from './network/multiplayerClient';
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
  TradeOffer,
} from './types/game';
import { RoomSnapshot, RoomSummary } from './types/multiplayer';

const HUMAN_ID = 'player-human';
const BOT_NAMES = ['Bot Minh', 'Bot Lan', 'Bot Khôi'];
const STORAGE_KEY = 'co-ty-phu-360mobi-state-v3';
const LEGACY_STORAGE_KEYS = [
  'co-ty-phu-state',
  'co-ty-phu-360mobi-state',
  'co-ty-phu-360mobi-state-v2',
  'monopoly-state',
  'monopoly-game-state',
];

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

function loadSavedSession(): SavedSessionV2 | null {
  try {
    for (const legacy of LEGACY_STORAGE_KEYS) {
      window.localStorage.removeItem(legacy);
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SavedSessionV2>;
    if (
      parsed.version !== 'v3-sell-direct' ||
      !parsed.setupConfig ||
      !parsed.gameState ||
      !isMatchingCurrentTiles(parsed.gameState)
    ) {
      window.localStorage.removeItem(STORAGE_KEY);
      return null;
    }
    return parsed as SavedSessionV2;
  } catch {
    return null;
  }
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

  return {
    mapId: config.mapId,
    tiles,
    properties: createInitialProperties(tiles),
    players,
    currentPlayerIndex: 0,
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
        text: `${MAPS[config.mapId].name} · Bắt đầu!`,
        tone: 'highlight',
      },
    ],
    winnerId: null,
    winnerReason: null,
    turnNumber: 1,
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
  creditorId: string | null,
  reason: string,
): GameState {
  const bankruptPlayer = state.players.find((p) => p.id === bankruptId);
  if (!bankruptPlayer || bankruptPlayer.bankrupt) return state;

  const creditor = creditorId
    ? state.players.find((p) => p.id === creditorId && !p.bankrupt)
    : null;

  const nextProperties: Record<number, PropertyState> = { ...state.properties };
  let nextWorldCup = state.worldCupTileId;

  for (const key of Object.keys(nextProperties)) {
    const tileId = Number(key);
    const prop = nextProperties[tileId];
    if (prop.ownerId === bankruptId) {
      if (creditor) {
        nextProperties[tileId] = {
          ownerId: creditor.id,
          houses: prop.houses,
          rentBoost: prop.rentBoost ?? 1,
        };
      } else {
        nextProperties[tileId] = {
          ownerId: null,
          houses: 0,
          rentBoost: 1,
        };
        if (nextWorldCup === tileId) nextWorldCup = null;
      }
    }
  }

  const remainingPositiveCash = Math.max(0, bankruptPlayer.cash);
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
    if (creditor && p.id === creditor.id) {
      return {
        ...p,
        cash: p.cash + remainingPositiveCash,
        jailFreeCards: p.jailFreeCards + bankruptPlayer.jailFreeCards,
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
    botChoosePropertyToSell,
  );

  let nextLogs = state.logs;
  for (const sold of liq.soldTiles) {
    const tileName = state.tiles[sold.tileId]?.shortName ?? `Ô ${sold.tileId}`;
    nextLogs = prependLog(
      nextLogs,
      `${bot.name} bán ${tileName} (+${formatMoney(sold.refund)})`,
      'neutral',
    );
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
  const initialSaved = useRef<SavedSessionV2 | null | undefined>(undefined);
  if (initialSaved.current === undefined) {
    initialSaved.current = loadSavedSession();
  }

  const [setupConfig, setSetupConfig] = useState<GameSetupConfig | null>(
    () => initialSaved.current?.setupConfig ?? null,
  );
  const [gameState, setGameState] = useState<GameState | null>(
    () => initialSaved.current?.gameState ?? null,
  );

  const [botSpeed, setBotSpeed] = useState<1 | 2>(1);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [statusMessage, setStatusMessage] = useState('Lượt của bạn');
  const [popups, setPopups] = useState<CashPopup[]>([]);
  const [bubbles, setBubbles] = useState<SpeechBubble[]>([]);
  const [cameraPulse, setCameraPulse] = useState<CameraPulseEvent | null>(null);

  const [inspectedTileId, setInspectedTileId] = useState<number | null>(null);
  const [showManageModal, setShowManageModal] = useState(false);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [showRulesModal, setShowRulesModal] = useState(false);

  // Authoritative Online Multiplayer state (completely isolated from offline Bot mode)
  const [onlineStatus, setOnlineStatus] =
    useState<ConnectionStatus>('disconnected');
  const [onlineRooms, setOnlineRooms] = useState<RoomSummary[]>([]);
  const [activeRoom, setActiveRoom] = useState<RoomSnapshot | null>(null);
  const [onlinePlayerId, setOnlinePlayerId] = useState<string | null>(null);
  const [onlineError, setOnlineError] = useState<string | null>(null);
  const mpClientRef = useRef<MultiplayerClient | null>(null);
  const prevOnlineStateRef = useRef<GameState | null>(null);

  const stateRef = useRef<GameState | null>(null);
  stateRef.current = gameState;

  const botSpeedRef = useRef<1 | 2>(1);
  botSpeedRef.current = botSpeed;

  const sessionRef = useRef(0);

  const triggerCameraPulse = useCallback((kind: 'dice' | 'landmark') => {
    setCameraPulse({ id: Date.now() + Math.random(), kind });
  }, []);

  const pushCashPopup = useCallback((playerId: string, amount: number) => {
    if (amount === 0) return;
    const id = makeId('pop');
    setPopups((prev) => [...prev, { id, playerId, amount }]);
    window.setTimeout(() => {
      setPopups((prev) => prev.filter((p) => p.id !== id));
    }, 1550);
  }, []);

  const pushSpeechBubble = useCallback((playerId: string, text?: string) => {
    if (!text) return;
    const id = makeId('bub');
    setBubbles((prev) => [
      ...prev.filter((b) => b.playerId !== playerId),
      { id, playerId, text },
    ]);
    window.setTimeout(() => {
      setBubbles((prev) => prev.filter((b) => b.id !== id));
    }, 2400);
  }, []);

  const sleep = useCallback(
    (ms: number) =>
      new Promise<boolean>((resolve) => {
        const mySession = sessionRef.current;
        window.setTimeout(() => {
          resolve(sessionRef.current === mySession);
        }, Math.max(40, Math.round(ms / botSpeedRef.current)));
      }),
    [],
  );

  const handleToggleSound = () => {
    const next = !soundEnabled;
    sound.enabled = next;
    setSoundEnabled(next);
  };

  const ensureMultiplayerClient = useCallback(() => {
    if (mpClientRef.current) return mpClientRef.current;
    const client = new MultiplayerClient({
      onStatusChange: (st) => setOnlineStatus(st),
      onRoomList: (list) => setOnlineRooms(list),
      onSessionJoined: (room, sess) => {
        setOnlineError(null);
        setActiveRoom(room);
        setOnlinePlayerId(sess.playerId);
      },
      onRoomState: (room) => {
        setOnlineError(null);
        const prevOnline = prevOnlineStateRef.current;
        const nextOnline = room.gameState;
        if (prevOnline && nextOnline) {
          for (const p of nextOnline.players) {
            const oldP = prevOnline.players.find((o) => o.id === p.id);
            if (oldP && p.cash !== oldP.cash) {
              const delta = p.cash - oldP.cash;
              pushCashPopup(p.id, delta);
              if (delta > 0) sound.playCashIn();
              else sound.playCashOut();
            }
          }
          if (
            prevOnline.dice[0] !== nextOnline.dice[0] ||
            prevOnline.dice[1] !== nextOnline.dice[1]
          ) {
            sound.playDiceRoll();
            triggerCameraPulse('dice');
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
      },
      onRoomLeft: () => {
        prevOnlineStateRef.current = null;
        setActiveRoom(null);
        setOnlinePlayerId(null);
        setShowManageModal(false);
        setShowTradeModal(false);
      },
      onRejected: (_code, message) => {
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
    mpClientRef.current = client;
    return client;
  }, [pushCashPopup, triggerCameraPulse]);

  // Auto-reconnect seamlessly if browser refreshed mid-online match
  useEffect(() => {
    const stored = loadStoredOnlineSession();
    if (stored) {
      const client = ensureMultiplayerClient();
      client.connect(stored);
    }
    return () => {
      mpClientRef.current?.disconnect();
      mpClientRef.current = null;
    };
  }, [ensureMultiplayerClient]);

  const handleEnterLobby = useCallback(() => {
    setOnlineError(null);
    const client = ensureMultiplayerClient();
    client.connect(loadStoredOnlineSession());
  }, [ensureMultiplayerClient]);

  const handleExitLobby = useCallback(() => {
    mpClientRef.current?.disconnect();
    mpClientRef.current = null;
    saveStoredOnlineSession(null);
    setActiveRoom(null);
    setOnlinePlayerId(null);
    setOnlineRooms([]);
    setOnlineError(null);
  }, []);

  const handleStartGame = (config: GameSetupConfig) => {
    sessionRef.current += 1;
    setSetupConfig(config);
    setGameState(createInitialGameState(config));
    setShowManageModal(false);
    setShowTradeModal(false);
    setShowRulesModal(false);
    setInspectedTileId(null);
    setBubbles([]);
    setStatusMessage('Lượt của bạn');
  };

  const handleExitToHome = () => {
    sessionRef.current += 1;
    setGameState(null);
    setShowManageModal(false);
    setShowTradeModal(false);
    setInspectedTileId(null);
    setBubbles([]);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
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

      // 1. Tile 8 Hoang Đảo (Jail) — landing normally traps player (360mobi Desert Island rule!)
      if (tile.type === 'jail') {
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

      setGameState((prev) => (prev ? { ...prev, turnPhase: 'moving' } : prev));

      let pos = startPlayer.position;
      const dir = steps >= 0 ? 1 : -1;
      const total = Math.abs(steps);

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

        const alive = await sleep(170);
        if (!alive) return;
      }

      const alive = await sleep(140);
      if (!alive) return;

      resolveLanding(playerId, pos);
    },
    [pushCashPopup, resolveLanding, sleep],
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

      setStatusMessage(`${player.name} bay tới ${targetName}`);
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

      const ok = await sleep(500);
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
    setStatusMessage(`${player.name} đang đổ...`);
    setGameState((prev) => (prev ? { ...prev, turnPhase: 'rolling' } : prev));

    const alive = await sleep(540);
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
        const ok = await sleep(240);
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
        const ok = await sleep(240);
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
    setStatusMessage(`${freshPlayer.name}: ${d1} + ${d2} = ${sum}`);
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

    const ok = await sleep(200);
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

  /* HUMAN PROPERTY MANAGEMENT (SELL OUTRIGHT TO BANK) / TRADE */
  const handleSellProperty = (tileId: number) => {
    setGameState((prev) => {
      if (!prev) return prev;
      const human = prev.players.find((p) => p.id === HUMAN_ID);
      if (!human) return prev;
      const res = sellProperty(
        tileId,
        HUMAN_ID,
        prev.tiles,
        prev.properties,
        prev.players,
        prev.worldCupTileId,
      );
      if (!res.sold) return prev;

      const tile = prev.tiles[tileId];
      sound.playCashIn();
      pushCashPopup(HUMAN_ID, res.refund);
      return {
        ...prev,
        properties: res.properties,
        players: res.players,
        worldCupTileId: res.worldCupTileId,
        logs: prependLog(
          prev.logs,
          `${human.name} bán ${tile.shortName} (+${formatMoney(res.refund)})`,
          'positive',
        ),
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

  const handleSubmitTrade = (
    offer: TradeOffer,
  ): { accepted: boolean; reason: string } => {
    const current = stateRef.current;
    if (!current) return { accepted: false, reason: 'Lỗi.' };
    const bot = current.players.find((p) => p.id === offer.toPlayerId);
    if (!bot) return { accepted: false, reason: 'Lỗi.' };

    const result = botEvaluateTrade(
      bot,
      offer,
      current.tiles,
      current.properties,
    );

    if (result.accepted) {
      sound.playBuy();
      pushSpeechBubble(bot.id, 'Chốt kèo!');
      const cashDeltaHuman = offer.requestCash - offer.offerCash;
      if (cashDeltaHuman !== 0) {
        pushCashPopup(offer.fromPlayerId, cashDeltaHuman);
        pushCashPopup(offer.toPlayerId, -cashDeltaHuman);
      }

      setGameState((prev) => {
        if (!prev) return prev;
        const nextProps = { ...prev.properties };
        offer.offerTileIds.forEach((id) => {
          if (nextProps[id]) {
            nextProps[id] = { ...nextProps[id], ownerId: offer.toPlayerId };
          }
        });
        offer.requestTileIds.forEach((id) => {
          if (nextProps[id]) {
            nextProps[id] = { ...nextProps[id], ownerId: offer.fromPlayerId };
          }
        });

        const nextPlayers = prev.players.map((p) => {
          if (p.id === offer.fromPlayerId) {
            return {
              ...p,
              cash: p.cash - offer.offerCash + offer.requestCash,
              jailFreeCards:
                p.jailFreeCards - offer.offerJailCards + offer.requestJailCards,
            };
          }
          if (p.id === offer.toPlayerId) {
            return {
              ...p,
              cash: p.cash + offer.offerCash - offer.requestCash,
              jailFreeCards:
                p.jailFreeCards + offer.offerJailCards - offer.requestJailCards,
            };
          }
          return p;
        });

        return applyVictoryIfReached({
          ...prev,
          properties: nextProps,
          players: nextPlayers,
          logs: prependLog(prev.logs, `Giao dịch với ${bot.name}`, 'positive'),
        });
      });
    }

    return result;
  };

  const handleEndTurn = () => {
    setGameState((prev) => {
      if (!prev || prev.turnPhase !== 'turn_end') return prev;
      return advanceToNextPlayer(prev);
    });
  };

  /* BOT AUTOMATION EFFECTS */
  useEffect(() => {
    if (!gameState || gameState.turnPhase !== 'await_roll') return;
    const currentPlayer = gameState.players[gameState.currentPlayerIndex];
    if (!currentPlayer || currentPlayer.bankrupt) return;

    if (!currentPlayer.isBot) {
      setStatusMessage(currentPlayer.inJail ? 'Hoang Đảo' : 'Lượt của bạn');
      return;
    }

    setStatusMessage(`Lượt ${currentPlayer.name}`);
    const timer = window.setTimeout(() => {
      const latest = stateRef.current;
      if (!latest || latest.turnPhase !== 'await_roll') return;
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
    }, Math.round(600 / botSpeed));

    return () => window.clearTimeout(timer);
  }, [
    gameState?.turnPhase,
    gameState?.currentPlayerIndex,
    gameState?.turnNumber,
    gameState?.players[gameState?.currentPlayerIndex ?? 0]?.inJail,
    botSpeed,
    handlePayJailFine,
    handleRollDice,
    handleUseJailCard,
  ]);

  useEffect(() => {
    if (!gameState || gameState.turnPhase !== 'card_modal' || !gameState.activeCard) {
      return;
    }
    const drawer = gameState.players.find(
      (p) => p.id === gameState.activeCard!.playerId,
    );
    if (!drawer || !drawer.isBot) return;

    const timer = window.setTimeout(() => {
      handleConfirmCard();
    }, Math.round(1050 / botSpeed));

    return () => window.clearTimeout(timer);
  }, [gameState?.turnPhase, gameState?.activeCard, botSpeed, handleConfirmCard]);

  useEffect(() => {
    if (!gameState || gameState.turnPhase !== 'await_travel') return;
    const active = gameState.players[gameState.currentPlayerIndex];
    if (!active || !active.isBot) return;

    setStatusMessage(`${active.name} chọn điểm bay...`);
    const timer = window.setTimeout(() => {
      const latest = stateRef.current;
      if (!latest || latest.turnPhase !== 'await_travel') return;
      const bot = latest.players[latest.currentPlayerIndex];
      if (!bot || !bot.isBot) return;

      const pick = botChooseTravelTarget(bot, latest.tiles, latest.properties);
      pushSpeechBubble(bot.id, pick.bubble);
      flyPlayerToTile(bot.id, pick.targetTileId);
    }, Math.round(680 / botSpeed));

    return () => window.clearTimeout(timer);
  }, [
    gameState?.turnPhase,
    gameState?.currentPlayerIndex,
    botSpeed,
    flyPlayerToTile,
    pushSpeechBubble,
  ]);

  useEffect(() => {
    const activeState = activeRoom?.gameState ?? gameState;
    const myId = activeRoom?.gameState && onlinePlayerId ? onlinePlayerId : HUMAN_ID;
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
  ]);

  const isOnlineMatch = Boolean(activeRoom?.gameState && onlinePlayerId);
  const effectiveGameState = isOnlineMatch ? activeRoom!.gameState! : gameState;
  const effectiveMyId = isOnlineMatch ? onlinePlayerId! : HUMAN_ID;

  if (!effectiveGameState) {
    return (
      <StartFlow
        onStartGame={handleStartGame}
        onlineConnectionStatus={onlineStatus}
        onlineRooms={onlineRooms}
        activeRoom={activeRoom}
        onlinePlayerId={onlinePlayerId}
        onlineError={onlineError}
        onEnterLobby={handleEnterLobby}
        onExitLobby={handleExitLobby}
        onRefreshRooms={() => mpClientRef.current?.send({ type: 'list_rooms' })}
        onCreateRoom={(params: {
          playerName: string;
          color: string;
          icon: TokenIconId;
          mapId: MapId;
          botPersonality: BotPersonality;
        }) => {
          setOnlineError(null);
          mpClientRef.current?.send({ type: 'create_room', ...params });
        }}
        onJoinRoom={(params: {
          roomCode: string;
          playerName: string;
          color: string;
          icon: TokenIconId;
        }) => {
          setOnlineError(null);
          mpClientRef.current?.send({ type: 'join_room', ...params });
        }}
        onLeaveRoom={() => {
          mpClientRef.current?.send({ type: 'leave_room' });
        }}
        onToggleReady={() => {
          mpClientRef.current?.send({ type: 'toggle_ready' });
        }}
        onAddBot={() => {
          mpClientRef.current?.send({ type: 'add_bot' });
        }}
        onRemoveBot={(botId) => {
          mpClientRef.current?.send({ type: 'remove_bot', playerId: botId });
        }}
        onUpdateRoomConfig={(patch) => {
          mpClientRef.current?.send({ type: 'update_room_config', ...patch });
        }}
        onStartOnlineMatch={() => {
          mpClientRef.current?.send({ type: 'start_match' });
        }}
      />
    );
  }

  const human =
    effectiveGameState.players.find((p) => p.id === effectiveMyId) ??
    effectiveGameState.players[0];
  const bots = effectiveGameState.players.filter((p) => p.isBot);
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

  const effectiveStatusMessage = isOnlineMatch
    ? isMyActiveTurn
      ? 'Lượt của bạn'
      : `Lượt ${currentPlayer?.name ?? '...'}`
    : statusMessage;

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
    if (isOnlineMatch) {
      mpClientRef.current?.send({ type: 'leave_room' });
      saveStoredOnlineSession(null);
      setActiveRoom(null);
      setOnlinePlayerId(null);
      setShowManageModal(false);
      setShowTradeModal(false);
      setInspectedTileId(null);
      return;
    }
    handleExitToHome();
  };

  return (
    <>
      <GameBoardView
        state={effectiveGameState}
        humanId={effectiveMyId}
        botSpeed={botSpeed}
        soundEnabled={soundEnabled}
        statusMessage={effectiveStatusMessage}
        popups={popups}
        bubbles={bubbles}
        cameraPulse={cameraPulse}
        inspectedTileId={inspectedTileId}
        canHumanManage={canHumanManage}
        canTrade={bots.some((b) => !b.bankrupt)}
        onlineInfo={onlineInfo}
        onToggleSpeed={() => setBotSpeed((s) => (s === 1 ? 2 : 1))}
        onToggleSound={handleToggleSound}
        onOpenRules={() => setShowRulesModal(true)}
        onExitToHome={handleExitMatch}
        onRollDice={() =>
          isOnlineMatch
            ? mpClientRef.current?.sendIntent({ type: 'roll_dice' })
            : handleRollDice()
        }
        onPayJailFine={() =>
          isOnlineMatch
            ? mpClientRef.current?.sendIntent({ type: 'pay_jail_fine' })
            : handlePayJailFine()
        }
        onUseJailCard={() =>
          isOnlineMatch
            ? mpClientRef.current?.sendIntent({ type: 'use_jail_card' })
            : handleUseJailCard()
        }
        onEndTurn={() =>
          isOnlineMatch
            ? mpClientRef.current?.sendIntent({ type: 'end_turn' })
            : handleEndTurn()
        }
        onOpenDebtModal={() => setShowManageModal(true)}
        onOpenManage={() => setShowManageModal(true)}
        onOpenTrade={() => setShowTradeModal(true)}
        onSelectTile={(id) => setInspectedTileId(id)}
        onSelectTravelTile={(tileId) =>
          isOnlineMatch
            ? mpClientRef.current?.sendIntent({ type: 'select_travel', tileId })
            : flyPlayerToTile(HUMAN_ID, tileId)
        }
        onSelectWorldCupTile={(tileId) =>
          isOnlineMatch
            ? mpClientRef.current?.sendIntent({ type: 'select_worldcup', tileId })
            : handleSelectWorldCupTile(tileId)
        }
        onSelectBoostTile={(tileId) =>
          isOnlineMatch
            ? mpClientRef.current?.sendIntent({ type: 'select_boost', tileId })
            : handleSelectBoostTile(tileId)
        }
      />

      {onlineError && isOnlineMatch && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 px-4 py-1.5 rounded-full bg-rose-600 border-2 border-rose-200 text-white text-xs font-extrabold shadow-xl">
          {onlineError}
        </div>
      )}

      {isMyActiveTurn &&
        effectiveGameState.turnPhase === 'await_buy' &&
        effectiveGameState.pendingBuyTileId !== null && (
          <BuyPropertyModal
            tile={effectiveGameState.tiles[effectiveGameState.pendingBuyTileId]}
            player={human}
            onBuy={(housesToBuild) =>
              isOnlineMatch
                ? mpClientRef.current?.sendIntent({
                    type: 'buy_property',
                    housesToBuild,
                  })
                : handleHumanBuy(housesToBuild)
            }
            onSkip={() =>
              isOnlineMatch
                ? mpClientRef.current?.sendIntent({ type: 'skip_buy' })
                : handleHumanSkipBuy()
            }
          />
        )}

      {isMyActiveTurn &&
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
                ? mpClientRef.current?.sendIntent({
                    type: 'upgrade_property',
                    targetHouses,
                  })
                : handleHumanUpgrade(targetHouses)
            }
            onSkip={() =>
              isOnlineMatch
                ? mpClientRef.current?.sendIntent({ type: 'skip_upgrade' })
                : handleHumanSkipUpgrade()
            }
          />
        )}

      {isMyActiveTurn &&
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
                ? mpClientRef.current?.sendIntent({ type: 'buyout' })
                : handleHumanBuyout()
            }
            onSkip={() =>
              isOnlineMatch
                ? mpClientRef.current?.sendIntent({ type: 'skip_buyout' })
                : handleHumanSkipBuyout()
            }
          />
        )}

      {effectiveGameState.turnPhase === 'card_modal' &&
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
                  mpClientRef.current?.sendIntent({ type: 'confirm_card' });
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
          onSellProperty={(tileId) =>
            isOnlineMatch
              ? mpClientRef.current?.sendIntent({ type: 'sell_property', tileId })
              : handleSellProperty(tileId)
          }
          onResolveDebt={() => {
            if (isOnlineMatch) {
              mpClientRef.current?.sendIntent({ type: 'resolve_debt' });
              setShowManageModal(false);
            } else {
              handleResolveDebt();
            }
          }}
          onDeclareBankrupt={() => {
            if (isOnlineMatch) {
              mpClientRef.current?.sendIntent({ type: 'declare_bankrupt' });
              setShowManageModal(false);
            } else {
              handleDeclareBankrupt();
            }
          }}
          onClose={() => setShowManageModal(false)}
        />
      )}

      {showTradeModal && (
        <TradeModal
          human={human}
          bots={bots}
          tiles={effectiveGameState.tiles}
          properties={effectiveGameState.properties}
          onSubmitTrade={(offer) => {
            if (isOnlineMatch) {
              mpClientRef.current?.sendIntent({ type: 'propose_trade', offer });
              return { accepted: true, reason: 'Đã gửi đề nghị...' };
            }
            return handleSubmitTrade(offer);
          }}
          onClose={() => setShowTradeModal(false)}
        />
      )}

      {showRulesModal && (
        <QuickRulesModal onClose={() => setShowRulesModal(false)} />
      )}

      {effectiveGameState.turnPhase === 'game_over' && (
        <GameOverModal
          players={effectiveGameState.players}
          winnerId={effectiveGameState.winnerId}
          winnerReason={effectiveGameState.winnerReason}
          humanId={effectiveMyId}
          tiles={effectiveGameState.tiles}
          properties={effectiveGameState.properties}
          turnNumber={effectiveGameState.turnNumber}
          onPlayAgain={() => {
            if (isOnlineMatch) {
              mpClientRef.current?.send({ type: 'rematch' });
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
