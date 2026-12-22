export type MapId = 'vn' | 'world';

export type BotPersonality = 'safe' | 'balanced' | 'aggressive';

export type TokenIconId =
  | 'crown'
  | 'rocket'
  | 'car'
  | 'ship'
  | 'gem'
  | 'compass'
  | 'flame'
  | 'star';

// 8 exact color groups on 32-tile 360mobi board (each group stays cleanly on 1 edge!)
export type ColorGroup =
  | 'green'
  | 'teal'
  | 'pink'
  | 'lightblue'
  | 'magenta'
  | 'purple'
  | 'orange'
  | 'red';

export type TileType =
  | 'go'
  | 'property'
  | 'beach'
  | 'community'
  | 'chance'
  | 'tax'
  | 'jail'
  | 'worldcup'
  | 'travel';

export interface TileDefinition {
  id: number;
  name: string;
  shortName: string;
  type: TileType;
  group?: ColorGroup;
  /** All monetary values are stored in units of K (e.g. 280 = 280K, 1200 = 1M2) */
  price?: number;
  /** [baseRent, 1 house, 2 houses, 3 houses, landmarkRent] in K */
  rents?: [number, number, number, number, number];
  /** Tiered build costs [Cấp 1, Cấp 2, Cấp 3, Kỳ Quan] = [0.4, 1.2, 2.0, 2.0] * price */
  buildCosts?: [number, number, number, number];
  /** Legacy alias for Cấp 1 build cost */
  houseCost?: number;
  /** Upgrade cost for Kỳ Quan (level 4) = 2.0 * price */
  landmarkCost?: number;
  taxAmount?: number;
}

export interface PropertyState {
  ownerId: string | null;
  /** 0 = land/beach, 1..3 = houses, 4 = Kỳ Quan / Biểu Tượng Thành Phố (locked from buyout) */
  houses: number;
  /** Multiplier from "Đội Giá" Chance card (default 1; x2 when boosted) */
  rentBoost: number;
}

export interface Player {
  id: string;
  name: string;
  isBot: boolean;
  personality?: BotPersonality;
  color: string;
  icon: TokenIconId;
  /** Cash in K (starts at 10000 = 10M) */
  cash: number;
  position: number;
  /** Number of times this player has passed or landed on Tile 0 (Xuất Phát) */
  passStartCount: number;
  inJail: boolean;
  jailTurns: number;
  jailFreeCards: number;
  /** True when player landed on Tile 24 (Bến Xe / Du Lịch) and will fly on next turn */
  pendingTravel: boolean;
  bankrupt: boolean;
}

export type CardDeckType = 'chance' | 'community';

export type CardEffect =
  | { kind: 'money'; amount: number }
  | { kind: 'moveTo'; targetTile: number; collectGo?: boolean }
  | { kind: 'moveRelative'; steps: number }
  | { kind: 'nearestBeach' }
  | { kind: 'priceBoost' }
  | { kind: 'jail' }
  | { kind: 'jailFree' }
  | { kind: 'repairs'; perHouse: number; perLandmark: number }
  | { kind: 'collectFromAll'; amount: number }
  | { kind: 'payToAll'; amount: number };

export interface CardDefinition {
  id: string;
  deck: CardDeckType;
  title: string;
  description: string;
  effect: CardEffect;
}

export interface TradeOffer {
  fromPlayerId: string;
  toPlayerId: string;
  offerTileIds: number[];
  requestTileIds: number[];
  offerCash: number;
  requestCash: number;
  offerJailCards: number;
  requestJailCards: number;
}

export interface DebtContext {
  playerId: string;
  creditorId: string | null;
  reason: string;
}

export interface CashPopup {
  id: string;
  playerId: string;
  amount: number;
}

export interface SpeechBubble {
  id: string;
  playerId: string;
  text: string;
}

export interface GameLogEntry {
  id: string;
  text: string;
  tone: 'neutral' | 'positive' | 'negative' | 'highlight';
}

export interface GameSetupConfig {
  mapId: MapId;
  playerName: string;
  playerColor: string;
  playerIcon: TokenIconId;
  botCount: 1 | 2 | 3;
  botPersonality: BotPersonality;
}

export type VictoryReason =
  | 'bankruptcy'
  | 'triple_monopoly'
  | 'full_line'
  | 'all_beaches';

export interface VictoryResult {
  winnerId: string;
  reason: VictoryReason;
}

export type TurnPhase =
  | 'await_roll'
  | 'rolling'
  | 'moving'
  | 'await_buy'
  | 'await_upgrade'
  | 'await_buyout'
  | 'await_worldcup'
  | 'await_boost'
  | 'await_travel'
  | 'card_modal'
  | 'debt_resolution'
  | 'turn_end'
  | 'game_over';

export interface ActiveCardModal {
  card: CardDefinition;
  playerId: string;
}

export interface GameState {
  mapId: MapId;
  tiles: TileDefinition[];
  properties: Record<number, PropertyState>;
  players: Player[];
  currentPlayerIndex: number;
  turnPhase: TurnPhase;
  dice: [number, number];
  consecutiveDoubles: number;
  rolledDoublesThisTurn: boolean;
  /** Tile currently holding the 3D Golden World Cup Trophy (x2 rent) */
  worldCupTileId: number | null;
  pendingBuyTileId: number | null;
  pendingUpgradeTileId: number | null;
  pendingBuyoutTileId: number | null;
  activeCard: ActiveCardModal | null;
  debt: DebtContext | null;
  chanceDeck: CardDefinition[];
  communityDeck: CardDefinition[];
  logs: GameLogEntry[];
  winnerId: string | null;
  winnerReason: VictoryReason | null;
  turnNumber: number;
  /** Unique match session identifier — increments/changes on every new match or rematch */
  matchId?: string;
}
