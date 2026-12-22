/**
 * Pure wall-clock step timeline for 3D character movement.
 *
 * Each step has an absolute `[startMs, endMs]` window on `performance.now()`.
 * Because progress is computed from wall-clock time instead of clamped frame deltas:
 * - While the tab is visible, hops animate smoothly at 60+ fps.
 * - While the tab is hidden (`requestAnimationFrame` paused), time keeps advancing.
 * - When returning to the tab mid-walk, expired steps are skipped immediately and the
 *   character resumes at the exact in-flight tile & hop progress synced with other screens.
 * - When returning to the tab after 1 or many turns have finished, all expired steps are
 *   flushed instantly and the character stands cleanly on its current destination tile.
 */

export interface TimedQueuedStep {
  tileId: number;
  startX: number;
  startZ: number;
  x: number;
  z: number;
  startMs: number;
  endMs: number;
  hopHeight: number;
  targetYaw: number;
  isFlight: boolean;
  isSlotAdjust?: boolean;
}

export interface CharacterMotionState {
  curX: number;
  curZ: number;
  endX: number;
  endZ: number;
  curYaw: number;
  targetYaw: number;
  activeStep: TimedQueuedStep | null;
  queue: TimedQueuedStep[];
}

export interface AdvanceResult {
  /** Active hop progress in [0, 1), or 1 if idle / waiting for future step */
  progress: number;
  /** Steps that completed very recently (within bounceWindowMs) for tile-dip feedback */
  recentlyLandedTiles: number[];
  /** True if currently mid-step (startMs <= now < endMs) */
  isMoving: boolean;
}

export const STEP_DURATION_MS = 105;
export const FLIGHT_DURATION_MS = 340;
export const SLOT_ADJUST_DURATION_MS = 100;

export function getChibiFacingYaw(tileId: number): number {
  if (tileId >= 0 && tileId <= 7) return -Math.PI / 2;
  if (tileId >= 8 && tileId <= 15) return Math.PI;
  if (tileId >= 16 && tileId <= 23) return Math.PI / 2;
  return 0;
}

export function getStepTargetYaw(
  startX: number,
  startZ: number,
  endX: number,
  endZ: number,
  tileId: number,
  isSlotAdjust?: boolean,
): number {
  if (isSlotAdjust) return getChibiFacingYaw(tileId);
  const dx = endX - startX;
  const dz = endZ - startZ;
  if (Math.hypot(dx, dz) > 0.02) {
    return Math.atan2(dx, dz);
  }
  return getChibiFacingYaw(tileId);
}

/**
 * Advance a character's wall-clock motion state to `nowMs`.
 * Mutates `motion` in place for zero-allocation useFrame performance.
 */
export function advanceMotionToNow(
  motion: CharacterMotionState,
  nowMs: number,
  idleTargetPos?: [number, number],
  bounceWindowMs = 180,
): AdvanceResult {
  const recentlyLandedTiles: number[] = [];

  // 1. Complete active step if its wall-clock endMs has passed
  if (motion.activeStep && nowMs >= motion.activeStep.endMs) {
    const finished = motion.activeStep;
    const isFinalFlight =
      finished.isFlight && motion.queue.length === 0 && Boolean(idleTargetPos);
    const snapX = isFinalFlight && idleTargetPos ? idleTargetPos[0] : finished.x;
    const snapZ = isFinalFlight && idleTargetPos ? idleTargetPos[1] : finished.z;
    motion.curX = snapX;
    motion.curZ = snapZ;
    motion.endX = snapX;
    motion.endZ = snapZ;
    motion.targetYaw = finished.targetYaw;
    if (nowMs - finished.endMs > bounceWindowMs) {
      motion.curYaw = finished.targetYaw;
    }
    if (!finished.isSlotAdjust && nowMs - finished.endMs <= bounceWindowMs) {
      recentlyLandedTiles.push(finished.tileId);
    }
    motion.activeStep = null;
  }

  // 2. Consume queued steps whose startMs has arrived; skip past already-completed ones
  while (!motion.activeStep && motion.queue.length > 0) {
    const next = motion.queue[0];
    if (nowMs < next.startMs) {
      // Waiting for future gate (e.g. dice throw landing)
      break;
    }
    motion.queue.shift();

    if (nowMs >= next.endMs) {
      // Step both started and finished while away — snap straight past it!
      const isFinalFlight =
        next.isFlight && motion.queue.length === 0 && Boolean(idleTargetPos);
      const snapX = isFinalFlight && idleTargetPos ? idleTargetPos[0] : next.x;
      const snapZ = isFinalFlight && idleTargetPos ? idleTargetPos[1] : next.z;
      motion.curX = snapX;
      motion.curZ = snapZ;
      motion.endX = snapX;
      motion.endZ = snapZ;
      motion.curYaw = next.targetYaw;
      motion.targetYaw = next.targetYaw;
      if (!next.isSlotAdjust && nowMs - next.endMs <= bounceWindowMs) {
        recentlyLandedTiles.push(next.tileId);
      }
      continue;
    }

    // Now is inside [next.startMs, next.endMs) -> start animating from exact elapsed progress
    motion.activeStep = next;
    motion.endX = next.x;
    motion.endZ = next.z;
    motion.targetYaw = next.targetYaw;
    break;
  }

  // 3. Evaluate active step or idle hold
  if (motion.activeStep) {
    const step = motion.activeStep;
    const duration = Math.max(1, step.endMs - step.startMs);
    const progress = Math.min(1, Math.max(0, (nowMs - step.startMs) / duration));
    const smooth = progress * progress * (3 - 2 * progress);
    motion.curX = step.startX + (step.x - step.startX) * smooth;
    motion.curZ = step.startZ + (step.z - step.startZ) * smooth;
    return {
      progress,
      recentlyLandedTiles,
      isMoving: true,
    };
  }

  if (motion.queue.length === 0 && idleTargetPos) {
    motion.curX = idleTargetPos[0];
    motion.curZ = idleTargetPos[1];
    motion.endX = idleTargetPos[0];
    motion.endZ = idleTargetPos[1];
  } else {
    motion.curX = motion.endX;
    motion.curZ = motion.endZ;
  }

  return {
    progress: 1,
    recentlyLandedTiles,
    isMoving: false,
  };
}

/**
 * Enqueue tile-by-tile steps or a Du Lịch flight onto the wall-clock timeline.
 * Automatically flushes any expired steps first so background-tab backlogs never accumulate.
 */
export function enqueueMovementSteps(params: {
  motion: CharacterMotionState;
  fromTile: number;
  toTile: number;
  boardLength: number;
  targetX: number;
  targetZ: number;
  slotCount: number;
  isFlight: boolean;
  speedMult: number;
  nowMs: number;
  eventTimeMs: number;
  gateTimeMs: number;
  getTileCenter: (tileId: number) => [number, number];
}): void {
  const {
    motion,
    fromTile,
    toTile,
    boardLength,
    targetX,
    targetZ,
    slotCount,
    isFlight,
    speedMult,
    nowMs,
    eventTimeMs,
    gateTimeMs,
    getTileCenter,
  } = params;

  // Flush already-completed steps before appending anything new (preserve last landed coords!)
  advanceMotionToNow(motion, nowMs, undefined, 0);

  if (isFlight) {
    motion.queue = [];
    motion.activeStep = null;
    const [destX, destZ] =
      slotCount <= 1 ? getTileCenter(toTile) : [targetX, targetZ];
    const startX = motion.curX;
    const startZ = motion.curZ;
    const startMs = eventTimeMs;
    const durationMs = Math.max(50, FLIGHT_DURATION_MS / speedMult);
    motion.queue.push({
      tileId: toTile,
      startX,
      startZ,
      x: destX,
      z: destZ,
      startMs,
      endMs: startMs + durationMs,
      hopHeight: 2.15,
      targetYaw: getStepTargetYaw(startX, startZ, destX, destZ, toTile, false),
      isFlight: true,
    });
    return;
  }

  // Drop micro slot adjustments before queueing real tile hops
  motion.queue = motion.queue.filter((s) => !s.isSlotAdjust);

  const lastPending =
    motion.queue.length > 0
      ? motion.queue[motion.queue.length - 1]
      : motion.activeStep;

  let cursorX = lastPending ? lastPending.x : motion.curX;
  let cursorZ = lastPending ? lastPending.z : motion.curZ;
  let cursorMs = Math.max(
    lastPending ? lastPending.endMs : eventTimeMs,
    eventTimeMs,
    gateTimeMs,
  );

  const fwd = (toTile - fromTile + boardLength) % boardLength;
  const bwd = (fromTile - toTile + boardLength) % boardLength;
  const moveBackward = bwd > 0 && bwd <= 4 && fwd > 12;
  const totalSteps = moveBackward ? bwd : fwd;
  const dir = moveBackward ? -1 : 1;
  const stepDurationMs = Math.max(40, STEP_DURATION_MS / speedMult);

  for (let step = 1; step <= totalSteps; step++) {
    const stepTile = (fromTile + dir * step + boardLength) % boardLength;
    const isFinal = step === totalSteps;
    const [sx, sz] = isFinal ? [targetX, targetZ] : getTileCenter(stepTile);
    const startMs = cursorMs;
    const endMs = startMs + stepDurationMs;
    motion.queue.push({
      tileId: stepTile,
      startX: cursorX,
      startZ: cursorZ,
      x: sx,
      z: sz,
      startMs,
      endMs,
      hopHeight: 0.44,
      targetYaw: getStepTargetYaw(cursorX, cursorZ, sx, sz, stepTile, false),
      isFlight: false,
    });
    cursorX = sx;
    cursorZ = sz;
    cursorMs = endMs;
  }
}
