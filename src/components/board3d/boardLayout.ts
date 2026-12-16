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
  if (tileId === 0) {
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
  if (tileId >= 1 && tileId <= 7) {
    return {
      id: tileId,
      x: (4 - tileId) * TILE_WIDTH,
      z: EDGE_COORD,
      width: TILE_WIDTH,
      depth: TILE_DEPTH,
      rotY: 0,
      side: 'bottom',
    };
  }
  if (tileId === 8) {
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
  if (tileId >= 9 && tileId <= 15) {
    const k = tileId - 8;
    return {
      id: tileId,
      x: -EDGE_COORD,
      z: (4 - k) * TILE_WIDTH,
      width: TILE_WIDTH,
      depth: TILE_DEPTH,
      rotY: -Math.PI / 2,
      side: 'left',
    };
  }
  if (tileId === 16) {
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
  if (tileId >= 17 && tileId <= 23) {
    const k = tileId - 16;
    return {
      id: tileId,
      x: (k - 4) * TILE_WIDTH,
      z: -EDGE_COORD,
      width: TILE_WIDTH,
      depth: TILE_DEPTH,
      rotY: Math.PI,
      side: 'top',
    };
  }
  if (tileId === 24) {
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
  const k = tileId - 24;
  return {
    id: tileId,
    x: EDGE_COORD,
    z: (k - 4) * TILE_WIDTH,
    width: TILE_WIDTH,
    depth: TILE_DEPTH,
    rotY: Math.PI / 2,
    side: 'right',
  };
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
    if (slotCount <= 1) return [tf.x + 0.12, tf.z + 0.12];
    const cornerGrid: [number, number][] = [
      [-0.36, -0.34],
      [0.38, -0.34],
      [-0.36, 0.38],
      [0.38, 0.38],
    ];
    const [ox, oz] = cornerGrid[slotIndex % 4];
    return [tf.x + ox, tf.z + oz];
  }

  // Place characters neatly toward outer front edge so center city name & buildings stay readable
  let lx = 0;
  let lz = 0.36;
  if (slotCount === 2) {
    const pair: [number, number][] = [
      [-0.29, 0.36],
      [0.29, 0.36],
    ];
    [lx, lz] = pair[slotIndex % 2];
  } else if (slotCount >= 3) {
    const quad: [number, number][] = [
      [-0.28, 0.14],
      [0.28, 0.14],
      [-0.28, 0.48],
      [0.28, 0.48],
    ];
    [lx, lz] = quad[slotIndex % 4];
  }

  const [wx, wz] = localToWorldOffset(lx, lz, tf.rotY);
  return [tf.x + wx, tf.z + wz];
}

// Responsive Isometric Camera math for the 32-tile diamond board (BOARD_BASE_SIZE = 12.36)
export const CAMERA_FOV = 37;
export const ISO_Y_OVER_Z = 1.1; // Fixed isometric elevation (~47.7°), constant y / z ratio
const ISO_NORM = Math.hypot(ISO_Y_OVER_Z, 1);
export const ISO_DIR_Y = ISO_Y_OVER_Z / ISO_NORM;
export const ISO_DIR_Z = 1 / ISO_NORM;
export const CAMERA_MIN_DISTANCE = 26.2;
export const CAMERA_MAX_DISTANCE = 64.0;

export function computeResponsiveCameraDistance(
  width: number,
  height: number,
  fovDeg: number = CAMERA_FOV,
): number {
  const aspect = Math.max(width, 1) / Math.max(height, 1);
  const tanHalfV = Math.tan(((fovDeg / 2) * Math.PI) / 180);
  const tanHalfH = tanHalfV * aspect;
  const halfDiag = (BOARD_BASE_SIZE / 2) * Math.SQRT2;

  const distForHeight =
    (halfDiag * ISO_DIR_Y) / (0.86 * tanHalfV) + halfDiag * ISO_DIR_Z;
  const distForWidth = halfDiag / (0.91 * tanHalfH);

  return Math.min(
    CAMERA_MAX_DISTANCE,
    Math.max(CAMERA_MIN_DISTANCE, Math.max(distForHeight, distForWidth)),
  );
}
