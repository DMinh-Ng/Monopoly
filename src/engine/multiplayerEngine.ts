import { BOARD_LENGTH, createDeck, MAPS } from '../data/maps';
import {
  BotPersonality,
  GameLogEntry,
  GameState,
  MapId,
  Player,
  PropertyState,
  TokenIconId,
  TradeOffer,
} from '../types/game';
import {
  PlayerIntent,
  RoomSeat,
  RoomSnapshot,
  RoomSummary,
} from '../types/multiplayer';
import {
  botChooseAssetToSell,
  botChooseHighlightTile,
  botChooseTravelTarget,
  botDecideBuyout,
  botDecideInitialPurchase,
  botDecideJailAction,
  botDecideUpgrade,
  botEvaluateTrade,
} from './botAI';
import {
  calculateBuyoutCost,
  calculateMaxLiquidatableCash,
  calculateRent,
  calculateRepairCost,
  canBuyoutTile,
  canInitialPurchase,
  canTradeTile,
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
  sellProperty,
  sellPropertyLevels,
  STARTING_CASH,
} from './rules';

export const MAX_ROOM_PLAYERS = 4;

const BOT_NAMES = ['Bot Minh', 'Bot Lan', 'Bot Khôi', 'Bot An'];
const FALLBACK_COLORS = ['#f59e0b', '#38bdf8', '#f43f5e', '#10b981', '#a855f7'];
const FALLBACK_ICONS: TokenIconId[] = [
  'crown',
  'rocket',
  'car',
  'ship',
  'gem',
  'compass',
];

export interface ActionResult {
  ok: boolean;
  code?: string;
  message?: string;
  room: RoomSnapshot;
  tradeFeedback?: { accepted: boolean; reason: string };
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

export function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function prependLog(
  logs: GameLogEntry[],
  text: string,
  tone: GameLogEntry['tone'] = 'neutral',
): GameLogEntry[] {
  return [{ id: makeId('log'), text, tone }, ...logs].slice(0, 30);
}

function bumpRoom(room: RoomSnapshot, next: Partial<RoomSnapshot>): RoomSnapshot {
  return {
    ...room,
    ...next,
    version: room.version + 1,
    updatedAt: Date.now(),
  };
}

export function toRoomSummary(room: RoomSnapshot): RoomSummary {
  const host = room.seats.find((s) => s.isHost) ?? room.seats[0];
  return {
    roomCode: room.roomCode,
    hostName: host?.name ?? 'Phòng mới',
    mapId: room.mapId,
    status: room.status,
    seatCount: room.seats.length,
    maxSeats: MAX_ROOM_PLAYERS,
    humanCount: room.seats.filter((s) => !s.isBot).length,
  };
}

export function createRoomState(params: {
  roomCode?: string;
  hostPlayerId: string;
  hostName: string;
  color: string;
  icon: TokenIconId;
  mapId: MapId;
  botPersonality: BotPersonality;
}): RoomSnapshot {
  return {
    roomCode: params.roomCode ?? generateRoomCode(),
    mapId: params.mapId,
    botPersonality: params.botPersonality,
    status: 'waiting',
    version: 1,
    updatedAt: Date.now(),
    gameState: null,
    seats: [
      {
        playerId: params.hostPlayerId,
        name: params.hostName.trim().slice(0, 14) || 'Chủ Phòng',
        color: params.color,
        icon: params.icon,
        isBot: false,
        isHost: true,
        ready: true,
        connected: true,
      },
    ],
  };
}

function pickUnusedColor(seats: RoomSeat[], preferred?: string): string {
  const used = new Set(seats.map((s) => s.color));
  if (preferred && !used.has(preferred)) return preferred;
  return FALLBACK_COLORS.find((c) => !used.has(c)) ?? FALLBACK_COLORS[0];
}

function pickUnusedIcon(seats: RoomSeat[], preferred?: TokenIconId): TokenIconId {
  const used = new Set(seats.map((s) => s.icon));
  if (preferred && !used.has(preferred)) return preferred;
  return FALLBACK_ICONS.find((ic) => !used.has(ic)) ?? FALLBACK_ICONS[0];
}

export function joinRoomState(
  room: RoomSnapshot,
  params: {
    playerId: string;
    name: string;
    color: string;
    icon: TokenIconId;
  },
): ActionResult {
  if (room.status !== 'waiting') {
    return {
      ok: false,
      code: 'ROOM_IN_PROGRESS',
      message: 'Phòng đang thi đấu, không thể vào thêm.',
      room,
    };
  }
  if (room.seats.length >= MAX_ROOM_PLAYERS) {
    return {
      ok: false,
      code: 'ROOM_FULL',
      message: 'Phòng đã đủ 4 người chơi.',
      room,
    };
  }
  const seat: RoomSeat = {
    playerId: params.playerId,
    name: params.name.trim().slice(0, 14) || `Người chơi ${room.seats.length + 1}`,
    color: pickUnusedColor(room.seats, params.color),
    icon: pickUnusedIcon(room.seats, params.icon),
    isBot: false,
    isHost: false,
    ready: false,
    connected: true,
  };
  return {
    ok: true,
    room: bumpRoom(room, { seats: [...room.seats, seat] }),
  };
}

export function addBotToRoom(
  room: RoomSnapshot,
  requesterId: string,
  personality?: BotPersonality,
): ActionResult {
  const requester = room.seats.find((s) => s.playerId === requesterId);
  if (!requester?.isHost) {
    return { ok: false, code: 'NOT_HOST', message: 'Chỉ chủ phòng mới được thêm Bot.', room };
  }
  if (room.status !== 'waiting') {
    return { ok: false, code: 'ROOM_IN_PROGRESS', message: 'Trận đấu đã bắt đầu.', room };
  }
  if (room.seats.length >= MAX_ROOM_PLAYERS) {
    return { ok: false, code: 'ROOM_FULL', message: 'Phòng đã đủ 4 người.', room };
  }
  const botIdx = room.seats.filter((s) => s.isBot).length;
  const botSeat: RoomSeat = {
    playerId: makeId('bot'),
    name: BOT_NAMES[botIdx % BOT_NAMES.length],
    color: pickUnusedColor(room.seats),
    icon: pickUnusedIcon(room.seats),
    isBot: true,
    personality: personality ?? room.botPersonality,
    isHost: false,
    ready: true,
    connected: true,
  };
  return {
    ok: true,
    room: bumpRoom(room, { seats: [...room.seats, botSeat] }),
  };
}

export function removeBotFromRoom(
  room: RoomSnapshot,
  requesterId: string,
  botId: string,
): ActionResult {
  const requester = room.seats.find((s) => s.playerId === requesterId);
  if (!requester?.isHost) {
    return { ok: false, code: 'NOT_HOST', message: 'Chỉ chủ phòng mới được xóa Bot.', room };
  }
  if (room.status !== 'waiting') {
    return { ok: false, code: 'ROOM_IN_PROGRESS', message: 'Trận đấu đã bắt đầu.', room };
  }
  const target = room.seats.find((s) => s.playerId === botId && s.isBot);
  if (!target) {
    return { ok: false, code: 'BOT_NOT_FOUND', message: 'Không tìm thấy Bot.', room };
  }
  return {
    ok: true,
    room: bumpRoom(room, {
      seats: room.seats.filter((s) => s.playerId !== botId),
    }),
  };
}

export function updateRoomConfig(
  room: RoomSnapshot,
  requesterId: string,
  patch: { mapId?: MapId; botPersonality?: BotPersonality },
): ActionResult {
  const requester = room.seats.find((s) => s.playerId === requesterId);
  if (!requester?.isHost) {
    return { ok: false, code: 'NOT_HOST', message: 'Chỉ chủ phòng mới được chỉnh cài đặt.', room };
  }
  if (room.status !== 'waiting') {
    return { ok: false, code: 'ROOM_IN_PROGRESS', message: 'Trận đấu đã bắt đầu.', room };
  }
  const nextPersonality = patch.botPersonality ?? room.botPersonality;
  const nextSeats = room.seats.map((s) =>
    s.isBot ? { ...s, personality: nextPersonality } : s,
  );
  return {
    ok: true,
    room: bumpRoom(room, {
      mapId: patch.mapId ?? room.mapId,
      botPersonality: nextPersonality,
      seats: nextSeats,
    }),
  };
}

export function toggleSeatReady(room: RoomSnapshot, playerId: string): ActionResult {
  if (room.status !== 'waiting') {
    return { ok: false, code: 'ROOM_IN_PROGRESS', message: 'Trận đấu đã bắt đầu.', room };
  }
  const seat = room.seats.find((s) => s.playerId === playerId);
  if (!seat) {
    return { ok: false, code: 'NOT_IN_ROOM', message: 'Bạn không thuộc phòng này.', room };
  }
  return {
    ok: true,
    room: bumpRoom(room, {
      seats: room.seats.map((s) =>
        s.playerId === playerId ? { ...s, ready: s.isHost ? true : !s.ready } : s,
      ),
    }),
  };
}

export function markSeatConnection(
  room: RoomSnapshot,
  playerId: string,
  connected: boolean,
): RoomSnapshot {
  const exists = room.seats.some((s) => s.playerId === playerId);
  if (!exists) return room;
  return bumpRoom(room, {
    seats: room.seats.map((s) =>
      s.playerId === playerId ? { ...s, connected } : s,
    ),
  });
}

export function leaveRoomState(
  room: RoomSnapshot,
  playerId: string,
): { room: RoomSnapshot | null } {
  if (room.status === 'waiting') {
    const remaining = room.seats.filter((s) => s.playerId !== playerId);
    const remainingHumans = remaining.filter((s) => !s.isBot);
    if (remainingHumans.length === 0) return { room: null };
    if (!remaining.some((s) => s.isHost)) {
      const nextHostId = remainingHumans[0].playerId;
      return {
        room: bumpRoom(room, {
          seats: remaining.map((s) =>
            s.playerId === nextHostId ? { ...s, isHost: true, ready: true } : s,
          ),
        }),
      };
    }
    return { room: bumpRoom(room, { seats: remaining }) };
  }

  // Mid-match leave: keep seat marked disconnected so player can reconnect (or finish game cleanly)
  return { room: markSeatConnection(room, playerId, false) };
}

export function startRoomMatch(
  room: RoomSnapshot,
  requesterId: string,
  fixedFirstPlayerIndex?: number,
): ActionResult {
  const requester = room.seats.find((s) => s.playerId === requesterId);
  if (!requester?.isHost) {
    return { ok: false, code: 'NOT_HOST', message: 'Chỉ chủ phòng mới được bắt đầu trận.', room };
  }
  if (room.seats.length < 2) {
    return {
      ok: false,
      code: 'NEED_MORE_PLAYERS',
      message: 'Cần ít nhất 2 người chơi (hoặc thêm Bot) để bắt đầu.',
      room,
    };
  }
  const unready = room.seats.find((s) => !s.isHost && !s.isBot && !s.ready);
  if (unready) {
    return {
      ok: false,
      code: 'PLAYERS_NOT_READY',
      message: `${unready.name} chưa sẵn sàng.`,
      room,
    };
  }

  const tiles = MAPS[room.mapId].tiles;
  const players: Player[] = room.seats.map((s) => ({
    id: s.playerId,
    name: s.name,
    isBot: s.isBot,
    personality: s.personality,
    color: s.color,
    icon: s.icon,
    cash: STARTING_CASH,
    position: 0,
    passStartCount: 0,
    inJail: false,
    jailTurns: 0,
    jailFreeCards: 0,
    pendingTravel: false,
    bankrupt: false,
  }));

  const firstPlayerIndex =
    typeof fixedFirstPlayerIndex === 'number' &&
    fixedFirstPlayerIndex >= 0 &&
    fixedFirstPlayerIndex < players.length
      ? fixedFirstPlayerIndex
      : Math.floor(Math.random() * players.length);
  const firstPlayer = players[firstPlayerIndex];

  const gameState: GameState = {
    mapId: room.mapId,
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
    chanceDeck: createDeck('chance', room.mapId),
    communityDeck: createDeck('community', room.mapId),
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

  return {
    ok: true,
    room: bumpRoom(room, { status: 'playing', gameState }),
  };
}

/* ============================================================
   AUTHORITATIVE PURE 360MOBI GAME REDUCER
   ============================================================ */

function getNextActivePlayerIndex(players: Player[], fromIndex: number): number {
  const n = players.length;
  for (let offset = 1; offset <= n; offset++) {
    const idx = (fromIndex + offset) % n;
    if (!players[idx].bankrupt) return idx;
  }
  return fromIndex;
}

function applyVictory(state: GameState): GameState {
  const victory = checkVictory(state.players, state.tiles, state.properties);
  if (!victory) return state;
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

function executeBankruptcyPure(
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
      nextProperties[tileId] = { ownerId: null, houses: 0, rentBoost: 1 };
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

  return applyVictory({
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
  });
}

function advanceTurnPure(state: GameState): GameState {
  const checked = applyVictory(state);
  if (checked.turnPhase === 'game_over') return checked;

  const current = checked.players[checked.currentPlayerIndex];
  if (
    current &&
    !current.bankrupt &&
    checked.rolledDoublesThisTurn &&
    !current.inJail &&
    !current.pendingTravel
  ) {
    return {
      ...checked,
      turnPhase: 'await_roll',
      rolledDoublesThisTurn: false,
      pendingBuyTileId: null,
      pendingUpgradeTileId: null,
      pendingBuyoutTileId: null,
      activeCard: null,
      logs: prependLog(checked.logs, `${current.name} tung đôi — đi thêm lượt!`, 'highlight'),
    };
  }

  const nextIdx = getNextActivePlayerIndex(
    checked.players,
    checked.currentPlayerIndex,
  );
  const nextPlayer = checked.players[nextIdx];
  const nextTurnNumber =
    nextIdx <= checked.currentPlayerIndex
      ? checked.turnNumber + 1
      : checked.turnNumber;

  return {
    ...checked,
    currentPlayerIndex: nextIdx,
    turnPhase: nextPlayer?.pendingTravel ? 'await_travel' : 'await_roll',
    consecutiveDoubles: 0,
    rolledDoublesThisTurn: false,
    pendingBuyTileId: null,
    pendingUpgradeTileId: null,
    pendingBuyoutTileId: null,
    activeCard: null,
    debt: null,
    turnNumber: nextTurnNumber,
  };
}

function settleAfterAction(state: GameState): GameState {
  const checked = applyVictory(state);
  if (checked.turnPhase === 'game_over') return checked;
  const active = checked.players[checked.currentPlayerIndex];
  if (!active || active.bankrupt) return advanceTurnPure(checked);

  if (checked.rolledDoublesThisTurn && !active.inJail && !active.pendingTravel) {
    return {
      ...checked,
      turnPhase: 'await_roll',
      rolledDoublesThisTurn: false,
      pendingBuyTileId: null,
      pendingUpgradeTileId: null,
      pendingBuyoutTileId: null,
      activeCard: null,
      logs: prependLog(checked.logs, `${active.name} tung đôi — đi thêm lượt!`, 'highlight'),
    };
  }

  return {
    ...checked,
    turnPhase: 'turn_end',
    pendingBuyTileId: null,
    pendingUpgradeTileId: null,
    pendingBuyoutTileId: null,
    activeCard: null,
  };
}

function handleNegativeCashPure(
  state: GameState,
  playerId: string,
  creditorId: string | null,
  reason: string,
): GameState {
  const player = state.players.find((p) => p.id === playerId);
  if (!player || player.cash >= 0) return state;

  if (player.isBot) {
    const liq = liquidateToPayDebt(
      playerId,
      state.tiles,
      state.properties,
      state.players,
      state.worldCupTileId,
      botChooseAssetToSell,
    );
    let logs = state.logs;
    for (const s of liq.soldTiles) {
      const name = state.tiles[s.tileId]?.shortName ?? `Ô ${s.tileId}`;
      const label = s.soldLand
        ? `${player.name} bán ${name} (+${formatMoney(s.refund)})`
        : `${player.name} hạ ${s.soldLevels} nhà tại ${name} (+${formatMoney(s.refund)})`;
      logs = prependLog(logs, label, 'neutral');
    }
    const afterLiq: GameState = {
      ...state,
      properties: liq.properties,
      players: liq.players,
      worldCupTileId: liq.worldCupTileId,
      logs,
    };
    if (liq.stillInDebt) {
      return executeBankruptcyPure(afterLiq, playerId, creditorId, reason);
    }
    return afterLiq;
  }

  return {
    ...state,
    turnPhase: 'debt_resolution',
    debt: { playerId, creditorId, reason },
  };
}

function resolveLandingPure(state: GameState, playerId: string, tileId: number): GameState {
  const player = state.players.find((p) => p.id === playerId);
  const tile = state.tiles[tileId];
  if (!player || !tile || player.bankrupt) return settleAfterAction(state);

  // 1. Tile 8 Hoang Đảo — skipped on turn 1 (not trapped), traps normally from turn 2+
  if (tile.type === 'jail') {
    if (isFirstTurnJailSkipped(state.turnNumber)) {
      return settleAfterAction({
        ...state,
        logs: prependLog(
          state.logs,
          `${player.name} ghé Hoang Đảo (lượt 1 miễn nhốt)!`,
          'positive',
        ),
      });
    }
    return settleAfterAction({
      ...state,
      consecutiveDoubles: 0,
      rolledDoublesThisTurn: false,
      players: state.players.map((p) =>
        p.id === playerId ? { ...p, inJail: true, jailTurns: 0 } : p,
      ),
      logs: prependLog(state.logs, `${player.name} mắc kẹt Hoang Đảo!`, 'negative'),
    });
  }

  // 2. Tile 16 Triển Lãm / World Cup
  if (tile.type === 'worldcup') {
    const own = getOwnedTiles(playerId, state.tiles, state.properties);
    if (own.length === 0) {
      return settleAfterAction({
        ...state,
        logs: prependLog(state.logs, `${player.name} vào ${tile.name}`, 'neutral'),
      });
    }
    return {
      ...state,
      turnPhase: 'await_worldcup',
      logs: prependLog(state.logs, `${player.name} chọn ô Lễ Hội ×2!`, 'highlight'),
    };
  }

  // 3. Tile 24 Bến Xe / Du Lịch
  if (tile.type === 'travel') {
    return settleAfterAction({
      ...state,
      rolledDoublesThisTurn: false,
      players: state.players.map((p) =>
        p.id === playerId ? { ...p, pendingTravel: true } : p,
      ),
      logs: prependLog(state.logs, `${player.name} nhận vé bay lượt sau!`, 'highlight'),
    });
  }

  // 4. Tax
  if (tile.type === 'tax') {
    const amount = tile.taxAmount ?? 800;
    const paid: GameState = {
      ...state,
      players: state.players.map((p) =>
        p.id === playerId ? { ...p, cash: p.cash - amount } : p,
      ),
      logs: prependLog(state.logs, `${player.name} nộp thuế -${formatMoney(amount)}`, 'negative'),
    };
    const checked = handleNegativeCashPure(paid, playerId, null, 'Thuế');
    if (checked.turnPhase === 'debt_resolution' || checked.turnPhase === 'game_over') {
      return checked;
    }
    return settleAfterAction(checked);
  }

  // 5. Chance / Community Card
  if (tile.type === 'chance' || tile.type === 'community') {
    const isChance = tile.type === 'chance';
    const deck = isChance ? state.chanceDeck : state.communityDeck;
    const [drawn, ...rest] =
      deck.length > 0 ? deck : createDeck(isChance ? 'chance' : 'community', state.mapId);
    const nextDeck = [...rest, drawn];
    return {
      ...state,
      chanceDeck: isChance ? nextDeck : state.chanceDeck,
      communityDeck: isChance ? state.communityDeck : nextDeck,
      turnPhase: 'card_modal',
      activeCard: { card: drawn, playerId },
      logs: prependLog(
        state.logs,
        `${player.name} rút ${isChance ? 'Cơ Hội' : 'Khí Vận'}: ${drawn.title}`,
        'highlight',
      ),
    };
  }

  // 6. Purchasable Property / Beach
  if (isPurchasable(tile)) {
    const prop = state.properties[tile.id];
    if (!prop) return settleAfterAction(state);

    // 6A. Unowned -> await_buy (if affordable)
    if (!prop.ownerId) {
      if (player.cash >= (tile.price ?? 0)) {
        return {
          ...state,
          turnPhase: 'await_buy',
          pendingBuyTileId: tile.id,
        };
      }
      return settleAfterAction(state);
    }

    // 6B. Own City -> await_upgrade if options exist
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
        return {
          ...state,
          turnPhase: 'await_upgrade',
          pendingUpgradeTileId: tile.id,
        };
      }
      return settleAfterAction(state);
    }

    // 6C. Opponent's tile -> pay rent FIRST, then offer Buyout 1.5x if eligible
    if (prop.ownerId !== playerId) {
      const owner = state.players.find((p) => p.id === prop.ownerId);
      const rent = calculateRent(
        tile,
        state.properties,
        state.tiles,
        state.worldCupTileId,
      );
      if (owner && !owner.bankrupt && rent > 0) {
        const afterRent: GameState = {
          ...state,
          players: state.players.map((p) => {
            if (p.id === playerId) return { ...p, cash: p.cash - rent };
            if (p.id === owner.id) return { ...p, cash: p.cash + rent };
            return p;
          }),
          logs: prependLog(
            state.logs,
            `${player.name} trả ${formatMoney(rent)} cho ${owner.name}`,
            'negative',
          ),
        };
        const afterDebt = handleNegativeCashPure(
          afterRent,
          playerId,
          owner.id,
          `Tiền thuê ${tile.shortName}`,
        );
        if (
          afterDebt.turnPhase === 'debt_resolution' ||
          afterDebt.turnPhase === 'game_over'
        ) {
          return afterDebt;
        }
        const payerNow = afterDebt.players.find((p) => p.id === playerId);
        if (
          payerNow &&
          !payerNow.bankrupt &&
          canBuyoutTile(
            playerId,
            tile.id,
            afterDebt.tiles,
            afterDebt.properties,
            payerNow.cash,
          )
        ) {
          return {
            ...afterDebt,
            turnPhase: 'await_buyout',
            pendingBuyoutTileId: tile.id,
          };
        }
        return settleAfterAction(afterDebt);
      }
    }
  }

  return settleAfterAction(state);
}

function moveAndLandPure(
  state: GameState,
  playerId: string,
  steps: number,
  collectGo: boolean,
): GameState {
  const player = state.players.find((p) => p.id === playerId);
  if (!player) return state;

  let pos = player.position;
  let passedCount = 0;
  const dir = steps >= 0 ? 1 : -1;
  const total = Math.abs(steps);

  for (let i = 0; i < total; i++) {
    pos = (pos + dir + BOARD_LENGTH) % BOARD_LENGTH;
    if (dir > 0 && collectGo && pos === 0) {
      passedCount += 1;
    }
  }

  let logs = state.logs;
  if (passedCount > 0) {
    logs = prependLog(
      logs,
      `${player.name} qua Xuất Phát +${formatMoney(GO_BONUS * passedCount)}`,
      'positive',
    );
  }

  const moved: GameState = {
    ...state,
    players: state.players.map((p) =>
      p.id === playerId
        ? {
            ...p,
            position: pos,
            passStartCount: p.passStartCount + passedCount,
            cash: p.cash + GO_BONUS * passedCount,
          }
        : p,
    ),
    logs,
  };

  return resolveLandingPure(moved, playerId, pos);
}

export function applyPlayerIntent(
  room: RoomSnapshot,
  playerId: string,
  intent: PlayerIntent,
  fixedDice?: [number, number],
): ActionResult {
  if (room.status !== 'playing' || !room.gameState) {
    return { ok: false, code: 'MATCH_NOT_ACTIVE', message: 'Trận đấu chưa bắt đầu.', room };
  }

  const state = room.gameState;
  const active = state.players[state.currentPlayerIndex];
  const actor = state.players.find((p) => p.id === playerId);

  if (!actor || actor.bankrupt) {
    return { ok: false, code: 'INVALID_PLAYER', message: 'Người chơi không hợp lệ.', room };
  }

  // Debt resolution belongs to debt.playerId; every other turn intent requires active turn player
  if (
    intent.type === 'sell_property' ||
    intent.type === 'SELL_ASSET' ||
    intent.type === 'resolve_debt' ||
    intent.type === 'declare_bankrupt'
  ) {
    const allowedOwner =
      state.turnPhase === 'debt_resolution'
        ? state.debt?.playerId === playerId
        : active?.id === playerId &&
          (state.turnPhase === 'await_roll' || state.turnPhase === 'turn_end');
    if (!allowedOwner) {
      return {
        ok: false,
        code: 'NOT_YOUR_TURN',
        message: 'Chưa đến lượt thao tác tài sản của bạn.',
        room,
      };
    }
  } else if (active?.id !== playerId) {
    return {
      ok: false,
      code: 'NOT_YOUR_TURN',
      message: `Đang là lượt của ${active?.name ?? 'người chơi khác'}.`,
      room,
    };
  }

  const commit = (
    nextState: GameState,
    tradeFeedback?: { accepted: boolean; reason: string },
  ): ActionResult => {
    const finalState = applyVictory(nextState);
    const nextStatus = finalState.turnPhase === 'game_over' ? 'finished' : 'playing';
    return {
      ok: true,
      room: bumpRoom(room, { status: nextStatus, gameState: finalState }),
      tradeFeedback,
    };
  };

  switch (intent.type) {
    case 'pay_jail_fine': {
      if (state.turnPhase !== 'await_roll' || !actor.inJail) {
        return { ok: false, code: 'INVALID_PHASE', message: 'Không ở trạng thái Hoang Đảo.', room };
      }
      if (actor.cash < JAIL_FINE) {
        return { ok: false, code: 'INSUFFICIENT_FUNDS', message: 'Không đủ tiền nộp phạt.', room };
      }
      return commit({
        ...state,
        players: state.players.map((p) =>
          p.id === playerId
            ? { ...p, cash: p.cash - JAIL_FINE, inJail: false, jailTurns: 0 }
            : p,
        ),
        logs: prependLog(state.logs, `${actor.name} trả ${formatMoney(JAIL_FINE)} thoát đảo`, 'neutral'),
      });
    }

    case 'use_jail_card': {
      if (state.turnPhase !== 'await_roll' || !actor.inJail || actor.jailFreeCards <= 0) {
        return { ok: false, code: 'INVALID_ACTION', message: 'Không có thẻ thoát đảo.', room };
      }
      return commit({
        ...state,
        players: state.players.map((p) =>
          p.id === playerId
            ? { ...p, jailFreeCards: p.jailFreeCards - 1, inJail: false, jailTurns: 0 }
            : p,
        ),
        logs: prependLog(state.logs, `${actor.name} dùng thẻ thoát Hoang Đảo`, 'positive'),
      });
    }

    case 'roll_dice': {
      if (state.turnPhase !== 'await_roll') {
        return { ok: false, code: 'INVALID_PHASE', message: 'Không thể tung xúc xắc lúc này.', room };
      }
      const [d1, d2] = fixedDice ?? rollDicePair();
      const total = d1 + d2;
      const isDouble = d1 === d2;

      if (actor.inJail) {
        if (isDouble) {
          const freed: GameState = {
            ...state,
            dice: [d1, d2],
            consecutiveDoubles: 0,
            rolledDoublesThisTurn: false,
            players: state.players.map((p) =>
              p.id === playerId ? { ...p, inJail: false, jailTurns: 0 } : p,
            ),
            logs: prependLog(state.logs, `${actor.name} tung đôi ${d1}+${d2} thoát đảo!`, 'positive'),
          };
          return commit(moveAndLandPure(freed, playerId, total, true));
        }

        const nextTurns = actor.jailTurns + 1;
        if (nextTurns >= MAX_JAIL_TURNS) {
          const forced: GameState = {
            ...state,
            dice: [d1, d2],
            consecutiveDoubles: 0,
            rolledDoublesThisTurn: false,
            players: state.players.map((p) =>
              p.id === playerId
                ? { ...p, cash: p.cash - JAIL_FINE, inJail: false, jailTurns: 0 }
                : p,
            ),
            logs: prependLog(
              state.logs,
              `${actor.name} trả ${formatMoney(JAIL_FINE)} rời Hoang Đảo (${d1}+${d2})`,
              'negative',
            ),
          };
          const afterDebt = handleNegativeCashPure(forced, playerId, null, 'Phạt Hoang Đảo');
          if (
            afterDebt.turnPhase === 'debt_resolution' ||
            afterDebt.turnPhase === 'game_over'
          ) {
            return commit(afterDebt);
          }
          return commit(moveAndLandPure(afterDebt, playerId, total, true));
        }

        return commit(
          settleAfterAction({
            ...state,
            dice: [d1, d2],
            consecutiveDoubles: 0,
            rolledDoublesThisTurn: false,
            players: state.players.map((p) =>
              p.id === playerId ? { ...p, jailTurns: nextTurns } : p,
            ),
            logs: prependLog(
              state.logs,
              `${actor.name} tung ${d1}+${d2} — kẹt đảo (${nextTurns}/${MAX_JAIL_TURNS})`,
              'neutral',
            ),
          }),
        );
      }

      const nextDoubles = isDouble ? state.consecutiveDoubles + 1 : 0;
      if (nextDoubles >= 3) {
        return commit(
          settleAfterAction({
            ...state,
            dice: [d1, d2],
            consecutiveDoubles: 0,
            rolledDoublesThisTurn: false,
            players: state.players.map((p) =>
              p.id === playerId
                ? { ...p, position: JAIL_TILE, inJail: true, jailTurns: 0 }
                : p,
            ),
            logs: prependLog(state.logs, `${actor.name} tung đôi 3 lần — ra Hoang Đảo!`, 'negative'),
          }),
        );
      }

      const rolled: GameState = {
        ...state,
        dice: [d1, d2],
        consecutiveDoubles: nextDoubles,
        rolledDoublesThisTurn: isDouble,
        logs: prependLog(
          state.logs,
          `${actor.name} tung ${d1}+${d2} (${total})${isDouble ? ' · Đôi!' : ''}`,
          isDouble ? 'highlight' : 'neutral',
        ),
      };
      return commit(moveAndLandPure(rolled, playerId, total, true));
    }

    case 'buy_property': {
      if (state.turnPhase !== 'await_buy' || state.pendingBuyTileId === null) {
        return { ok: false, code: 'INVALID_PHASE', message: 'Không có ô đất chờ mua.', room };
      }
      const tile = state.tiles[state.pendingBuyTileId];
      const prop = state.properties[tile.id];
      if (!tile || !prop || prop.ownerId !== null) {
        return { ok: false, code: 'TILE_TAKEN', message: 'Ô đất đã có chủ.', room };
      }
      if (!canInitialPurchase(tile, intent.housesToBuild, actor.cash, actor.passStartCount)) {
        return {
          ok: false,
          code: 'INVALID_PURCHASE',
          message: 'Không đủ tiền hoặc chưa mở khóa cấp nhà này.',
          room,
        };
      }
      const cost = getInitialPurchaseCost(tile, intent.housesToBuild);
      return commit(
        settleAfterAction({
          ...state,
          properties: {
            ...state.properties,
            [tile.id]: {
              ownerId: playerId,
              houses: intent.housesToBuild,
              rentBoost: 1,
            },
          },
          players: state.players.map((p) =>
            p.id === playerId ? { ...p, cash: p.cash - cost } : p,
          ),
          logs: prependLog(
            state.logs,
            `${actor.name} mua ${tile.shortName}${intent.housesToBuild > 0 ? ` +${intent.housesToBuild} nhà` : ''}`,
            'positive',
          ),
        }),
      );
    }

    case 'skip_buy': {
      if (state.turnPhase !== 'await_buy') {
        return { ok: false, code: 'INVALID_PHASE', message: 'Không ở bước mua đất.', room };
      }
      return commit(settleAfterAction(state));
    }

    case 'upgrade_property': {
      if (state.turnPhase !== 'await_upgrade' || state.pendingUpgradeTileId === null) {
        return { ok: false, code: 'INVALID_PHASE', message: 'Không có ô đất chờ nâng cấp.', room };
      }
      const tile = state.tiles[state.pendingUpgradeTileId];
      const prop = state.properties[tile.id];
      if (!tile || !prop || prop.ownerId !== playerId) {
        return { ok: false, code: 'NOT_OWNER', message: 'Bạn không sở hữu ô đất này.', room };
      }
      const opts = getUpgradeOptions(tile, prop.houses, actor.cash, actor.passStartCount);
      const chosen = opts.find((o) => o.targetHouses === intent.targetHouses);
      if (!chosen) {
        return {
          ok: false,
          code: 'INVALID_UPGRADE',
          message: 'Cấp nâng cấp chưa mở khóa hoặc không đủ tiền.',
          room,
        };
      }
      return commit(
        settleAfterAction({
          ...state,
          properties: {
            ...state.properties,
            [tile.id]: { ...prop, houses: chosen.targetHouses },
          },
          players: state.players.map((p) =>
            p.id === playerId ? { ...p, cash: p.cash - chosen.cost } : p,
          ),
          logs: prependLog(
            state.logs,
            chosen.isLandmark
              ? `${actor.name} xây Kỳ Quan ${tile.shortName}!`
              : `${actor.name} nâng ${tile.shortName} (${chosen.targetHouses} nhà)`,
            'highlight',
          ),
        }),
      );
    }

    case 'skip_upgrade': {
      if (state.turnPhase !== 'await_upgrade') {
        return { ok: false, code: 'INVALID_PHASE', message: 'Không ở bước nâng cấp.', room };
      }
      return commit(settleAfterAction(state));
    }

    case 'buyout': {
      if (state.turnPhase !== 'await_buyout' || state.pendingBuyoutTileId === null) {
        return { ok: false, code: 'INVALID_PHASE', message: 'Không có ô đất chờ mua lại.', room };
      }
      const tileId = state.pendingBuyoutTileId;
      const tile = state.tiles[tileId];
      const prop = state.properties[tileId];
      if (!canBuyoutTile(playerId, tileId, state.tiles, state.properties, actor.cash)) {
        return { ok: false, code: 'BUYOUT_LOCKED', message: 'Không thể mua lại ô đất này.', room };
      }
      const cost = calculateBuyoutCost(tile, prop.houses);
      const prevOwnerId = prop.ownerId!;
      const afterBuyout: GameState = {
        ...state,
        properties: {
          ...state.properties,
          [tileId]: { ...prop, ownerId: playerId },
        },
        players: state.players.map((p) => {
          if (p.id === playerId) return { ...p, cash: p.cash - cost };
          if (p.id === prevOwnerId) return { ...p, cash: p.cash + cost };
          return p;
        }),
        pendingBuyoutTileId: null,
        logs: prependLog(
          state.logs,
          `${actor.name} mua lại ${tile.shortName} (${formatMoney(cost)})!`,
          'highlight',
        ),
      };

      const victoryCheck = applyVictory(afterBuyout);
      if (victoryCheck.turnPhase === 'game_over') return commit(victoryCheck);

      // Immediate post-buyout same-turn upgrade!
      const buyerNow = afterBuyout.players.find((p) => p.id === playerId)!;
      const nextOpts = getUpgradeOptions(
        tile,
        prop.houses,
        buyerNow.cash,
        buyerNow.passStartCount,
      );
      if (nextOpts.length > 0) {
        return commit({
          ...afterBuyout,
          turnPhase: 'await_upgrade',
          pendingUpgradeTileId: tileId,
        });
      }
      return commit(settleAfterAction(afterBuyout));
    }

    case 'skip_buyout': {
      if (state.turnPhase !== 'await_buyout') {
        return { ok: false, code: 'INVALID_PHASE', message: 'Không ở bước mua lại.', room };
      }
      return commit(settleAfterAction(state));
    }

    case 'confirm_card': {
      if (state.turnPhase !== 'card_modal' || !state.activeCard) {
        return { ok: false, code: 'INVALID_PHASE', message: 'Không có thẻ bài chờ xác nhận.', room };
      }
      const { card } = state.activeCard;
      const effect = card.effect;
      const cleared: GameState = { ...state, activeCard: null };

      if (effect.kind === 'money') {
        const next: GameState = {
          ...cleared,
          players: cleared.players.map((p) =>
            p.id === playerId ? { ...p, cash: p.cash + effect.amount } : p,
          ),
        };
        const afterDebt = handleNegativeCashPure(next, playerId, null, card.title);
        if (afterDebt.turnPhase === 'debt_resolution' || afterDebt.turnPhase === 'game_over') {
          return commit(afterDebt);
        }
        return commit(settleAfterAction(afterDebt));
      }

      if (effect.kind === 'jailFree') {
        return commit(
          settleAfterAction({
            ...cleared,
            players: cleared.players.map((p) =>
              p.id === playerId ? { ...p, jailFreeCards: p.jailFreeCards + 1 } : p,
            ),
          }),
        );
      }

      if (effect.kind === 'jail') {
        return commit(
          settleAfterAction({
            ...cleared,
            consecutiveDoubles: 0,
            rolledDoublesThisTurn: false,
            players: cleared.players.map((p) =>
              p.id === playerId
                ? { ...p, position: JAIL_TILE, inJail: true, jailTurns: 0 }
                : p,
            ),
          }),
        );
      }

      if (effect.kind === 'repairs') {
        const { total } = calculateRepairCost(
          playerId,
          cleared.tiles,
          cleared.properties,
          effect.perHouse,
          effect.perLandmark,
        );
        const next: GameState = {
          ...cleared,
          players: cleared.players.map((p) =>
            p.id === playerId ? { ...p, cash: p.cash - total } : p,
          ),
        };
        const afterDebt = handleNegativeCashPure(next, playerId, null, card.title);
        if (afterDebt.turnPhase === 'debt_resolution' || afterDebt.turnPhase === 'game_over') {
          return commit(afterDebt);
        }
        return commit(settleAfterAction(afterDebt));
      }

      if (effect.kind === 'collectFromAll') {
        const others = cleared.players.filter((p) => !p.bankrupt && p.id !== playerId);
        const totalGain = others.length * effect.amount;
        return commit(
          settleAfterAction({
            ...cleared,
            players: cleared.players.map((p) => {
              if (p.bankrupt) return p;
              if (p.id === playerId) return { ...p, cash: p.cash + totalGain };
              return { ...p, cash: Math.max(0, p.cash - effect.amount) };
            }),
          }),
        );
      }

      if (effect.kind === 'payToAll') {
        const others = cleared.players.filter((p) => !p.bankrupt && p.id !== playerId);
        const totalCost = others.length * effect.amount;
        const next: GameState = {
          ...cleared,
          players: cleared.players.map((p) => {
            if (p.bankrupt) return p;
            if (p.id === playerId) return { ...p, cash: p.cash - totalCost };
            return { ...p, cash: p.cash + effect.amount };
          }),
        };
        const afterDebt = handleNegativeCashPure(next, playerId, null, card.title);
        if (afterDebt.turnPhase === 'debt_resolution' || afterDebt.turnPhase === 'game_over') {
          return commit(afterDebt);
        }
        return commit(settleAfterAction(afterDebt));
      }

      if (effect.kind === 'moveTo') {
        const forward = (effect.targetTile - actor.position + BOARD_LENGTH) % BOARD_LENGTH;
        const steps = forward === 0 ? BOARD_LENGTH : forward;
        return commit(moveAndLandPure(cleared, playerId, steps, effect.collectGo !== false));
      }

      if (effect.kind === 'moveRelative') {
        return commit(moveAndLandPure(cleared, playerId, effect.steps, false));
      }

      if (effect.kind === 'nearestBeach') {
        const { targetTile } = findNearestTileOfType(actor.position, 'beach', cleared.tiles);
        const steps = (targetTile - actor.position + BOARD_LENGTH) % BOARD_LENGTH;
        return commit(moveAndLandPure(cleared, playerId, steps, true));
      }

      if (effect.kind === 'priceBoost') {
        const own = getOwnedTiles(playerId, cleared.tiles, cleared.properties);
        if (own.length === 0) return commit(settleAfterAction(cleared));
        return commit({ ...cleared, turnPhase: 'await_boost' });
      }

      return commit(settleAfterAction(cleared));
    }

    case 'select_worldcup': {
      if (state.turnPhase !== 'await_worldcup') {
        return { ok: false, code: 'INVALID_PHASE', message: 'Không ở bước chọn Lễ Hội.', room };
      }
      const prop = state.properties[intent.tileId];
      if (!prop || prop.ownerId !== playerId) {
        return { ok: false, code: 'NOT_OWNER', message: 'Chỉ được chọn ô đất của bạn.', room };
      }
      return commit(
        settleAfterAction({
          ...state,
          worldCupTileId: intent.tileId,
          logs: prependLog(
            state.logs,
            `Lễ Hội ×2 tại ${state.tiles[intent.tileId].shortName}!`,
            'highlight',
          ),
        }),
      );
    }

    case 'select_boost': {
      if (state.turnPhase !== 'await_boost') {
        return { ok: false, code: 'INVALID_PHASE', message: 'Không ở bước chọn Đội Giá.', room };
      }
      const prop = state.properties[intent.tileId];
      if (!prop || prop.ownerId !== playerId) {
        return { ok: false, code: 'NOT_OWNER', message: 'Chỉ được chọn ô đất của bạn.', room };
      }
      return commit(
        settleAfterAction({
          ...state,
          properties: {
            ...state.properties,
            [intent.tileId]: { ...prop, rentBoost: (prop.rentBoost ?? 1) * 2 },
          },
          logs: prependLog(
            state.logs,
            `Đội Giá ×2 tại ${state.tiles[intent.tileId].shortName}!`,
            'highlight',
          ),
        }),
      );
    }

    case 'select_travel': {
      if (state.turnPhase !== 'await_travel') {
        return { ok: false, code: 'INVALID_PHASE', message: 'Không ở bước bay Du Lịch.', room };
      }
      if (intent.tileId < 0 || intent.tileId >= BOARD_LENGTH || intent.tileId === 24) {
        return { ok: false, code: 'INVALID_TILE', message: 'Ô đích không hợp lệ.', room };
      }
      const passedGo = intent.tileId < actor.position || intent.tileId === 0;
      const targetName = state.tiles[intent.tileId]?.shortName ?? `Ô ${intent.tileId}`;
      const flown: GameState = {
        ...state,
        players: state.players.map((p) =>
          p.id === playerId
            ? {
                ...p,
                position: intent.tileId,
                pendingTravel: false,
                passStartCount: passedGo ? p.passStartCount + 1 : p.passStartCount,
                cash: passedGo ? p.cash + GO_BONUS : p.cash,
              }
            : p,
        ),
        logs: prependLog(
          state.logs,
          passedGo
            ? `${actor.name} bay tới ${targetName} (+${formatMoney(GO_BONUS)})`
            : `${actor.name} bay tới ${targetName}`,
          passedGo ? 'positive' : 'highlight',
        ),
      };
      return commit(resolveLandingPure(flown, playerId, intent.tileId));
    }

    case 'sell_property': {
      const res = sellProperty(
        intent.tileId,
        playerId,
        state.tiles,
        state.properties,
        state.players,
        state.worldCupTileId,
      );
      if (!res.sold) {
        return { ok: false, code: 'CANNOT_SELL', message: 'Không thể bán ô đất này.', room };
      }
      const tileName = state.tiles[intent.tileId]?.shortName ?? `Ô ${intent.tileId}`;
      return commit({
        ...state,
        properties: res.properties,
        players: res.players,
        worldCupTileId: res.worldCupTileId,
        logs: prependLog(
          state.logs,
          `${actor.name} bán ${tileName} (+${formatMoney(res.refund)})`,
          'positive',
        ),
      });
    }

    case 'SELL_ASSET': {
      const res = sellPropertyLevels(
        intent.tileIndex,
        playerId,
        {
          levelsToSell: intent.levelsToSell,
          sellLand: intent.sellLand,
        },
        state.tiles,
        state.properties,
        state.players,
        state.worldCupTileId,
      );
      if (!res.sold) {
        return { ok: false, code: 'CANNOT_SELL', message: 'Không thể bán tài sản này.', room };
      }
      const tileName =
        state.tiles[intent.tileIndex]?.shortName ?? `Ô ${intent.tileIndex}`;
      const logMsg = res.soldLand
        ? `${actor.name} bán đứt ${tileName} (+${formatMoney(res.refund)})`
        : `${actor.name} bán ${res.soldLevels} nhà tại ${tileName} (+${formatMoney(res.refund)})`;
      return commit({
        ...state,
        properties: res.properties,
        players: res.players,
        worldCupTileId: res.worldCupTileId,
        logs: prependLog(state.logs, logMsg, 'positive'),
      });
    }

    case 'resolve_debt': {
      if (state.turnPhase !== 'debt_resolution' || state.debt?.playerId !== playerId) {
        return { ok: false, code: 'INVALID_PHASE', message: 'Không có khoản nợ cần giải quyết.', room };
      }
      if (actor.cash < 0) {
        return { ok: false, code: 'STILL_IN_DEBT', message: 'Cần bán thêm đất để đủ tiền trả nợ.', room };
      }
      return commit(settleAfterAction({ ...state, debt: null }));
    }

    case 'declare_bankrupt': {
      if (state.turnPhase !== 'debt_resolution' || state.debt?.playerId !== playerId) {
        return { ok: false, code: 'INVALID_PHASE', message: 'Không thể phá sản lúc này.', room };
      }
      if (calculateMaxLiquidatableCash(actor, state.tiles, state.properties) >= 0) {
        return {
          ok: false,
          code: 'CAN_STILL_SELL',
          message: 'Bạn vẫn đủ tài sản bán để trả nợ.',
          room,
        };
      }
      const afterBankrupt = executeBankruptcyPure(
        state,
        playerId,
        state.debt.creditorId,
        state.debt.reason,
      );
      if (afterBankrupt.turnPhase === 'game_over') return commit(afterBankrupt);
      return commit(advanceTurnPure(afterBankrupt));
    }

    case 'propose_trade': {
      const offer: TradeOffer = intent.offer;
      if (offer.fromPlayerId !== playerId) {
        return { ok: false, code: 'INVALID_TRADE', message: 'Người gửi giao dịch không khớp.', room };
      }
      const target = state.players.find((p) => p.id === offer.toPlayerId && !p.bankrupt);
      if (!target) {
        return { ok: false, code: 'INVALID_TRADE', message: 'Đối tác không tồn tại.', room };
      }
      if (offer.offerCash < 0 || offer.offerCash > actor.cash || offer.requestCash < 0 || offer.requestCash > target.cash) {
        return { ok: false, code: 'INVALID_TRADE', message: 'Số tiền giao dịch không hợp lệ.', room };
      }
      const validOfferTiles = offer.offerTileIds.every((id) =>
        canTradeTile(actor.id, id, state.tiles, state.properties),
      );
      const validRequestTiles = offer.requestTileIds.every((id) =>
        canTradeTile(target.id, id, state.tiles, state.properties),
      );
      if (!validOfferTiles || !validRequestTiles) {
        return { ok: false, code: 'INVALID_TRADE', message: 'Chỉ được đổi đất chưa xây nhà.', room };
      }

      if (!target.isBot) {
        return {
          ok: true,
          room,
          tradeFeedback: {
            accepted: false,
            reason: 'Chỉ hỗ trợ giao dịch nhanh với Bot trong phòng hỗn hợp.',
          },
        };
      }

      const evalRes = botEvaluateTrade(target, offer, state.tiles, state.properties);
      if (!evalRes.accepted) {
        return { ok: true, room, tradeFeedback: evalRes };
      }

      const nextProps: Record<number, PropertyState> = { ...state.properties };
      for (const id of offer.offerTileIds) {
        if (nextProps[id]) nextProps[id] = { ...nextProps[id], ownerId: target.id };
      }
      for (const id of offer.requestTileIds) {
        if (nextProps[id]) nextProps[id] = { ...nextProps[id], ownerId: actor.id };
      }

      const nextPlayers = state.players.map((p) => {
        if (p.id === actor.id) {
          return {
            ...p,
            cash: p.cash - offer.offerCash + offer.requestCash,
            jailFreeCards: p.jailFreeCards - offer.offerJailCards + offer.requestJailCards,
          };
        }
        if (p.id === target.id) {
          return {
            ...p,
            cash: p.cash + offer.offerCash - offer.requestCash,
            jailFreeCards: p.jailFreeCards + offer.offerJailCards - offer.requestJailCards,
          };
        }
        return p;
      });

      return commit(
        {
          ...state,
          properties: nextProps,
          players: nextPlayers,
          logs: prependLog(state.logs, `${actor.name} giao dịch với ${target.name}`, 'highlight'),
        },
        evalRes,
      );
    }

    case 'end_turn': {
      if (state.turnPhase !== 'turn_end') {
        return { ok: false, code: 'INVALID_PHASE', message: 'Chưa thể kết thúc lượt.', room };
      }
      return commit(advanceTurnPure(state));
    }
  }
}

/**
 * Executes a single authoritative Bot AI step when the current active player is a Bot.
 * Returns null if it is not currently a Bot's turn.
 */
export function runSingleBotStep(
  room: RoomSnapshot,
  fixedDice?: [number, number],
): ActionResult | null {
  if (room.status !== 'playing' || !room.gameState) return null;
  const state = room.gameState;
  const bot = state.players[state.currentPlayerIndex];
  if (!bot || !bot.isBot || bot.bankrupt) return null;

  switch (state.turnPhase) {
    case 'await_roll': {
      if (bot.inJail) {
        const decision = botDecideJailAction(bot, state.tiles, state.properties);
        if (decision === 'card' && bot.jailFreeCards > 0) {
          return applyPlayerIntent(room, bot.id, { type: 'use_jail_card' });
        }
        if (decision === 'pay' && bot.cash >= JAIL_FINE) {
          return applyPlayerIntent(room, bot.id, { type: 'pay_jail_fine' });
        }
      }
      return applyPlayerIntent(room, bot.id, { type: 'roll_dice' }, fixedDice);
    }

    case 'await_buy': {
      const tile = state.pendingBuyTileId !== null ? state.tiles[state.pendingBuyTileId] : null;
      if (!tile) return applyPlayerIntent(room, bot.id, { type: 'skip_buy' });
      const decision = botDecideInitialPurchase(
        bot,
        tile,
        state.tiles,
        state.properties,
        state.players,
      );
      if (decision.buy) {
        return applyPlayerIntent(room, bot.id, {
          type: 'buy_property',
          housesToBuild: decision.houses,
        });
      }
      return applyPlayerIntent(room, bot.id, { type: 'skip_buy' });
    }

    case 'await_upgrade': {
      const tileId = state.pendingUpgradeTileId;
      const tile = tileId !== null ? state.tiles[tileId] : null;
      const prop = tileId !== null ? state.properties[tileId] : null;
      if (!tile || !prop) return applyPlayerIntent(room, bot.id, { type: 'skip_upgrade' });
      const decision = botDecideUpgrade(bot, tile, prop.houses, false);
      if (decision) {
        return applyPlayerIntent(room, bot.id, {
          type: 'upgrade_property',
          targetHouses: decision.targetHouses,
        });
      }
      return applyPlayerIntent(room, bot.id, { type: 'skip_upgrade' });
    }

    case 'await_buyout': {
      const tileId = state.pendingBuyoutTileId;
      const tile = tileId !== null ? state.tiles[tileId] : null;
      if (!tile) return applyPlayerIntent(room, bot.id, { type: 'skip_buyout' });
      const decision = botDecideBuyout(
        bot,
        tile,
        state.tiles,
        state.properties,
        state.players,
      );
      if (decision.buyout) {
        return applyPlayerIntent(room, bot.id, { type: 'buyout' });
      }
      return applyPlayerIntent(room, bot.id, { type: 'skip_buyout' });
    }

    case 'card_modal':
      return applyPlayerIntent(room, bot.id, { type: 'confirm_card' });

    case 'await_worldcup': {
      const pick = botChooseHighlightTile(
        bot,
        state.tiles,
        state.properties,
        state.worldCupTileId,
      );
      if (pick !== null) {
        return applyPlayerIntent(room, bot.id, { type: 'select_worldcup', tileId: pick });
      }
      return applyPlayerIntent(room, bot.id, { type: 'end_turn' });
    }

    case 'await_boost': {
      const pick = botChooseHighlightTile(
        bot,
        state.tiles,
        state.properties,
        state.worldCupTileId,
      );
      if (pick !== null) {
        return applyPlayerIntent(room, bot.id, { type: 'select_boost', tileId: pick });
      }
      return applyPlayerIntent(room, bot.id, { type: 'end_turn' });
    }

    case 'await_travel': {
      const pick = botChooseTravelTarget(bot, state.tiles, state.properties);
      return applyPlayerIntent(room, bot.id, {
        type: 'select_travel',
        tileId: pick.targetTileId,
      });
    }

    case 'turn_end':
      return applyPlayerIntent(room, bot.id, { type: 'end_turn' });

    default:
      return null;
  }
}
