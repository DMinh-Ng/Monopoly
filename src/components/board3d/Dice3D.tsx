import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

interface Dice3DProps {
  values: [number, number];
  rolling: boolean;
  rollTriggerId?: number;
  rollStartMs?: number;
  throwerSeatIndex?: number;
  botSpeed?: 1 | 2;
}

const DIE_SIZE = 0.92;
const HALF = DIE_SIZE / 2;
const PIP_OFFSET = HALF + 0.008;
const PIP_SPREAD = 0.23;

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

function getTargetQuaternion(faceValue: number, yaw: number): THREE.Quaternion {
  const faceEuler = new THREE.Euler(0, 0, 0);
  switch (faceValue) {
    case 1:
      faceEuler.set(0, 0, 0);
      break;
    case 2:
      faceEuler.set(-Math.PI / 2, 0, 0);
      break;
    case 3:
      faceEuler.set(0, 0, Math.PI / 2);
      break;
    case 4:
      faceEuler.set(0, 0, -Math.PI / 2);
      break;
    case 5:
      faceEuler.set(Math.PI / 2, 0, 0);
      break;
    case 6:
    default:
      faceEuler.set(Math.PI, 0, 0);
      break;
  }
  const qFace = new THREE.Quaternion().setFromEuler(faceEuler);
  const qYaw = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 1, 0),
    yaw,
  );
  return qYaw.multiply(qFace);
}

const FacePips: React.FC<{
  value: number;
  position: [number, number, number];
  rotation: [number, number, number];
  pipColor: string;
}> = ({ value, position, rotation, pipColor }) => {
  const coords = FACE_PIPS[value] ?? [];
  const isAce = value === 1;

  return (
    <group position={position} rotation={rotation}>
      {coords.map(([u, v], i) => (
        <mesh key={i} position={[u * PIP_SPREAD, 0, v * PIP_SPREAD]}>
          <cylinderGeometry
            args={[isAce ? 0.125 : 0.08, isAce ? 0.125 : 0.08, 0.018, 16]}
          />
          <meshStandardMaterial
            color={isAce ? '#DC2626' : pipColor}
            roughness={0.28}
          />
        </mesh>
      ))}
    </group>
  );
};

interface SingleDieProps {
  value: number;
  rolling: boolean;
  rollTriggerId: number;
  rollStartMs?: number;
  throwOrigin: [number, number, number];
  restPos: [number, number, number];
  yaw: number;
  bodyColor: string;
  pipColor: string;
  spinSeed: number;
  botSpeed: 1 | 2;
}

const SingleDie3D: React.FC<SingleDieProps> = ({
  value,
  rolling,
  rollTriggerId,
  rollStartMs,
  throwOrigin,
  restPos,
  yaw,
  bodyColor,
  pipColor,
  spinSeed,
  botSpeed,
}) => {
  const meshGroupRef = useRef<THREE.Group>(null);
  const rippleRef = useRef<THREE.Mesh>(null);
  const rippleMatRef = useRef<THREE.MeshBasicMaterial>(null);

  const targetQuat = useMemo(
    () => getTargetQuaternion(value, yaw),
    [value, yaw],
  );

  const throwRef = useRef({
    active: false,
    startMs: 0,
    durationMs: 720,
    startX: restPos[0],
    startY: restPos[1],
    startZ: restPos[2],
    spinX: 0,
    spinY: 0,
    spinZ: 0,
    rippleStartMs: null as number | null,
  });

  const lastTriggerRef = useRef<number>(rollTriggerId);
  const wasRollingRef = useRef<boolean>(rolling);

  useLayoutEffect(() => {
    if (meshGroupRef.current) {
      meshGroupRef.current.position.set(restPos[0], restPos[1], restPos[2]);
      meshGroupRef.current.quaternion.copy(targetQuat);
    }
    // Initialize resting pose once on mount; useFrame owns position & quaternion thereafter
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const triggerChanged =
      rollTriggerId !== 0 && rollTriggerId !== lastTriggerRef.current;
    const startedRolling = rolling && !wasRollingRef.current;

    if (triggerChanged || startedRolling) {
      const th = throwRef.current;
      const now = performance.now();
      const startMs = rollStartMs ?? now;
      const durationMs = Math.max(220, ((0.58 + (spinSeed > 1 ? 0.05 : 0)) / botSpeed) * 1000);

      if (now - startMs >= durationMs) {
        // Throw already finished while tab was hidden — snap directly to final face!
        th.active = false;
        th.rippleStartMs = null;
        if (meshGroupRef.current) {
          meshGroupRef.current.position.set(restPos[0], restPos[1], restPos[2]);
          meshGroupRef.current.quaternion.copy(targetQuat);
        }
      } else {
        th.active = true;
        th.startMs = startMs;
        th.durationMs = durationMs;
        th.startX = throwOrigin[0];
        th.startY = throwOrigin[1];
        th.startZ = throwOrigin[2];
        th.spinX = 14 + spinSeed * 3.2;
        th.spinY = 16 - spinSeed * 2.1;
        th.spinZ = 12 + spinSeed * 2.4;
        th.rippleStartMs = startMs + durationMs * 0.56;
      }
    }

    lastTriggerRef.current = rollTriggerId;
    wasRollingRef.current = rolling;
  }, [rolling, rollTriggerId, rollStartMs, throwOrigin, spinSeed, botSpeed, restPos, targetQuat]);

  useFrame((_, rawDelta) => {
    const g = meshGroupRef.current;
    if (!g) return;

    const delta = Math.min(rawDelta, 0.05);
    const now = performance.now();
    const th = throwRef.current;
    const baseY = restPos[1];

    if (th.active) {
      const elapsedSec = Math.max(0, (now - th.startMs) / 1000);
      const t = Math.min(1, Math.max(0, (now - th.startMs) / Math.max(220, th.durationMs)));

      if (t >= 1) {
        // Snap cleanly to resting pose (handles returning from a hidden tab mid/post roll!)
        th.active = false;
        g.position.set(restPos[0], baseY, restPos[2]);
        g.quaternion.copy(targetQuat);
      } else if (t < 0.56) {
        // Phase 1: High parabolic throw arc from outside the board into the lake center
        const u = t / 0.56;
        const bounce1X = THREE.MathUtils.lerp(th.startX, restPos[0], 0.8);
        const bounce1Z = THREE.MathUtils.lerp(th.startZ, restPos[2], 0.8);
        const x = THREE.MathUtils.lerp(th.startX, bounce1X, u);
        const z = THREE.MathUtils.lerp(th.startZ, bounce1Z, u);
        const y =
          THREE.MathUtils.lerp(th.startY, baseY, u * u) +
          Math.sin(u * Math.PI) * 2.35;

        g.position.set(x, y, z);
        g.rotation.set(
          elapsedSec * th.spinX,
          elapsedSec * th.spinY,
          elapsedSec * th.spinZ,
        );
      } else if (t < 0.82) {
        // Phase 2: First crisp bounce off the water court while tumbling
        const u = (t - 0.56) / 0.26;
        const bounce1X = THREE.MathUtils.lerp(th.startX, restPos[0], 0.8);
        const bounce1Z = THREE.MathUtils.lerp(th.startZ, restPos[2], 0.8);
        const bounce2X = THREE.MathUtils.lerp(th.startX, restPos[0], 0.96);
        const bounce2Z = THREE.MathUtils.lerp(th.startZ, restPos[2], 0.96);
        const x = THREE.MathUtils.lerp(bounce1X, bounce2X, u);
        const z = THREE.MathUtils.lerp(bounce1Z, bounce2Z, u);
        const y = baseY + Math.sin(u * Math.PI) * 0.92;

        g.position.set(x, y, z);
        if (rolling) {
          g.rotation.x += delta * th.spinX * 0.55;
          g.rotation.y += delta * th.spinY * 0.55;
          g.rotation.z += delta * th.spinZ * 0.55;
        } else {
          g.quaternion.slerp(targetQuat, Math.min(1, delta * 9));
        }
      } else {
        // Phase 3: Gentle second mini-bounce & crisp settle onto exact rolled face
        const u = (t - 0.82) / 0.18;
        const bounce2X = THREE.MathUtils.lerp(th.startX, restPos[0], 0.96);
        const bounce2Z = THREE.MathUtils.lerp(th.startZ, restPos[2], 0.96);
        const x = THREE.MathUtils.lerp(bounce2X, restPos[0], u);
        const z = THREE.MathUtils.lerp(bounce2Z, restPos[2], u);
        const y = baseY + Math.sin(u * Math.PI) * 0.24;

        g.position.set(x, y, z);
        g.quaternion.slerp(targetQuat, Math.min(1, delta * 18));
      }
    } else {
      const lerpAlpha = Math.min(1, delta * 14);
      g.position.x = THREE.MathUtils.lerp(g.position.x, restPos[0], lerpAlpha);
      g.position.z = THREE.MathUtils.lerp(g.position.z, restPos[2], lerpAlpha);
      g.position.y = THREE.MathUtils.lerp(g.position.y, baseY, lerpAlpha);
      g.quaternion.slerp(targetQuat, lerpAlpha);
    }

    // Animate expanding water-splash ripple ring driven by wall-clock time
    if (rippleRef.current && rippleMatRef.current) {
      if (th.rippleStartMs !== null && now >= th.rippleStartMs) {
        const rippleT = (now - th.rippleStartMs) / 455;
        if (rippleT < 1) {
          const s = 0.55 + rippleT * 1.35;
          rippleRef.current.visible = true;
          rippleRef.current.scale.set(s, s, 1);
          rippleMatRef.current.opacity = (1 - rippleT) * 0.65;
        } else {
          rippleRef.current.visible = false;
          th.rippleStartMs = null;
        }
      } else {
        rippleRef.current.visible = false;
      }
    }
  });

  return (
    <group>
      {/* Subtle water splash ripple ring under die touchdown */}
      <mesh
        ref={rippleRef}
        visible={false}
        position={[restPos[0], 0.04, restPos[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.38, 0.52, 24]} />
        <meshBasicMaterial
          ref={rippleMatRef}
          color="#E0F7FF"
          transparent
          opacity={0}
          depthWrite={false}
        />
      </mesh>

      <group ref={meshGroupRef}>
        <RoundedBox
          args={[DIE_SIZE, DIE_SIZE, DIE_SIZE]}
          radius={0.15}
          smoothness={4}
          castShadow
          receiveShadow
        >
          <meshStandardMaterial
            color={bodyColor}
            roughness={0.18}
            metalness={0.08}
          />
        </RoundedBox>

        <FacePips value={1} position={[0, PIP_OFFSET, 0]} rotation={[0, 0, 0]} pipColor={pipColor} />
        <FacePips value={6} position={[0, -PIP_OFFSET, 0]} rotation={[Math.PI, 0, 0]} pipColor={pipColor} />
        <FacePips value={2} position={[0, 0, PIP_OFFSET]} rotation={[Math.PI / 2, 0, 0]} pipColor={pipColor} />
        <FacePips value={5} position={[0, 0, -PIP_OFFSET]} rotation={[-Math.PI / 2, 0, 0]} pipColor={pipColor} />
        <FacePips value={3} position={[PIP_OFFSET, 0, 0]} rotation={[0, 0, -Math.PI / 2]} pipColor={pipColor} />
        <FacePips value={4} position={[-PIP_OFFSET, 0, 0]} rotation={[0, 0, Math.PI / 2]} pipColor={pipColor} />
      </group>
    </group>
  );
};

// Off-board launch origins matching each player's outer corner so dice arc in from outside the board
const THROW_ORIGINS: [
  [number, number, number],
  [number, number, number],
][] = [
  // Seat 0 (Bottom-Right)
  [
    [5.4, 3.3, 6.2],
    [6.3, 3.8, 5.2],
  ],
  // Seat 1 (Bottom-Left)
  [
    [-6.3, 3.3, 5.2],
    [-5.4, 3.8, 6.2],
  ],
  // Seat 2 (Top-Left)
  [
    [-6.0, 3.4, -5.2],
    [-4.9, 3.9, -6.1],
  ],
  // Seat 3 (Top-Right)
  [
    [4.9, 3.4, -6.1],
    [6.0, 3.9, -5.2],
  ],
];

export const Dice3D: React.FC<Dice3DProps> = ({
  values,
  rolling,
  rollTriggerId = 0,
  rollStartMs,
  throwerSeatIndex = 0,
  botSpeed = 1,
}) => {
  const dieY = 0.065 + HALF;
  const [originA, originB] = THROW_ORIGINS[throwerSeatIndex % 4] ?? THROW_ORIGINS[0];

  return (
    <group position={[0, 0, 0.18]}>
      <SingleDie3D
        value={values[0]}
        rolling={rolling}
        rollTriggerId={rollTriggerId}
        rollStartMs={rollStartMs}
        throwOrigin={originA}
        restPos={[-0.82, dieY, 0.08]}
        yaw={0.28}
        bodyColor="#FFFDF7"
        pipColor="#2B1D16"
        spinSeed={0.6}
        botSpeed={botSpeed}
      />
      <SingleDie3D
        value={values[1]}
        rolling={rolling}
        rollTriggerId={rollTriggerId}
        rollStartMs={rollStartMs}
        throwOrigin={originB}
        restPos={[0.82, dieY, -0.08]}
        yaw={-0.34}
        bodyColor="#FEF3C7"
        pipColor="#2B1D16"
        spinSeed={1.9}
        botSpeed={botSpeed}
      />
    </group>
  );
};
