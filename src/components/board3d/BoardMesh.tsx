import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';
import { COLOR_GROUP_META } from '../../data/maps';
import {
  calculateNetWorth,
  formatMoney,
  getTileRentMultiplier,
} from '../../engine/rules';
import {
  MapId,
  Player,
  PropertyState,
  TileDefinition,
} from '../../types/game';
import {
  BOARD_BASE_SIZE,
  BOARD_THICKNESS,
  getTileTransform,
  TILE_HEIGHT,
  TILE_TOP_Y,
} from './boardLayout';
import { Building3D } from './Building3D';

interface BoardMeshProps {
  mapId: MapId;
  tiles: TileDefinition[];
  properties: Record<number, PropertyState>;
  players: Player[];
  turnNumber?: number;
  showTurnPlaque?: boolean;
  isGameOver?: boolean;
  activeTileId: number | null;
  worldCupTileId: number | null;
  travelMode: boolean;
  worldCupMode: boolean;
  worldCupOwnerId: string | null;
  tileBounceRef?: React.MutableRefObject<Float32Array>;
  onSelectTile?: (tileId: number) => void;
}

/**
 * Layer 1 (Seabed): Rich, deep tropical sapphire-blue center (#136EC2 -> #1F89DB)
 * contrasted against a luminous shallow crystal-turquoise shoreline rim (#68E2F4 -> #C6F9FF)
 * hugging all 4 inner wood walls — exact 360mobi Ha Long Bay water clarity!
 */
function createHaLongSeabedTexture(mapId: MapId): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // 1. Rich deep ocean-blue center transitioning cleanly outward
    const grad = ctx.createRadialGradient(
      size * 0.5,
      size * 0.48,
      size * 0.06,
      size * 0.5,
      size * 0.5,
      size * 0.66,
    );
    if (mapId === 'vn') {
      grad.addColorStop(0, '#1676C8');
      grad.addColorStop(0.5, '#1D84D4');
      grad.addColorStop(0.76, '#38A8E4');
      grad.addColorStop(0.92, '#6CE0F2');
      grad.addColorStop(1, '#AEF5FC');
    } else {
      grad.addColorStop(0, '#197CCE');
      grad.addColorStop(0.52, '#228BDA');
      grad.addColorStop(0.78, '#42B0E8');
      grad.addColorStop(0.93, '#74E4F5');
      grad.addColorStop(1, '#B8F7FD');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // 2. Crisp narrow luminous shallow-water turquoise rim hugging all 4 inner walls
    const drawShallowEdge = (
      x0: number,
      y0: number,
      x1: number,
      y1: number,
      rx: number,
      ry: number,
      rw: number,
      rh: number,
    ) => {
      const eg = ctx.createLinearGradient(x0, y0, x1, y1);
      eg.addColorStop(0, 'rgba(196, 250, 255, 0.9)');
      eg.addColorStop(0.32, 'rgba(94, 218, 244, 0.58)');
      eg.addColorStop(0.7, 'rgba(42, 165, 228, 0.16)');
      eg.addColorStop(1, 'rgba(22, 118, 200, 0)');
      ctx.fillStyle = eg;
      ctx.fillRect(rx, ry, rw, rh);
    };
    drawShallowEdge(0, 0, 0, 118, 0, 0, size, 118);
    drawShallowEdge(0, size, 0, size - 118, 0, size - 118, size, 118);
    drawShallowEdge(0, 0, 118, 0, 0, 0, 118, size);
    drawShallowEdge(size, 0, size - 118, 0, size - 118, 0, 118, size);

    // 3. Soft translucent turquoise underwater caustic shimmer patches
    for (const [cx, cy, r, a] of [
      [300, 310, 140, 0.18],
      [710, 320, 145, 0.15],
      [512, 480, 185, 0.12],
      [290, 720, 150, 0.16],
      [730, 700, 140, 0.14],
    ]) {
      const cg = ctx.createRadialGradient(cx, cy, 8, cx, cy, r);
      cg.addColorStop(0, `rgba(148, 236, 255, ${a})`);
      cg.addColorStop(1, 'rgba(22, 118, 200, 0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 4. Subtle deeper underwater ambient edge shadow right where wood wall drops into water
    ctx.strokeStyle = 'rgba(10, 52, 92, 0.42)';
    ctx.lineWidth = 18;
    ctx.strokeRect(4, 4, size - 8, size - 8);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/**
 * Layer 2 (Surface): Ultra-clear glossy water film with crisp shoreline white seafoam
 * & delicate sunlit wave glints (keeps the rich deep sapphire seabed crystal-clear underneath!).
 */
function createHaLongSurfaceTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.clearRect(0, 0, size, size);

    // Very subtle clear aqua gloss tint (never chalky!)
    const grad = ctx.createRadialGradient(
      size * 0.45,
      size * 0.4,
      30,
      size * 0.5,
      size * 0.5,
      size * 0.65,
    );
    grad.addColorStop(0, 'rgba(130, 224, 255, 0.14)');
    grad.addColorStop(0.65, 'rgba(24, 134, 214, 0.12)');
    grad.addColorStop(1, 'rgba(165, 243, 252, 0.34)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Delicate lacy white coastal seafoam line along the wooden basin curb
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
    ctx.lineWidth = 8;
    ctx.strokeRect(12, 12, size - 24, size - 24);
    ctx.strokeStyle = 'rgba(224, 249, 255, 0.32)';
    ctx.lineWidth = 5;
    ctx.setLineDash([24, 20]);
    ctx.strokeRect(26, 26, size - 52, size - 52);
    ctx.setLineDash([]);

    // Crisp sunlit surface wave ripples
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.36)';
    ctx.lineWidth = 2.8;
    ctx.lineCap = 'round';
    for (const [wx, wy, ww] of [
      [210, 230, 76],
      [690, 220, 84],
      [190, 520, 70],
      [740, 525, 78],
      [255, 765, 86],
      [665, 775, 80],
      [450, 215, 96],
      [460, 815, 92],
    ]) {
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.quadraticCurveTo(wx + ww / 2, wy - 9, wx + ww, wy);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

/** Dramatic Ha Long Bay limestone karst peak with glowing turquoise shoal, white foam & lush emerald jungle crown */
const HaLongMossIslet3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  scale?: number;
}> = ({ position, rotationY = 0, scale = 1 }) => (
  <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
    {/* Glowing shallow turquoise underwater shoal visible through the clear ocean */}
    <mesh position={[0, -0.095, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.9, 22]} />
      <meshBasicMaterial color="#67E8F9" transparent opacity={0.48} />
    </mesh>
    {/* Crisp white seafoam ring at waterline */}
    <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.45, 0.62, 20]} />
      <meshBasicMaterial color="#FFFFFF" transparent opacity={0.68} />
    </mesh>
    {/* Sculpted craggy Ha Long limestone cliff */}
    <mesh position={[0, 0.25, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.2, 0.48, 0.54, 7]} />
      <meshStandardMaterial color="#4D6F7D" roughness={0.82} />
    </mesh>
    {/* Secondary weathered peak */}
    <mesh position={[0.38, 0.14, 0.15]} rotation={[0.08, 0.6, -0.14]} castShadow receiveShadow>
      <cylinderGeometry args={[0.12, 0.28, 0.3, 6]} />
      <meshStandardMaterial color="#446270" roughness={0.86} />
    </mesh>
    {/* Lush layered emerald-moss jungle canopy */}
    <mesh position={[0, 0.5, 0]} castShadow>
      <dodecahedronGeometry args={[0.3, 0]} />
      <meshStandardMaterial color="#3B9648" roughness={0.68} />
    </mesh>
    <mesh position={[-0.15, 0.41, 0.11]} castShadow>
      <sphereGeometry args={[0.17, 10, 8]} />
      <meshStandardMaterial color="#58BA58" roughness={0.64} />
    </mesh>
    <mesh position={[0.36, 0.3, 0.14]} castShadow>
      <sphereGeometry args={[0.15, 10, 8]} />
      <meshStandardMaterial color="#4AAE52" roughness={0.66} />
    </mesh>
  </group>
);

/** Charming miniature emerald-and-gold lakeside pagoda pavilion perched on the right inner bay corner */
const LakesidePagodaIslet3D: React.FC<{
  position: [number, number, number];
}> = ({ position }) => (
  <group position={position} rotation={[0, Math.PI / 4, 0]}>
    <mesh position={[0, -0.09, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.76, 18]} />
      <meshBasicMaterial color="#67E8F9" transparent opacity={0.46} />
    </mesh>
    <mesh position={[0, 0.008, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[0.42, 0.56, 18]} />
      <meshBasicMaterial color="#FFFFFF" transparent opacity={0.64} />
    </mesh>
    {/* Mossy rock base */}
    <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.4, 0.48, 0.24, 8]} />
      <meshStandardMaterial color="#5B7866" roughness={0.8} />
    </mesh>
    {/* Golden pillars & crimson hall */}
    <mesh position={[0, 0.32, 0]} castShadow>
      <boxGeometry args={[0.36, 0.24, 0.36]} />
      <meshStandardMaterial color="#D97706" roughness={0.48} />
    </mesh>
    {/* Tier 1 emerald pagoda roof */}
    <mesh position={[0, 0.48, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
      <coneGeometry args={[0.4, 0.16, 4]} />
      <meshStandardMaterial color="#16A34A" roughness={0.42} />
    </mesh>
    {/* Tier 2 emerald pagoda spire */}
    <mesh position={[0, 0.62, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
      <coneGeometry args={[0.26, 0.18, 4]} />
      <meshStandardMaterial color="#22C55E" roughness={0.4} />
    </mesh>
    <mesh position={[0, 0.74, 0]}>
      <sphereGeometry args={[0.045, 8, 8]} />
      <meshStandardMaterial color="#FACC15" metalness={0.6} roughness={0.25} />
    </mesh>
  </group>
);

/** Tiny peaceful wooden Ha Long Bay sampan boat gliding across the clear turquoise bay */
const HaLongSampan3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
}> = ({ position, rotationY = 0 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Soft white water wake ripple behind boat */}
    <mesh position={[-0.16, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.24, 14]} />
      <meshBasicMaterial color="#E0F2FE" transparent opacity={0.45} />
    </mesh>
    {/* Wooden hull */}
    <mesh position={[0, 0.035, 0]} castShadow>
      <boxGeometry args={[0.42, 0.06, 0.14]} />
      <meshStandardMaterial color="#9A5B25" roughness={0.65} />
    </mesh>
    {/* Bamboo curved canopy */}
    <mesh position={[-0.03, 0.095, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
      <cylinderGeometry args={[0.065, 0.065, 0.18, 8, 1, false, 0, Math.PI]} />
      <meshStandardMaterial color="#E6C78A" roughness={0.72} />
    </mesh>
  </group>
);

/** Mini 3D Beach Umbrella & Sand Mound mounted neatly at rear edge of Beach tiles (never covers name!) */
const BeachUmbrella3D: React.FC<{ z: number; baseY: number }> = ({
  z,
  baseY,
}) => (
  <group position={[0, baseY, z - 0.1]} scale={[0.76, 0.76, 0.76]}>
    <mesh position={[0, 0.028, 0]} receiveShadow>
      <cylinderGeometry args={[0.28, 0.33, 0.055, 14]} />
      <meshStandardMaterial color="#FDE68A" roughness={0.7} />
    </mesh>
    <mesh position={[-0.07, 0.21, 0]} rotation={[0, 0, -0.14]} castShadow>
      <cylinderGeometry args={[0.02, 0.02, 0.36, 8]} />
      <meshStandardMaterial color="#FFFDF7" roughness={0.35} />
    </mesh>
    <mesh position={[-0.1, 0.37, 0]} rotation={[0, 0, -0.14]} castShadow>
      <coneGeometry args={[0.24, 0.13, 8]} />
      <meshStandardMaterial color="#F97316" roughness={0.38} />
    </mesh>
    <mesh position={[0.14, 0.17, 0.04]} castShadow>
      <cylinderGeometry args={[0.014, 0.014, 0.28, 6]} />
      <meshStandardMaterial color="#FFFDF7" />
    </mesh>
    <mesh position={[0.21, 0.27, 0.04]}>
      <boxGeometry args={[0.13, 0.08, 0.016]} />
      <meshStandardMaterial color="#EF4444" roughness={0.4} />
    </mesh>
  </group>
);

/** Miniature Desert Island Palm Tree for Tile 8 (Hoang Đảo) */
const DesertIslandPalm3D: React.FC<{ baseY: number }> = ({ baseY }) => (
  <group position={[-0.44, baseY, -0.42]}>
    <mesh position={[0, 0.03, 0]} receiveShadow>
      <cylinderGeometry args={[0.26, 0.32, 0.06, 12]} />
      <meshStandardMaterial color="#FCD34D" roughness={0.75} />
    </mesh>
    <mesh position={[0, 0.22, 0]} rotation={[0.12, 0, -0.12]} castShadow>
      <cylinderGeometry args={[0.035, 0.055, 0.38, 8]} />
      <meshStandardMaterial color="#92400E" roughness={0.75} />
    </mesh>
    {[0, 1.3, 2.6, 3.9, 5.1].map((ang, i) => (
      <mesh
        key={i}
        position={[
          Math.cos(ang) * 0.13,
          0.42,
          Math.sin(ang) * 0.13,
        ]}
        rotation={[0.45, -ang, 0]}
        castShadow
      >
        <boxGeometry args={[0.09, 0.025, 0.25]} />
        <meshStandardMaterial color="#22C55E" roughness={0.55} />
      </mesh>
    ))}
  </group>
);

/** Miniature Cartoon Toy Airplane for Tile 24 (Bến Xe / Du Lịch) */
const MiniTravelPlane3D: React.FC<{ baseY: number }> = ({ baseY }) => (
  <group position={[-0.4, baseY + 0.12, -0.36]} rotation={[0, Math.PI / 4, 0]}>
    {/* Fuselage */}
    <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
      <capsuleGeometry args={[0.075, 0.3, 6, 12]} />
      <meshStandardMaterial color="#FFFFFF" roughness={0.28} />
    </mesh>
    {/* Sky-blue nose & stripe */}
    <mesh position={[0.16, 0.015, 0]}>
      <sphereGeometry args={[0.06, 10, 10]} />
      <meshStandardMaterial color="#0EA5E9" roughness={0.25} />
    </mesh>
    {/* Wings */}
    <mesh position={[0.01, 0, 0]} castShadow>
      <boxGeometry args={[0.12, 0.024, 0.44]} />
      <meshStandardMaterial color="#38BDF8" roughness={0.3} />
    </mesh>
    {/* Tail fin */}
    <mesh position={[-0.17, 0.08, 0]} castShadow>
      <boxGeometry args={[0.08, 0.14, 0.024]} />
      <meshStandardMaterial color="#F59E0B" roughness={0.3} />
    </mesh>
  </group>
);

/** Spinning 3D Golden Trophy mounted on Tile 16 & hosted World Cup / Triển Lãm tile */
const WorldCupTrophy3D: React.FC<{ baseY: number; scale?: number }> = ({
  baseY,
  scale = 1,
}) => {
  const ref = useRef<THREE.Group>(null);
  useFrame((state, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    if (ref.current) {
      ref.current.rotation.y += dt * 1.4;
      ref.current.position.y =
        baseY + Math.sin(state.clock.elapsedTime * 2.8) * 0.028;
    }
  });
  return (
    <group ref={ref} position={[0, baseY, 0]} scale={[scale, scale, scale]}>
      <mesh position={[0, 0.055, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.17, 0.11, 14]} />
        <meshStandardMaterial color="#5C3D2E" roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.19, 0]} castShadow>
        <cylinderGeometry args={[0.055, 0.095, 0.19, 12]} />
        <meshStandardMaterial
          color="#F59E0B"
          metalness={0.75}
          roughness={0.22}
        />
      </mesh>
      <mesh position={[0, 0.36, 0]} castShadow>
        <sphereGeometry args={[0.135, 16, 16]} />
        <meshStandardMaterial
          color="#FDE047"
          emissive="#F59E0B"
          emissiveIntensity={0.35}
          metalness={0.72}
          roughness={0.18}
        />
      </mesh>
    </group>
  );
};

interface Tile3DProps {
  tile: TileDefinition;
  property?: PropertyState;
  owner?: Player;
  isActive: boolean;
  isWorldCupHost: boolean;
  rentMultiplier: number;
  travelSelectable: boolean;
  worldCupSelectable: boolean;
  tileBounceRef?: React.MutableRefObject<Float32Array>;
  onSelectTile?: (tileId: number) => void;
}

function getSpecialAccentColor(type: TileDefinition['type']): string {
  switch (type) {
    case 'go':
      return '#16A34A';
    case 'jail':
      return '#D97706';
    case 'worldcup':
      return '#CA8A04';
    case 'travel':
      return '#0284C7';
    case 'beach':
      return '#0891B2';
    case 'chance':
      return '#EA580C';
    case 'community':
      return '#2563EB';
    case 'tax':
      return '#DC2626';
    default:
      return '#64748B';
  }
}

function getSpecialBadge(tile: TileDefinition): string {
  switch (tile.type) {
    case 'chance':
      return '?';
    case 'community':
      return '★';
    case 'tax':
      return 'THUẾ';
    default:
      return '';
  }
}

const Tile3D: React.FC<Tile3DProps> = ({
  tile,
  property,
  owner,
  isActive,
  isWorldCupHost,
  rentMultiplier,
  travelSelectable,
  worldCupSelectable,
  tileBounceRef,
  onSelectTile,
}) => {
  const groupRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  const tf = useMemo(() => getTileTransform(tile.id), [tile.id]);
  const isCorner = tf.side === 'corner';
  const isProperty = tile.type === 'property' && Boolean(tile.group);
  const isBeach = tile.type === 'beach';
  const houses = property?.houses ?? 0;
  const isLandmark = houses >= 4;

  const blockW = tf.width - 0.055;
  const blockD = tf.depth - 0.055;
  const buildingZ = -(blockD / 2 - 0.25);

  const blockColor = useMemo(() => {
    if (isProperty && tile.group) {
      return COLOR_GROUP_META[tile.group].hex;
    }
    if (isBeach) {
      return '#BAE6FD';
    }
    return '#FFFDF7';
  }, [isProperty, isBeach, tile.group]);

  const accentColor = getSpecialAccentColor(tile.type);
  const isSelectableSpecial = travelSelectable || worldCupSelectable;

  useFrame((_, rawDelta) => {
    if (!groupRef.current) return;
    const delta = Math.min(rawDelta, 0.05);
    let stepSinkY = 0;

    if (tileBounceRef) {
      const rem = tileBounceRef.current[tile.id];
      if (rem > 0) {
        const nextRem = Math.max(0, rem - delta / 0.28);
        tileBounceRef.current[tile.id] = nextRem;
        const u = 1 - nextRem;
        // Dips smoothly down to y - 0.06 then springs gently back up
        stepSinkY = -0.092 * Math.sin(u * Math.PI * 1.35) * (1 - u);
      }
    }

    const baseTargetY = hovered
      ? 0.11
      : isSelectableSpecial
        ? 0.055
        : isActive
          ? 0.025
          : 0;
    const lerpSpeed = stepSinkY !== 0 ? 24 : 14;
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      baseTargetY + stepSinkY,
      Math.min(1, delta * lerpSpeed),
    );
  });

  const handlePointerOver = (e: ThreeEvent<PointerEvent>) => {
    if (!onSelectTile) return;
    e.stopPropagation();
    setHovered(true);
    document.body.style.cursor = 'pointer';
  };

  const handlePointerOut = (e: ThreeEvent<PointerEvent>) => {
    if (!onSelectTile) return;
    e.stopPropagation();
    setHovered(false);
    document.body.style.cursor = 'auto';
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!onSelectTile) return;
    e.stopPropagation();
    onSelectTile(tile.id);
  };

  // Correct text rotation for the -45° Diamond board so every word reads upright!
  const localTextRotY = isCorner
    ? Math.PI / 4
    : tf.side === 'left' || tf.side === 'top'
      ? Math.PI
      : 0;

  const priceLabel =
    tile.price !== undefined
      ? formatMoney(tile.price)
      : tile.taxAmount !== undefined
        ? formatMoney(-tile.taxAmount)
        : '';

  const specialBadge = getSpecialBadge(tile);

  return (
    <group
      ref={groupRef}
      position={[tf.x, 0, tf.z]}
      rotation={[0, tf.rotY, 0]}
      onPointerOver={handlePointerOver}
      onPointerOut={handlePointerOut}
      onClick={handleClick}
    >
      {/* Thick Toy-Ceramic Beveled 3D Block */}
      <RoundedBox
        args={[blockW, TILE_HEIGHT, blockD]}
        radius={0.095}
        smoothness={4}
        position={[0, TILE_HEIGHT / 2, 0]}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={blockColor}
          roughness={isProperty ? 0.34 : 0.3}
          metalness={0.05}
          emissive={
            worldCupSelectable
              ? '#F59E0B'
              : hovered || travelSelectable
                ? '#FDE047'
                : isActive
                  ? '#FBBF24'
                  : '#000000'
          }
          emissiveIntensity={
            worldCupSelectable
              ? 0.24
              : hovered
                ? 0.22
                : travelSelectable
                  ? 0.16
                  : isActive
                    ? 0.08
                    : 0
          }
        />
      </RoundedBox>

      {/* Cream ceramic base lip under each tile for crisp miniature block separation */}
      <mesh position={[0, 0.025, 0]} receiveShadow>
        <boxGeometry args={[blockW + 0.015, 0.05, blockD + 0.015]} />
        <meshStandardMaterial color="#E7D8C0" roughness={0.6} />
      </mesh>

      {/* Accent header ribbon for non-property ivory blocks */}
      {!isProperty && (
        <mesh position={[0, TILE_TOP_Y + 0.005, -(blockD / 2 - 0.13)]}>
          <boxGeometry args={[blockW - 0.22, 0.016, 0.08]} />
          <meshStandardMaterial color={accentColor} roughness={0.35} />
        </mesh>
      )}

      {/* High-Contrast Raised Owner Color Strip + Separating White/Dark Rim + Flag (100% visible on all tiles & beaches!) */}
      {owner && (
        <group rotation={[0, localTextRotY, 0]}>
          {/* Outer vertical side plaque with crisp white top trim */}
          <mesh position={[0, 0.13, blockD / 2 + 0.022]} castShadow>
            <boxGeometry args={[blockW - 0.04, 0.2, 0.085]} />
            <meshStandardMaterial
              color={owner.color}
              roughness={0.26}
              metalness={0.14}
            />
          </mesh>
          <mesh position={[0, 0.245, blockD / 2 + 0.024]}>
            <boxGeometry args={[blockW - 0.02, 0.032, 0.092]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
          </mesh>

          {/* Elevated top front ownership bar: dark contour -> pure white frame -> bright raised owner color */}
          <mesh position={[0, TILE_TOP_Y + 0.012, blockD / 2 - 0.085]}>
            <boxGeometry args={[blockW - 0.04, 0.024, 0.185]} />
            <meshStandardMaterial color="#111827" roughness={0.5} />
          </mesh>
          <mesh position={[0, TILE_TOP_Y + 0.026, blockD / 2 - 0.085]}>
            <boxGeometry args={[blockW - 0.08, 0.036, 0.15]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.28} />
          </mesh>
          <mesh position={[0, TILE_TOP_Y + 0.044, blockD / 2 - 0.085]} castShadow>
            <boxGeometry args={[blockW - 0.14, 0.048, 0.105]} />
            <meshStandardMaterial
              color={owner.color}
              emissive={owner.color}
              emissiveIntensity={0.16}
              roughness={0.22}
              metalness={0.12}
            />
          </mesh>

          {/* Crisp Owner Corner Pennant Flag with white border so it pops against matching tile colors */}
          <group position={[blockW / 2 - 0.13, TILE_TOP_Y, -(blockD / 2 - 0.14)]}>
            <mesh position={[0, 0.18, 0]} castShadow>
              <cylinderGeometry args={[0.016, 0.016, 0.36, 8]} />
              <meshStandardMaterial color="#F59E0B" metalness={0.65} roughness={0.22} />
            </mesh>
            <mesh position={[0, 0.37, 0]}>
              <sphereGeometry args={[0.028, 8, 8]} />
              <meshStandardMaterial color="#FEF08A" metalness={0.6} roughness={0.2} />
            </mesh>
            <mesh position={[0.085, 0.28, 0]} castShadow>
              <boxGeometry args={[0.175, 0.118, 0.014]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
            </mesh>
            <mesh position={[0.085, 0.28, 0]}>
              <boxGeometry args={[0.145, 0.088, 0.022]} />
              <meshStandardMaterial
                color={owner.color}
                emissive={owner.color}
                emissiveIntensity={0.15}
                roughness={0.26}
              />
            </mesh>
          </group>
        </group>
      )}

      {/* Warm Golden Selection Ring (Hover / Travel / World Cup / Đội Giá) */}
      {(hovered || travelSelectable || worldCupSelectable) && (
        <mesh
          position={[0, TILE_TOP_Y + 0.014, 0]}
          rotation={[-Math.PI / 2, 0, Math.PI / 4]}
        >
          <ringGeometry
            args={[
              Math.min(blockW, blockD) * 0.44,
              Math.min(blockW, blockD) * 0.52,
              4,
            ]}
          />
          <meshBasicMaterial
            color={worldCupSelectable ? '#F59E0B' : '#0EA5E9'}
            transparent
            opacity={hovered ? 0.92 : 0.65}
          />
        </mesh>
      )}

      {/* 3D Miniature Corner Props */}
      {tile.type === 'jail' && <DesertIslandPalm3D baseY={TILE_TOP_Y} />}
      {tile.type === 'travel' && <MiniTravelPlane3D baseY={TILE_TOP_Y} />}

      {/* 3D Beach Umbrella on Beach Tiles */}
      {isBeach && (
        <group rotation={[0, localTextRotY, 0]}>
          <BeachUmbrella3D z={buildingZ} baseY={TILE_TOP_Y} />
        </group>
      )}

      {/* 3D Toy Houses (1..3) or Grand Miniature Landmark (4) on City Tiles */}
      {isProperty && houses > 0 && (
        <Building3D
          houses={houses}
          tileId={tile.id}
          tileName={tile.name}
          ownerColor={owner?.color}
          stripZ={buildingZ}
          baseY={TILE_TOP_Y}
        />
      )}

      {/* World Cup / Triển Lãm Corner Mini Trophy (Tile 16) */}
      {tile.type === 'worldcup' && (
        <group position={[-0.4, 0, -0.4]}>
          <WorldCupTrophy3D baseY={TILE_TOP_Y} scale={0.84} />
        </group>
      )}

      {/* Active World Cup x2 Golden Trophy perched on hosted tile */}
      {isWorldCupHost && (
        <group position={[0.34, 0, -0.36]}>
          <WorldCupTrophy3D baseY={TILE_TOP_Y + 0.02} scale={0.95} />
        </group>
      )}

      {/* Crisp Upright Typography */}
      <group
        position={[0, TILE_TOP_Y + 0.015, 0]}
        rotation={[0, localTextRotY, 0]}
      >
        {isCorner ? (
          <Text
            position={[0, 0, 0.08]}
            rotation={[-Math.PI / 2, 0, 0]}
            fontSize={0.26}
            fontWeight={900}
            color="#2B1D16"
            anchorX="center"
            anchorY="middle"
            maxWidth={1.5}
            textAlign="center"
          >
            {tile.shortName.toUpperCase()}
          </Text>
        ) : isProperty ? (
          <>
            <Text
              position={[0, 0, -0.02]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.195}
              fontWeight={900}
              color="#FFFFFF"
              outlineWidth={0.02}
              outlineColor="#0F172A"
              anchorX="center"
              anchorY="middle"
              maxWidth={blockW - 0.1}
              lineHeight={1.04}
              textAlign="center"
            >
              {tile.shortName.toUpperCase()}
            </Text>
            <Text
              position={[0, 0, 0.38]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={isLandmark || rentMultiplier > 1 ? 0.15 : 0.168}
              fontWeight={900}
              color={
                rentMultiplier > 1 || isLandmark ? '#FEF08A' : '#FFFFFF'
              }
              outlineWidth={0.02}
              outlineColor="#0F172A"
              anchorX="center"
              anchorY="middle"
            >
              {rentMultiplier > 1
                ? `×${rentMultiplier}`
                : isLandmark
                  ? '★ KỲ QUAN'
                  : priceLabel}
            </Text>
          </>
        ) : isBeach ? (
          <>
            <Text
              position={[0, 0, 0.14]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.165}
              fontWeight={900}
              color="#0C4A6E"
              anchorX="center"
              anchorY="middle"
              maxWidth={blockW - 0.12}
              textAlign="center"
            >
              {tile.shortName.toUpperCase()}
            </Text>
            <Text
              position={[0, 0, 0.45]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.145}
              fontWeight={900}
              color={rentMultiplier > 1 ? '#B45309' : '#0369A1'}
              anchorX="center"
              anchorY="middle"
            >
              {rentMultiplier > 1 ? `×${rentMultiplier}` : priceLabel}
            </Text>
          </>
        ) : (
          <>
            {specialBadge && tile.type !== 'tax' && (
              <Text
                position={[0, 0, -0.34]}
                rotation={[-Math.PI / 2, 0, 0]}
                fontSize={0.25}
                fontWeight={900}
                color={accentColor}
                anchorX="center"
                anchorY="middle"
              >
                {specialBadge}
              </Text>
            )}
            <Text
              position={[0, 0, 0.06]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.165}
              fontWeight={900}
              color="#2B1D16"
              anchorX="center"
              anchorY="middle"
              maxWidth={blockW - 0.12}
              textAlign="center"
            >
              {tile.shortName.toUpperCase()}
            </Text>
            {tile.taxAmount !== undefined && (
              <Text
                position={[0, 0, 0.4]}
                rotation={[-Math.PI / 2, 0, 0]}
                fontSize={0.15}
                fontWeight={900}
                color="#DC2626"
                anchorX="center"
                anchorY="middle"
              >
                {formatMoney(-tile.taxAmount)}
              </Text>
            )}
          </>
        )}
      </group>
    </group>
  );
};

function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function drawTurnPlaqueCanvas(
  canvas: HTMLCanvasElement,
  turnNumber: number,
  elapsedText: string,
  wealthText: string,
): void {
  const w = canvas.width;
  const h = canvas.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, w, h);

  const roundRect = (
    x: number,
    y: number,
    rw: number,
    rh: number,
    r: number,
  ) => {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + rw, y, x + rw, y + rh, r);
    ctx.arcTo(x + rw, y + rh, x, y + rh, r);
    ctx.arcTo(x, y + rh, x, y, r);
    ctx.arcTo(x, y, x + rw, y, r);
    ctx.closePath();
  };

  // Outer carved wood-gold frame
  roundRect(4, 4, w - 8, h - 8, 32);
  const frameGrad = ctx.createLinearGradient(0, 0, 0, h);
  frameGrad.addColorStop(0, '#E2B45A');
  frameGrad.addColorStop(0.55, '#9A6627');
  frameGrad.addColorStop(1, '#5C3812');
  ctx.fillStyle = frameGrad;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = '#3B1F09';
  ctx.stroke();

  // Inner soft warm-cream panel
  const pad = 16;
  ctx.save();
  roundRect(pad, pad, w - pad * 2, h - pad * 2, 22);
  ctx.clip();

  const creamGrad = ctx.createLinearGradient(0, pad, 0, h - pad);
  creamGrad.addColorStop(0, '#FFFDF7');
  creamGrad.addColorStop(1, '#F3E3C2');
  ctx.fillStyle = creamGrad;
  ctx.fillRect(pad, pad, w - pad * 2, h - pad * 2);

  // Top warm-brown header bar ("Lượt X • mm:ss")
  const headerH = 82;
  const headerGrad = ctx.createLinearGradient(0, pad, 0, pad + headerH);
  headerGrad.addColorStop(0, '#6F4623');
  headerGrad.addColorStop(1, '#4A2C13');
  ctx.fillStyle = headerGrad;
  ctx.fillRect(pad, pad, w - pad * 2, headerH);

  // Subtle gold divider under header
  ctx.fillStyle = '#D9A84E';
  ctx.fillRect(pad, pad + headerH, w - pad * 2, 4);

  // Row 1 text: Lượt X • mm:ss
  ctx.font = '800 40px "Nunito", "Be Vietnam Pro", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FEF3C7';
  ctx.fillText(`Lượt ${turnNumber}  •  ${elapsedText}`, w / 2, pad + headerH / 2 + 2);

  // Row 2 text: Total board wealth (tabular bold)
  ctx.font = '900 84px "Nunito", "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillStyle = '#5C2D0A';
  ctx.fillText(wealthText, w / 2, pad + headerH + (h - pad * 2 - headerH) / 2 + 4);

  ctx.restore();
}

/**
 * Real 3D depth-tested Turn & Total Wealth Plaque embedded flush on the Ha Long Bay water
 * behind the foreground karst mountain (never floats as an HTML sticker over 3D geometry!).
 */
const LakeTurnPlaque: React.FC<{
  turnNumber: number;
  totalWealth: number;
  isGameOver: boolean;
}> = ({ turnNumber, totalWealth, isGameOver }) => {
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    if (isGameOver) return;
    const id = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isGameOver]);

  const { canvas, texture } = useMemo(() => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return { canvas: c, texture: tex };
  }, []);

  useEffect(() => {
    return () => {
      texture.dispose();
    };
  }, [texture]);

  const elapsedText = formatElapsed(elapsedSec);
  const wealthText = formatMoney(totalWealth);

  useEffect(() => {
    drawTurnPlaqueCanvas(canvas, turnNumber, elapsedText, wealthText);
    texture.needsUpdate = true;
  }, [canvas, texture, turnNumber, elapsedText, wealthText]);

  return (
    <group position={[0, 0, -3.78]}>
      {/* Two miniature wooden stilts anchoring the signboard into the bay */}
      <mesh position={[-0.76, 0.22, 0.04]} castShadow receiveShadow>
        <cylinderGeometry args={[0.055, 0.075, 0.5, 10]} />
        <meshStandardMaterial color="#5C3812" roughness={0.62} />
      </mesh>
      <mesh position={[0.76, 0.22, 0.04]} castShadow receiveShadow>
        <cylinderGeometry args={[0.055, 0.075, 0.5, 10]} />
        <meshStandardMaterial color="#5C3812" roughness={0.62} />
      </mesh>

      {/* Upright 3D carved wood signboard tilted slightly toward the isometric camera */}
      <group position={[0, 0.78, 0]} rotation={[-0.22, 0, 0]}>
        <RoundedBox
          args={[2.34, 1.18, 0.14]}
          radius={0.05}
          smoothness={3}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial color="#6B4423" roughness={0.5} metalness={0.14} />
        </RoundedBox>
        {/* Crisp front CanvasTexture face facing directly toward the camera (+Z) */}
        <mesh position={[0, 0, 0.074]}>
          <planeGeometry args={[2.28, 1.12]} />
          <meshBasicMaterial map={texture} transparent toneMapped={false} />
        </mesh>
      </group>
    </group>
  );
};

export const BoardMesh: React.FC<BoardMeshProps> = ({
  mapId,
  tiles,
  properties,
  players,
  turnNumber = 1,
  showTurnPlaque = false,
  isGameOver = false,
  activeTileId,
  worldCupTileId,
  travelMode,
  worldCupMode,
  worldCupOwnerId,
  tileBounceRef,
  onSelectTile,
}) => {
  const halfBase = BOARD_BASE_SIZE / 2;
  const seabedTexture = useMemo(() => createHaLongSeabedTexture(mapId), [mapId]);
  const waterSurfaceTexture = useMemo(() => createHaLongSurfaceTexture(), []);

  useEffect(() => {
    return () => {
      seabedTexture.dispose();
      waterSurfaceTexture.dispose();
    };
  }, [seabedTexture, waterSurfaceTexture]);

  const seabedY = -0.22;
  const waterY = -0.1;

  return (
    <group>
      {/* Solid Antiqued Warm-Bronze Wood Lower Base Slab — strictly below seabedY */}
      <RoundedBox
        args={[BOARD_BASE_SIZE, 0.24, BOARD_BASE_SIZE]}
        radius={0.1}
        smoothness={4}
        position={[0, -0.46, 0]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial
          color="#B58534"
          roughness={0.46}
          metalness={0.14}
        />
      </RoundedBox>

      {/* Stepped Deep Antique-Bronze Sub-Plinth */}
      <RoundedBox
        args={[BOARD_BASE_SIZE + 0.3, 0.16, BOARD_BASE_SIZE + 0.3]}
        radius={0.14}
        smoothness={4}
        position={[0, -BOARD_THICKNESS + 0.08, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#835B1F" roughness={0.54} metalness={0.14} />
      </RoundedBox>

      {/* 4 Chunky Perimeter Antique-Gold Wood Walls forming the Deep Sunken Ha Long Basin */}
      <mesh position={[0, -0.12, halfBase - 1.04]} castShadow receiveShadow>
        <boxGeometry args={[BOARD_BASE_SIZE - 0.16, 0.28, 2.08]} />
        <meshStandardMaterial color="#B88836" roughness={0.44} metalness={0.14} />
      </mesh>
      <mesh position={[0, -0.12, -(halfBase - 1.04)]} castShadow receiveShadow>
        <boxGeometry args={[BOARD_BASE_SIZE - 0.16, 0.28, 2.08]} />
        <meshStandardMaterial color="#B88836" roughness={0.44} metalness={0.14} />
      </mesh>
      <mesh position={[halfBase - 1.04, -0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.08, 0.28, 8.2]} />
        <meshStandardMaterial color="#B88836" roughness={0.44} metalness={0.14} />
      </mesh>
      <mesh position={[-(halfBase - 1.04), -0.12, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.08, 0.28, 8.2]} />
        <meshStandardMaterial color="#B88836" roughness={0.44} metalness={0.14} />
      </mesh>

      {/* Thick Ornate Beveled Brass-Gold Outer Frame Molding around all 4 edges */}
      <mesh position={[0, 0.055, halfBase - 0.08]} castShadow receiveShadow>
        <boxGeometry args={[BOARD_BASE_SIZE - 0.1, 0.12, 0.2]} />
        <meshStandardMaterial color="#DFB454" roughness={0.34} metalness={0.26} />
      </mesh>
      <mesh position={[halfBase - 0.08, 0.055, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.12, BOARD_BASE_SIZE - 0.1]} />
        <meshStandardMaterial color="#DFB454" roughness={0.34} metalness={0.26} />
      </mesh>
      <mesh position={[0, 0.055, -(halfBase - 0.08)]} castShadow receiveShadow>
        <boxGeometry args={[BOARD_BASE_SIZE - 0.1, 0.12, 0.2]} />
        <meshStandardMaterial color="#DFB454" roughness={0.34} metalness={0.26} />
      </mesh>
      <mesh position={[-(halfBase - 0.08), 0.055, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.2, 0.12, BOARD_BASE_SIZE - 0.1]} />
        <meshStandardMaterial color="#DFB454" roughness={0.34} metalness={0.26} />
      </mesh>

      {/* Warm Brass-Gold Inner Basin Curb Molding (frames the step-down into Ha Long Bay) */}
      <mesh position={[0, 0.025, 4.12]} receiveShadow>
        <boxGeometry args={[8.38, 0.07, 0.15]} />
        <meshStandardMaterial color="#D5A343" roughness={0.36} metalness={0.24} />
      </mesh>
      <mesh position={[0, 0.025, -4.12]} receiveShadow>
        <boxGeometry args={[8.38, 0.07, 0.15]} />
        <meshStandardMaterial color="#D5A343" roughness={0.36} metalness={0.24} />
      </mesh>
      <mesh position={[4.12, 0.025, 0]} receiveShadow>
        <boxGeometry args={[0.15, 0.07, 8.38]} />
        <meshStandardMaterial color="#D5A343" roughness={0.36} metalness={0.24} />
      </mesh>
      <mesh position={[-4.12, 0.025, 0]} receiveShadow>
        <boxGeometry args={[0.15, 0.07, 8.38]} />
        <meshStandardMaterial color="#D5A343" roughness={0.36} metalness={0.24} />
      </mesh>

      {/* LAYER 1: Rich Deep Sapphire-to-Turquoise Seabed Floor */}
      <mesh
        position={[0, seabedY, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[8.26, 8.26]} />
        <meshStandardMaterial
          map={seabedTexture}
          roughness={0.42}
          metalness={0.04}
        />
      </mesh>

      {/* LAYER 2: Ultra-Clear Glossy Translucent Water Surface (high shine, never chalky!) */}
      <mesh
        position={[0, waterY, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <planeGeometry args={[8.22, 8.22]} />
        <meshStandardMaterial
          map={waterSurfaceTexture}
          transparent
          opacity={0.72}
          roughness={0.05}
          metalness={0.15}
          envMapIntensity={1.75}
          depthWrite={false}
        />
      </mesh>

      {/* Authentic Ha Long Bay Karst Archipelago + Right Lakeside Pagoda + Peaceful Sampan */}
      <HaLongMossIslet3D position={[-3.22, waterY, 0.55]} rotationY={0.3} scale={1.18} />
      <HaLongMossIslet3D position={[-2.62, waterY, -0.72]} rotationY={1.8} scale={0.82} />
      <HaLongMossIslet3D position={[-2.95, waterY, -1.78]} rotationY={0.9} scale={0.86} />
      <LakesidePagodaIslet3D position={[3.22, waterY, -2.95]} />
      <HaLongSampan3D position={[1.75, waterY, -1.45]} rotationY={-0.55} />

      {/* 360mobi Turn Plaque (below Triển Lãm, above CỜ TỶ PHÚ) + Pure-White Center Emblem */}
      <group position={[0, waterY + 0.025, 0]} rotation={[0, Math.PI / 4, 0]}>
        {showTurnPlaque && (
          <LakeTurnPlaque
            turnNumber={turnNumber}
            totalWealth={players.reduce(
              (sum, p) => sum + calculateNetWorth(p, tiles, properties),
              0,
            )}
            isGameOver={isGameOver}
          />
        )}
        <Text
          position={[0, 0, -1.35]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.68}
          fontWeight={900}
          letterSpacing={0.06}
          color="#FFFFFF"
          outlineWidth={0.026}
          outlineColor="#0B4F8A"
          fillOpacity={0.98}
          anchorX="center"
          anchorY="middle"
        >
          CỜ TỶ PHÚ
        </Text>
      </group>

      {/* All 32 Chunky Toy-Block 3D Tiles */}
      {tiles.map((tile) => {
        const prop = properties[tile.id];
        const owner = prop?.ownerId
          ? players.find((p) => p.id === prop.ownerId)
          : undefined;
        const canPickWorldCup =
          worldCupMode &&
          worldCupOwnerId !== null &&
          prop?.ownerId === worldCupOwnerId;

        const rentMult = getTileRentMultiplier(
          tile,
          properties,
          tiles,
          worldCupTileId,
        );

        return (
          <Tile3D
            key={tile.id}
            tile={tile}
            property={prop}
            owner={owner}
            isActive={activeTileId === tile.id}
            isWorldCupHost={worldCupTileId === tile.id}
            rentMultiplier={rentMult}
            travelSelectable={travelMode && tile.id !== 24}
            worldCupSelectable={canPickWorldCup}
            tileBounceRef={tileBounceRef}
            onSelectTile={onSelectTile}
          />
        );
      })}
    </group>
  );
};
