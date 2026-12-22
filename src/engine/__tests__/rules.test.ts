import { describe, expect, it } from 'vitest';
import {
  COLOR_GROUP_ORDER,
  MAP_VN_TILES,
  MAP_WORLD_TILES,
} from '../../data/maps';
import { Player, PropertyState } from '../../types/game';
import {
  BEACH_RENTS,
  calculateBuyoutCost,
  calculateMaxLiquidatableCash,
  calculateRent,
  canBuyoutTile,
  canInitialPurchase,
  canSellProperty,
  canUpgradeToLandmark,
  checkVictory,
  createInitialProperties,
  formatMoney,
  getBuildCostBetween,
  getEdgePurchasableTiles,
  getGroupTiles,
  getInitialPurchaseCost,
  getLevelBuildCost,
  getMaxInitialHouses,
  getSellAssetOptions,
  getSellLevelsRefund,
  getSellPropertyRefund,
  getTileRentMultiplier,
  getTotalBuildCost,
  getUpgradeOptions,
  GO_BONUS,
  isFullBuildUnlocked,
  JAIL_FINE,
  LANDMARK_LEVEL,
  liquidateToPayDebt,
  sellProperty,
  sellPropertyLevels,
  STARTING_CASH,
} from '../rules';
import { botChooseAssetToSell } from '../botAI';

function makePlayer(
  id: string,
  cash = STARTING_CASH,
  bankrupt = false,
  passStartCount = 0,
): Player {
  return {
    id,
    name: id,
    isBot: id !== 'p1',
    color: '#f59e0b',
    icon: 'crown',
    cash,
    position: 0,
    inJail: false,
    jailTurns: 0,
    jailFreeCards: 0,
    pendingTravel: false,
    passStartCount,
    bankrupt,
  };
}

describe('360mobi 32-Tile Board & 10M Economy', () => {
  it('formats K / M currency in exact 360mobi notation', () => {
    expect(formatMoney(0)).toBe('0K');
    expect(formatMoney(260)).toBe('260K');
    expect(formatMoney(800)).toBe('800K');
    expect(formatMoney(1000)).toBe('1M');
    expect(formatMoney(1100)).toBe('1M1');
    expect(formatMoney(2500)).toBe('2M5');
    expect(formatMoney(63420)).toBe('63M420');
    expect(formatMoney(2355)).toBe('2M355');
    expect(formatMoney(1050)).toBe('1M050');
    expect(formatMoney(10000)).toBe('10M');
    expect(formatMoney(-800)).toBe('-800K');
    expect(formatMoney(-1500)).toBe('-1M5');
  });

  it('matches all 32 VN & World tiles with 8 single-edge color groups (zero corner splits)', () => {
    expect(MAP_VN_TILES).toHaveLength(32);
    expect(MAP_WORLD_TILES).toHaveLength(32);
    expect(COLOR_GROUP_ORDER).toHaveLength(8);

    const expectedVnNames = [
      'Xuất Phát',
      'Bạc Liêu',
      'Khí Vận',
      'Hội An',
      'Côn Đảo',
      'Bình Dương',
      'Thái Bình',
      'Nam Định',
      'Hoang Đảo',
      'Đà Lạt',
      'Vũng Tàu',
      'Quy Nhơn',
      'Cơ Hội',
      'Tây Nguyên',
      'Hạ Long',
      'Ninh Bình',
      'Triển Lãm',
      'Nha Trang',
      'Sa Pa',
      'Phan Thiết',
      'Cơ Hội',
      'Vinh',
      'Cần Thơ',
      'Huế',
      'Bến Xe',
      'Phú Quốc',
      'Hải Phòng',
      'Đà Nẵng',
      'Cơ Hội',
      'Hà Nội',
      'Thuế',
      'TP.HCM',
    ];
    expect(MAP_VN_TILES.map((t) => t.name)).toEqual(expectedVnNames);

    const expectedWorldNames = [
      'Xuất Phát',
      'Bangkok',
      'Khí Vận',
      'Bắc Kinh',
      'Okinawa',
      'Taipei',
      'New Delhi',
      'Cairo',
      'Hoang Đảo',
      'Bali',
      'Seoul',
      'Sydney',
      'Cơ Hội',
      'Singapore',
      'Hawaii',
      'Sao Paulo',
      'World Cup',
      'Prague',
      'Phuket',
      'Berlin',
      'Cơ Hội',
      'Moscow',
      'Geneva',
      'Rome',
      'Du Lịch',
      'Tahiti',
      'London',
      'Paris',
      'Cơ Hội',
      'Tokyo',
      'Thuế',
      'New York',
    ];
    expect(MAP_WORLD_TILES.map((t) => t.name)).toEqual(expectedWorldNames);

    for (const tiles of [MAP_VN_TILES, MAP_WORLD_TILES]) {
      for (const group of COLOR_GROUP_ORDER) {
        const members = getGroupTiles(tiles, group);
        expect(members.length).toBeGreaterThanOrEqual(2);
        const edges = new Set(members.map((t) => Math.floor(t.id / 8)));
        expect(edges.size).toBe(1);
      }

      expect(getGroupTiles(tiles, 'green').map((t) => t.id)).toEqual([1, 3]);
      expect(getGroupTiles(tiles, 'teal').map((t) => t.id)).toEqual([5, 6, 7]);
      expect(getGroupTiles(tiles, 'pink').map((t) => t.id)).toEqual([9, 10, 11]);
      expect(getGroupTiles(tiles, 'lightblue').map((t) => t.id)).toEqual([13, 15]);
      expect(getGroupTiles(tiles, 'magenta').map((t) => t.id)).toEqual([17, 19]);
      expect(getGroupTiles(tiles, 'purple').map((t) => t.id)).toEqual([21, 22, 23]);
      expect(getGroupTiles(tiles, 'orange').map((t) => t.id)).toEqual([26, 27]);
      expect(getGroupTiles(tiles, 'red').map((t) => t.id)).toEqual([29, 31]);
    }
  });

  it('matches 10M economic constants, tiered build costs [0.4, 1.2, 2.0, 2.0], and rent curve [0.3, 1.0, 3.0, 6.4, 9.4]', () => {
    expect(STARTING_CASH).toBe(10000);
    expect(GO_BONUS).toBe(2000);
    expect(JAIL_FINE).toBe(500);
    expect(MAP_VN_TILES[30].taxAmount).toBe(800);

    // 4 Beaches: 400K, 500K, 600K, 800K
    expect([4, 14, 18, 25].map((id) => MAP_VN_TILES[id].price)).toEqual([
      400, 500, 600, 800,
    ]);

    // Edge 1..4 city prices match exact 10M table
    expect([1, 3, 5, 6, 7].map((id) => MAP_VN_TILES[id].price)).toEqual([
      260, 280, 320, 340, 360,
    ]);
    expect([9, 10, 11, 13, 15].map((id) => MAP_VN_TILES[id].price)).toEqual([
      420, 460, 500, 560, 600,
    ]);
    expect([17, 19, 21, 22, 23].map((id) => MAP_VN_TILES[id].price)).toEqual([
      660, 700, 760, 800, 840,
    ]);
    expect([26, 27, 29, 31].map((id) => MAP_VN_TILES[id].price)).toEqual([
      900, 940, 1000, 1100,
    ]);

    // Check Hà Nội (id 29, price 1000K) exact buildCosts & rents
    const hanoi = MAP_VN_TILES[29];
    expect(hanoi.price).toBe(1000);
    expect(getLevelBuildCost(hanoi, 1)).toBe(400);
    expect(getLevelBuildCost(hanoi, 2)).toBe(1200);
    expect(getLevelBuildCost(hanoi, 3)).toBe(2000);
    expect(getLevelBuildCost(hanoi, 4)).toBe(2000);
    expect(getTotalBuildCost(hanoi, 3)).toBe(3600);
    expect(getTotalBuildCost(hanoi, 4)).toBe(5600);
    expect(getInitialPurchaseCost(hanoi, 2)).toBe(2600); // 1000 + 400 + 1200
    expect(getInitialPurchaseCost(hanoi, 3)).toBe(4600); // 1000 + 400 + 1200 + 2000
    expect(hanoi.rents).toEqual([300, 1000, 3000, 6400, 9400]);

    // Check TP.HCM (id 31, price 1100K)
    const hcm = MAP_VN_TILES[31];
    expect(hcm.price).toBe(1100);
    expect(hcm.buildCosts).toEqual([440, 1320, 2200, 2200]);
    expect(hcm.rents).toEqual([330, 1100, 3300, 7040, 10340]);
  });

  it('enforces lap-gated building with tiered costs (passStartCount === 0 caps at Level 2; >= 1 unlocks Level 3 & Kỳ Quan)', () => {
    const hanoi = MAP_VN_TILES[29]; // price 1000, tiers [400, 1200, 2000, 2000]

    // Lap 1 (passStartCount === 0): capped at 2 houses
    expect(getMaxInitialHouses(0)).toBe(2);
    expect(isFullBuildUnlocked(0)).toBe(false);

    expect(canInitialPurchase(hanoi, 2, STARTING_CASH, 0)).toBe(true);
    expect(canInitialPurchase(hanoi, 3, STARTING_CASH, 0)).toBe(false);

    // Upgrade options on Lap 1 from 0 houses -> Level 1 (400K), Level 2 (400+1200 = 1600K)
    expect(getUpgradeOptions(hanoi, 0, STARTING_CASH, 0)).toEqual([
      { targetHouses: 1, cost: 400, isLandmark: false },
      { targetHouses: 2, cost: 1600, isLandmark: false },
    ]);
    expect(getUpgradeOptions(hanoi, 2, STARTING_CASH, 0)).toEqual([]);

    // Lap 2+ (passStartCount >= 1): unlocks Level 3, but Kỳ Quan STRICTLY requires 3 existing houses!
    expect(getMaxInitialHouses(1)).toBe(3);
    expect(isFullBuildUnlocked(1)).toBe(true);
    expect(canInitialPurchase(hanoi, 3, STARTING_CASH, 1)).toBe(true);
    expect(canInitialPurchase(hanoi, 4, STARTING_CASH, 1)).toBe(false);

    // Cannot skip directly from 0, 1, or 2 houses straight to Kỳ Quan even in Lap 2+
    expect(canUpgradeToLandmark(hanoi, 0, STARTING_CASH, 1)).toBe(false);
    expect(canUpgradeToLandmark(hanoi, 1, STARTING_CASH, 1)).toBe(false);
    expect(canUpgradeToLandmark(hanoi, 2, STARTING_CASH, 1)).toBe(false);
    expect(getUpgradeOptions(hanoi, 2, STARTING_CASH, 1)).toEqual([
      { targetHouses: 3, cost: 2000, isLandmark: false },
    ]);

    // With 3 houses already built in Lap 2+, Kỳ Quan IS unlocked (cost = 2000K)
    expect(canUpgradeToLandmark(hanoi, 3, STARTING_CASH, 1)).toBe(true);
    expect(canUpgradeToLandmark(hanoi, 3, STARTING_CASH, 0)).toBe(false);
    expect(getUpgradeOptions(hanoi, 3, STARTING_CASH, 1)).toEqual([
      { targetHouses: 4, cost: 2000, isLandmark: true },
    ]);
    expect(getBuildCostBetween(hanoi, 1, 4)).toBe(5200); // 1200 + 2000 + 2000
  });

  it('computes 1.5x buyout cost using tiered totalBuildCost and locks Kỳ Quan & Beaches', () => {
    const tiles = MAP_VN_TILES;
    const props = createInitialProperties(tiles);
    const hanoi = tiles[29]; // price 1000, buildCosts [400, 1200, 2000, 2000]

    expect(calculateBuyoutCost(hanoi, 0)).toBe(1500);
    expect(calculateBuyoutCost(hanoi, 2)).toBe(
      Math.round((1000 + 400 + 1200) * 1.5),
    ); // 3900
    expect(calculateBuyoutCost(hanoi, 3)).toBe(
      Math.round((1000 + 400 + 1200 + 2000) * 1.5),
    ); // 6900

    props[29] = { ownerId: 'p2', houses: 3, rentBoost: 1 };
    expect(canBuyoutTile('p1', 29, tiles, props, 6900)).toBe(true);

    // Immediate post-buyout upgrade to Kỳ Quan on lap 2 (passStartCount === 1)
    expect(getUpgradeOptions(hanoi, 3, 2500, 1)).toEqual([
      { targetHouses: 4, cost: 2000, isLandmark: true },
    ]);
    // On Lap 1 (passStartCount === 0), cannot upgrade a 3-house tile to Kỳ Quan yet
    expect(getUpgradeOptions(hanoi, 3, 2500, 0)).toEqual([]);

    // Kỳ Quan locked
    props[29] = {
      ownerId: 'p2',
      houses: LANDMARK_LEVEL,
      rentBoost: 1,
    };
    expect(canBuyoutTile('p1', 29, tiles, props, 99999)).toBe(false);

    // All 4 Beaches locked
    for (const beachId of [4, 14, 18, 25]) {
      props[beachId] = {
        ownerId: 'p2',
        houses: 0,
        rentBoost: 1,
      };
      expect(canBuyoutTile('p1', beachId, tiles, props, 99999)).toBe(false);
    }
  });

  it('scales Beach rents 500K/1M2/2M5/5M and stacks full-group x2 + Triển Lãm x2 + Đội Giá x2', () => {
    const tiles = MAP_VN_TILES;
    const props = createInitialProperties(tiles);
    const hanoi = tiles[29]; // red group [29, 31], rents [300, 1000, 3000, 6400, 9400]

    props[29] = { ownerId: 'p1', houses: 2, rentBoost: 1 };
    expect(getTileRentMultiplier(hanoi, props, tiles, null)).toBe(1);
    expect(calculateRent(hanoi, props, tiles, null)).toBe(3000);

    // Complete red color group [29, 31] -> x2 across ALL levels
    props[31] = { ownerId: 'p1', houses: 0, rentBoost: 1 };
    expect(getTileRentMultiplier(hanoi, props, tiles, null)).toBe(2);
    expect(calculateRent(hanoi, props, tiles, null)).toBe(6000);

    // Kỳ Quan (base 9400) + full group (x2) + Triển Lãm (x2) + Đội Giá (x2) = x8
    props[29].houses = LANDMARK_LEVEL;
    props[29].rentBoost = 2;
    expect(getTileRentMultiplier(hanoi, props, tiles, 29)).toBe(8);
    expect(calculateRent(hanoi, props, tiles, 29)).toBe(9400 * 8);

    // Beach rent ladder: 500K / 1M2 / 2M5 / 5M
    const beachIds = [4, 14, 18, 25];
    beachIds.forEach((id, idx) => {
      props[id].ownerId = 'p2';
      expect(calculateRent(tiles[4], props, tiles, null)).toBe(
        BEACH_RENTS[idx + 1],
      );
    });
    expect(BEACH_RENTS).toEqual([0, 500, 1200, 2500, 5000]);
    expect(calculateRent(tiles[4], props, tiles, 4)).toBe(10000);
  });

  it('triggers Full Line, All 4 Beaches, and Triple Monopoly Special Victories', () => {
    const tiles = MAP_VN_TILES;
    const players = [makePlayer('p1'), makePlayer('p2')];

    // 1. Full Line (Edge 0)
    const pEdge = createInitialProperties(tiles);
    const edge0 = getEdgePurchasableTiles(0, tiles);
    edge0.slice(0, -1).forEach((t) => {
      pEdge[t.id].ownerId = 'p1';
    });
    expect(checkVictory(players, tiles, pEdge)).toBeNull();
    pEdge[edge0[edge0.length - 1].id].ownerId = 'p1';
    expect(checkVictory(players, tiles, pEdge)).toEqual({
      winnerId: 'p1',
      reason: 'full_line',
    });

    // 2. All 4 Beaches
    const pBeach = createInitialProperties(tiles);
    [4, 14, 18].forEach((id) => {
      pBeach[id].ownerId = 'p2';
    });
    expect(checkVictory(players, tiles, pBeach)).toBeNull();
    pBeach[25].ownerId = 'p2';
    expect(checkVictory(players, tiles, pBeach)).toEqual({
      winnerId: 'p2',
      reason: 'all_beaches',
    });

    // 3. Triple Monopoly (green [1,3], lightblue [13,15], red [29,31])
    const pMono: Record<number, PropertyState> = createInitialProperties(tiles);
    [1, 3, 13, 15, 29].forEach((id) => {
      pMono[id].ownerId = 'p1';
    });
    expect(checkVictory(players, tiles, pMono)).toBeNull();
    pMono[31].ownerId = 'p1';
    expect(checkVictory(players, tiles, pMono)).toEqual({
      winnerId: 'p1',
      reason: 'triple_monopoly',
    });
  });

  it('supports flexible selling (downgrade house levels keeping land OR sell land outright) and downgrade-first debt liquidation', () => {
    const tiles = MAP_VN_TILES;
    const props = createInitialProperties(tiles);
    const hanoi = tiles[29]; // price 1000, buildCosts [400, 1200, 2000, 2000]
    const bacLieu = tiles[1]; // price 260, buildCosts [100, 310, 520, 520]

    // 1. Selling house levels while retaining land ownership & multipliers
    // Player 1 owns Hà Nội with Kỳ Quan (4) + Triển Lãm + Đội Giá x2
    props[29] = { ownerId: 'p1', houses: LANDMARK_LEVEL, rentBoost: 2 };
    const players = [makePlayer('p1', 1000), makePlayer('p2', 5000)];

    expect(canSellProperty('p1', 29, tiles, props)).toBe(true);
    expect(canSellProperty('p2', 29, tiles, props)).toBe(false);

    // Quick options for Kỳ Quan (4): -1, -2, -3, -4 levels + sell all (5 options) — 100% refund
    const opts = getSellAssetOptions(hanoi, LANDMARK_LEVEL);
    expect(opts).toHaveLength(5);
    expect(opts[0]).toMatchObject({ levelsToSell: 1, sellLand: false, refund: 2000 }); // 100% of 2000
    expect(opts[1]).toMatchObject({ levelsToSell: 2, sellLand: false, refund: 4000 }); // 100% of (2000+2000)
    expect(opts[4]).toMatchObject({ sellLand: true, refund: 6600 }); // 100% of (1000+5600)

    // Downgrade 1 level: Kỳ Quan (4) -> 3 houses (+2000K), still owned by p1 with rentBoost=2 & worldCup=29
    const down1 = sellPropertyLevels(
      29,
      'p1',
      { levelsToSell: 1, sellLand: false },
      tiles,
      props,
      players,
      29,
    );
    expect(down1.sold).toBe(true);
    expect(down1.soldLand).toBe(false);
    expect(down1.soldLevels).toBe(1);
    expect(down1.refund).toBe(2000);
    expect(down1.properties[29]).toEqual({ ownerId: 'p1', houses: 3, rentBoost: 2 });
    expect(down1.worldCupTileId).toBe(29);
    expect(down1.players.find((p) => p.id === 'p1')?.cash).toBe(3000);

    // Downgrade 2 more levels: 3 houses -> 1 house (sold level 3=2000 + level 2=1200 => 100% = 3200K)
    expect(
      getSellLevelsRefund(hanoi, 3, { levelsToSell: 2, sellLand: false }),
    ).toBe(3200);
    const down2 = sellPropertyLevels(
      29,
      'p1',
      { levelsToSell: 2, sellLand: false },
      tiles,
      down1.properties,
      down1.players,
      down1.worldCupTileId,
    );
    expect(down2.sold).toBe(true);
    expect(down2.refund).toBe(3200);
    expect(down2.properties[29]).toEqual({ ownerId: 'p1', houses: 1, rentBoost: 2 });
    expect(down2.players.find((p) => p.id === 'p1')?.cash).toBe(6200);

    // 2. Selling outright (land + remaining 1 house: 100% of (1000 + 400) = 1400K)
    const soldAll = sellProperty(
      29,
      'p1',
      tiles,
      down2.properties,
      down2.players,
      down2.worldCupTileId,
    );
    expect(soldAll.sold).toBe(true);
    expect(soldAll.soldLand).toBe(true);
    expect(soldAll.refund).toBe(1400);
    expect(soldAll.properties[29]).toEqual({
      ownerId: null,
      houses: 0,
      rentBoost: 1,
    });
    expect(soldAll.worldCupTileId).toBeNull();
    expect(soldAll.players.find((p) => p.id === 'p1')?.cash).toBe(7600);
    // Anyone can now buy tile 29 again as fresh empty land!
    expect(canInitialPurchase(hanoi, 0, 1000, 0)).toBe(true);

    // 3. Bot Debt Liquidation: prioritizes downgrading houses on least-valuable tile BEFORE selling land!
    const debtProps = createInitialProperties(tiles);
    debtProps[1] = { ownerId: 'p2', houses: 2, rentBoost: 1 }; // Bạc Liêu (cheaper, 2 houses: lvl2=310 -> 100%=310, lvl1=100 -> 100%=100)
    debtProps[29] = { ownerId: 'p2', houses: 2, rentBoost: 1 }; // Hà Nội (expensive)
    const debtPlayers = [makePlayer('p1', 5000), makePlayer('p2', -100)];
    expect(calculateMaxLiquidatableCash(debtPlayers[1], tiles, debtProps)).toBe(
      -100 + getSellPropertyRefund(bacLieu, 2) + getSellPropertyRefund(hanoi, 2),
    );

    const liq = liquidateToPayDebt(
      'p2',
      tiles,
      debtProps,
      debtPlayers,
      null,
      botChooseAssetToSell,
    );
    // Should downgrade 1 house on Bạc Liêu (+310K -> cash +210K) and KEEP owning both tiles!
    expect(liq.stillInDebt).toBe(false);
    expect(liq.soldTiles).toEqual([
      { tileId: 1, refund: 310, soldLevels: 1, soldLand: false },
    ]);
    expect(liq.properties[1].ownerId).toBe('p2');
    expect(liq.properties[1].houses).toBe(1);
    expect(liq.properties[29].ownerId).toBe('p2');
    expect(liq.properties[29].houses).toBe(2);
    expect(liq.players.find((p) => p.id === 'p2')?.cash).toBe(210);

    // 4. Heavy debt: sells all houses first, THEN sells land outright, and stillInDebt === true if unrecoverable
    const doomPlayers = [makePlayer('p1', 5000), makePlayer('p2', -5000)];
    const doomLiq = liquidateToPayDebt(
      'p2',
      tiles,
      debtProps,
      doomPlayers,
      null,
      botChooseAssetToSell,
    );
    expect(doomLiq.stillInDebt).toBe(true);
    // First 4 sales are house downgrades (soldLand: false), last 2 sales are full land sales (soldLand: true)
    expect(doomLiq.soldTiles.slice(0, 4).every((s) => !s.soldLand)).toBe(true);
    expect(doomLiq.soldTiles.slice(4).every((s) => s.soldLand)).toBe(true);
    expect(doomLiq.properties[1].ownerId).toBeNull();
    expect(doomLiq.properties[29].ownerId).toBeNull();
  });
});
