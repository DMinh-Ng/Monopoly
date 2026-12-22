export type BoardSide = 'bottom' | 'left' | 'top' | 'right' | 'corner';

// 9x9 Diamond Grid (32 tiles: 7 wide side tiles + 2 big corners per edge)
export const TILE_WIDTH = 1.18;
export const TILE_DEPTH = 1.56;
export const CORNER_SIZE = 1.66;
export const BOARD_SPAN = 7 * TILE_WIDTH + 2 * CORNER_SIZE; // 11.58
export const BOARD_BASE_SIZE = BOARD_SPAN + 0.78; // 12.36 — richer carved wooden rim
export const BOARD_THICKNESS = 0.64; // chunky miniature tabletop depth
export const TILE_HEIGHT = 0.42; // thicker tactile toy blocks
export const TILE_TOP_Y = TILE_HEIGHT;

export interface TileTransform {
  id: number;
  x: number;
  z: number;
  width: number;
  depth: number;
  /** Y-axis rotation placing local -Z toward the center of the board */
  rotY: number;
  side: BoardSide;
}

const EDGE_COORD = (7 * TILE_WIDTH) / 2 + CORNER_SIZE / 2; // 4.96

export function getTileTransform(tileId: number): TileTransform {
  const normalizedId = ((Math.floor(tileId) % 32) + 32) % 32;
  if (normalizedId === 0) {
    return {
      id: 0,
      x: EDGE_COORD,
      z: EDGE_COORD,
      width: CORNER_SIZE,
      depth: CORNER_SIZE,
      rotY: 0,
      side: 'corner',
    };
  }
  if (normalizedId >= 1 && normalizedId <= 7) {
    return {
      id: normalizedId,
      x: (4 - normalizedId) * TILE_WIDTH,
      z: EDGE_COORD,
      width: TILE_WIDTH,
      depth: TILE_DEPTH,
      rotY: 0,
      side: 'bottom',
    };
  }
  if (normalizedId === 8) {
    return {
      id: 8,
      x: -EDGE_COORD,
      z: EDGE_COORD,
      width: CORNER_SIZE,
      depth: CORNER_SIZE,
      rotY: 0,
      side: 'corner',
    };
  }
  if (normalizedId >= 9 && normalizedId <= 15) {
    const k = normalizedId - 8;
    return {
      id: normalizedId,
      x: -EDGE_COORD,
      z: (4 - k) * TILE_WIDTH,
      width: TILE_WIDTH,
      depth: TILE_DEPTH,
      rotY: -Math.PI / 2,
      side: 'left',
    };
  }
  if (normalizedId === 16) {
    return {
      id: 16,
      x: -EDGE_COORD,
      z: -EDGE_COORD,
      width: CORNER_SIZE,
      depth: CORNER_SIZE,
      rotY: 0,
      side: 'corner',
    };
  }
  if (normalizedId >= 17 && normalizedId <= 23) {
    const k = normalizedId - 16;
    return {
      id: normalizedId,
      x: (k - 4) * TILE_WIDTH,
      z: -EDGE_COORD,
      width: TILE_WIDTH,
      depth: TILE_DEPTH,
      rotY: Math.PI,
      side: 'top',
    };
  }
  if (normalizedId === 24) {
    return {
      id: 24,
      x: EDGE_COORD,
      z: -EDGE_COORD,
      width: CORNER_SIZE,
      depth: CORNER_SIZE,
      rotY: 0,
      side: 'corner',
    };
  }
  const k = normalizedId - 24;
  return {
    id: normalizedId,
    x: EDGE_COORD,
    z: (k - 4) * TILE_WIDTH,
    width: TILE_WIDTH,
    depth: TILE_DEPTH,
    rotY: Math.PI / 2,
    side: 'right',
  };
}

/** Exact tile center coordinates [x, z] in local board space */
export function getTilePosition(tileId: number): [number, number] {
  const tf = getTileTransform(tileId);
  return [tf.x, tf.z];
}

export function localToWorldOffset(
  lx: number,
  lz: number,
  rotY: number,
): [number, number] {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  return [lx * cos + lz * sin, -lx * sin + lz * cos];
}

export function getTokenWorldPosition(
  tileId: number,
  slotIndex: number,
  slotCount: number,
): [number, number] {
  const tf = getTileTransform(tileId);

  if (tf.side === 'corner') {
    if (slotCount <= 1) return [tf.x, tf.z];
    const cornerGrid: [number, number][] = [
      [-0.32, -0.3],
      [0.32, -0.3],
      [-0.32, 0.32],
      [0.32, 0.32],
    ];
    const [ox, oz] = cornerGrid[slotIndex % 4];
    return [tf.x + ox, tf.z + oz];
  }

  // Place characters squarely inside the tile's camera-facing half (never overhanging the outer grass rim!)
  const zSign = tf.side === 'left' || tf.side === 'top' ? -1 : 1;
  let lx = 0;
  let lz = 0.18 * zSign;
  if (slotCount === 2) {
    const pair: [number, number][] = [
      [-0.27, 0.2 * zSign],
      [0.27, 0.2 * zSign],
    ];
    [lx, lz] = pair[slotIndex % 2];
  } else if (slotCount >= 3) {
    const quad: [number, number][] = [
      [-0.26, 0.04 * zSign],
      [0.26, 0.04 * zSign],
      [-0.26, 0.34 * zSign],
      [0.26, 0.34 * zSign],
    ];
    [lx, lz] = quad[slotIndex % 4];
  }

  const [wx, wz] = localToWorldOffset(lx, lz, tf.rotY);
  return [tf.x + wx, tf.z + wz];
}
