import Peer, { DataConnection } from 'peerjs';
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
  updateRoomConfig,
} from '../engine/multiplayerEngine';
import { BotPersonality, MapId, TokenIconId } from '../types/game';
import {
  PlayerIntent,
  RoomSnapshot,
} from '../types/multiplayer';

export type PeerConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'error';

export type PeerRole = 'host' | 'guest';

export interface StoredPeerSession {
  role: PeerRole;
  roomCode: string;
  playerId: string;
  sessionToken: string;
  /** Saved only on Host so Host can also recover cleanly after F5 */
  hostSnapshot?: RoomSnapshot;
  hostTokens?: [string, string][];
}

type WireToHost =
  | {
      type: 'JOIN';
      clientId: string;
      playerName: string;
      color: string;
      icon: TokenIconId;
    }
  | {
      type: 'RECONNECT';
      clientId: string;
      sessionToken: string;
    }
  | { type: 'LEAVE'; clientId: string; playerId: string }
  | { type: 'TOGGLE_READY'; clientId: string; playerId: string }
  | { type: 'INTENT'; clientId: string; playerId: string; intent: PlayerIntent }
  | { type: 'PING_HOST'; clientId: string };

type WireFromHost =
  | {
      type: 'JOINED';
      targetClientId: string;
      room: RoomSnapshot;
      playerId: string;
      sessionToken: string;
    }
  | { type: 'STATE'; room: RoomSnapshot }
  | {
      type: 'REJECTED';
      targetClientId: string;
      code: string;
      message: string;
    }
  | {
      type: 'TRADE_RESULT';
      targetClientId: string;
      accepted: boolean;
      reason: string;
    }
  | { type: 'HOST_PONG'; targetClientId: string }
  | { type: 'HOST_CLOSED' };

const SESSION_KEY = 'co-ty-phu-peer-session-v1';
const BOT_STEP_DELAY_MS = 850;

function roomPeerId(roomCode: string): string {
  return `co-ty-phu-360-${roomCode.trim().toUpperCase()}`;
}

function makeRandomId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function loadPeerSession(): StoredPeerSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredPeerSession>;
    if (
      (parsed.role === 'host' || parsed.role === 'guest') &&
      parsed.roomCode &&
      parsed.playerId &&
      parsed.sessionToken
    ) {
      return parsed as StoredPeerSession;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function savePeerSession(session: StoredPeerSession | null): void {
  try {
    if (!session) {
      window.sessionStorage.removeItem(SESSION_KEY);
    } else {
      window.sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // ignore
  }
}

export interface PeerMultiplayerCallbacks {
  onStatusChange: (status: PeerConnectionStatus) => void;
  onRoomChange: (room: RoomSnapshot | null, myPlayerId: string | null) => void;
  onError: (message: string) => void;
  onTradeResult: (accepted: boolean, reason: string) => void;
}

/**
 * Zero-Server Host-Authoritative Multiplayer Manager powered by PeerJS (WebRTC),
 * with an automatic same-origin BroadcastChannel fast-path for instant multi-tab localhost play.
 */
export class PeerMultiplayerManager {
  private callbacks: PeerMultiplayerCallbacks;
  private peer: Peer | null = null;
  private hostConns = new Map<string, DataConnection>(); // playerId -> PeerJS DataConnection
  private guestConn: DataConnection | null = null;
  private localChannel: BroadcastChannel | null = null;
  private usingLocalChannel = false;

  private role: PeerRole | null = null;
  private roomCode: string | null = null;
  private myPlayerId: string | null = null;
  private mySessionToken: string | null = null;
  private clientId: string = makeRandomId('cli');

  // Host-only authoritative state
  private hostSnapshot: RoomSnapshot | null = null;
  private hostTokens = new Map<string, string>(); // playerId -> sessionToken
  private botTimer: number | null = null;
  private guestJoinTimeout: number | null = null;

  constructor(callbacks: PeerMultiplayerCallbacks) {
    this.callbacks = callbacks;
  }

  public getRole(): PeerRole | null {
    return this.role;
  }

  /* ==================== HOST FLOW ==================== */

  public createRoom(params: {
    playerName: string;
    color: string;
    icon: TokenIconId;
    mapId: MapId;
    botPersonality: BotPersonality;
  }): void {
    this.cleanup(false);
    const roomCode = generateRoomCode();
    const hostPlayerId = makeRandomId('host');
    const sessionToken = makeRandomId('tok');

    const snapshot = createRoomState({
      roomCode,
      hostPlayerId,
      hostName: params.playerName,
      color: params.color,
      icon: params.icon,
      mapId: params.mapId,
      botPersonality: params.botPersonality,
    });

    this.role = 'host';
    this.roomCode = roomCode;
    this.myPlayerId = hostPlayerId;
    this.mySessionToken = sessionToken;
    this.hostSnapshot = snapshot;
    this.hostTokens = new Map([[hostPlayerId, sessionToken]]);

    this.persistHostSession();
    this.openHostTransports(roomCode);
    this.callbacks.onStatusChange('connected');
    this.callbacks.onRoomChange(snapshot, hostPlayerId);
  }

  private openHostTransports(roomCode: string): void {
    // 1. Same-origin BroadcastChannel listener (instant multi-tab localhost pairing)
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(`co-ty-phu-room-${roomCode}`);
      this.localChannel = bc;
      bc.onmessage = (ev: MessageEvent<WireToHost>) => {
        if (!ev.data || typeof ev.data !== 'object') return;
        this.handleHostIncoming(ev.data, null);
      };
    }

    // 2. PeerJS WebRTC Host Peer (cross-device / internet P2P)
    try {
      const peer = new Peer(roomPeerId(roomCode));
      this.peer = peer;

      peer.on('open', () => {
        this.callbacks.onStatusChange('connected');
      });

      peer.on('connection', (conn) => {
        conn.on('data', (raw) => {
          if (raw && typeof raw === 'object') {
            this.handleHostIncoming(raw as WireToHost, conn);
          }
        });
        conn.on('close', () => {
          for (const [pid, c] of this.hostConns.entries()) {
            if (c === conn) {
              this.hostConns.delete(pid);
              if (this.hostSnapshot) {
                this.hostSnapshot = markSeatConnection(
                  this.hostSnapshot,
                  pid,
                  false,
                );
                this.broadcastHostState();
              }
              break;
            }
          }
        });
      });

      peer.on('error', () => {
        // Keep room alive via BroadcastChannel for localhost even if cloud signaling is unreachable
      });
    } catch {
      // BroadcastChannel still keeps localhost multi-tab working seamlessly
    }
  }

  private sendFromHost(msg: WireFromHost, directConn: DataConnection | null): void {
    if (directConn && directConn.open) {
      try {
        directConn.send(msg);
      } catch {
        // ignore closed channel
      }
    }
    if (this.localChannel) {
      try {
        this.localChannel.postMessage(msg);
      } catch {
        // ignore
      }
    }
  }

  private broadcastHostState(): void {
    if (!this.hostSnapshot) return;
    this.persistHostSession();
    const stateMsg: WireFromHost = { type: 'STATE', room: this.hostSnapshot };
    for (const conn of this.hostConns.values()) {
      if (conn.open) {
        try {
          conn.send(stateMsg);
        } catch {
          // ignore
        }
      }
    }
    if (this.localChannel) {
      try {
        this.localChannel.postMessage(stateMsg);
      } catch {
        // ignore
      }
    }
    this.callbacks.onRoomChange(this.hostSnapshot, this.myPlayerId);
    this.scheduleHostBotIfNeeded();
  }

  private persistHostSession(): void {
    if (
      this.role !== 'host' ||
      !this.roomCode ||
      !this.myPlayerId ||
      !this.mySessionToken ||
      !this.hostSnapshot
    ) {
      return;
    }
    savePeerSession({
      role: 'host',
      roomCode: this.roomCode,
      playerId: this.myPlayerId,
      sessionToken: this.mySessionToken,
      hostSnapshot: this.hostSnapshot,
      hostTokens: Array.from(this.hostTokens.entries()),
    });
  }

  private clearHostBotTimer(): void {
    if (this.botTimer !== null) {
      window.clearTimeout(this.botTimer);
      this.botTimer = null;
    }
  }

  private scheduleHostBotIfNeeded(): void {
    this.clearHostBotTimer();
    if (this.role !== 'host' || !this.hostSnapshot) return;
    const snap = this.hostSnapshot;
    if (snap.status !== 'playing' || !snap.gameState) return;
    const active = snap.gameState.players[snap.gameState.currentPlayerIndex];
    if (!active || !active.isBot || active.bankrupt) return;

    this.botTimer = window.setTimeout(() => {
      this.botTimer = null;
      if (!this.hostSnapshot) return;
      const res = runSingleBotStep(this.hostSnapshot);
      if (!res || !res.ok) return;
      this.hostSnapshot = res.room;
      this.broadcastHostState();
    }, BOT_STEP_DELAY_MS);
  }

  private handleHostIncoming(
    msg: WireToHost,
    conn: DataConnection | null,
  ): void {
    if (this.role !== 'host' || !this.hostSnapshot) return;

    if (msg.type === 'PING_HOST') {
      this.sendFromHost({ type: 'HOST_PONG', targetClientId: msg.clientId }, conn);
      return;
    }

    if (msg.type === 'JOIN') {
      const playerId = makeRandomId('guest');
      const res = joinRoomState(this.hostSnapshot, {
        playerId,
        name: msg.playerName,
        color: msg.color,
        icon: msg.icon,
      });
      if (!res.ok) {
        this.sendFromHost(
          {
            type: 'REJECTED',
            targetClientId: msg.clientId,
            code: res.code ?? 'JOIN_FAILED',
            message: res.message ?? 'Không thể vào phòng.',
          },
          conn,
        );
        return;
      }
      const token = makeRandomId('tok');
      this.hostSnapshot = res.room;
      this.hostTokens.set(playerId, token);
      if (conn) this.hostConns.set(playerId, conn);

      this.sendFromHost(
        {
          type: 'JOINED',
          targetClientId: msg.clientId,
          room: this.hostSnapshot,
          playerId,
          sessionToken: token,
        },
        conn,
      );
      this.broadcastHostState();
      return;
    }

    if (msg.type === 'RECONNECT') {
      let matchedId: string | null = null;
      for (const [pid, tok] of this.hostTokens.entries()) {
        if (tok === msg.sessionToken) {
          matchedId = pid;
          break;
        }
      }
      if (!matchedId) {
        this.sendFromHost(
          {
            type: 'REJECTED',
            targetClientId: msg.clientId,
            code: 'INVALID_TOKEN',
            message: 'Phiên phòng không còn hợp lệ.',
          },
          conn,
        );
        return;
      }
      if (conn) this.hostConns.set(matchedId, conn);
      this.hostSnapshot = markSeatConnection(this.hostSnapshot, matchedId, true);
      this.sendFromHost(
        {
          type: 'JOINED',
          targetClientId: msg.clientId,
          room: this.hostSnapshot,
          playerId: matchedId,
          sessionToken: msg.sessionToken,
        },
        conn,
      );
      this.broadcastHostState();
      return;
    }

    if (msg.type === 'LEAVE') {
      this.hostConns.delete(msg.playerId);
      const { room: nextRoom } = leaveRoomState(this.hostSnapshot, msg.playerId);
      if (nextRoom) {
        this.hostSnapshot = nextRoom;
        this.broadcastHostState();
      }
      return;
    }

    if (msg.type === 'TOGGLE_READY') {
      const res = toggleSeatReady(this.hostSnapshot, msg.playerId);
      if (res.ok) {
        this.hostSnapshot = res.room;
        this.broadcastHostState();
      } else {
        this.sendFromHost(
          {
            type: 'REJECTED',
            targetClientId: msg.clientId,
            code: res.code ?? 'READY_FAILED',
            message: res.message ?? 'Không thể đổi trạng thái.',
          },
          conn,
        );
      }
      return;
    }

    if (msg.type === 'INTENT') {
      const res = applyPlayerIntent(this.hostSnapshot, msg.playerId, msg.intent);
      if (!res.ok) {
        this.sendFromHost(
          {
            type: 'REJECTED',
            targetClientId: msg.clientId,
            code: res.code ?? 'REJECTED',
            message: res.message ?? 'Hành động không hợp lệ.',
          },
          conn,
        );
        return;
      }
      this.hostSnapshot = res.room;
      if (res.tradeFeedback) {
        this.sendFromHost(
          {
            type: 'TRADE_RESULT',
            targetClientId: msg.clientId,
            accepted: res.tradeFeedback.accepted,
            reason: res.tradeFeedback.reason,
          },
          conn,
        );
      }
      this.broadcastHostState();
    }
  }

  /* ==================== GUEST FLOW ==================== */

  public joinRoom(params: {
    roomCode: string;
    playerName: string;
    color: string;
    icon: TokenIconId;
  }): void {
    const code = params.roomCode.trim().toUpperCase();
    if (code.length < 4) {
      this.callbacks.onError('Mã phòng không hợp lệ.');
      return;
    }
    this.cleanup(false);
    this.role = 'guest';
    this.roomCode = code;
    this.usingLocalChannel = false;
    this.callbacks.onStatusChange('connecting');

    const joinMsg: WireToHost = {
      type: 'JOIN',
      clientId: this.clientId,
      playerName: params.playerName,
      color: params.color,
      icon: params.icon,
    };

    this.connectGuestToHost(code, joinMsg);
  }

  private connectGuestToHost(code: string, initialPayload: WireToHost): void {
    let handshakeDone = false;

    const handleFromHost = (raw: WireFromHost) => {
      if (raw.type === 'HOST_PONG' && raw.targetClientId === this.clientId) {
        if (!handshakeDone) {
          this.usingLocalChannel = true;
          this.localChannel?.postMessage(initialPayload);
        }
        return;
      }

      if (raw.type === 'JOINED' && raw.targetClientId === this.clientId) {
        handshakeDone = true;
        this.clearGuestTimeout();
        this.myPlayerId = raw.playerId;
        this.mySessionToken = raw.sessionToken;
        savePeerSession({
          role: 'guest',
          roomCode: code,
          playerId: raw.playerId,
          sessionToken: raw.sessionToken,
        });
        this.callbacks.onStatusChange('connected');
        this.callbacks.onRoomChange(raw.room, raw.playerId);
        return;
      }

      if (raw.type === 'STATE') {
        if (this.myPlayerId) {
          this.callbacks.onRoomChange(raw.room, this.myPlayerId);
        }
        return;
      }

      if (raw.type === 'REJECTED' && raw.targetClientId === this.clientId) {
        this.clearGuestTimeout();
        if (raw.code === 'INVALID_TOKEN') {
          savePeerSession(null);
        }
        this.callbacks.onError(raw.message);
        if (!this.myPlayerId) {
          this.cleanup(false);
        }
        return;
      }

      if (raw.type === 'TRADE_RESULT' && raw.targetClientId === this.clientId) {
        this.callbacks.onTradeResult(raw.accepted, raw.reason);
        return;
      }

      if (raw.type === 'HOST_CLOSED') {
        this.callbacks.onError('Chủ phòng đã đóng phòng.');
        this.cleanup(true);
      }
    };

    // 1. Fast same-origin check via BroadcastChannel (instant on localhost multi-tab!)
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(`co-ty-phu-room-${code}`);
      this.localChannel = bc;
      bc.onmessage = (ev: MessageEvent<WireFromHost>) => {
        if (ev.data && typeof ev.data === 'object') {
          handleFromHost(ev.data);
        }
      };
      bc.postMessage({ type: 'PING_HOST', clientId: this.clientId } as WireToHost);
    }

    // 2. PeerJS WebRTC P2P connection (for separate browsers / devices over network)
    try {
      const peer = new Peer();
      this.peer = peer;

      peer.on('open', () => {
        if (handshakeDone || this.usingLocalChannel) return;
        const conn = peer.connect(roomPeerId(code), { reliable: true });
        this.guestConn = conn;

        conn.on('open', () => {
          if (handshakeDone || this.usingLocalChannel) return;
          conn.send(initialPayload);
        });

        conn.on('data', (data) => {
          if (data && typeof data === 'object') {
            handleFromHost(data as WireFromHost);
          }
        });

        conn.on('close', () => {
          if (!this.usingLocalChannel && this.role === 'guest') {
            this.callbacks.onStatusChange('reconnecting');
          }
        });

        conn.on('error', () => {
          // timeout below reports clean Vietnamese message if both channels fail
        });
      });

      peer.on('error', () => {
        // let timeout handle cleanly if local channel didn't already connect
      });
    } catch {
      // BroadcastChannel still handles same-origin localhost
    }

    this.clearGuestTimeout();
    this.guestJoinTimeout = window.setTimeout(() => {
      if (!handshakeDone) {
        this.callbacks.onError(
          `Không tìm thấy phòng ${code}. Kiểm tra lại mã phòng từ Chủ phòng.`,
        );
        this.cleanup(false);
      }
    }, 6500);
  }

  private clearGuestTimeout(): void {
    if (this.guestJoinTimeout !== null) {
      window.clearTimeout(this.guestJoinTimeout);
      this.guestJoinTimeout = null;
    }
  }

  private sendToHost(msg: WireToHost): void {
    if (this.usingLocalChannel && this.localChannel) {
      this.localChannel.postMessage(msg);
      return;
    }
    if (this.guestConn && this.guestConn.open) {
      this.guestConn.send(msg);
      return;
    }
    if (this.localChannel) {
      this.localChannel.postMessage(msg);
    }
  }

  /* ==================== RECONNECT AFTER F5 ==================== */

  public restoreStoredSession(): boolean {
    const stored = loadPeerSession();
    if (!stored) return false;

    if (stored.role === 'host' && stored.hostSnapshot) {
      this.cleanup(false);
      this.role = 'host';
      this.roomCode = stored.roomCode;
      this.myPlayerId = stored.playerId;
      this.mySessionToken = stored.sessionToken;
      this.hostSnapshot = stored.hostSnapshot;
      this.hostTokens = new Map(stored.hostTokens ?? [[stored.playerId, stored.sessionToken]]);
      this.openHostTransports(stored.roomCode);
      this.callbacks.onStatusChange('connected');
      this.callbacks.onRoomChange(this.hostSnapshot, this.myPlayerId);
      this.scheduleHostBotIfNeeded();
      return true;
    }

    if (stored.role === 'guest') {
      this.cleanup(false);
      this.role = 'guest';
      this.roomCode = stored.roomCode;
      this.callbacks.onStatusChange('reconnecting');
      this.connectGuestToHost(stored.roomCode, {
        type: 'RECONNECT',
        clientId: this.clientId,
        sessionToken: stored.sessionToken,
      });
      return true;
    }

    return false;
  }

  /* ==================== SHARED ACTIONS ==================== */

  public addBot(personality?: BotPersonality): void {
    if (this.role !== 'host' || !this.hostSnapshot || !this.myPlayerId) return;
    const res = addBotToRoom(this.hostSnapshot, this.myPlayerId, personality);
    if (!res.ok) {
      this.callbacks.onError(res.message ?? 'Không thể thêm Bot.');
      return;
    }
    this.hostSnapshot = res.room;
    this.broadcastHostState();
  }

  public removeBot(botId: string): void {
    if (this.role !== 'host' || !this.hostSnapshot || !this.myPlayerId) return;
    const res = removeBotFromRoom(this.hostSnapshot, this.myPlayerId, botId);
    if (!res.ok) {
      this.callbacks.onError(res.message ?? 'Không thể xóa Bot.');
      return;
    }
    this.hostSnapshot = res.room;
    this.broadcastHostState();
  }

  public updateConfig(patch: {
    mapId?: MapId;
    botPersonality?: BotPersonality;
  }): void {
    if (this.role !== 'host' || !this.hostSnapshot || !this.myPlayerId) return;
    const res = updateRoomConfig(this.hostSnapshot, this.myPlayerId, patch);
    if (!res.ok) {
      this.callbacks.onError(res.message ?? 'Không thể cập nhật phòng.');
      return;
    }
    this.hostSnapshot = res.room;
    this.broadcastHostState();
  }

  public toggleReady(): void {
    if (!this.myPlayerId) return;
    if (this.role === 'host' && this.hostSnapshot) {
      const res = toggleSeatReady(this.hostSnapshot, this.myPlayerId);
      if (res.ok) {
        this.hostSnapshot = res.room;
        this.broadcastHostState();
      }
      return;
    }
    this.sendToHost({
      type: 'TOGGLE_READY',
      clientId: this.clientId,
      playerId: this.myPlayerId,
    });
  }

  public startMatch(): void {
    if (this.role !== 'host' || !this.hostSnapshot || !this.myPlayerId) return;
    const res = startRoomMatch(this.hostSnapshot, this.myPlayerId);
    if (!res.ok) {
      this.callbacks.onError(res.message ?? 'Không thể bắt đầu trận.');
      return;
    }
    this.hostSnapshot = res.room;
    this.broadcastHostState();
  }

  public rematch(): void {
    if (this.role !== 'host' || !this.hostSnapshot || !this.myPlayerId) return;
    if (this.hostSnapshot.status === 'finished') {
      this.hostSnapshot = {
        ...this.hostSnapshot,
        status: 'waiting',
        gameState: null,
        seats: this.hostSnapshot.seats.map((s) => ({
          ...s,
          ready: true,
        })),
      };
    }
    this.startMatch();
  }

  public sendIntent(intent: PlayerIntent): void {
    if (!this.myPlayerId) return;
    if (this.role === 'host' && this.hostSnapshot) {
      const res = applyPlayerIntent(this.hostSnapshot, this.myPlayerId, intent);
      if (!res.ok) {
        this.callbacks.onError(res.message ?? 'Hành động không hợp lệ.');
        return;
      }
      this.hostSnapshot = res.room;
      if (res.tradeFeedback) {
        this.callbacks.onTradeResult(
          res.tradeFeedback.accepted,
          res.tradeFeedback.reason,
        );
      }
      this.broadcastHostState();
      return;
    }

    this.sendToHost({
      type: 'INTENT',
      clientId: this.clientId,
      playerId: this.myPlayerId,
      intent,
    });
  }

  public leaveRoom(): void {
    if (this.role === 'guest' && this.myPlayerId) {
      this.sendToHost({
        type: 'LEAVE',
        clientId: this.clientId,
        playerId: this.myPlayerId,
      });
    } else if (this.role === 'host') {
      const closeMsg: WireFromHost = { type: 'HOST_CLOSED' };
      for (const conn of this.hostConns.values()) {
        if (conn.open) {
          try {
            conn.send(closeMsg);
          } catch {
            // ignore
          }
        }
      }
      if (this.localChannel) {
        try {
          this.localChannel.postMessage(closeMsg);
        } catch {
          // ignore
        }
      }
    }
    this.cleanup(true);
  }

  public cleanup(clearStored: boolean): void {
    this.clearHostBotTimer();
    this.clearGuestTimeout();

    for (const conn of this.hostConns.values()) {
      try {
        conn.close();
      } catch {
        // ignore
      }
    }
    this.hostConns.clear();

    if (this.guestConn) {
      try {
        this.guestConn.close();
      } catch {
        // ignore
      }
      this.guestConn = null;
    }

    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }

    if (this.localChannel) {
      try {
        this.localChannel.close();
      } catch {
        // ignore
      }
      this.localChannel = null;
    }

    this.role = null;
    this.roomCode = null;
    this.myPlayerId = null;
    this.mySessionToken = null;
    this.hostSnapshot = null;
    this.hostTokens.clear();
    this.usingLocalChannel = false;

    if (clearStored) {
      savePeerSession(null);
      this.callbacks.onRoomChange(null, null);
    }
    this.callbacks.onStatusChange('idle');
  }
}
