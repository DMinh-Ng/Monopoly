import React, { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { MAPS } from '../../data/maps';
import { createInitialProperties } from '../../engine/rules';
import { MapId, Player } from '../../types/game';
import { BoardMesh } from './BoardMesh';
import { CashStacks3D } from './CashStacks3D';
import { MiniatureWorld3D } from './MiniatureWorld3D';

interface Background3DCanvasProps {
  mapId?: MapId;
}

const DEMO_PLAYERS: Player[] = [
  {
    id: 'demo-1',
    name: 'P1',
    isBot: false,
    color: '#f59e0b',
    icon: 'crown',
    cash: 10000,
    position: 0,
    passStartCount: 2,
    inJail: false,
    jailTurns: 0,
    jailFreeCards: 0,
    pendingTravel: false,
    bankrupt: false,
  },
  {
    id: 'demo-2',
    name: 'P2',
    isBot: true,
    color: '#38bdf8',
    icon: 'rocket',
    cash: 8500,
    position: 8,
    passStartCount: 2,
    inJail: false,
    jailTurns: 0,
    jailFreeCards: 0,
    pendingTravel: false,
    bankrupt: false,
  },
  {
    id: 'demo-3',
    name: 'P3',
    isBot: true,
    color: '#f43f5e',
    icon: 'car',
    cash: 9200,
    position: 16,
    passStartCount: 2,
    inJail: false,
    jailTurns: 0,
    jailFreeCards: 0,
    pendingTravel: false,
    bankrupt: false,
  },
  {
    id: 'demo-4',
    name: 'P4',
    isBot: true,
    color: '#10b981',
    icon: 'ship',
    cash: 11400,
    position: 24,
    passStartCount: 2,
    inJail: false,
    jailTurns: 0,
    jailFreeCards: 0,
    pendingTravel: false,
    bankrupt: false,
  },
];

const SlowlyRotatingBoard: React.FC<{ mapId: MapId }> = ({ mapId }) => {
  const ref = useRef<THREE.Group>(null);
  const tiles = MAPS[mapId].tiles;

  const demoProps = useMemo(() => {
    const p = createInitialProperties(tiles);
    p[3] = { ownerId: 'demo-1', houses: 4, rentBoost: 1 };
    p[9] = { ownerId: 'demo-2', houses: 4, rentBoost: 1 };
    p[15] = { ownerId: 'demo-4', houses: 3, rentBoost: 1 };
    p[23] = { ownerId: 'demo-1', houses: 4, rentBoost: 1 };
    p[27] = { ownerId: 'demo-2', houses: 4, rentBoost: 1 };
    p[29] = { ownerId: 'demo-3', houses: 4, rentBoost: 1 };
    p[31] = { ownerId: 'demo-4', houses: 4, rentBoost: 1 };
    return p;
  }, [tiles]);

  useFrame((_, rawDelta) => {
    if (ref.current) {
      ref.current.rotation.y += Math.min(rawDelta, 0.05) * 0.11;
    }
  });

  return (
    <group ref={ref} rotation={[0, -Math.PI / 4, 0]}>
      <BoardMesh
        mapId={mapId}
        tiles={tiles}
        properties={demoProps}
        players={DEMO_PLAYERS}
        turnNumber={8}
        activeTileId={null}
        worldCupTileId={31}
        travelMode={false}
        worldCupMode={false}
        worldCupOwnerId={null}
      />
      <CashStacks3D players={DEMO_PLAYERS} />
    </group>
  );
};

export const Background3DCanvas: React.FC<Background3DCanvasProps> = ({
  mapId = 'vn',
}) => {
  return (
    <div className="fixed inset-0 z-0 w-screen h-screen pointer-events-none bg-[#D8C5A5]">
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 12.2, 14.2], fov: 40, near: 0.1, far: 80 }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
        }}
      >
        <color attach="background" args={['#D8C5A5']} />
        <fog attach="fog" args={['#D8C5A5', 22, 48]} />

        <Environment resolution={128} frames={1}>
          <Lightformer
            form="ring"
            intensity={1.5}
            position={[0, 12, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={15}
            color="#FFF8EB"
          />
          <Lightformer
            form="rect"
            intensity={1.2}
            position={[10, 8, 8]}
            scale={[10, 5, 1]}
            color="#FFE4B5"
          />
        </Environment>

        <ambientLight intensity={0.65} color="#FFF7E8" />
        <hemisphereLight args={['#FFFBEB', '#9C7A54', 0.65]} />
        <directionalLight position={[10, 18, 10]} intensity={1.35} color="#FFF3D6" />

        <Suspense fallback={null}>
          <MiniatureWorld3D />
          <SlowlyRotatingBoard mapId={mapId} />
        </Suspense>
      </Canvas>

      {/* Warm Soft Sunlit Vignette behind Start/Map/Setup Cards */}
      <div className="absolute inset-0 bg-gradient-to-b from-[#2B1D16]/45 via-[#3B2618]/25 to-[#2B1D16]/55 backdrop-blur-[3px]" />
    </div>
  );
};
