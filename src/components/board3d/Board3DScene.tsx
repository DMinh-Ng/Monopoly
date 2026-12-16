import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { GameState } from '../../types/game';
import { BoardMesh } from './BoardMesh';
import { CashStacks3D } from './CashStacks3D';
import { Character3D } from './Character3D';
import { Dice3D } from './Dice3D';
import { GameFeelParticles3D } from './GameFeelParticles3D';
import { MiniatureWorld3D } from './MiniatureWorld3D';

export interface CameraPulseEvent {
  id: number;
  kind: 'dice' | 'landmark';
}

interface Board3DSceneProps {
  state: GameState;
  botSpeed: 1 | 2;
  travelMode: boolean;
  worldCupMode: boolean;
  worldCupOwnerId: string | null;
  cameraPulse: CameraPulseEvent | null;
  onSelectTile: (tileId: number) => void;
}

const DESKTOP_CAM = { pos: new THREE.Vector3(0, 8.6, 9.0), fov: 36 };
const COMPACT_CAM = { pos: new THREE.Vector3(0, 12.5, 13.0), fov: 38 };
const CAM_LOOKAT = new THREE.Vector3(0, -0.1, 0);
// Larger world scale so the 32-tile diamond board fills ~85–90% viewport & every tile/house/landmark pops clearly
const WORLD_SCALE = 0.54;

const ResponsiveCamera: React.FC<{
  pulse: CameraPulseEvent | null;
  reducedMotion: boolean;
}> = ({ pulse, reducedMotion }) => {
  const { camera, size } = useThree();
  const pulseState = useRef<{ kind: 'dice' | 'landmark' | null; t: number }>({
    kind: null,
    t: 1,
  });

  const preset = size.width >= 1024 ? DESKTOP_CAM : COMPACT_CAM;

  useEffect(() => {
    camera.position.copy(preset.pos);
    if (camera instanceof THREE.PerspectiveCamera) {
      camera.fov = preset.fov;
    }
    camera.lookAt(CAM_LOOKAT);
    camera.updateProjectionMatrix();
  }, [camera, preset]);

  useEffect(() => {
    if (pulse && !reducedMotion) {
      pulseState.current = { kind: pulse.kind, t: 0 };
    }
  }, [pulse, reducedMotion]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const p = pulseState.current;

    if (!reducedMotion && p.kind && p.t < 1) {
      const speed = p.kind === 'landmark' ? 2.2 : 3.2;
      p.t = Math.min(1, p.t + delta * speed);
      const decay = 1 - p.t;

      if (p.kind === 'dice') {
        const shakeX = Math.sin(p.t * 36) * 0.04 * decay;
        const shakeY = Math.cos(p.t * 30) * 0.03 * decay;
        camera.position.set(
          preset.pos.x + shakeX,
          preset.pos.y + shakeY,
          preset.pos.z,
        );
      } else {
        const zoom = Math.sin(p.t * Math.PI) * 0.45;
        camera.position.set(
          preset.pos.x,
          preset.pos.y - zoom * 0.69,
          preset.pos.z - zoom * 0.72,
        );
      }
      camera.lookAt(CAM_LOOKAT);
    } else {
      camera.position.lerp(preset.pos, Math.min(1, delta * 10));
      camera.lookAt(CAM_LOOKAT);
    }
  });

  return null;
};

export const Board3DScene: React.FC<Board3DSceneProps> = ({
  state,
  botSpeed,
  travelMode,
  worldCupMode,
  worldCupOwnerId,
  cameraPulse,
  onSelectTile,
}) => {
  // Reactive prefers-reduced-motion support (Three.js Pro Max rule #49)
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

  const currentPlayer = state.players[state.currentPlayerIndex];
  const activeTileId =
    currentPlayer && !currentPlayer.bankrupt ? currentPlayer.position : null;

  const activePlayers = state.players.filter((p) => !p.bankrupt);

  return (
    <div
      className="fixed inset-0 z-0 w-screen h-screen bg-[#D8C5A5]"
      role="img"
      aria-label="Bàn cờ 3D Cờ Tỷ Phú phong cách thế giới thu nhỏ"
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{
          position: [0, 8.6, 9.0],
          fov: 36,
          near: 0.1,
          far: 100,
        }}
        gl={{
          antialias: true,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.06,
        }}
      >
        {/* Warm Sunlit Parchment Atmosphere — ZERO Dark Neon Cyberpunk! */}
        <color attach="background" args={['#D8C5A5']} />
        <fog attach="fog" args={['#D8C5A5', 52, 108]} />

        {/* Warm Daylight Toy-Studio Environment Reflections */}
        <Environment resolution={256} frames={1}>
          <Lightformer
            form="ring"
            intensity={1.65}
            position={[0, 14, 0]}
            rotation={[Math.PI / 2, 0, 0]}
            scale={16}
            color="#FFF8EB"
          />
          <Lightformer
            form="rect"
            intensity={1.35}
            position={[12, 8, 8]}
            rotation={[0, -Math.PI / 3, 0]}
            scale={[12, 6, 1]}
            color="#FFE4B5"
          />
          <Lightformer
            form="rect"
            intensity={0.95}
            position={[-12, 7, -6]}
            rotation={[0, Math.PI / 3, 0]}
            scale={[12, 5, 1]}
            color="#DBEAFE"
          />
        </Environment>

        {/* Soft Ambient + Sky-Ground Hemisphere Light */}
        <ambientLight intensity={0.62} color="#FFF7E8" />
        <hemisphereLight args={['#FFFBEB', '#9C7A54', 0.68]} />

        {/* Warm Sunlight Key Directional Light with Soft Shadows */}
        <directionalLight
          position={[11, 20, 11]}
          intensity={1.48}
          color="#FFF3D6"
          castShadow
          shadow-mapSize-width={2048}
          shadow-mapSize-height={2048}
          shadow-camera-left={-14}
          shadow-camera-right={14}
          shadow-camera-top={14}
          shadow-camera-bottom={-14}
          shadow-camera-near={4}
          shadow-camera-far={44}
          shadow-bias={-0.0003}
          shadow-radius={3}
        />

        {/* Gentle Cool-Sky Opposite Fill Light for rich miniature readability */}
        <directionalLight position={[-10, 11, -8]} intensity={0.44} color="#E0F2FE" />

        {/* Soft Natural Ground Contact Shadows */}
        <ContactShadows
          position={[0, -0.28, 0]}
          opacity={0.44}
          scale={16}
          blur={2.2}
          far={4}
          color="#4A321C"
        />

        <Suspense fallback={null}>
          <group scale={WORLD_SCALE}>
            {/* Vintage Illustrated World-Map Tabletop + Miniature Peripheral Diorama */}
            <MiniatureWorld3D />

            {/* 32-Tile 9x9 Diamond Miniature Board */}
            <group rotation={[0, -Math.PI / 4, 0]}>
              <BoardMesh
                mapId={state.mapId}
                tiles={state.tiles}
                properties={state.properties}
                players={state.players}
                turnNumber={state.turnNumber}
                activeTileId={activeTileId}
                worldCupTileId={state.worldCupTileId}
                travelMode={travelMode}
                worldCupMode={worldCupMode}
                worldCupOwnerId={worldCupOwnerId}
                onSelectTile={onSelectTile}
              />

              {activePlayers.map((player) => {
                const sameTile = activePlayers.filter(
                  (other) => other.position === player.position,
                );
                const slotIndex = sameTile.findIndex((o) => o.id === player.id);
                return (
                  <Character3D
                    key={player.id}
                    player={player}
                    slotIndex={slotIndex}
                    slotCount={sameTile.length}
                    isCurrentTurn={currentPlayer?.id === player.id}
                    botSpeed={botSpeed}
                  />
                );
              })}
            </group>

            {/* 3D Stacked Cash Bundles outside the 4 corners */}
            <CashStacks3D players={state.players} />

            {/* 2 Glossy Toy 3D Dice inside center court */}
            <group position={[0, 0.02, 0.05]}>
              <Dice3D
                values={state.dice}
                rolling={state.turnPhase === 'rolling'}
              />
            </group>

            {/* Joyful Sparkle Burst Particles on Dice Roll / Landmark Build */}
            {!reducedMotion && (
              <GameFeelParticles3D
                pulseId={cameraPulse?.id ?? null}
                pulseKind={cameraPulse?.kind ?? null}
              />
            )}
          </group>
        </Suspense>

        <ResponsiveCamera pulse={cameraPulse} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
};
