import { describe, expect, it } from 'vitest';
import {
  advanceMotionToNow,
  CharacterMotionState,
  enqueueMovementSteps,
  FLIGHT_DURATION_MS,
  getChibiFacingYaw,
  STEP_DURATION_MS,
} from '../characterTimeline';

const mockTileCenter = (tileId: number): [number, number] => [tileId * 1.0, 0];

function createMotionAt(tileId: number): CharacterMotionState {
  const [x, z] = mockTileCenter(tileId);
  const yaw = getChibiFacingYaw(tileId);
  return {
    curX: x,
    curZ: z,
    endX: x,
    endZ: z,
    curYaw: yaw,
    targetYaw: yaw,
    activeStep: null,
    queue: [],
  };
}

describe('characterTimeline wall-clock background-tab sync', () => {
  it('waits during dice gate, then steps smoothly in sync across screens', () => {
    const motion = createMotionAt(0);
    enqueueMovementSteps({
      motion,
      fromTile: 0,
      toTile: 4,
      boardLength: 32,
      targetX: 4,
      targetZ: 0,
      slotCount: 1,
      isFlight: false,
      speedMult: 1,
      nowMs: 1000,
      eventTimeMs: 1000,
      gateTimeMs: 1780, // 780ms dice roll
      getTileCenter: mockTileCenter,
    });

    // Still inside dice throw gate -> stays at tile 0
    const beforeGate = advanceMotionToNow(motion, 1500, [4, 0]);
    expect(beforeGate.isMoving).toBe(false);
    expect(motion.curX).toBe(0);

    // Mid-way through step 2 (tile 1 -> tile 2) at 1780 + 105 + 52.5 = 1937.5ms
    const midStep2 = advanceMotionToNow(motion, 1780 + STEP_DURATION_MS * 1.5, [4, 0]);
    expect(midStep2.isMoving).toBe(true);
    expect(motion.activeStep?.tileId).toBe(2);
    expect(midStep2.progress).toBeCloseTo(0.5, 2);
    expect(motion.curX).toBeCloseTo(1.5, 2);

    // After all 4 steps complete (1780 + 4 * 105 = 2200ms)
    const done = advanceMotionToNow(motion, 2250, [4, 0]);
    expect(done.isMoving).toBe(false);
    expect(motion.queue).toHaveLength(0);
    expect(motion.curX).toBe(4);
  });

  it('skips expired steps and joins mid-walk in real time when returning to a hidden tab', () => {
    // Screen A (active) and Screen B (hidden until t = 1780 + 5.5 * 105)
    const screenA = createMotionAt(0);
    const screenB = createMotionAt(0);

    for (const m of [screenA, screenB]) {
      enqueueMovementSteps({
        motion: m,
        fromTile: 0,
        toTile: 8,
        boardLength: 32,
        targetX: 8,
        targetZ: 0,
        slotCount: 1,
        isFlight: false,
        speedMult: 1,
        nowMs: 1000,
        eventTimeMs: 1000,
        gateTimeMs: 1780,
        getTileCenter: mockTileCenter,
      });
    }

    // Screen A ticks every 16ms while visible
    const returnTime = 1780 + STEP_DURATION_MS * 5.5;
    for (let t = 1000; t <= returnTime; t += 16) {
      advanceMotionToNow(screenA, t, [8, 0]);
    }
    advanceMotionToNow(screenA, returnTime, [8, 0]);

    // Screen B had ZERO frames while hidden, then wakes up at returnTime!
    const resB = advanceMotionToNow(screenB, returnTime, [8, 0]);

    expect(resB.isMoving).toBe(true);
    expect(screenB.activeStep?.tileId).toBe(screenA.activeStep?.tileId);
    expect(screenB.curX).toBeCloseTo(screenA.curX, 4);
    // Skipped old tiles from >180ms ago do not trigger stale tile bounces
    expect(resB.recentlyLandedTiles).not.toContain(1);
    expect(resB.recentlyLandedTiles).not.toContain(2);
  });

  it('flushes multi-turn backlog immediately when tab was hidden for many seconds (zero replay)', () => {
    const motion = createMotionAt(0);

    // Turn 1 at t = 0: moves 0 -> 6 (finishes at 780 + 630 = 1410ms)
    enqueueMovementSteps({
      motion,
      fromTile: 0,
      toTile: 6,
      boardLength: 32,
      targetX: 6,
      targetZ: 0,
      slotCount: 1,
      isFlight: false,
      speedMult: 1,
      nowMs: 0,
      eventTimeMs: 0,
      gateTimeMs: 780,
      getTileCenter: mockTileCenter,
    });

    // Turn 2 at t = 5000 (tab STILL hidden, zero useFrame calls!): moves 6 -> 13 (finishes at 5780 + 735 = 6515ms)
    enqueueMovementSteps({
      motion,
      fromTile: 6,
      toTile: 13,
      boardLength: 32,
      targetX: 13,
      targetZ: 0,
      slotCount: 1,
      isFlight: false,
      speedMult: 1,
      nowMs: 5000,
      eventTimeMs: 5000,
      gateTimeMs: 5780,
      getTileCenter: mockTileCenter,
    });

    // Verify Turn 1 steps were already flushed and Turn 2 starts cleanly from tile 6 (not tile 0!)
    expect(motion.queue[0].startX).toBe(6);
    expect(motion.queue[0].tileId).toBe(7);

    // User returns to tab at t = 15000 (8.5s after Turn 2 ended)
    const res = advanceMotionToNow(motion, 15000, [13, 0]);
    expect(res.isMoving).toBe(false);
    expect(motion.queue).toHaveLength(0);
    expect(motion.activeStep).toBeNull();
    expect(motion.curX).toBe(13);
    expect(res.recentlyLandedTiles).toHaveLength(0);
  });

  it('handles frozen tab catching up via older eventTimeMs (eventAgeMs > 0)', () => {
    const motion = createMotionAt(2);
    // Tab froze for 5 seconds; update actually occurred at t = 5000, now is 10000
    enqueueMovementSteps({
      motion,
      fromTile: 2,
      toTile: 9,
      boardLength: 32,
      targetX: 9,
      targetZ: 0,
      slotCount: 1,
      isFlight: false,
      speedMult: 1,
      nowMs: 10000,
      eventTimeMs: 5000,
      gateTimeMs: 5780,
      getTileCenter: mockTileCenter,
    });

    const res = advanceMotionToNow(motion, 10000, [9, 0]);
    expect(res.isMoving).toBe(false);
    expect(motion.curX).toBe(9);
    expect(motion.queue).toHaveLength(0);
  });

  it('handles Du Lich flight smoothly and snaps when elapsed while hidden', () => {
    const motion = createMotionAt(24);
    enqueueMovementSteps({
      motion,
      fromTile: 24,
      toTile: 5,
      boardLength: 32,
      targetX: 5,
      targetZ: 0,
      slotCount: 1,
      isFlight: true,
      speedMult: 1,
      nowMs: 2000,
      eventTimeMs: 2000,
      gateTimeMs: 0,
      getTileCenter: mockTileCenter,
    });

    const mid = advanceMotionToNow(motion, 2000 + FLIGHT_DURATION_MS / 2, [5, 0]);
    expect(mid.isMoving).toBe(true);
    expect(mid.progress).toBeCloseTo(0.5, 2);

    const after = advanceMotionToNow(motion, 2000 + FLIGHT_DURATION_MS + 100, [5, 0]);
    expect(after.isMoving).toBe(false);
    expect(motion.curX).toBe(5);
  });
});
