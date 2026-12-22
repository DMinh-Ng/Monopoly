import {
  BotPersonality,
  GameState,
  MapId,
  TokenIconId,
  TradeOffer,
} from './game';

export type RoomStatus = 'waiting' | 'playing' | 'finished';

export interface RoomSeat {
  playerId: string;
  name: string;
  color: string;
  icon: TokenIconId;
  isBot: boolean;
  personality?: BotPersonality;
  isHost: boolean;
  ready: boolean;
  connected: boolean;
}

export interface RoomSummary {
  roomCode: string;
  hostName: string;
  mapId: MapId;
  status: RoomStatus;
  seatCount: number;
  maxSeats: number;
  humanCount: number;
}

export interface RoomSnapshot {
  roomCode: string;
  mapId: MapId;
  botPersonality: BotPersonality;
  status: RoomStatus;
  seats: RoomSeat[];
  version: number;
  /** Host wall-clock epoch ms when this snapshot was produced (for cross-screen animation sync) */
  updatedAt?: number;
  gameState: GameState | null;
}

export type PlayerIntent =
  | { type: 'roll_dice' }
  | { type: 'pay_jail_fine' }
  | { type: 'use_jail_card' }
  | { type: 'buy_property'; housesToBuild: number }
  | { type: 'skip_buy' }
  | { type: 'upgrade_property'; targetHouses: number }
  | { type: 'skip_upgrade' }
  | { type: 'buyout' }
  | { type: 'skip_buyout' }
  | { type: 'confirm_card' }
  | { type: 'select_worldcup'; tileId: number }
  | { type: 'select_boost'; tileId: number }
  | { type: 'select_travel'; tileId: number }
  | { type: 'sell_property'; tileId: number }
  | {
      type: 'SELL_ASSET';
      tileIndex: number;
      levelsToSell: number;
      sellLand: boolean;
    }
  | { type: 'resolve_debt' }
  | { type: 'declare_bankrupt' }
  | { type: 'propose_trade'; offer: TradeOffer }
  | { type: 'end_turn' };

export type ClientMessage =
  | { type: 'list_rooms' }
  | {
      type: 'create_room';
      playerName: string;
      color: string;
      icon: TokenIconId;
      mapId: MapId;
      botPersonality: BotPersonality;
    }
  | {
      type: 'join_room';
      roomCode: string;
      playerName: string;
      color: string;
      icon: TokenIconId;
    }
  | {
      type: 'reconnect';
      roomCode: string;
      sessionToken: string;
    }
  | { type: 'leave_room' }
  | { type: 'toggle_ready' }
  | { type: 'add_bot'; personality?: BotPersonality }
  | { type: 'remove_bot'; playerId: string }
  | {
      type: 'update_room_config';
      mapId?: MapId;
      botPersonality?: BotPersonality;
    }
  | { type: 'start_match' }
  | { type: 'rematch' }
  | { type: 'player_intent'; intent: PlayerIntent }
  | { type: 'ping' };

export type ServerMessage =
  | { type: 'room_list'; rooms: RoomSummary[] }
  | {
      type: 'session_joined';
      room: RoomSnapshot;
      playerId: string;
      sessionToken: string;
    }
  | { type: 'room_state'; room: RoomSnapshot }
  | { type: 'room_left' }
  | { type: 'action_rejected'; code: string; message: string }
  | { type: 'trade_result'; accepted: boolean; reason: string }
  | { type: 'pong' };
