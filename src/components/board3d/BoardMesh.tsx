import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import { RoundedBox, Text } from '@react-three/drei';
import * as THREE from 'three';
import { COLOR_GROUP_META, MAPS } from '../../data/maps';
import {
  calculateNetWorth,
  formatMoney,
  getTileRentMultiplier,
  GO_BONUS,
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
  activeTileId: number | null;
  worldCupTileId: number | null;
  travelMode: boolean;
  worldCupMode: boolean;
  worldCupOwnerId: string | null;
  onSelectTile?: (tileId: number) => void;
}

/** Procedural ornate center court texture: coastal blue sea for Vietnam map (matching 2game.vn 360mobi), warm ivory for World map */
function createCenterCourtTexture(mapId: MapId): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const isVn = mapId === 'vn';
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      60,
      size / 2,
      size / 2,
      size * 0.68,
    );
    if (isVn) {
      grad.addColorStop(0, '#D4F1FC');
      grad.addColorStop(0.62, '#A3DCF5');
      grad.addColorStop(1, '#72C2EA');
    } else {
      grad.addColorStop(0, '#FCF8EF');
      grad.addColorStop(0.68, '#F4EBDC');
      grad.addColorStop(1, '#E6D7BE');
    }
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // Subtle sea ripples on Vietnam map
    if (isVn) {
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.34)';
      ctx.lineWidth = 4;
      for (const [wx, wy, ww] of [
        [210, 260, 90],
        [720, 240, 100],
        [180, 740, 110],
        [710, 770, 95],
        [450, 180, 120],
        [460, 840, 120],
      ]) {
        ctx.beginPath();
        ctx.moveTo(wx, wy);
        ctx.quadraticCurveTo(wx + ww / 2, wy - 14, wx + ww, wy);
        ctx.stroke();
      }
    }

    // Subtle double gold border frame
    ctx.strokeStyle = isVn ? 'rgba(255, 248, 220, 0.65)' : 'rgba(202, 152, 62, 0.55)';
    ctx.lineWidth = 6;
    ctx.strokeRect(36, 36, size - 72, size - 72);
    ctx.lineWidth = 2;
    ctx.strokeStyle = isVn ? 'rgba(255, 248, 220, 0.4)' : 'rgba(202, 152, 62, 0.35)';
    ctx.strokeRect(52, 52, size - 104, size - 104);

    // Ornate corner flourishes (matching classic 360mobi board court!)
    const corners = [
      [58, 58, 0],
      [size - 58, 58, Math.PI / 2],
      [size - 58, size - 58, Math.PI],
      [58, size - 58, -Math.PI / 2],
    ];
    for (const [cx, cy, rot] of corners) {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.strokeStyle = isVn ? 'rgba(255, 248, 220, 0.55)' : 'rgba(196, 146, 56, 0.5)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 74, 0, Math.PI / 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 52, 0, Math.PI / 2);
      ctx.stroke();
      ctx.fillStyle = isVn ? 'rgba(254, 240, 138, 0.6)' : 'rgba(212, 165, 76, 0.45)';
      ctx.beginPath();
      ctx.arc(24, 24, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Center subtle medallion compass ring
    ctx.strokeStyle = isVn ? 'rgba(255, 255, 255, 0.45)' : 'rgba(194, 150, 78, 0.32)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 265, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([10, 10]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 290, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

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

/** Decorative warm streetlamp tucked into the board outer wooden corners */
const MiniStreetLamp: React.FC<{ position: [number, number, number] }> = ({
  position,
}) => (
  <group position={position}>
    <mesh position={[0, 0.24, 0]} castShadow>
      <cylinderGeometry args={[0.022, 0.032, 0.48, 8]} />
      <meshStandardMaterial color="#3F2B1D" metalness={0.35} roughness={0.5} />
    </mesh>
    <mesh position={[0, 0.5, 0]}>
      <sphereGeometry args={[0.068, 10, 10]} />
      <meshStandardMaterial
        color="#FEF3C7"
        emissive="#FBBF24"
        emissiveIntensity={0.65}
      />
    </mesh>
  </group>
);

interface Tile3DProps {
  tile: TileDefinition;
  property?: PropertyState;
  owner?: Player;
  isActive: boolean;
  isWorldCupHost: boolean;
  rentMultiplier: number;
  travelSelectable: boolean;
  worldCupSelectable: boolean;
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
    case 'go':
      return `+${formatMoney(GO_BONUS)}`;
    case 'jail':
      return '3 LƯỢT';
    case 'worldcup':
      return '×2 THUÊ';
    case 'travel':
      return 'BAY NGAY';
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
    const targetY = hovered
      ? 0.11
      : isSelectableSpecial
        ? 0.055
        : isActive
          ? 0.025
          : 0;
    groupRef.current.position.y = THREE.MathUtils.lerp(
      groupRef.current.position.y,
      targetY,
      Math.min(1, delta * 14),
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

      {/* Owner Enamel Border Plaque + Mini Property Flag */}
      {owner && (
        <group>
          <mesh position={[0, 0.09, blockD / 2 + 0.016]} castShadow>
            <boxGeometry args={[blockW - 0.08, 0.14, 0.07]} />
            <meshStandardMaterial
              color={owner.color}
              roughness={0.3}
              metalness={0.12}
            />
          </mesh>
          <mesh position={[0, TILE_TOP_Y + 0.01, blockD / 2 - 0.09]}>
            <boxGeometry args={[blockW - 0.22, 0.02, 0.065]} />
            <meshStandardMaterial color={owner.color} roughness={0.28} />
          </mesh>
          {/* Cute miniature ownership corner pennant */}
          <group position={[blockW / 2 - 0.12, TILE_TOP_Y, -(blockD / 2 - 0.14)]}>
            <mesh position={[0, 0.12, 0]} castShadow>
              <cylinderGeometry args={[0.012, 0.012, 0.24, 6]} />
              <meshStandardMaterial color="#E8B84B" metalness={0.6} roughness={0.25} />
            </mesh>
            <mesh position={[0.055, 0.19, 0]} castShadow>
              <boxGeometry args={[0.11, 0.075, 0.016]} />
              <meshStandardMaterial color={owner.color} roughness={0.35} />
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
      {isBeach && <BeachUmbrella3D z={buildingZ} baseY={TILE_TOP_Y} />}

      {/* 3D Toy Houses (1..3) or Grand Miniature Landmark (4) on City Tiles */}
      {isProperty && houses > 0 && (
        <Building3D
          houses={houses}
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
          <>
            <Text
              position={[0, 0, -0.14]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.225}
              fontWeight={900}
              color="#2B1D16"
              anchorX="center"
              anchorY="middle"
              maxWidth={1.45}
              textAlign="center"
            >
              {tile.shortName.toUpperCase()}
            </Text>
            {specialBadge && (
              <Text
                position={[0, 0, 0.28]}
                rotation={[-Math.PI / 2, 0, 0]}
                fontSize={0.18}
                fontWeight={900}
                color={accentColor}
                anchorX="center"
                anchorY="middle"
              >
                {specialBadge}
              </Text>
            )}
          </>
        ) : isProperty ? (
          <>
            <Text
              position={[0, 0, -0.02]}
              rotation={[-Math.PI / 2, 0, 0]}
              fontSize={0.192}
              fontWeight={900}
              color="#FFFFFF"
              outlineWidth={0.02}
              outlineColor="#1E140E"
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
              fontSize={isLandmark || rentMultiplier > 1 ? 0.148 : 0.165}
              fontWeight={900}
              color={
                rentMultiplier > 1 || isLandmark ? '#FEF08A' : '#FFFDF7'
              }
              outlineWidth={0.017}
              outlineColor="#1E140E"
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

export const BoardMesh: React.FC<BoardMeshProps> = ({
  mapId,
  tiles,
  properties,
  players,
  turnNumber = 1,
  activeTileId,
  worldCupTileId,
  travelMode,
  worldCupMode,
  worldCupOwnerId,
  onSelectTile,
}) => {
  const halfBase = BOARD_BASE_SIZE / 2;
  const courtTexture = useMemo(() => createCenterCourtTexture(mapId), [mapId]);

  useEffect(() => {
    return () => {
      courtTexture.dispose();
    };
  }, [courtTexture]);

  const totalBoardWealth = useMemo(() => {
    return players
      .filter((p) => !p.bankrupt)
      .reduce((sum, p) => sum + calculateNetWorth(p, tiles, properties), 0);
  }, [players, tiles, properties]);

  return (
    <group>
      {/* Chunky Carved Warm Mahogany Wood Base Frame (#5C3D2E) */}
      <RoundedBox
        args={[BOARD_BASE_SIZE, BOARD_THICKNESS, BOARD_BASE_SIZE]}
        radius={0.28}
        smoothness={4}
        position={[0, -BOARD_THICKNESS / 2 + 0.02, 0]}
        receiveShadow
        castShadow
      >
        <meshStandardMaterial
          color="#5C3D2E"
          roughness={0.58}
          metalness={0.08}
        />
      </RoundedBox>

      {/* Stepped Lighter Walnut Sub-plinth */}
      <RoundedBox
        args={[BOARD_BASE_SIZE + 0.28, 0.18, BOARD_BASE_SIZE + 0.28]}
        radius={0.16}
        smoothness={4}
        position={[0, -BOARD_THICKNESS + 0.08, 0]}
        receiveShadow
      >
        <meshStandardMaterial color="#3E271C" roughness={0.68} />
      </RoundedBox>

      {/* Polished Warm Gold Brass Rim Molding around all 4 edges (replaces neon strips!) */}
      <mesh position={[0, 0.05, halfBase - 0.06]} castShadow>
        <boxGeometry args={[BOARD_BASE_SIZE - 0.26, 0.075, 0.095]} />
        <meshStandardMaterial color="#E5B44B" metalness={0.55} roughness={0.28} />
      </mesh>
      <mesh position={[halfBase - 0.06, 0.05, 0]} castShadow>
        <boxGeometry args={[0.095, 0.075, BOARD_BASE_SIZE - 0.26]} />
        <meshStandardMaterial color="#E5B44B" metalness={0.55} roughness={0.28} />
      </mesh>
      <mesh position={[0, 0.05, -(halfBase - 0.06)]} castShadow>
        <boxGeometry args={[BOARD_BASE_SIZE - 0.26, 0.075, 0.095]} />
        <meshStandardMaterial color="#E5B44B" metalness={0.55} roughness={0.28} />
      </mesh>
      <mesh position={[-(halfBase - 0.06), 0.05, 0]} castShadow>
        <boxGeometry args={[0.095, 0.075, BOARD_BASE_SIZE - 0.26]} />
        <meshStandardMaterial color="#E5B44B" metalness={0.55} roughness={0.28} />
      </mesh>

      {/* 4 Tiny Decorative Warm Street Lamps on the outer wooden rim midpoints */}
      <MiniStreetLamp position={[0, 0.06, halfBase - 0.08]} />
      <MiniStreetLamp position={[0, 0.06, -(halfBase - 0.08)]} />
      <MiniStreetLamp position={[halfBase - 0.08, 0.06, 0]} />
      <MiniStreetLamp position={[-(halfBase - 0.08), 0.06, 0]} />

      {/* Recessed Center Court (Coastal Blue Sea on Vietnam map, Warm Ivory on World map) */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <boxGeometry args={[8.32, 0.05, 8.32]} />
        <meshStandardMaterial
          map={courtTexture}
          roughness={mapId === 'vn' ? 0.35 : 0.62}
          metalness={mapId === 'vn' ? 0.08 : 0.04}
        />
      </mesh>

      {/* Miniature Sailboats floating on Vietnam map's coastal sea court (matching 2game.vn) */}
      {mapId === 'vn' && (
        <group>
          {[
            [-2.4, 2.3, 0.5],
            [2.5, -2.1, -0.8],
          ].map(([bx, bz, rot], idx) => (
            <group key={idx} position={[bx, 0.09, bz]} rotation={[0, rot, 0]}>
              <mesh castShadow>
                <boxGeometry args={[0.38, 0.09, 0.16]} />
                <meshStandardMaterial color="#B45309" roughness={0.6} />
              </mesh>
              <mesh position={[0.02, 0.24, 0]} castShadow>
                <coneGeometry args={[0.14, 0.34, 3]} />
                <meshStandardMaterial color={idx === 0 ? '#FFFDF7' : '#FDE047'} roughness={0.4} />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* Warm Gold Inner Court Trim Molding */}
      <mesh position={[0, 0.075, 4.14]}>
        <boxGeometry args={[8.32, 0.04, 0.07]} />
        <meshStandardMaterial color="#D9A13B" metalness={0.5} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.075, -4.14]}>
        <boxGeometry args={[8.32, 0.04, 0.07]} />
        <meshStandardMaterial color="#D9A13B" metalness={0.5} roughness={0.32} />
      </mesh>
      <mesh position={[4.14, 0.075, 0]}>
        <boxGeometry args={[0.07, 0.04, 8.32]} />
        <meshStandardMaterial color="#D9A13B" metalness={0.5} roughness={0.32} />
      </mesh>
      <mesh position={[-4.14, 0.075, 0]}>
        <boxGeometry args={[0.07, 0.04, 8.32]} />
        <meshStandardMaterial color="#D9A13B" metalness={0.5} roughness={0.32} />
      </mesh>

      {/* Center Embossed Title & Top Match Plaque (rotated +PI/4 to face camera horizontally) */}
      <group position={[0, 0.075, 0]} rotation={[0, Math.PI / 4, 0]}>
        {/* Sculpted Ivory & Wood Match Plaque at upper-center of court (Reference Image 2 signature!) */}
        <group position={[0, 0.14, -2.72]}>
          <RoundedBox
            args={[2.75, 0.24, 0.92]}
            radius={0.08}
            smoothness={3}
            castShadow
            receiveShadow
          >
            <meshStandardMaterial color="#5C3D2E" roughness={0.5} />
          </RoundedBox>
          <mesh position={[0, 0.122, 0]}>
            <boxGeometry args={[2.56, 0.015, 0.76]} />
            <meshStandardMaterial color="#FFF7E6" roughness={0.45} />
          </mesh>
          <Text
            position={[0, 0.14, -0.17]}
            rotation={[-Math.PI / 2, 0, 0]}
            fontSize={0.15}
            fontWeight={800}
            color="#92400E"
            anchorX="center"
            anchorY="middle"
          >
            {`${MAPS[mapId].name.toUpperCase()}  ·  LƯỢT ${turnNumber}`}
          </Text>
          <Text
            position={[0, 0.14, 0.15]}
            rotation={[-Math.PI / 2, 0, 0]}
            fontSize={0.27}
            fontWeight={900}
            color="#2B1D16"
            anchorX="center"
            anchorY="middle"
          >
            {formatMoney(totalBoardWealth)}
          </Text>
        </group>

        {/* Embossed Warm Bronze CỜ TỶ PHÚ watermark neatly above the 2 Dice */}
        <Text
          position={[0, 0.012, -1.52]}
          rotation={[-Math.PI / 2, 0, 0]}
          fontSize={0.56}
          fontWeight={900}
          letterSpacing={0.08}
          color="#8C6239"
          fillOpacity={0.42}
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
            onSelectTile={onSelectTile}
          />
        );
      })}
    </group>
  );
};
