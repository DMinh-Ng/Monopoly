import http from 'node:http';
import crypto from 'node:crypto';
import { WebSocket, WebSocketServer } from 'ws';
import {
  addBotToRoom,
  applyPlayerIntent,
  createRoomState,
  generateRoomCode,
  joinRoomState,
  leaveRoomState,
  markSeatConnection,
  removeBotFromRoom,
  runSingleBotStep,
  startRoomMatch,
  toggleSeatReady,
  toRoomSummary,
  updateRoomConfig,
} from '../src/engine/multiplayerEngine';
import {
  ClientMessage,
  RoomSnapshot,
  ServerMessage,
} from '../src/types/multiplayer';

const PORT = Number(process.env.MONOPOLY_WS_PORT ?? 3001);
const BOT_STEP_DELAY_MS = 850;

interface ManagedRoom {
  snapshot: RoomSnapshot;
  /** playerId -> persistent sessionToken for reconnection */
  tokens: Map<string, string>;
  /** playerId -> active WebSocket connection */
  sockets: Map<string, WebSocket>;
  botTimer: NodeJS.Timeout | null;
}

interface ClientContext {
  ws: WebSocket;
  roomCode: string | null;
  playerId: string | null;
}

const rooms = new Map<string, ManagedRoom>();
const clients = new Map<WebSocket, ClientContext>();

function send(ws: WebSocket, msg: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcastRoom(managed: ManagedRoom): void {
  const payload: ServerMessage = {
    type: 'room_state',
    room: managed.snapshot,
  };
  for (const sock of managed.sockets.values()) {
    send(sock, payload);
  }
}

function broadcastRoomList(): void {
  const list = Array.from(rooms.values())
    .filter((r) => r.snapshot.status === 'waiting')
    .map((r) => toRoomSummary(r.snapshot));
  const payload: ServerMessage = { type: 'room_list', rooms: list };
  for (const ctx of clients.values()) {
    if (!ctx.roomCode) {
      send(ctx.ws, payload);
    }
  }
}

function clearBotTimer(managed: ManagedRoom): void {
  if (managed.botTimer) {
    clearTimeout(managed.botTimer);
    managed.botTimer = null;
  }
}

function scheduleBotIfNeeded(managed: ManagedRoom): void {
  clearBotTimer(managed);
  const snap = managed.snapshot;
  if (snap.status !== 'playing' || !snap.gameState) return;
  const active = snap.gameState.players[snap.gameState.currentPlayerIndex];
  if (!active || !active.isBot || active.bankrupt) return;

  managed.botTimer = setTimeout(() => {
    managed.botTimer = null;
    const res = runSingleBotStep(managed.snapshot);
    if (!res || !res.ok) return;
    managed.snapshot = res.room;
    broadcastRoom(managed);
    scheduleBotIfNeeded(managed);
  }, BOT_STEP_DELAY_MS);
}

function makeUniqueCode(): string {
  for (let i = 0; i < 30; i++) {
    const code = generateRoomCode();
    if (!rooms.has(code)) return code;
  }
  return generateRoomCode();
}

function makeToken(): string {
  return crypto.randomBytes(16).toString('hex');
}

function cleanupRoomIfEmpty(roomCode: string): void {
  const managed = rooms.get(roomCode);
  if (!managed) return;
  const anyConnectedHuman = managed.snapshot.seats.some(
    (s) => !s.isBot && s.connected,
  );
  if (managed.snapshot.status === 'waiting' && !anyConnectedHuman) {
    clearBotTimer(managed);
    rooms.delete(roomCode);
    broadcastRoomList();
  }
}

function handleMessage(ctx: ClientContext, raw: string): void {
  let msg: ClientMessage;
  try {
    msg = JSON.parse(raw) as ClientMessage;
  } catch {
    send(ctx.ws, {
      type: 'action_rejected',
      code: 'BAD_JSON',
      message: 'Gói tin không hợp lệ.',
    });
    return;
  }

  if (msg.type === 'ping') {
    send(ctx.ws, { type: 'pong' });
    return;
  }

  if (msg.type === 'list_rooms') {
    const list = Array.from(rooms.values())
      .filter((r) => r.snapshot.status === 'waiting')
      .map((r) => toRoomSummary(r.snapshot));
    send(ctx.ws, { type: 'room_list', rooms: list });
    return;
  }

  if (msg.type === 'create_room') {
    const roomCode = makeUniqueCode();
    const playerId = `p-${crypto.randomBytes(4).toString('hex')}`;
    const sessionToken = makeToken();

    const snapshot = createRoomState({
      roomCode,
      hostPlayerId: playerId,
      hostName: msg.playerName,
      color: msg.color,
      icon: msg.icon,
      mapId: msg.mapId,
      botPersonality: msg.botPersonality,
    });

    const managed: ManagedRoom = {
      snapshot,
      tokens: new Map([[playerId, sessionToken]]),
      sockets: new Map([[playerId, ctx.ws]]),
      botTimer: null,
    };
    rooms.set(roomCode, managed);
    ctx.roomCode = roomCode;
    ctx.playerId = playerId;

    send(ctx.ws, {
      type: 'session_joined',
      room: snapshot,
      playerId,
      sessionToken,
    });
    broadcastRoomList();
    return;
  }

  if (msg.type === 'join_room') {
    const code = msg.roomCode.trim().toUpperCase();
    const managed = rooms.get(code);
    if (!managed) {
      send(ctx.ws, {
        type: 'action_rejected',
        code: 'ROOM_NOT_FOUND',
        message: `Không tìm thấy phòng ${code}.`,
      });
      return;
    }

    const playerId = `p-${crypto.randomBytes(4).toString('hex')}`;
    const res = joinRoomState(managed.snapshot, {
      playerId,
      name: msg.playerName,
      color: msg.color,
      icon: msg.icon,
    });

    if (!res.ok) {
      send(ctx.ws, {
        type: 'action_rejected',
        code: res.code ?? 'JOIN_FAILED',
        message: res.message ?? 'Không thể vào phòng.',
      });
      return;
    }

    const sessionToken = makeToken();
    managed.snapshot = res.room;
    managed.tokens.set(playerId, sessionToken);
    managed.sockets.set(playerId, ctx.ws);
    ctx.roomCode = code;
    ctx.playerId = playerId;

    send(ctx.ws, {
      type: 'session_joined',
      room: managed.snapshot,
      playerId,
      sessionToken,
    });
    broadcastRoom(managed);
    broadcastRoomList();
    return;
  }

  if (msg.type === 'reconnect') {
    const code = msg.roomCode.trim().toUpperCase();
    const managed = rooms.get(code);
    if (!managed) {
      send(ctx.ws, {
        type: 'action_rejected',
        code: 'SESSION_EXPIRED',
        message: 'Phòng không còn tồn tại.',
      });
      return;
    }

    let matchedPlayerId: string | null = null;
    for (const [pid, tok] of managed.tokens.entries()) {
      if (tok === msg.sessionToken) {
        matchedPlayerId = pid;
        break;
      }
    }
    if (!matchedPlayerId) {
      send(ctx.ws, {
        type: 'action_rejected',
        code: 'INVALID_TOKEN',
        message: 'Phiên kết nối không hợp lệ.',
      });
      return;
    }

    managed.sockets.set(matchedPlayerId, ctx.ws);
    managed.snapshot = markSeatConnection(managed.snapshot, matchedPlayerId, true);
    ctx.roomCode = code;
    ctx.playerId = matchedPlayerId;

    send(ctx.ws, {
      type: 'session_joined',
      room: managed.snapshot,
      playerId: matchedPlayerId,
      sessionToken: msg.sessionToken,
    });
    broadcastRoom(managed);
    return;
  }

  // All subsequent messages require being inside a room
  if (!ctx.roomCode || !ctx.playerId) {
    send(ctx.ws, {
      type: 'action_rejected',
      code: 'NOT_IN_ROOM',
      message: 'Bạn chưa tham gia phòng nào.',
    });
    return;
  }

  const managed = rooms.get(ctx.roomCode);
  if (!managed) {
    ctx.roomCode = null;
    ctx.playerId = null;
    send(ctx.ws, { type: 'room_left' });
    return;
  }

  if (msg.type === 'leave_room') {
    const pid = ctx.playerId;
    const code = ctx.roomCode;
    managed.sockets.delete(pid);
    if (managed.snapshot.status === 'waiting') {
      managed.tokens.delete(pid);
    }
    const { room: nextRoom } = leaveRoomState(managed.snapshot, pid);
    ctx.roomCode = null;
    ctx.playerId = null;
    send(ctx.ws, { type: 'room_left' });

    if (!nextRoom) {
      clearBotTimer(managed);
      rooms.delete(code);
    } else {
      managed.snapshot = nextRoom;
      broadcastRoom(managed);
      cleanupRoomIfEmpty(code);
    }
    broadcastRoomList();
    return;
  }

  if (msg.type === 'toggle_ready') {
    const res = toggleSeatReady(managed.snapshot, ctx.playerId);
    if (!res.ok) {
      send(ctx.ws, {
        type: 'action_rejected',
        code: res.code ?? 'FAILED',
        message: res.message ?? 'Không thể đổi trạng thái.',
      });
      return;
    }
    managed.snapshot = res.room;
    broadcastRoom(managed);
    return;
  }

  if (msg.type === 'add_bot') {
    const res = addBotToRoom(managed.snapshot, ctx.playerId, msg.personality);
    if (!res.ok) {
      send(ctx.ws, {
        type: 'action_rejected',
        code: res.code ?? 'FAILED',
        message: res.message ?? 'Không thể thêm Bot.',
      });
      return;
    }
    managed.snapshot = res.room;
    broadcastRoom(managed);
    broadcastRoomList();
    return;
  }

  if (msg.type === 'remove_bot') {
    const res = removeBotFromRoom(managed.snapshot, ctx.playerId, msg.playerId);
    if (!res.ok) {
      send(ctx.ws, {
        type: 'action_rejected',
        code: res.code ?? 'FAILED',
        message: res.message ?? 'Không thể xóa Bot.',
      });
      return;
    }
    managed.snapshot = res.room;
    broadcastRoom(managed);
    broadcastRoomList();
    return;
  }

  if (msg.type === 'update_room_config') {
    const res = updateRoomConfig(managed.snapshot, ctx.playerId, {
      mapId: msg.mapId,
      botPersonality: msg.botPersonality,
    });
    if (!res.ok) {
      send(ctx.ws, {
        type: 'action_rejected',
        code: res.code ?? 'FAILED',
        message: res.message ?? 'Không thể cập nhật phòng.',
      });
      return;
    }
    managed.snapshot = res.room;
    broadcastRoom(managed);
    broadcastRoomList();
    return;
  }

  if (msg.type === 'start_match' || msg.type === 'rematch') {
    if (msg.type === 'rematch' && managed.snapshot.status === 'finished') {
      managed.snapshot = {
        ...managed.snapshot,
        status: 'waiting',
        gameState: null,
        seats: managed.snapshot.seats.map((s) => ({
          ...s,
          ready: s.isHost || s.isBot ? true : s.ready,
        })),
      };
    }
    const res = startRoomMatch(managed.snapshot, ctx.playerId);
    if (!res.ok) {
      send(ctx.ws, {
        type: 'action_rejected',
        code: res.code ?? 'START_FAILED',
        message: res.message ?? 'Không thể bắt đầu trận.',
      });
      return;
    }
    managed.snapshot = res.room;
    broadcastRoom(managed);
    broadcastRoomList();
    scheduleBotIfNeeded(managed);
    return;
  }

  if (msg.type === 'player_intent') {
    const res = applyPlayerIntent(managed.snapshot, ctx.playerId, msg.intent);
    if (!res.ok) {
      send(ctx.ws, {
        type: 'action_rejected',
        code: res.code ?? 'ACTION_REJECTED',
        message: res.message ?? 'Hành động không hợp lệ.',
      });
      return;
    }
    managed.snapshot = res.room;
    if (res.tradeFeedback) {
      send(ctx.ws, {
        type: 'trade_result',
        accepted: res.tradeFeedback.accepted,
        reason: res.tradeFeedback.reason,
      });
    }
    broadcastRoom(managed);
    scheduleBotIfNeeded(managed);
  }
}

const httpServer = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
    });
    res.end(JSON.stringify({ ok: true, rooms: rooms.size }));
    return;
  }
  res.writeHead(404);
  res.end('Not Found');
});

const wss = new WebSocketServer({ server: httpServer });

wss.on('connection', (ws) => {
  const ctx: ClientContext = { ws, roomCode: null, playerId: null };
  clients.set(ws, ctx);

  ws.on('message', (data) => {
    handleMessage(ctx, data.toString());
  });

  ws.on('close', () => {
    clients.delete(ws);
    if (ctx.roomCode && ctx.playerId) {
      const managed = rooms.get(ctx.roomCode);
      if (managed && managed.sockets.get(ctx.playerId) === ws) {
        managed.sockets.delete(ctx.playerId);
        managed.snapshot = markSeatConnection(
          managed.snapshot,
          ctx.playerId,
          false,
        );
        broadcastRoom(managed);
        cleanupRoomIfEmpty(ctx.roomCode);
      }
    }
  });
});

httpServer.listen(PORT, '0.0.0.0', () => {
  console.log(`[Monopoly WS] Authoritative server listening on ws://localhost:${PORT}`);
});
