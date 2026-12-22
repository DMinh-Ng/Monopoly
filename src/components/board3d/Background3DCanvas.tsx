import React, { Suspense, useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { MAPS } from '../../data/maps';
import { createInitialProperties } from '../../engine/rules';
import { MapId, Player } from '../../types/game';
import { BoardMesh } from './BoardMesh';
import { CashStacks3D } from './CashStacks3D';
import { MiniatureWorld3D } from './MiniatureWorld3D';

interface Background3DCanvasProps {
  mapId?: MapId;
  /** 'landing' = sharp 3D + hero dice; 'map' = sharp 3D + light bg-black/25; 'card' = soft veil behind forms */
  mode?: 'landing' | 'map' | 'card';
}

const DEMO_PLAYERS: Player[] = [
  {
    id: 'demo-1',
    name: 'P1',
    isBot: false,
    color: '#f59e0b',
    icon: 'crown',
    cash: 12000,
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
    cash: 9500,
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
    cash: 10500,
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
    cash: 11800,
    position: 24,
    passStartCount: 2,
    inJail: false,
    jailTurns: 0,
    jailFreeCards: 0,
    pendingTravel: false,
    bankrupt: false,
  },
];

const HERO_DIE_SIZE = 1.48;
const HERO_HALF = HERO_DIE_SIZE / 2;
const HERO_PIP_OFFSET = HERO_HALF + 0.012;
const HERO_PIP_SPREAD = 0.36;

const FACE_PIPS: Record<number, [number, number][]> = {
  1: [[0, 0]],
  2: [
    [-1, -1],
    [1, 1],
  ],
  3: [
    [-1, -1],
    [0, 0],
    [1, 1],
  ],
  4: [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ],
  5: [
    [-1, -1],
    [1, -1],
    [0, 0],
    [-1, 1],
    [1, 1],
  ],
  6: [
    [-1, -1],
    [1, -1],
    [-1, 0],
    [1, 0],
    [-1, 1],
    [1, 1],
  ],
};

const HeroDieFacePips: React.FC<{
  value: number;
  position: [number, number, number];
  rotation: [number, number, number];
  pipColor: string;
  pipMetalness: number;
  pipRoughness: number;
}> = ({ value, position, rotation, pipColor, pipMetalness, pipRoughness }) => {
  const coords = FACE_PIPS[value] ?? [];
  return (
    <group position={position} rotation={rotation}>
      {coords.map(([u, v], i) => (
        <mesh key={i} position={[u * HERO_PIP_SPREAD, 0, v * HERO_PIP_SPREAD]}>
          <cylinderGeometry args={[0.12, 0.12, 0.03, 18]} />
          <meshStandardMaterial
            color={pipColor}
            metalness={pipMetalness}
            roughness={pipRoughness}
          />
        </mesh>
      ))}
    </group>
  );
};

/** Single sculpted 3D hero die (either Pearl-Ivory w/ Gold pips or Solid Gold w/ Ivory pips) */
const SculptedHeroDie: React.FC<{
  variant: 'ivory' | 'gold';
  basePos: [number, number, number];
  baseRot: [number, number, number];
  phaseOffset: number;
  reducedMotion: boolean;
}> = ({ variant, basePos, baseRot, phaseOffset, reducedMotion }) => {
  const ref = useRef<THREE.Group>(null);
  const isGold = variant === 'gold';

  useFrame((state) => {
    if (!ref.current) return;
    if (reducedMotion) {
      ref.current.position.set(basePos[0], basePos[1], basePos[2]);
      ref.current.rotation.set(baseRot[0], baseRot[1], baseRot[2]);
      return;
    }
    const t = state.clock.elapsedTime + phaseOffset;
    ref.current.position.set(
      basePos[0],
      basePos[1] + Math.sin(t * 1.45) * 0.18,
      basePos[2],
    );
    ref.current.rotation.set(
      baseRot[0] + Math.sin(t * 0.85) * 0.14,
      baseRot[1] + Math.cos(t * 0.7) * 0.18,
      baseRot[2] + Math.sin(t * 0.95) * 0.1,
    );
  });

  const bodyColor = isGold ? '#F5B82E' : '#FFFDF6';
  const bodyMetalness = isGold ? 0.84 : 0.04;
  const bodyRoughness = isGold ? 0.18 : 0.15;
  const pipColor = isGold ? '#FFFBEB' : '#D99824';
  const pipMetalness = isGold ? 0.12 : 0.82;
  const pipRoughness = isGold ? 0.2 : 0.18;

  return (
    <group ref={ref} position={basePos} rotation={baseRot}>
      <RoundedBox
        args={[HERO_DIE_SIZE, HERO_DIE_SIZE, HERO_DIE_SIZE]}
        radius={0.26}
        smoothness={5}
        castShadow
        receiveShadow
      >
        <meshStandardMaterial
          color={bodyColor}
          metalness={bodyMetalness}
          roughness={bodyRoughness}
          envMapIntensity={isGold ? 1.55 : 1.15}
        />
      </RoundedBox>

      {/* All 6 Faces with matching sculpted 3D pips */}
      <HeroDieFacePips value={4} position={[0, HERO_PIP_OFFSET, 0]} rotation={[0, 0, 0]} pipColor={pipColor} pipMetalness={pipMetalness} pipRoughness={pipRoughness} />
      <HeroDieFacePips value={3} position={[0, -HERO_PIP_OFFSET, 0]} rotation={[Math.PI, 0, 0]} pipColor={pipColor} pipMetalness={pipMetalness} pipRoughness={pipRoughness} />
      <HeroDieFacePips value={6} position={[0, 0, HERO_PIP_OFFSET]} rotation={[Math.PI / 2, 0, 0]} pipColor={pipColor} pipMetalness={pipMetalness} pipRoughness={pipRoughness} />
      <HeroDieFacePips value={1} position={[0, 0, -HERO_PIP_OFFSET]} rotation={[-Math.PI / 2, 0, 0]} pipColor={pipColor} pipMetalness={pipMetalness} pipRoughness={pipRoughness} />
      <HeroDieFacePips value={5} position={[HERO_PIP_OFFSET, 0, 0]} rotation={[0, 0, -Math.PI / 2]} pipColor={pipColor} pipMetalness={pipMetalness} pipRoughness={pipRoughness} />
      <HeroDieFacePips value={2} position={[-HERO_PIP_OFFSET, 0, 0]} rotation={[0, 0, Math.PI / 2]} pipColor={pipColor} pipMetalness={pipMetalness} pipRoughness={pipRoughness} />
    </group>
  );
};

/** Pair of real Three.js 3D dice (Pearl-Ivory & Gleaming Gold) hovering naturally over the board */
const HeroFloatingDice3D: React.FC<{ reducedMotion: boolean }> = ({
  reducedMotion,
}) => (
  <group position={[0, 0.2, 0.35]}>
    <SculptedHeroDie
      variant="ivory"
      basePos={[-1.12, 1.48, 0.65]}
      baseRot={[0.42, 0.58, -0.26]}
      phaseOffset={0}
      reducedMotion={reducedMotion}
    />
    <SculptedHeroDie
      variant="gold"
      basePos={[1.15, 2.02, -0.35]}
      baseRot={[0.35, -0.52, 0.32]}
      phaseOffset={1.9}
      reducedMotion={reducedMotion}
    />
  </group>
);

const SlowlyRotatingBoard: React.FC<{
  mapId: MapId;
  reducedMotion: boolean;
}> = ({ mapId, reducedMotion }) => {
  const ref = useRef<THREE.Group>(null);
  const tiles = MAPS[mapId].tiles;

  const demoProps = useMemo(() => {
    const p = createInitialProperties(tiles);
    p[1] = { ownerId: 'demo-4', houses: 2, rentBoost: 1 };
    p[3] = { ownerId: 'demo-1', houses: 4, rentBoost: 1 };
    p[6] = { ownerId: 'demo-2', houses: 1, rentBoost: 1 };
    p[9] = { ownerId: 'demo-2', houses: 4, rentBoost: 1 };
    p[11] = { ownerId: 'demo-3', houses: 2, rentBoost: 1 };
    p[15] = { ownerId: 'demo-4', houses: 3, rentBoost: 1 };
    p[19] = { ownerId: 'demo-1', houses: 2, rentBoost: 1 };
    p[23] = { ownerId: 'demo-1', houses: 4, rentBoost: 1 };
    p[27] = { ownerId: 'demo-2', houses: 4, rentBoost: 1 };
    p[29] = { ownerId: 'demo-3', houses: 4, rentBoost: 1 };
    p[31] = { ownerId: 'demo-4', houses: 4, rentBoost: 1 };
    return p;
  }, [tiles]);

  useFrame((_, rawDelta) => {
    if (ref.current && !reducedMotion) {
      ref.current.rotation.y += Math.min(rawDelta, 0.05) * 0.075;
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

const LandingCameraRig: React.FC<{ isLanding: boolean }> = ({ isLanding }) => {
  const { camera } = useThree();
  const targetPos = useMemo(
    () =>
      isLanding
        ? new THREE.Vector3(0, 8.8, 10.6)
        : new THREE.Vector3(0, 11.8, 13.8),
    [isLanding],
  );
  const lookTarget = useMemo(
    () =>
      isLanding
        ? new THREE.Vector3(0, 0.25, 0.15)
        : new THREE.Vector3(0, -0.1, 0),
    [isLanding],
  );

  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    camera.position.lerp(targetPos, Math.min(1, dt * 4.5));
    camera.lookAt(lookTarget);
  });

  return null;
};

export const Background3DCanvas: React.FC<Background3DCanvasProps> = ({
  mapId = 'vn',
  mode = 'card',
}) => {
  const isLanding = mode === 'landing';
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onChange = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return (
    <div className="fixed inset-0 z-0 w-screen h-screen pointer-events-none bg-[#5F9D4C]">
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{
          position: isLanding ? [0, 8.8, 10.6] : [0, 11.8, 13.8],
          fov: 38,
          near: 0.1,
          far: 90,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.08,
        }}
      >
        <color attach="background" args={['#5F9D4C']} />
        <fog attach="fog" args={['#69A655', 34, 72]} />

        <Environment resolution={256} frames={1}>
          <Lightformer
            form="ring"
            intensity={1.75}
            position={[0, 14, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={16}
            color="#FFF9EC"
          />
          <Lightformer
            form="rect"
            intensity={1.55}
            position={[10, 9, 9]}
            rotation={[0, -Math.PI / 3, 0]}
            scale={[12, 6, 1]}
            color="#FFE4A8"
          />
          <Lightformer
            form="rect"
            intensity={1.05}
            position={[-11, 7, -6]}
            rotation={[0, Math.PI / 3, 0]}
            scale={[12, 5, 1]}
            color="#E0F2FE"
          />
        </Environment>

        <ambientLight intensity={0.62} color="#FFF8EB" />
        <hemisphereLight args={['#FFFDF2', '#4F8A47', 0.72]} />
        <directionalLight
          position={[12, 18, 10]}
          intensity={1.58}
          color="#FFF3D6"
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-left={-18}
          shadow-camera-right={18}
          shadow-camera-top={18}
          shadow-camera-bottom={-18}
          shadow-camera-near={3}
          shadow-camera-far={48}
          shadow-bias={-0.0003}
          shadow-radius={3.2}
        />
        <directionalLight position={[-9, 10, -7]} intensity={0.45} color="#E0F2FE" />

        <ContactShadows
          position={[0, -0.08, 0]}
          opacity={0.34}
          scale={15}
          blur={2.4}
          far={5}
          color="#1D3E24"
        />

        <Suspense fallback={null}>
          <MiniatureWorld3D />
          <SlowlyRotatingBoard mapId={mapId} reducedMotion={reducedMotion} />
          {isLanding && <HeroFloatingDice3D reducedMotion={reducedMotion} />}
        </Suspense>

        <LandingCameraRig isLanding={isLanding} />
      </Canvas>

      {/* Landing: whisper-soft corner vignette; Map: crisp unblurred bg-black/25; Cards: subtle soft veil */}
      {mode === 'landing' ? (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 72% 68% at 50% 48%, rgba(255,255,255,0) 56%, rgba(28, 22, 10, 0.34) 100%)',
          }}
        />
      ) : mode === 'map' ? (
        <div className="absolute inset-0 pointer-events-none bg-black/25" />
      ) : (
        <div className="absolute inset-0 pointer-events-none bg-[#1F150B]/28" />
      )}
    </div>
  );
};
