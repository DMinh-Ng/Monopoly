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

// Beach rent progression for owning 1 / 2 / 3 / 4 Beach tiles: 500K / 1M2 / 2M5 / 5M
export const BEACH_RENTS = [0, 500, 1200, 2500, 5000] as const;

export const WIN_MONOPOLY_COUNT = 3;
export const WIN_BEACH_COUNT = 4;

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
  const remStr = rem.toString().padStart(3, '0').replace(/0+$/, '');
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
 * Upgrade options when returning to own property OR immediately after Buyout:
 * - passStartCount < 1 (Vòng 1): max target = 2 (Cấp 3 & Kỳ Quan locked until passing Start)
 * - passStartCount >= 1 (Vòng 2+): unlocks Cấp 3 and direct upgrade to Kỳ Quan (Cấp 4)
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

  if (unlocked) {
    const landmarkTotalCost = getBuildCostBetween(
      tile,
      currentHouses,
      LANDMARK_LEVEL,
    );
    if (playerCash >= landmarkTotalCost) {
      options.push({
        targetHouses: LANDMARK_LEVEL,
        cost: landmarkTotalCost,
        isLandmark: true,
      });
    }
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

/** Refund for selling a property straight back to bank: 50% of (price + totalBuildCost) */
export function getSellPropertyRefund(
  tile: TileDefinition,
  houses: number,
): number {
  if (!isPurchasable(tile)) return 0;
  const totalInvested = (tile.price ?? 0) + getTotalBuildCost(tile, houses);
  return Math.round(totalInvested * 0.5);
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
  properties: Record<number, PropertyState>;
  players: Player[];
  worldCupTileId: number | null;
}

/**
 * Sell a property outright back to the bank:
 * - Refunds 50% of total invested capital: Math.round((price + totalBuildCost) * 0.5)
 * - Resets tile completely to unowned empty land (ownerId: null, houses: 0, rentBoost: 1)
 * - Clears Triển Lãm / World Cup bonus if it was placed on this tile
 */
export function sellProperty(
  tileIndex: number,
  playerId: string,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
  players: Player[],
  worldCupTileId: number | null = null,
): SellPropertyResult {
  if (!canSellProperty(playerId, tileIndex, tiles, properties)) {
    return {
      sold: false,
      refund: 0,
      properties,
      players,
      worldCupTileId,
    };
  }

  const tile = tiles[tileIndex];
  const state = properties[tileIndex];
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
    properties: nextProperties,
    players: nextPlayers,
    worldCupTileId: nextWorldCupTileId,
  };
}

export interface LiquidationResult {
  properties: Record<number, PropertyState>;
  players: Player[];
  worldCupTileId: number | null;
  soldTiles: { tileId: number; refund: number }[];
  stillInDebt: boolean;
}

/**
 * Automatically sells a player's properties (prioritizing cheap / non-monopoly tiles first)
 * until cash >= 0 or no properties remain.
 */
export function liquidateToPayDebt(
  playerId: string,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
  players: Player[],
  worldCupTileId: number | null = null,
  pickNextTile?: (
    player: Player,
    tiles: TileDefinition[],
    properties: Record<number, PropertyState>,
  ) => number | null,
): LiquidationResult {
  let curProps = properties;
  let curPlayers = players;
  let curWorldCup = worldCupTileId;
  const soldTiles: { tileId: number; refund: number }[] = [];

  let safety = 0;
  while (safety < 64) {
    safety += 1;
    const player = curPlayers.find((p) => p.id === playerId);
    if (!player || player.bankrupt || player.cash >= 0) {
      break;
    }

    let nextTileId: number | null = null;
    if (pickNextTile) {
      nextTileId = pickNextTile(player, tiles, curProps);
    } else {
      const owned = getOwnedTiles(playerId, tiles, curProps);
      if (owned.length > 0) {
        owned.sort((a, b) => {
          const aMono =
            a.group && ownsFullGroup(playerId, a.group, tiles, curProps) ? 1 : 0;
          const bMono =
            b.group && ownsFullGroup(playerId, b.group, tiles, curProps) ? 1 : 0;
          if (aMono !== bMono) return aMono - bMono;
          const aLandmark = (curProps[a.id]?.houses ?? 0) >= LANDMARK_LEVEL ? 1 : 0;
          const bLandmark = (curProps[b.id]?.houses ?? 0) >= LANDMARK_LEVEL ? 1 : 0;
          if (aLandmark !== bLandmark) return aLandmark - bLandmark;
          const aVal = getSellPropertyRefund(a, curProps[a.id]?.houses ?? 0);
          const bVal = getSellPropertyRefund(b, curProps[b.id]?.houses ?? 0);
          return aVal - bVal;
        });
        nextTileId = owned[0].id;
      }
    }

    if (nextTileId === null) break;

    const res = sellProperty(
      nextTileId,
      playerId,
      tiles,
      curProps,
      curPlayers,
      curWorldCup,
    );
    if (!res.sold) break;

    curProps = res.properties;
    curPlayers = res.players;
    curWorldCup = res.worldCupTileId;
    soldTiles.push({ tileId: nextTileId, refund: res.refund });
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
