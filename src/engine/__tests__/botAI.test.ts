import { describe, expect, it } from 'vitest';
import { MAP_VN_TILES } from '../../data/maps';
import { BotPersonality, Player } from '../../types/game';
import {
  botChooseHighlightTile,
  botChoosePropertyToSell,
  botDecideBuyout,
  botDecideInitialPurchase,
  botDecideJailAction,
  botDecideUpgrade,
  botEvaluateTrade,
} from '../botAI';
import {
  createInitialProperties,
  LANDMARK_LEVEL,
  STARTING_CASH,
} from '../rules';

function makeBot(
  id: string,
  personality: BotPersonality = 'balanced',
  cash = STARTING_CASH,
  passStartCount = 0,
): Player {
  return {
    id,
    name: id,
    isBot: true,
    personality,
    color: '#38bdf8',
    icon: 'rocket',
    cash,
    position: 0,
    passStartCount,
    inJail: false,
    jailTurns: 0,
    jailFreeCards: 0,
    pendingTravel: false,
    bankrupt: false,
  };
}

describe('Bot AI Fairness & Rule Compliance (game-ai)', () => {
  it('strictly obeys Lap 1 house cap (max 2) when passStartCount === 0 and unlocks 3 houses & Kỳ Quan at >= 1', () => {
    const tiles = MAP_VN_TILES;
    const props = createInitialProperties(tiles);
    const hanoi = tiles[29]; // 1000K

    // Aggressive Bot on Lap 1 (passStartCount === 0) with huge cash -> NEVER exceeds 2 houses
    const lap1Bot = makeBot('b1', 'aggressive', 20000, 0);
    const buyLap1 = botDecideInitialPurchase(lap1Bot, hanoi, tiles, props, [
      lap1Bot,
    ]);
    expect(buyLap1.buy).toBe(true);
    expect(buyLap1.houses).toBeLessThanOrEqual(2);

    // Upgrade on Lap 1 from 2 houses -> must return null (Level 3 & Kỳ Quan locked!)
    expect(botDecideUpgrade(lap1Bot, hanoi, 2, false)).toBeNull();

    // Same Bot on Lap 2 (passStartCount === 1) -> unlocks 3 houses on buy and Kỳ Quan on post-buyout!
    const lap2Bot = makeBot('b1', 'aggressive', 20000, 1);
    const buyLap2 = botDecideInitialPurchase(lap2Bot, hanoi, tiles, props, [
      lap2Bot,
    ]);
    expect(buyLap2.buy).toBe(true);
    expect(buyLap2.houses).toBe(3);

    const postBuyoutUp = botDecideUpgrade(lap2Bot, hanoi, 3, true);
    expect(postBuyoutUp?.targetHouses).toBe(LANDMARK_LEVEL);
  });

  it('never attempts illegal buyouts on Kỳ Quan or Beach tiles and respects affordability', () => {
    const tiles = MAP_VN_TILES;
    const props = createInitialProperties(tiles);
    const richBot = makeBot('b1', 'aggressive', 30000, 2);
    const poorBot = makeBot('b2', 'aggressive', 300, 2);

    // Kỳ Quan locked
    props[29] = { ownerId: 'human', houses: LANDMARK_LEVEL, rentBoost: 1 };
    expect(
      botDecideBuyout(richBot, tiles[29], tiles, props, [richBot]).buyout,
    ).toBe(false);

    // Beach locked
    props[4] = { ownerId: 'human', houses: 0, rentBoost: 1 };
    expect(
      botDecideBuyout(richBot, tiles[4], tiles, props, [richBot]).buyout,
    ).toBe(false);

    // Normal 2-house city: rich bot buys out, poor bot cannot
    props[29] = { ownerId: 'human', houses: 2, rentBoost: 1 };
    expect(
      botDecideBuyout(richBot, tiles[29], tiles, props, [richBot]).buyout,
    ).toBe(true);
    expect(
      botDecideBuyout(poorBot, tiles[29], tiles, props, [poorBot]).buyout,
    ).toBe(false);
  });

  it('prioritizes highest-rent tile for Triển Lãm/Đội Giá and sells cheapest non-monopoly tile first in debt', () => {
    const tiles = MAP_VN_TILES;
    const props = createInitialProperties(tiles);
    const bot = makeBot('b1', 'balanced', 5000, 2);

    // Bot owns monopoly green [1, 3], beach [4], and single high-tier [29] (with 2 houses)
    props[1] = { ownerId: 'b1', houses: 0, rentBoost: 1 };
    props[3] = { ownerId: 'b1', houses: 0, rentBoost: 1 };
    props[4] = { ownerId: 'b1', houses: 0, rentBoost: 1 };
    props[29] = { ownerId: 'b1', houses: 2, rentBoost: 1 };
    props[5] = { ownerId: 'b1', houses: 0, rentBoost: 1 }; // cheap non-monopoly single

    // Highest rent is Hà Nội (29, 3000K)
    expect(botChooseHighlightTile(bot, tiles, props, null)).toBe(29);

    // Cheapest non-monopoly, non-beach tile to sell first is Bình Dương (5)
    expect(botChoosePropertyToSell(bot, tiles, props)).toBe(5);
  });

  it('evaluates trades fairly and chooses sensible jail actions', () => {
    const tiles = MAP_VN_TILES;
    const props = createInitialProperties(tiles);
    const bot = makeBot('b1', 'balanced', 5000, 1);

    props[1] = { ownerId: 'human', houses: 0, rentBoost: 1 };
    props[3] = { ownerId: 'b1', houses: 0, rentBoost: 1 }; // Bot needs 1 to complete green monopoly!

    // Fair trade giving Bot tile 1 for 400K -> Bot accepts because it completes monopoly!
    const goodTrade = botEvaluateTrade(
      bot,
      {
        fromPlayerId: 'human',
        toPlayerId: 'b1',
        offerTileIds: [1],
        requestTileIds: [],
        offerCash: 0,
        requestCash: 400,
        offerJailCards: 0,
        requestJailCards: 0,
      },
      tiles,
      props,
    );
    expect(goodTrade.accepted).toBe(true);

    // Unfair trade demanding 6000K (> bot cash) -> rejected
    const badTrade = botEvaluateTrade(
      bot,
      {
        fromPlayerId: 'human',
        toPlayerId: 'b1',
        offerTileIds: [1],
        requestTileIds: [],
        offerCash: 0,
        requestCash: 6000,
        offerJailCards: 0,
        requestJailCards: 0,
      },
      tiles,
      props,
    );
    expect(badTrade.accepted).toBe(false);

    // Jail with card -> uses card first
    bot.jailFreeCards = 1;
    expect(botDecideJailAction(bot, tiles, props)).toBe('card');
  });
});
