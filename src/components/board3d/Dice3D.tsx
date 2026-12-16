import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';

interface Dice3DProps {
  values: [number, number];
  rolling: boolean;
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
  restPos: [number, number, number];
  yaw: number;
  bodyColor: string;
  pipColor: string;
  spinSeed: number;
}

const SingleDie3D: React.FC<SingleDieProps> = ({
  value,
  rolling,
  restPos,
  yaw,
  bodyColor,
  pipColor,
  spinSeed,
}) => {
  const meshGroupRef = useRef<THREE.Group>(null);
  const targetQuat = useMemo(
    () => getTargetQuaternion(value, yaw),
    [value, yaw],
  );
  const rollTimeRef = useRef(0);
  const settleRef = useRef(1);

  useEffect(() => {
    if (rolling) {
      rollTimeRef.current = 0;
      settleRef.current = 0;
    } else {
      settleRef.current = 0;
    }
  }, [rolling, value]);

  useFrame((_, rawDelta) => {
    const g = meshGroupRef.current;
    if (!g) return;

    const delta = Math.min(rawDelta, 0.05);
    const baseY = restPos[1];

    if (rolling) {
      rollTimeRef.current += delta;
      const t = rollTimeRef.current;
      const bounce = Math.abs(Math.sin(t * 7.6 + spinSeed)) * 2.05;
      const wobbleX = Math.sin(t * 9.5 + spinSeed) * 0.28;
      const wobbleZ = Math.cos(t * 8.5 + spinSeed) * 0.28;
      g.position.set(restPos[0] + wobbleX, baseY + bounce, restPos[2] + wobbleZ);
      g.rotation.x += delta * (12.0 + spinSeed * 2);
      g.rotation.y += delta * (13.5 - spinSeed * 1.5);
      g.rotation.z += delta * (10.0 + spinSeed);
    } else {
      settleRef.current = Math.min(1, settleRef.current + delta * 5.0);
      const s = settleRef.current;
      const miniBounce = s < 1 ? Math.sin(s * Math.PI) * 0.26 * (1 - s) : 0;

      const lerpAlpha = Math.min(1, delta * 12);
      const yAlpha = Math.min(1, delta * 14);
      g.position.x = THREE.MathUtils.lerp(g.position.x, restPos[0], lerpAlpha);
      g.position.z = THREE.MathUtils.lerp(g.position.z, restPos[2], lerpAlpha);
      g.position.y = THREE.MathUtils.lerp(
        g.position.y,
        baseY + miniBounce,
        yAlpha,
      );
      g.quaternion.slerp(targetQuat, lerpAlpha);
    }
  });

  return (
    <group ref={meshGroupRef} position={restPos} quaternion={targetQuat}>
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
  );
};

export const Dice3D: React.FC<Dice3DProps> = ({ values, rolling }) => {
  const dieY = 0.065 + HALF;
  return (
    <group position={[0, 0, 0.25]}>
      <SingleDie3D
        value={values[0]}
        rolling={rolling}
        restPos={[-0.7, dieY, 0.04]}
        yaw={0.28}
        bodyColor="#FFFDF7"
        pipColor="#2B1D16"
        spinSeed={0.6}
      />
      <SingleDie3D
        value={values[1]}
        rolling={rolling}
        restPos={[0.7, dieY, -0.04]}
        yaw={-0.34}
        bodyColor="#FEF3C7"
        pipColor="#2B1D16"
        spinSeed={1.9}
      />
    </group>
  );
};
