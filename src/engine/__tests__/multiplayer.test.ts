import { describe, expect, it } from 'vitest';
import {
  addBotToRoom,
  applyPlayerIntent,
  createRoomState,
  joinRoomState,
  markSeatConnection,
  runSingleBotStep,
  startRoomMatch,
  toggleSeatReady,
} from '../multiplayerEngine';
import { GO_BONUS, STARTING_CASH } from '../rules';

describe('Authoritative Multiplayer Engine & Synchronization (multiplayer-engine)', () => {
  it('manages room lifecycle: create, join, add Bot, ready check, and mixed Human + Bot match start', () => {
    const room = createRoomState({
      roomCode: 'TEST01',
      hostPlayerId: 'p-host',
      hostName: 'An',
      color: '#f59e0b',
      icon: 'crown',
      mapId: 'vn',
      botPersonality: 'balanced',
    });

    // Cannot start with only 1 seat
    expect(startRoomMatch(room, 'p-host').ok).toBe(false);

    // Second human joins
    const joined = joinRoomState(room, {
      playerId: 'p-guest',
      name: 'Bình',
      color: '#38bdf8',
      icon: 'rocket',
    });
    expect(joined.ok).toBe(true);
    expect(joined.room.seats).toHaveLength(2);

    // Non-host cannot add Bot or start match
    expect(addBotToRoom(joined.room, 'p-guest').ok).toBe(false);
    expect(startRoomMatch(joined.room, 'p-guest').ok).toBe(false);

    // Host cannot start until guest is ready
    expect(startRoomMatch(joined.room, 'p-host').code).toBe('PLAYERS_NOT_READY');

    // Host adds 1 AI Bot (mixed 2 Humans + 1 Bot match)
    const withBot = addBotToRoom(joined.room, 'p-host');
    expect(withBot.ok).toBe(true);
    expect(withBot.room.seats).toHaveLength(3);
    expect(withBot.room.seats[2].isBot).toBe(true);

    // Guest toggles ready -> Host starts match
    const readyRes = toggleSeatReady(withBot.room, 'p-guest');
    expect(readyRes.ok).toBe(true);
    const started = startRoomMatch(readyRes.room, 'p-host');
    expect(started.ok).toBe(true);
    expect(started.room.status).toBe('playing');
    expect(started.room.gameState?.players).toHaveLength(3);
    expect(started.room.gameState?.players[0].cash).toBe(STARTING_CASH);
  });

  it('rejects out-of-turn actions and validates authoritative purchases, lap lock, and turn progression', () => {
    let room = createRoomState({
      roomCode: 'SYNC99',
      hostPlayerId: 'p1',
      hostName: 'Host',
      color: '#f59e0b',
      icon: 'crown',
      mapId: 'vn',
      botPersonality: 'balanced',
    });
    room = joinRoomState(room, {
      playerId: 'p2',
      name: 'Guest',
      color: '#38bdf8',
      icon: 'car',
    }).room;
    room = toggleSeatReady(room, 'p2').room;
    room = startRoomMatch(room, 'p1').room;

    // Out-of-turn roll from p2 must be rejected cleanly
    const illegalRoll = applyPlayerIntent(room, 'p2', { type: 'roll_dice' });
    expect(illegalRoll.ok).toBe(false);
    expect(illegalRoll.code).toBe('NOT_YOUR_TURN');

    // p1 rolls 1 + 2 = 3 (Hội An, 280K)
    const rolled = applyPlayerIntent(room, 'p1', { type: 'roll_dice' }, [1, 2]);
    expect(rolled.ok).toBe(true);
    expect(rolled.room.gameState?.players[0].position).toBe(3);
    expect(rolled.room.gameState?.turnPhase).toBe('await_buy');

    // Lap 1 lock: trying to buy 3 houses on passStartCount === 0 is rejected by server!
    const illegalHouses = applyPlayerIntent(rolled.room, 'p1', {
      type: 'buy_property',
      housesToBuild: 3,
    });
    expect(illegalHouses.ok).toBe(false);
    expect(illegalHouses.code).toBe('INVALID_PURCHASE');

    // Valid purchase with 2 houses succeeds and moves to turn_end
    const bought = applyPlayerIntent(rolled.room, 'p1', {
      type: 'buy_property',
      housesToBuild: 2,
    });
    expect(bought.ok).toBe(true);
    expect(bought.room.gameState?.properties[3].ownerId).toBe('p1');
    expect(bought.room.gameState?.properties[3].houses).toBe(2);
    expect(bought.room.gameState?.turnPhase).toBe('turn_end');

    // p1 ends turn -> p2 becomes active player
    const ended = applyPlayerIntent(bought.room, 'p1', { type: 'end_turn' });
    expect(ended.ok).toBe(true);
    expect(ended.room.gameState?.currentPlayerIndex).toBe(1);
    expect(ended.room.gameState?.turnPhase).toBe('await_roll');
  });

  it('preserves seat & state across disconnect/reconnect and runs Bot steps cleanly in mixed matches', () => {
    let room = createRoomState({
      roomCode: 'RECON1',
      hostPlayerId: 'p1',
      hostName: 'Host',
      color: '#f59e0b',
      icon: 'crown',
      mapId: 'vn',
      botPersonality: 'aggressive',
    });
    room = addBotToRoom(room, 'p1').room;
    room = startRoomMatch(room, 'p1').room;

    // p1 rolls 4 + 5 = 9 (Đà Lạt), skips buy, ends turn -> Bot's turn!
    room = applyPlayerIntent(room, 'p1', { type: 'roll_dice' }, [4, 5]).room;
    room = applyPlayerIntent(room, 'p1', { type: 'skip_buy' }).room;
    room = applyPlayerIntent(room, 'p1', { type: 'end_turn' }).room;
    expect(room.gameState?.currentPlayerIndex).toBe(1);

    // Simulate p1 disconnecting mid-match while Bot takes its turn
    room = markSeatConnection(room, 'p1', false);
    expect(room.seats[0].connected).toBe(false);

    // Server steps Bot through roll -> buy/action -> end turn
    let safety = 0;
    while (room.gameState?.currentPlayerIndex === 1 && safety < 10) {
      safety += 1;
      const step = runSingleBotStep(room, [1, 2]);
      expect(step).not.toBeNull();
      expect(step!.ok).toBe(true);
      room = step!.room;
    }

    // Turn returned cleanly to p1, and Bot bought tile 3 (Hội An)!
    expect(room.gameState?.currentPlayerIndex).toBe(0);
    expect(room.gameState?.properties[3].ownerId).toBe(room.seats[1].playerId);

    // p1 reconnects -> seat connected restored with exact up-to-date snapshot
    room = markSeatConnection(room, 'p1', true);
    expect(room.seats[0].connected).toBe(true);

    // Direct sell property + GO pass check: move p1 to tile 30 then roll 3 -> lands on 1 (passed GO!)
    const preGo = {
      ...room,
      gameState: {
        ...room.gameState!,
        players: room.gameState!.players.map((p, i) =>
          i === 0 ? { ...p, position: 30, cash: 5000 } : p,
        ),
      },
    };
    const afterGo = applyPlayerIntent(preGo, 'p1', { type: 'roll_dice' }, [1, 2]);
    expect(afterGo.ok).toBe(true);
    expect(afterGo.room.gameState?.players[0].passStartCount).toBe(1);
    expect(afterGo.room.gameState?.players[0].cash).toBe(5000 + GO_BONUS);
  });
});
