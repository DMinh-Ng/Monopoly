import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { GameState } from '../../types/game';
import { BoardMesh } from './BoardMesh';
import { CashStacks3D } from './CashStacks3D';
import { Character3D, PlayerMoveTiming } from './Character3D';
import { Dice3D } from './Dice3D';
import { GameFeelParticles3D } from './GameFeelParticles3D';
import { MiniatureWorld3D } from './MiniatureWorld3D';

export type { PlayerMoveTiming };

export interface CameraPulseEvent {
  id: number;
  kind: 'dice' | 'landmark';
  /** Wall-clock performance.now() timestamp when this pulse actually began */
  startedAtMs?: number;
}

interface Board3DSceneProps {
  state: GameState;
  botSpeed: 1 | 2;
  travelMode: boolean;
  worldCupMode: boolean;
  worldCupOwnerId: string | null;
  cameraPulse: CameraPulseEvent | null;
  playerMoveTimingRef?: React.MutableRefObject<Record<string, PlayerMoveTiming>>;
  onSelectTile: (tileId: number) => void;
}

const DESKTOP_CAM = { pos: new THREE.Vector3(0, 8.6, 9.0), fov: 36 };
const COMPACT_CAM = { pos: new THREE.Vector3(0, 12.5, 13.0), fov: 38 };
const CAM_LOOKAT = new THREE.Vector3(0, -0.1, 0);
// Larger world scale so the 32-tile diamond board fills the viewport richly like 360mobi
const WORLD_SCALE = 0.565;

const ResponsiveCamera: React.FC<{
  pulse: CameraPulseEvent | null;
  reducedMotion: boolean;
}> = ({ pulse, reducedMotion }) => {
  const { camera, size } = useThree();
  const pulseState = useRef<{
    kind: 'dice' | 'landmark' | null;
    startMs: number;
    durationMs: number;
  }>({
    kind: null,
    startMs: 0,
    durationMs: 312,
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
      const durationMs = pulse.kind === 'landmark' ? 455 : 312;
      const startMs = pulse.startedAtMs ?? performance.now();
      if (performance.now() - startMs < durationMs) {
        pulseState.current = { kind: pulse.kind, startMs, durationMs };
      } else {
        pulseState.current = { kind: null, startMs: 0, durationMs };
      }
    }
  }, [pulse, reducedMotion]);

  useFrame((_, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const p = pulseState.current;
    const t =
      p.kind !== null
        ? Math.min(1, Math.max(0, (performance.now() - p.startMs) / p.durationMs))
        : 1;

    if (!reducedMotion && p.kind && t < 1) {
      const decay = 1 - t;

      if (p.kind === 'dice') {
        const shakeX = Math.sin(t * 36) * 0.04 * decay;
        const shakeY = Math.cos(t * 30) * 0.03 * decay;
        camera.position.set(
          preset.pos.x + shakeX,
          preset.pos.y + shakeY,
          preset.pos.z,
        );
      } else {
        const zoom = Math.sin(t * Math.PI) * 0.45;
        camera.position.set(
          preset.pos.x,
          preset.pos.y - zoom * 0.69,
          preset.pos.z - zoom * 0.72,
        );
      }
      camera.lookAt(CAM_LOOKAT);
    } else {
      if (p.kind && t >= 1) p.kind = null;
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
  playerMoveTimingRef,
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
  const matchKey = state.matchId ?? 'm0';

  const tileBounceRef = useRef<Float32Array>(new Float32Array(32));
  const moveGateTimeRef = useRef<number>(0);
  const lastOnlineDicePulseRef = useRef<number>(0);

  if (
    cameraPulse?.kind === 'dice' &&
    cameraPulse.id !== lastOnlineDicePulseRef.current
  ) {
    lastOnlineDicePulseRef.current = cameraPulse.id;
    // In Online mode (where turnPhase doesn't enter 'rolling'), hold character walk until dice land & show pips
    if (state.turnPhase !== 'rolling') {
      const baseStart = cameraPulse.startedAtMs ?? performance.now();
      moveGateTimeRef.current = baseStart + Math.round(780 / botSpeed);
    }
  }

  useEffect(() => {
    tileBounceRef.current.fill(0);
    moveGateTimeRef.current = 0;
  }, [matchKey]);

  const handleTileStep = useCallback((tileId: number) => {
    if (tileId >= 0 && tileId < tileBounceRef.current.length) {
      tileBounceRef.current[tileId] = 1;
    }
  }, []);

  return (
    <div
      className="fixed inset-0 z-0 w-screen h-screen bg-[#5F9D4C]"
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
        {/* Sunlit Lush Meadow Atmosphere with Soft Distant Horizon Fog (never blurs board!) */}
        <color attach="background" args={['#5F9D4C']} />
        <fog attach="fog" args={['#69A655', 46, 98]} />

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
        <hemisphereLight args={['#FFFBEB', '#5A8D4C', 0.72]} />

        {/* Warm Slanted Golden Sunlight Key Directional Light casting soft shadows across full diorama */}
        <directionalLight
          position={[13, 18, 10]}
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

        {/* Gentle Cool-Sky Opposite Fill Light for rich miniature readability */}
        <directionalLight position={[-10, 11, -8]} intensity={0.44} color="#E0F2FE" />

        {/* Soft Natural Ground Contact Shadows */}
        <ContactShadows
          position={[0, -0.28, 0]}
          opacity={0.4}
          scale={16}
          blur={2.2}
          far={4}
          color="#2C4A22"
        />

        <Suspense fallback={null}>
          <group scale={WORLD_SCALE}>
            {/* Vintage Illustrated World-Map Tabletop + Miniature Peripheral Diorama */}
            <MiniatureWorld3D />

            {/* 32-Tile 9x9 Diamond Miniature Board + Aligned Outer Cash Trays */}
            <group rotation={[0, -Math.PI / 4, 0]}>
              <BoardMesh
                key={`board-${matchKey}`}
                mapId={state.mapId}
                tiles={state.tiles}
                properties={state.properties}
                players={state.players}
                turnNumber={state.turnNumber}
                showTurnPlaque
                isGameOver={
                  state.winnerId !== null || state.turnPhase === 'game_over'
                }
                activeTileId={activeTileId}
                worldCupTileId={state.worldCupTileId}
                travelMode={travelMode}
                worldCupMode={worldCupMode}
                worldCupOwnerId={worldCupOwnerId}
                tileBounceRef={tileBounceRef}
                onSelectTile={onSelectTile}
              />

              {activePlayers.map((player) => {
                const sameTile = activePlayers.filter(
                  (other) => other.position === player.position,
                );
                const slotIndex = sameTile.findIndex((o) => o.id === player.id);
                return (
                  <Character3D
                    key={`${player.id}-${matchKey}`}
                    player={player}
                    slotIndex={slotIndex}
                    slotCount={sameTile.length}
                    isCurrentTurn={currentPlayer?.id === player.id}
                    botSpeed={botSpeed}
                    moveGateTimeRef={moveGateTimeRef}
                    playerMoveTimingRef={playerMoveTimingRef}
                    onTileStep={handleTileStep}
                  />
                );
              })}

              {/* 3D Stacked Cash Bundles aligned horizontally parallel to the 4 outer edges */}
              <CashStacks3D players={state.players} />
            </group>

            {/* 2 Bold Oversized (+50%) Glossy Toy 3D Dice arcing from outside board into Ha Long Bay water court */}
            <group position={[0, 0.04, 0.34]} scale={[1.47, 1.47, 1.47]}>
              <Dice3D
                values={state.dice}
                rolling={state.turnPhase === 'rolling'}
                rollTriggerId={cameraPulse?.kind === 'dice' ? cameraPulse.id : 0}
                rollStartMs={cameraPulse?.kind === 'dice' ? cameraPulse.startedAtMs : undefined}
                throwerSeatIndex={state.currentPlayerIndex}
                botSpeed={botSpeed}
              />
            </group>

            {/* Joyful Sparkle Burst Particles on Dice Roll / Landmark Build */}
            {!reducedMotion && (
              <GameFeelParticles3D
                pulseId={cameraPulse?.id ?? null}
                pulseKind={cameraPulse?.kind ?? null}
                pulseStartMs={cameraPulse?.startedAtMs ?? null}
              />
            )}
          </group>
        </Suspense>

        <ResponsiveCamera pulse={cameraPulse} reducedMotion={reducedMotion} />
      </Canvas>
    </div>
  );
};
