import { BOARD_LENGTH, BUILD_COST_RATIOS, COLOR_GROUP_ORDER } from '../data/maps';
import {
  ColorGroup,
  Player,
  PropertyState,
  TileDefinition,
  TileType,
  VictoryResult,
} from '../types/game';

// All monetary constants are in units of K (1000 = 1M) — 360mobi 10M Economy
export const STARTING_CASH = 10000; // 10M
export const GO_BONUS = 2000; // 2M
export const JAIL_FINE = 500; // 500K
export const JAIL_TILE = 8;
export const WORLDCUP_TILE = 16;
export const TRAVEL_TILE = 24;
export const MAX_JAIL_TURNS = 3;

export const UNLOCK_FULL_BUILD_LAPS = 1;
export const MAX_FIRST_LAP_HOUSES = 2;
export const MAX_INITIAL_HOUSES = 3;
export const LANDMARK_LEVEL = 4;
export const BUYOUT_MULTIPLIER = 1.5;
export const SELL_REFUND_RATE = 1;

// Beach rent progression for owning 1 / 2 / 3 / 4 Beach tiles: 500K / 1M2 / 2M5 / 5M
export const BEACH_RENTS = [0, 500, 1200, 2500, 5000] as const;

export const WIN_MONOPOLY_COUNT = 3;
export const WIN_BEACH_COUNT = 4;

/** First-turn immunity: landing on Hoang Đảo on turn 1 is skipped (not trapped) */
export function isFirstTurnJailSkipped(turnNumber: number): boolean {
  return turnNumber <= 1;
}

/**
 * Format monetary values (stored in K) in 360mobi style:
 * - < 1000: "{n}K" (e.g. 160K, 950K)
 * - >= 1000: "{m}M{rem}" (e.g. 1M, 1M2, 2M355)
 */
export function formatMoney(amountInK: number): string {
  const rounded = Math.round(amountInK);
  const sign = rounded < 0 ? '-' : '';
  const abs = Math.abs(rounded);

  if (abs < 1000) {
    return `${sign}${abs}K`;
  }

  const millions = Math.floor(abs / 1000);
  const rem = abs % 1000;
  if (rem === 0) {
    return `${sign}${millions}M`;
  }
  // Exact multiples of 100K use concise 1-digit shorthand (1M1, 2M5);
  // other remainders preserve all 3 digits so 63420 renders as 63M420 (never 63M42)
  const remStr =
    rem % 100 === 0
      ? String(rem / 100)
      : rem.toString().padStart(3, '0');
  return `${sign}${millions}M${remStr}`;
}

export function isPurchasable(tile: TileDefinition): boolean {
  return tile.type === 'property' || tile.type === 'beach';
}

export function getGroupTiles(
  tiles: TileDefinition[],
  group: ColorGroup,
): TileDefinition[] {
  return tiles.filter((t) => t.type === 'property' && t.group === group);
}

export function ownsFullGroup(
  playerId: string,
  group: ColorGroup,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
): boolean {
  const groupTiles = getGroupTiles(tiles, group);
  return (
    groupTiles.length > 0 &&
    groupTiles.every((t) => properties[t.id]?.ownerId === playerId)
  );
}

export function getOwnedTiles(
  playerId: string,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
): TileDefinition[] {
  return tiles.filter((t) => properties[t.id]?.ownerId === playerId);
}

export function countPlayerMonopolies(
  playerId: string,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
): number {
  return COLOR_GROUP_ORDER.filter((group) =>
    ownsFullGroup(playerId, group, tiles, properties),
  ).length;
}

export function countPlayerBeaches(
  playerId: string,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
): number {
  return tiles.filter(
    (t) => t.type === 'beach' && properties[t.id]?.ownerId === playerId,
  ).length;
}

export function getEdgePurchasableTiles(
  edgeIndex: 0 | 1 | 2 | 3,
  tiles: TileDefinition[],
): TileDefinition[] {
  const start = edgeIndex * 8 + 1;
  const end = edgeIndex * 8 + 7;
  return tiles.filter(
    (t) => t.id >= start && t.id <= end && isPurchasable(t),
  );
}

export function ownsAnyFullEdge(
  playerId: string,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
): boolean {
  const edges: (0 | 1 | 2 | 3)[] = [0, 1, 2, 3];
  return edges.some((edge) => {
    const edgeTiles = getEdgePurchasableTiles(edge, tiles);
    return (
      edgeTiles.length > 0 &&
      edgeTiles.every((t) => properties[t.id]?.ownerId === playerId)
    );
  });
}

export function checkVictory(
  players: Player[],
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
): VictoryResult | null {
  const active = players.filter((p) => !p.bankrupt);

  for (const p of active) {
    if (countPlayerMonopolies(p.id, tiles, properties) >= WIN_MONOPOLY_COUNT) {
      return { winnerId: p.id, reason: 'triple_monopoly' };
    }
    if (ownsAnyFullEdge(p.id, tiles, properties)) {
      return { winnerId: p.id, reason: 'full_line' };
    }
    if (countPlayerBeaches(p.id, tiles, properties) >= WIN_BEACH_COUNT) {
      return { winnerId: p.id, reason: 'all_beaches' };
    }
  }

  if (active.length === 1) {
    return { winnerId: active[0].id, reason: 'bankruptcy' };
  }

  return null;
}

export function rollDicePair(): [number, number] {
  return [
    Math.floor(Math.random() * 6) + 1,
    Math.floor(Math.random() * 6) + 1,
  ];
}

function roundTen(v: number): number {
  return Math.round(v / 10) * 10;
}

/**
 * Tiered build cost for a specific level (1=Nhà 1, 2=Nhà 2, 3=Nhà 3, 4=Kỳ Quan):
 * [0.4, 1.2, 2.0, 2.0] * price (rounded to nearest 10K).
 */
export function getLevelBuildCost(tile: TileDefinition, level: number): number {
  if (tile.type !== 'property' || level < 1 || level > LANDMARK_LEVEL) return 0;
  if (tile.buildCosts && tile.buildCosts[level - 1] !== undefined) {
    return tile.buildCosts[level - 1];
  }
  return roundTen((tile.price ?? 0) * BUILD_COST_RATIOS[level - 1]);
}

/** Total build cost to upgrade from `fromHouses` to `toHouses` (0..4) */
export function getBuildCostBetween(
  tile: TileDefinition,
  fromHouses: number,
  toHouses: number,
): number {
  if (tile.type !== 'property') return 0;
  const start = Math.max(0, Math.floor(fromHouses));
  const end = Math.min(LANDMARK_LEVEL, Math.floor(toHouses));
  if (end <= start) return 0;
  let total = 0;
  for (let lvl = start + 1; lvl <= end; lvl++) {
    total += getLevelBuildCost(tile, lvl);
  }
  return total;
}

export function getHouseCost(tile: TileDefinition): number {
  return getLevelBuildCost(tile, 1);
}

export function getLandmarkCost(tile: TileDefinition): number {
  return getLevelBuildCost(tile, LANDMARK_LEVEL);
}

export function getTotalBuildCost(tile: TileDefinition, houses: number): number {
  if (tile.type !== 'property' || houses <= 0) return 0;
  return getBuildCostBetween(tile, 0, Math.min(houses, LANDMARK_LEVEL));
}

/** Max house level buildable on first purchase based on passStartCount (0 -> max 2, >=1 -> max 3) */
export function getMaxInitialHouses(passStartCount: number): number {
  return passStartCount < UNLOCK_FULL_BUILD_LAPS
    ? MAX_FIRST_LAP_HOUSES
    : MAX_INITIAL_HOUSES;
}

export function isFullBuildUnlocked(passStartCount: number): boolean {
  return passStartCount >= UNLOCK_FULL_BUILD_LAPS;
}

export function getInitialPurchaseCost(
  tile: TileDefinition,
  housesToBuild: number,
): number {
  const safeHouses =
    tile.type === 'property'
      ? Math.max(0, Math.min(MAX_INITIAL_HOUSES, Math.floor(housesToBuild)))
      : 0;
  return (tile.price ?? 0) + getTotalBuildCost(tile, safeHouses);
}

export function canInitialPurchase(
  tile: TileDefinition,
  housesToBuild: number,
  playerCash: number,
  passStartCount = UNLOCK_FULL_BUILD_LAPS,
): boolean {
  if (!isPurchasable(tile)) return false;
  if (!Number.isInteger(housesToBuild) || housesToBuild < 0) return false;
  const maxAllowed =
    tile.type === 'property' ? getMaxInitialHouses(passStartCount) : 0;
  if (housesToBuild > maxAllowed) return false;
  return playerCash >= getInitialPurchaseCost(tile, housesToBuild);
}

/**
 * Strict Landmark (Kỳ Quan — level 4) eligibility rule:
 * 1. Player has passed Start at least once (passStartCount >= 1, Lap 2+).
 * 2. Tile MUST ALREADY have all 3 houses built (currentHouses === 3) —
 *    jumping directly from 0, 1, or 2 houses to Kỳ Quan in a single turn is forbidden!
 * 3. (Post-buyout 1.5x of an opponent's 3-house tile in Lap 2+ naturally satisfies currentHouses === 3.)
 */
export function canUpgradeToLandmark(
  tile: TileDefinition,
  currentHouses: number,
  playerCash: number,
  passStartCount = UNLOCK_FULL_BUILD_LAPS,
): boolean {
  if (tile.type !== 'property') return false;
  if (!isFullBuildUnlocked(passStartCount)) return false;
  if (currentHouses !== MAX_INITIAL_HOUSES) return false;
  return playerCash >= getLevelBuildCost(tile, LANDMARK_LEVEL);
}

/**
 * Upgrade options when returning to own property OR immediately after Buyout:
 * - passStartCount < 1 (Vòng 1): max target = 2 (Cấp 3 & Kỳ Quan locked until passing Start)
 * - passStartCount >= 1 (Vòng 2+): unlocks Cấp 3; Kỳ Quan (Cấp 4) ONLY unlocked when currentHouses === 3!
 */
export function getUpgradeOptions(
  tile: TileDefinition,
  currentHouses: number,
  playerCash: number,
  passStartCount = UNLOCK_FULL_BUILD_LAPS,
): { targetHouses: number; cost: number; isLandmark: boolean }[] {
  if (tile.type !== 'property') return [];
  if (currentHouses >= LANDMARK_LEVEL) return [];

  const unlocked = isFullBuildUnlocked(passStartCount);
  const maxHouseCap = unlocked ? MAX_INITIAL_HOUSES : MAX_FIRST_LAP_HOUSES;

  const options: { targetHouses: number; cost: number; isLandmark: boolean }[] =
    [];

  for (let target = currentHouses + 1; target <= maxHouseCap; target++) {
    const cost = getBuildCostBetween(tile, currentHouses, target);
    if (playerCash >= cost) {
      options.push({ targetHouses: target, cost, isLandmark: false });
    }
  }

  if (canUpgradeToLandmark(tile, currentHouses, playerCash, passStartCount)) {
    const landmarkCost = getLevelBuildCost(tile, LANDMARK_LEVEL);
    options.push({
      targetHouses: LANDMARK_LEVEL,
      cost: landmarkCost,
      isLandmark: true,
    });
  }

  return options;
}

/** 360mobi Buyout 1.5x: Math.round((price + totalBuildCost) * 1.5) */
export function calculateBuyoutCost(
  tile: TileDefinition,
  houses: number,
): number {
  const base = (tile.price ?? 0) + getTotalBuildCost(tile, houses);
  return Math.round(base * BUYOUT_MULTIPLIER);
}

/**
 * Buyout allowed only on opponent's city at 0..3 houses.
 * Kỳ Quan (houses === 4) and Beach / Resort tiles (type === 'beach') CANNOT be bought out.
 */
export function canBuyoutTile(
  playerId: string,
  tileId: number,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
  playerCash: number,
): boolean {
  const tile = tiles[tileId];
  const state = properties[tileId];
  if (!tile || !state || tile.type !== 'property') return false;
  if (!state.ownerId || state.ownerId === playerId) {
    return false;
  }
  if (state.houses >= LANDMARK_LEVEL) return false;
  return playerCash >= calculateBuyoutCost(tile, state.houses);
}

/**
 * Multiplicative rent stacking (360mobi):
 * - Full color group: x2 across ALL levels (0..4)
 * - Triển Lãm / World Cup (Tile 16): x2
 * - Thẻ Cơ Hội "Đội Giá": x(rentBoost)
 */
export function getTileRentMultiplier(
  tile: TileDefinition,
  properties: Record<number, PropertyState>,
  tiles: TileDefinition[],
  worldCupTileId: number | null = null,
): number {
  const state = properties[tile.id];
  if (!state || !state.ownerId) return 1;

  let mult = 1;
  if (
    tile.type === 'property' &&
    tile.group &&
    ownsFullGroup(state.ownerId, tile.group, tiles, properties)
  ) {
    mult *= 2;
  }
  if (worldCupTileId !== null && worldCupTileId === tile.id) {
    mult *= 2;
  }
  if ((state.rentBoost ?? 1) > 1) {
    mult *= state.rentBoost;
  }
  return mult;
}

export function calculateRent(
  tile: TileDefinition,
  properties: Record<number, PropertyState>,
  tiles: TileDefinition[],
  worldCupTileId: number | null = null,
): number {
  const state = properties[tile.id];
  if (!state || !state.ownerId) return 0;

  let baseRent = 0;
  if (tile.type === 'property' && tile.rents) {
    baseRent = tile.rents[Math.min(state.houses, LANDMARK_LEVEL)];
  } else if (tile.type === 'beach') {
    const ownedBeaches = countPlayerBeaches(state.ownerId, tiles, properties);
    baseRent = BEACH_RENTS[Math.min(ownedBeaches, 4)];
  }

  return baseRent * getTileRentMultiplier(tile, properties, tiles, worldCupTileId);
}

/** Refund for selling a property straight back to bank: 100% of (price + totalBuildCost) */
export function getSellPropertyRefund(
  tile: TileDefinition,
  houses: number,
): number {
  if (!isPurchasable(tile)) return 0;
  const totalInvested = (tile.price ?? 0) + getTotalBuildCost(tile, houses);
  return Math.round(totalInvested * SELL_REFUND_RATE);
}

export interface SellPropertyType {
  /** Number of building levels to downgrade (1..houses). Ignored when sellLand is true. */
  levelsToSell?: number;
  /** When true, sells all buildings and the land outright back to unowned. */
  sellLand?: boolean;
}

export interface SellAssetOption {
  key: string;
  levelsToSell: number;
  sellLand: boolean;
  label: string;
  remainingHouses: number;
  refund: number;
}

/** Refund (100%) for either downgrading specific building levels OR selling land + all buildings */
export function getSellLevelsRefund(
  tile: TileDefinition,
  currentHouses: number,
  sellType: SellPropertyType,
): number {
  if (!isPurchasable(tile)) return 0;
  if (sellType.sellLand) {
    return getSellPropertyRefund(tile, currentHouses);
  }
  const levels = sellType.levelsToSell ?? 0;
  if (tile.type !== 'property' || levels < 1 || levels > currentHouses) {
    return 0;
  }
  const remaining = currentHouses - levels;
  const soldBuildValue = getBuildCostBetween(tile, remaining, currentHouses);
  return Math.round(soldBuildValue * SELL_REFUND_RATE);
}

/** Build the quick-select sell options for UI modals (downgrade 1..N levels OR sell all including land) */
export function getSellAssetOptions(
  tile: TileDefinition,
  currentHouses: number,
): SellAssetOption[] {
  if (!isPurchasable(tile)) return [];
  const options: SellAssetOption[] = [];

  if (tile.type === 'property' && currentHouses > 0) {
    for (let lvl = 1; lvl <= currentHouses; lvl++) {
      const remaining = currentHouses - lvl;
      const refund = getSellLevelsRefund(tile, currentHouses, {
        levelsToSell: lvl,
        sellLand: false,
      });
      const label =
        currentHouses >= LANDMARK_LEVEL && lvl === 1
          ? '-1 Cấp (Hạ Kỳ Quan)'
          : `-${lvl} Nhà`;
      options.push({
        key: `levels-${lvl}`,
        levelsToSell: lvl,
        sellLand: false,
        label,
        remainingHouses: remaining,
        refund,
      });
    }
  }

  options.push({
    key: 'all',
    levelsToSell: currentHouses,
    sellLand: true,
    label: currentHouses > 0 ? 'Bán tất cả (cả đất)' : 'Bán đứt đất',
    remainingHouses: 0,
    refund: getSellPropertyRefund(tile, currentHouses),
  });

  return options;
}

export function canSellProperty(
  playerId: string,
  tileId: number,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
): boolean {
  const tile = tiles[tileId];
  const state = properties[tileId];
  if (!tile || !state || !isPurchasable(tile)) return false;
  return state.ownerId === playerId;
}

export interface SellPropertyResult {
  sold: boolean;
  refund: number;
  soldLevels: number;
  soldLand: boolean;
  remainingHouses: number;
  properties: Record<number, PropertyState>;
  players: Player[];
  worldCupTileId: number | null;
}

/**
 * Flexible property selling:
 * - sellLand === false & levelsToSell in [1..houses]: downgrades building levels (4->3->2->1->0),
 *   refunds 100% of sold levels' build cost, and preserves land ownership & multipliers.
 * - sellLand === true: sells all buildings + land outright for 100% total invested capital,
 *   resetting tile to unowned empty land (ownerId: null, houses: 0, rentBoost: 1) and clearing World Cup.
 */
export function sellPropertyLevels(
  tileIndex: number,
  playerId: string,
  sellType: SellPropertyType,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
  players: Player[],
  worldCupTileId: number | null = null,
): SellPropertyResult {
  const noop: SellPropertyResult = {
    sold: false,
    refund: 0,
    soldLevels: 0,
    soldLand: false,
    remainingHouses: properties[tileIndex]?.houses ?? 0,
    properties,
    players,
    worldCupTileId,
  };

  if (!canSellProperty(playerId, tileIndex, tiles, properties)) {
    return noop;
  }

  const tile = tiles[tileIndex];
  const state = properties[tileIndex];
  const sellLand = Boolean(sellType.sellLand);

  if (sellLand) {
    const refund = getSellPropertyRefund(tile, state.houses);
    const nextProperties: Record<number, PropertyState> = {
      ...properties,
      [tileIndex]: {
        ownerId: null,
        houses: 0,
        rentBoost: 1,
      },
    };
    const nextPlayers = players.map((p) =>
      p.id === playerId ? { ...p, cash: p.cash + refund } : p,
    );
    const nextWorldCupTileId =
      worldCupTileId === tileIndex ? null : worldCupTileId;

    return {
      sold: true,
      refund,
      soldLevels: state.houses,
      soldLand: true,
      remainingHouses: 0,
      properties: nextProperties,
      players: nextPlayers,
      worldCupTileId: nextWorldCupTileId,
    };
  }

  const levelsToSell = Math.floor(sellType.levelsToSell ?? 0);
  if (
    tile.type !== 'property' ||
    state.houses <= 0 ||
    levelsToSell < 1 ||
    levelsToSell > state.houses
  ) {
    return noop;
  }

  const remainingHouses = state.houses - levelsToSell;
  const refund = getSellLevelsRefund(tile, state.houses, {
    levelsToSell,
    sellLand: false,
  });

  const nextProperties: Record<number, PropertyState> = {
    ...properties,
    [tileIndex]: {
      ...state,
      houses: remainingHouses,
    },
  };
  const nextPlayers = players.map((p) =>
    p.id === playerId ? { ...p, cash: p.cash + refund } : p,
  );

  return {
    sold: true,
    refund,
    soldLevels: levelsToSell,
    soldLand: false,
    remainingHouses,
    properties: nextProperties,
    players: nextPlayers,
    worldCupTileId,
  };
}

/** Outright sell wrapper (keeps backwards compatibility with sellLand: true) */
export function sellProperty(
  tileIndex: number,
  playerId: string,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
  players: Player[],
  worldCupTileId: number | null = null,
): SellPropertyResult {
  return sellPropertyLevels(
    tileIndex,
    playerId,
    { sellLand: true },
    tiles,
    properties,
    players,
    worldCupTileId,
  );
}

export interface LiquidationDecision {
  tileId: number;
  levelsToSell: number;
  sellLand: boolean;
}

export interface SoldAssetRecord {
  tileId: number;
  refund: number;
  soldLevels: number;
  soldLand: boolean;
}

export interface LiquidationResult {
  properties: Record<number, PropertyState>;
  players: Player[];
  worldCupTileId: number | null;
  soldTiles: SoldAssetRecord[];
  stillInDebt: boolean;
}

/**
 * Automatically liquidates a player's assets until cash >= 0 or nothing remains:
 * 1. Prioritizes downgrading 1 house level at a time on least-valuable properties first.
 * 2. Only when all buildings are sold and cash is still < 0 does it sell land outright to unowned.
 */
export function liquidateToPayDebt(
  playerId: string,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
  players: Player[],
  worldCupTileId: number | null = null,
  pickNextAsset?: (
    player: Player,
    tiles: TileDefinition[],
    properties: Record<number, PropertyState>,
  ) => LiquidationDecision | number | null,
): LiquidationResult {
  let curProps = properties;
  let curPlayers = players;
  let curWorldCup = worldCupTileId;
  const soldTiles: SoldAssetRecord[] = [];

  let safety = 0;
  while (safety < 160) {
    safety += 1;
    const player = curPlayers.find((p) => p.id === playerId);
    if (!player || player.bankrupt || player.cash >= 0) {
      break;
    }

    let decision: LiquidationDecision | null = null;
    if (pickNextAsset) {
      const raw = pickNextAsset(player, tiles, curProps);
      if (typeof raw === 'number') {
        const houses = curProps[raw]?.houses ?? 0;
        decision =
          houses > 0
            ? { tileId: raw, levelsToSell: 1, sellLand: false }
            : { tileId: raw, levelsToSell: 0, sellLand: true };
      } else {
        decision = raw;
      }
    } else {
      const owned = getOwnedTiles(playerId, tiles, curProps);
      const withHouses = owned.filter(
        (t) => t.type === 'property' && (curProps[t.id]?.houses ?? 0) > 0,
      );

      if (withHouses.length > 0) {
        withHouses.sort((a, b) => {
          const aMono =
            a.group && ownsFullGroup(playerId, a.group, tiles, curProps) ? 1 : 0;
          const bMono =
            b.group && ownsFullGroup(playerId, b.group, tiles, curProps) ? 1 : 0;
          if (aMono !== bMono) return aMono - bMono;
          const aLandmark =
            (curProps[a.id]?.houses ?? 0) >= LANDMARK_LEVEL ? 1 : 0;
          const bLandmark =
            (curProps[b.id]?.houses ?? 0) >= LANDMARK_LEVEL ? 1 : 0;
          if (aLandmark !== bLandmark) return aLandmark - bLandmark;
          return (a.price ?? 0) - (b.price ?? 0);
        });
        decision = { tileId: withHouses[0].id, levelsToSell: 1, sellLand: false };
      } else if (owned.length > 0) {
        owned.sort((a, b) => {
          const aMono =
            a.group && ownsFullGroup(playerId, a.group, tiles, curProps) ? 1 : 0;
          const bMono =
            b.group && ownsFullGroup(playerId, b.group, tiles, curProps) ? 1 : 0;
          if (aMono !== bMono) return aMono - bMono;
          const aBeach = a.type === 'beach' ? 1 : 0;
          const bBeach = b.type === 'beach' ? 1 : 0;
          if (aBeach !== bBeach) return aBeach - bBeach;
          const aVal = getSellPropertyRefund(a, curProps[a.id]?.houses ?? 0);
          const bVal = getSellPropertyRefund(b, curProps[b.id]?.houses ?? 0);
          return aVal - bVal;
        });
        decision = { tileId: owned[0].id, levelsToSell: 0, sellLand: true };
      }
    }

    if (!decision) break;

    const res = sellPropertyLevels(
      decision.tileId,
      playerId,
      { levelsToSell: decision.levelsToSell, sellLand: decision.sellLand },
      tiles,
      curProps,
      curPlayers,
      curWorldCup,
    );
    if (!res.sold) break;

    curProps = res.properties;
    curPlayers = res.players;
    curWorldCup = res.worldCupTileId;
    soldTiles.push({
      tileId: decision.tileId,
      refund: res.refund,
      soldLevels: res.soldLevels,
      soldLand: res.soldLand,
    });
  }

  const finalPlayer = curPlayers.find((p) => p.id === playerId);
  return {
    properties: curProps,
    players: curPlayers,
    worldCupTileId: curWorldCup,
    soldTiles,
    stillInDebt: Boolean(finalPlayer && finalPlayer.cash < 0),
  };
}

export function canTradeTile(
  playerId: string,
  tileId: number,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
): boolean {
  const tile = tiles[tileId];
  const state = properties[tileId];
  if (!tile || !state || !isPurchasable(tile)) return false;
  if (state.ownerId !== playerId) return false;
  return state.houses === 0;
}

export function calculateNetWorth(
  player: Player,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
): number {
  if (player.bankrupt) return 0;
  let total = player.cash;
  for (const tile of tiles) {
    const st = properties[tile.id];
    if (st?.ownerId === player.id) {
      total += tile.price ?? 0;
      total += getTotalBuildCost(tile, st.houses);
    }
  }
  return total;
}

export function calculateMaxLiquidatableCash(
  player: Player,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
): number {
  let cash = player.cash;
  for (const tile of tiles) {
    const st = properties[tile.id];
    if (st?.ownerId === player.id) {
      cash += getSellPropertyRefund(tile, st.houses);
    }
  }
  return cash;
}

export function calculateRepairCost(
  playerId: string,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
  perHouse: number,
  perLandmark: number,
): { total: number; houses: number; landmarks: number } {
  let houses = 0;
  let landmarks = 0;
  for (const tile of tiles) {
    const st = properties[tile.id];
    if (st?.ownerId === playerId && st.houses > 0) {
      if (st.houses >= LANDMARK_LEVEL) {
        landmarks += 1;
      } else {
        houses += st.houses;
      }
    }
  }
  return {
    total: houses * perHouse + landmarks * perLandmark,
    houses,
    landmarks,
  };
}

export function findNearestTileOfType(
  fromPos: number,
  type: TileType,
  tiles: TileDefinition[],
): { targetTile: number; passedGo: boolean } {
  for (let step = 1; step <= BOARD_LENGTH; step++) {
    const idx = (fromPos + step) % BOARD_LENGTH;
    if (tiles[idx].type === type) {
      return { targetTile: idx, passedGo: fromPos + step >= BOARD_LENGTH };
    }
  }
  return { targetTile: fromPos, passedGo: false };
}

export function createInitialProperties(
  tiles: TileDefinition[],
): Record<number, PropertyState> {
  const props: Record<number, PropertyState> = {};
  for (const tile of tiles) {
    if (isPurchasable(tile)) {
      props[tile.id] = {
        ownerId: null,
        houses: 0,
        rentBoost: 1,
      };
    }
  }
  return props;
}
