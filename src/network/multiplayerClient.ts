import {
  ClientMessage,
  PlayerIntent,
  RoomSnapshot,
  RoomSummary,
  ServerMessage,
} from '../types/multiplayer';

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting';

export interface MultiplayerSession {
  roomCode: string;
  playerId: string;
  sessionToken: string;
}

const SESSION_KEY = 'co-ty-phu-online-session-v1';

export function getDefaultWsUrl(): string {
  if (typeof window === 'undefined') return 'ws://localhost:3001';
  const envUrl = (import.meta as unknown as { env?: Record<string, string> }).env
    ?.VITE_WS_URL;
  if (envUrl) return envUrl;
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  const host = window.location.hostname || 'localhost';
  return `${proto}//${host}:3001`;
}

export function loadStoredOnlineSession(): MultiplayerSession | null {
  try {
    const raw = window.sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<MultiplayerSession>;
    if (parsed.roomCode && parsed.playerId && parsed.sessionToken) {
      return parsed as MultiplayerSession;
    }
  } catch {
    // ignore storage errors
  }
  return null;
}

export function saveStoredOnlineSession(session: MultiplayerSession | null): void {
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

export interface MultiplayerHandlers {
  onStatusChange: (status: ConnectionStatus) => void;
  onRoomList: (rooms: RoomSummary[]) => void;
  onSessionJoined: (room: RoomSnapshot, session: MultiplayerSession) => void;
  onRoomState: (room: RoomSnapshot) => void;
  onRoomLeft: () => void;
  onRejected: (code: string, message: string) => void;
  onTradeResult: (accepted: boolean, reason: string) => void;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private url: string;
  private handlers: MultiplayerHandlers;
  private session: MultiplayerSession | null = null;
  private manualClose = false;
  private reconnectTimer: number | null = null;
  private reconnectAttempt = 0;

  constructor(handlers: MultiplayerHandlers, url = getDefaultWsUrl()) {
    this.handlers = handlers;
    this.url = url;
  }

  public connect(existingSession?: MultiplayerSession | null): void {
    this.manualClose = false;
    if (existingSession !== undefined) {
      this.session = existingSession;
    }
    this.openSocket();
  }

  private openSocket(): void {
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.handlers.onStatusChange(
      this.reconnectAttempt > 0 ? 'reconnecting' : 'connecting',
    );

    const ws = new WebSocket(this.url);
    this.ws = ws;

    ws.onopen = () => {
      this.reconnectAttempt = 0;
      this.handlers.onStatusChange('connected');
      if (this.session) {
        this.send({
          type: 'reconnect',
          roomCode: this.session.roomCode,
          sessionToken: this.session.sessionToken,
        });
      } else {
        this.send({ type: 'list_rooms' });
      }
    };

    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(String(ev.data)) as ServerMessage;
        switch (msg.type) {
          case 'room_list':
            this.handlers.onRoomList(msg.rooms);
            break;
          case 'session_joined': {
            const sess: MultiplayerSession = {
              roomCode: msg.room.roomCode,
              playerId: msg.playerId,
              sessionToken: msg.sessionToken,
            };
            this.session = sess;
            saveStoredOnlineSession(sess);
            this.handlers.onSessionJoined(msg.room, sess);
            break;
          }
          case 'room_state':
            this.handlers.onRoomState(msg.room);
            break;
          case 'room_left':
            this.session = null;
            saveStoredOnlineSession(null);
            this.handlers.onRoomLeft();
            break;
          case 'action_rejected':
            if (msg.code === 'SESSION_EXPIRED' || msg.code === 'INVALID_TOKEN') {
              this.session = null;
              saveStoredOnlineSession(null);
            }
            this.handlers.onRejected(msg.code, msg.message);
            break;
          case 'trade_result':
            this.handlers.onTradeResult(msg.accepted, msg.reason);
            break;
          default:
            break;
        }
      } catch {
        // ignore malformed message
      }
    };

    ws.onclose = () => {
      this.ws = null;
      if (this.manualClose) {
        this.handlers.onStatusChange('disconnected');
        return;
      }
      this.reconnectAttempt += 1;
      const delay = Math.min(5000, 700 * this.reconnectAttempt);
      this.handlers.onStatusChange('reconnecting');
      this.reconnectTimer = window.setTimeout(() => {
        this.reconnectTimer = null;
        this.openSocket();
      }, delay);
    };

    ws.onerror = () => {
      // onclose handles reconnect backoff cleanly
    };
  }

  public send(msg: ClientMessage): boolean {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return false;
    }
    this.ws.send(JSON.stringify(msg));
    return true;
  }

  public sendIntent(intent: PlayerIntent): boolean {
    return this.send({ type: 'player_intent', intent });
  }

  public disconnect(): void {
    this.manualClose = true;
    this.session = null;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.handlers.onStatusChange('disconnected');
  }
}
