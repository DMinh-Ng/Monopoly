import {
  BotPersonality,
  Player,
  PropertyState,
  TileDefinition,
  TradeOffer,
} from '../types/game';
import {
  calculateBuyoutCost,
  calculateRent,
  canBuyoutTile,
  canInitialPurchase,
  canUpgradeToLandmark,
  countPlayerBeaches,
  getBuildCostBetween,
  getGroupTiles,
  getInitialPurchaseCost,
  getMaxInitialHouses,
  getOwnedTiles,
  getSellPropertyRefund,
  getUpgradeOptions,
  isFullBuildUnlocked,
  isPurchasable,
  JAIL_FINE,
  LANDMARK_LEVEL,
  LiquidationDecision,
  MAX_INITIAL_HOUSES,
  ownsFullGroup,
} from './rules';

interface PersonalityProfile {
  reserveCash: number;
  tradeThreshold: number;
  label: string;
}

export const PERSONALITY_PROFILES: Record<BotPersonality, PersonalityProfile> =
  {
    safe: { reserveCash: 2200, tradeThreshold: 400, label: 'Dễ' },
    balanced: { reserveCash: 1200, tradeThreshold: 150, label: 'Vừa' },
    aggressive: { reserveCash: 500, tradeThreshold: -100, label: 'Khó' },
  };

function getProfile(bot: Player): PersonalityProfile {
  return PERSONALITY_PROFILES[bot.personality ?? 'balanced'];
}

function wouldCompleteGroup(
  playerId: string,
  tile: TileDefinition,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
): boolean {
  if (tile.type !== 'property' || !tile.group) return false;
  const groupTiles = getGroupTiles(tiles, tile.group);
  return groupTiles.every(
    (t) => t.id === tile.id || properties[t.id]?.ownerId === playerId,
  );
}

function wouldBlockOpponentMonopoly(
  botId: string,
  tile: TileDefinition,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
  players: Player[],
): boolean {
  if (tile.type !== 'property' || !tile.group) return false;
  return players.some(
    (p) =>
      !p.bankrupt &&
      p.id !== botId &&
      wouldCompleteGroup(p.id, tile, tiles, properties),
  );
}

export function botDecideJailAction(
  bot: Player,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
): 'card' | 'pay' | 'roll' {
  const profile = getProfile(bot);
  const purchasable = tiles.filter(isPurchasable);
  const unownedCount = purchasable.filter(
    (t) => !properties[t.id]?.ownerId,
  ).length;

  let opponentLandmarks = 0;
  for (const t of purchasable) {
    const st = properties[t.id];
    if (st && st.ownerId && st.ownerId !== bot.id && st.houses >= 3) {
      opponentLandmarks += 1;
    }
  }

  if (unownedCount <= 4 && opponentLandmarks >= 3) return 'roll';
  if (bot.jailFreeCards > 0) return 'card';

  const cashNeeded =
    bot.personality === 'aggressive'
      ? JAIL_FINE + 400
      : Math.floor(profile.reserveCash * 0.6) + JAIL_FINE;

  return bot.cash >= cashNeeded ? 'pay' : 'roll';
}

/**
 * Lap-aware initial purchase:
 * - Lap 1 (passStartCount === 0): builds at most 2 houses
 * - Lap 2+ (passStartCount >= 1): builds up to 3 houses
 */
export function botDecideInitialPurchase(
  bot: Player,
  tile: TileDefinition,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
  players: Player[],
): { buy: boolean; houses: number; bubble?: string } {
  const price = tile.price ?? 0;
  if (bot.cash < price) return { buy: false, houses: 0 };

  const profile = getProfile(bot);

  if (tile.type === 'beach') {
    const count = countPlayerBeaches(bot.id, tiles, properties);
    if (count >= 1 || bot.cash - price >= profile.reserveCash * 0.35) {
      return {
        buy: true,
        houses: 0,
        bubble: count === 3 ? 'Đủ 4 Bãi Biển!' : 'Lấy Bãi Biển!',
      };
    }
    return { buy: false, houses: 0 };
  }

  const completesMono = wouldCompleteGroup(bot.id, tile, tiles, properties);
  const blocksMono = wouldBlockOpponentMonopoly(
    bot.id,
    tile,
    tiles,
    properties,
    players,
  );

  const shouldBuy =
    completesMono ||
    blocksMono ||
    bot.cash - price >=
      (bot.personality === 'aggressive' ? 250 : profile.reserveCash * 0.45);

  if (!shouldBuy) return { buy: false, houses: 0 };

  let desiredHouses = 0;
  const lapMax = getMaxInitialHouses(bot.passStartCount);
  const maxTry =
    bot.personality === 'safe' ? Math.min(2, lapMax) : lapMax;

  for (let h = maxTry; h >= 1; h--) {
    if (!canInitialPurchase(tile, h, bot.cash, bot.passStartCount)) continue;
    const totalCost = getInitialPurchaseCost(tile, h);
    const minLeft =
      completesMono || bot.personality === 'aggressive'
        ? Math.floor(profile.reserveCash * 0.5)
        : profile.reserveCash;
    if (bot.cash - totalCost >= minLeft) {
      desiredHouses = h;
      break;
    }
  }

  let bubble: string | undefined;
  if (completesMono) bubble = 'Đủ cụm màu ×2!';
  else if (desiredHouses === 3) bubble = 'Xây 3 nhà luôn!';
  else if (desiredHouses === 2) bubble = 'Xây 2 nhà!';

  return { buy: true, houses: desiredHouses, bubble };
}

/**
 * Lap-aware upgrade decision (used on return to own tile AND immediately after Buyout!):
 * - passStartCount === 0 (Vòng 1): upgrades up to Level 2
 * - passStartCount >= 1 (Vòng 2+): prioritizes locking the tile with a Kỳ Quan (Level 4)!
 */
export function botDecideUpgrade(
  bot: Player,
  tile: TileDefinition,
  currentHouses: number,
  isPostBuyout = false,
): { targetHouses: number; bubble?: string } | null {
  const options = getUpgradeOptions(
    tile,
    currentHouses,
    bot.cash,
    bot.passStartCount,
  );
  if (options.length === 0) return null;

  const profile = getProfile(bot);
  const landmarkOpt = options.find((o) => o.isLandmark);
  if (landmarkOpt) {
    const reserveFactor = isPostBuyout ? 0.2 : 0.35;
    if (bot.cash - landmarkOpt.cost >= Math.floor(profile.reserveCash * reserveFactor)) {
      return {
        targetHouses: LANDMARK_LEVEL,
        bubble: isPostBuyout ? 'Khóa Kỳ Quan luôn!' : 'Lên Kỳ Quan!',
      };
    }
  }

  for (let i = options.length - 1; i >= 0; i--) {
    const opt = options[i];
    if (opt.isLandmark) continue;
    if (bot.cash - opt.cost >= profile.reserveCash * 0.55) {
      return {
        targetHouses: opt.targetHouses,
        bubble: opt.targetHouses === 3 ? 'Nâng 3 nhà!' : 'Nâng cấp!',
      };
    }
  }

  return null;
}

export function botDecideBuyout(
  bot: Player,
  tile: TileDefinition,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
  players: Player[],
): { buyout: boolean; bubble?: string } {
  if (!canBuyoutTile(bot.id, tile.id, tiles, properties, bot.cash)) {
    return { buyout: false };
  }

  const prop = properties[tile.id];
  const cost = calculateBuyoutCost(tile, prop.houses);
  const profile = getProfile(bot);

  const completesMono = wouldCompleteGroup(bot.id, tile, tiles, properties);
  const breaksOpponentMono =
    tile.group &&
    prop.ownerId &&
    ownsFullGroup(prop.ownerId, tile.group, tiles, properties);
  const blocksOpponent = wouldBlockOpponentMonopoly(
    bot.id,
    tile,
    tiles,
    properties,
    players,
  );

  // Extra eager in Lap 2+ if Bot buys out a 3-house tile and can immediately lock it with a Kỳ Quan!
  const canLockWonderAfter =
    prop.houses === MAX_INITIAL_HOUSES &&
    isFullBuildUnlocked(bot.passStartCount) &&
    bot.cash - cost >=
      getBuildCostBetween(tile, prop.houses, LANDMARK_LEVEL) + 400;

  if (completesMono || breaksOpponentMono || canLockWonderAfter || prop.houses >= 2) {
    const safety = bot.personality === 'safe' ? 1200 : 400;
    if (bot.cash - cost >= safety) {
      return { buyout: true, bubble: 'Mua lại luôn!' };
    }
  }

  if (blocksOpponent && bot.cash - cost >= profile.reserveCash * 0.55) {
    return { buyout: true, bubble: 'Mua lại chặn cụm!' };
  }

  if (
    bot.personality === 'aggressive' &&
    bot.cash - cost >= profile.reserveCash
  ) {
    return { buyout: true, bubble: 'Thâu tóm!' };
  }

  return { buyout: false };
}

export function botChooseHighlightTile(
  bot: Player,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
  worldCupTileId: number | null,
): number | null {
  const owned = getOwnedTiles(bot.id, tiles, properties);
  if (owned.length === 0) return null;

  owned.sort((a, b) => {
    const rA = calculateRent(a, properties, tiles, worldCupTileId);
    const rB = calculateRent(b, properties, tiles, worldCupTileId);
    return rB - rA;
  });
  return owned[0].id;
}

export function botChooseTravelTarget(
  bot: Player,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
): { targetTileId: number; bubble: string } {
  // 1. In Lap 2+, fly to own 3-house tile to immediately upgrade to a Kỳ Quan!
  if (isFullBuildUnlocked(bot.passStartCount)) {
    const ownReady = tiles.filter(
      (t) =>
        t.type === 'property' &&
        properties[t.id]?.ownerId === bot.id &&
        canUpgradeToLandmark(
          t,
          properties[t.id]?.houses ?? 0,
          bot.cash,
          bot.passStartCount,
        ),
    );
    if (ownReady.length > 0) {
      ownReady.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
      return {
        targetTileId: ownReady[0].id,
        bubble: `Bay tới ${ownReady[0].shortName}!`,
      };
    }
  }

  const unowned = tiles.filter(
    (t) => isPurchasable(t) && !properties[t.id]?.ownerId && bot.cash >= (t.price ?? 0),
  );
  const vacantBeach = unowned.find((t) => t.type === 'beach');
  if (vacantBeach && countPlayerBeaches(bot.id, tiles, properties) >= 2) {
    return {
      targetTileId: vacantBeach.id,
      bubble: `Bay tới ${vacantBeach.shortName}!`,
    };
  }

  const monoCompleter = unowned.find((t) =>
    wouldCompleteGroup(bot.id, t, tiles, properties),
  );
  if (monoCompleter) {
    return {
      targetTileId: monoCompleter.id,
      bubble: `Bay tới ${monoCompleter.shortName}!`,
    };
  }

  const vacantProps = unowned.sort((a, b) => (b.price ?? 0) - (a.price ?? 0));
  if (vacantProps.length > 0) {
    return {
      targetTileId: vacantProps[0].id,
      bubble: `Bay tới ${vacantProps[0].shortName}!`,
    };
  }

  const owned = getOwnedTiles(bot.id, tiles, properties);
  if (owned.length > 0) {
    return { targetTileId: 16, bubble: 'Bay tới Triển Lãm!' };
  }

  return { targetTileId: 0, bubble: 'Về Xuất Phát!' };
}

/**
 * Smart debt liquidation picker for Bot:
 * 1. First downgrades 1 building level at a time on the least-valuable property with houses
 *    (non-monopoly before full color group, regular houses before Kỳ Quan, cheapest tile first).
 * 2. Only when all buildings have been sold and Bot is still in debt does it sell land outright.
 */
export function botChooseAssetToSell(
  bot: Player,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
): LiquidationDecision | null {
  const owned = getOwnedTiles(bot.id, tiles, properties);
  if (owned.length === 0) return null;

  const withHouses = owned.filter(
    (t) => t.type === 'property' && (properties[t.id]?.houses ?? 0) > 0,
  );

  if (withHouses.length > 0) {
    withHouses.sort((a, b) => {
      const aMono =
        a.group && ownsFullGroup(bot.id, a.group, tiles, properties) ? 1 : 0;
      const bMono =
        b.group && ownsFullGroup(bot.id, b.group, tiles, properties) ? 1 : 0;
      if (aMono !== bMono) return aMono - bMono;

      const aLandmark =
        (properties[a.id]?.houses ?? 0) >= LANDMARK_LEVEL ? 1 : 0;
      const bLandmark =
        (properties[b.id]?.houses ?? 0) >= LANDMARK_LEVEL ? 1 : 0;
      if (aLandmark !== bLandmark) return aLandmark - bLandmark;

      return (a.price ?? 0) - (b.price ?? 0);
    });
    return { tileId: withHouses[0].id, levelsToSell: 1, sellLand: false };
  }

  const tileId = botChoosePropertyToSell(bot, tiles, properties);
  return tileId !== null ? { tileId, levelsToSell: 0, sellLand: true } : null;
}

/**
 * Pick the lowest-priority owned tile for Bot to sell outright back to bank when paying debt:
 * 1. Non-monopoly single properties before complete color groups
 * 2. Non-beach / non-Kỳ Quan tiles before high-value locked assets
 * 3. Cheapest refund / cheapest tile first
 */
export function botChoosePropertyToSell(
  bot: Player,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
): number | null {
  const owned = getOwnedTiles(bot.id, tiles, properties);
  if (owned.length === 0) return null;

  owned.sort((a, b) => {
    const aMono =
      a.group && ownsFullGroup(bot.id, a.group, tiles, properties) ? 1 : 0;
    const bMono =
      b.group && ownsFullGroup(bot.id, b.group, tiles, properties) ? 1 : 0;
    if (aMono !== bMono) return aMono - bMono;

    const aProtected =
      a.type === 'beach' || (properties[a.id]?.houses ?? 0) >= LANDMARK_LEVEL
        ? 1
        : 0;
    const bProtected =
      b.type === 'beach' || (properties[b.id]?.houses ?? 0) >= LANDMARK_LEVEL
        ? 1
        : 0;
    if (aProtected !== bProtected) return aProtected - bProtected;

    const aRef = getSellPropertyRefund(a, properties[a.id]?.houses ?? 0);
    const bRef = getSellPropertyRefund(b, properties[b.id]?.houses ?? 0);
    return aRef - bRef;
  });

  return owned[0].id;
}

export function botEvaluateTrade(
  bot: Player,
  offer: TradeOffer,
  tiles: TileDefinition[],
  properties: Record<number, PropertyState>,
): { accepted: boolean; reason: string } {
  const profile = getProfile(bot);

  if (offer.requestCash > bot.cash) {
    return { accepted: false, reason: 'Không đủ tiền.' };
  }

  const afterProps: Record<number, PropertyState> = { ...properties };
  offer.offerTileIds.forEach((id) => {
    if (afterProps[id]) afterProps[id] = { ...afterProps[id], ownerId: bot.id };
  });
  offer.requestTileIds.forEach((id) => {
    if (afterProps[id]) {
      afterProps[id] = { ...afterProps[id], ownerId: offer.fromPlayerId };
    }
  });

  const val = (id: number) => {
    const t = tiles[id];
    if (!t) return 0;
    return t.price ?? 0;
  };

  let gain = offer.offerCash + offer.offerJailCards * JAIL_FINE;
  let loss = offer.requestCash + offer.requestJailCards * JAIL_FINE;

  for (const id of offer.offerTileIds) {
    const t = tiles[id];
    gain += val(id);
    if (
      t?.group &&
      !ownsFullGroup(bot.id, t.group, tiles, properties) &&
      ownsFullGroup(bot.id, t.group, tiles, afterProps)
    ) {
      gain += 1500;
    }
  }
  for (const id of offer.requestTileIds) {
    const t = tiles[id];
    loss += val(id);
    if (t?.group && ownsFullGroup(bot.id, t.group, tiles, properties)) {
      loss += 2200;
    }
    if (
      t?.group &&
      !ownsFullGroup(offer.fromPlayerId, t.group, tiles, properties) &&
      ownsFullGroup(offer.fromPlayerId, t.group, tiles, afterProps)
    ) {
      loss += 1600;
    }
  }

  return gain - loss >= profile.tradeThreshold
    ? { accepted: true, reason: 'Đồng ý!' }
    : { accepted: false, reason: 'Chưa hợp lý.' };
}
