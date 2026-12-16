import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { Player, TokenIconId } from '../../types/game';
import { getTokenWorldPosition, TILE_TOP_Y } from './boardLayout';

interface Character3DProps {
  player: Player;
  slotIndex: number;
  slotCount: number;
  isCurrentTurn: boolean;
  botSpeed: 1 | 2;
}

function getChibiFacingYaw(tileId: number): number {
  if (tileId >= 0 && tileId <= 7) return -Math.PI / 5;
  if (tileId >= 8 && tileId <= 15) return Math.PI / 3;
  if (tileId >= 16 && tileId <= 23) return Math.PI / 3;
  return Math.PI / 5;
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

/** Distinct playful Cartoon Chibi hairstyles & signature hats for all 8 characters */
const ChibiHairAndHat: React.FC<{ icon: TokenIconId; color: string }> = ({
  icon,
  color,
}) => {
  switch (icon) {
    case 'crown':
      return (
        <group>
          {/* Warm chestnut bob hair */}
          <mesh position={[0, 0.62, -0.025]} castShadow>
            <sphereGeometry args={[0.195, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.6]} />
            <meshStandardMaterial color="#4A2B18" roughness={0.58} />
          </mesh>
          {/* Side cute hair tufts */}
          <mesh position={[-0.16, 0.56, 0.02]} castShadow>
            <sphereGeometry args={[0.065, 10, 10]} />
            <meshStandardMaterial color="#4A2B18" roughness={0.58} />
          </mesh>
          <mesh position={[0.16, 0.56, 0.02]} castShadow>
            <sphereGeometry args={[0.065, 10, 10]} />
            <meshStandardMaterial color="#4A2B18" roughness={0.58} />
          </mesh>
          {/* Royal Golden Toy Crown */}
          <mesh position={[0, 0.81, 0]} castShadow>
            <cylinderGeometry args={[0.125, 0.095, 0.095, 6]} />
            <meshStandardMaterial
              color="#FBBF24"
              metalness={0.62}
              roughness={0.22}
            />
          </mesh>
          <mesh position={[0, 0.88, 0]}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshStandardMaterial color="#EF4444" roughness={0.2} />
          </mesh>
        </group>
      );

    case 'rocket':
      return (
        <group>
          {/* Cute Aviator Pilot Cap & Goggles */}
          <mesh position={[0, 0.63, -0.015]} castShadow>
            <sphereGeometry args={[0.198, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color="#8B5A2B" roughness={0.52} />
          </mesh>
          {/* Aviator Goggle Lenses */}
          <mesh position={[-0.07, 0.69, 0.145]} rotation={[0.25, 0, 0]}>
            <cylinderGeometry args={[0.052, 0.052, 0.04, 14]} />
            <meshStandardMaterial color="#38BDF8" metalness={0.35} roughness={0.18} />
          </mesh>
          <mesh position={[0.07, 0.69, 0.145]} rotation={[0.25, 0, 0]}>
            <cylinderGeometry args={[0.052, 0.052, 0.04, 14]} />
            <meshStandardMaterial color="#38BDF8" metalness={0.35} roughness={0.18} />
          </mesh>
          {/* Goggle Brass Strap */}
          <mesh position={[0, 0.69, 0.135]}>
            <boxGeometry args={[0.22, 0.032, 0.04]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.55} roughness={0.25} />
          </mesh>
        </group>
      );

    case 'car':
      return (
        <group>
          {/* Playful Hair + Bright Racing Baseball Cap */}
          <mesh position={[0, 0.61, -0.03]} castShadow>
            <sphereGeometry args={[0.185, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            <meshStandardMaterial color="#3B2314" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.66, 0]} castShadow>
            <sphereGeometry args={[0.192, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.48]} />
            <meshStandardMaterial color={color} roughness={0.36} />
          </mesh>
          <mesh position={[0, 0.65, 0.165]} rotation={[0.14, 0, 0]} castShadow>
            <boxGeometry args={[0.22, 0.03, 0.16]} />
            <meshStandardMaterial color="#FFFDF7" roughness={0.35} />
          </mesh>
        </group>
      );

    case 'ship':
      return (
        <group>
          {/* Dark hair + Crisp White Captain Hat with Gold Badge */}
          <mesh position={[0, 0.61, -0.025]} castShadow>
            <sphereGeometry args={[0.19, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.56]} />
            <meshStandardMaterial color="#27272A" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.77, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.13, 0.09, 16]} />
            <meshStandardMaterial color="#FFFDF7" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.725, 0.12]}>
            <boxGeometry args={[0.21, 0.028, 0.12]} />
            <meshStandardMaterial color="#1E293B" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.775, 0.14]}>
            <sphereGeometry args={[0.028, 8, 8]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.65} roughness={0.22} />
          </mesh>
        </group>
      );

    case 'gem':
      return (
        <group>
          {/* Cute Twin Hair Buns + Tiara */}
          <mesh position={[0, 0.62, -0.02]} castShadow>
            <sphereGeometry args={[0.192, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color="#6B21A8" roughness={0.5} />
          </mesh>
          <mesh position={[-0.17, 0.75, -0.03]} castShadow>
            <sphereGeometry args={[0.075, 12, 12]} />
            <meshStandardMaterial color="#6B21A8" roughness={0.5} />
          </mesh>
          <mesh position={[0.17, 0.75, -0.03]} castShadow>
            <sphereGeometry args={[0.075, 12, 12]} />
            <meshStandardMaterial color="#6B21A8" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.81, 0.05]}>
            <octahedronGeometry args={[0.055, 0]} />
            <meshStandardMaterial color="#F472B6" metalness={0.35} roughness={0.18} />
          </mesh>
        </group>
      );

    case 'compass':
      return (
        <group>
          {/* Explorer Safari Hat */}
          <mesh position={[0, 0.72, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.25, 0.03, 18]} />
            <meshStandardMaterial color="#D4A373" roughness={0.58} />
          </mesh>
          <mesh position={[0, 0.78, 0]} castShadow>
            <sphereGeometry args={[0.155, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
            <meshStandardMaterial color="#E6CCB2" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.74, 0]}>
            <cylinderGeometry args={[0.158, 0.158, 0.035, 16]} />
            <meshStandardMaterial color={color} roughness={0.4} />
          </mesh>
        </group>
      );

    default:
      return (
        <group>
          {/* Playful Artist Beret / Star Hair */}
          <mesh position={[0, 0.62, -0.02]} castShadow>
            <sphereGeometry args={[0.19, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.58]} />
            <meshStandardMaterial color="#4A2B18" roughness={0.58} />
          </mesh>
          <mesh position={[0.02, 0.78, -0.01]} rotation={[0.1, 0, -0.18]} castShadow>
            <cylinderGeometry args={[0.18, 0.14, 0.075, 16]} />
            <meshStandardMaterial color={color} roughness={0.42} />
          </mesh>
          <mesh position={[0.04, 0.83, -0.01]}>
            <sphereGeometry args={[0.035, 8, 8]} />
            <meshStandardMaterial color="#FDE047" />
          </mesh>
        </group>
      );
  }
};

export const Character3D: React.FC<Character3DProps> = ({
  player,
  slotIndex,
  slotCount,
  isCurrentTurn,
  botSpeed,
}) => {
  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const pointerRef = useRef<THREE.Group>(null);

  const [targetX, targetZ] = getTokenWorldPosition(
    player.position,
    slotIndex,
    slotCount,
  );
  const targetYaw = getChibiFacingYaw(player.position);

  const animRef = useRef({
    startX: targetX,
    startZ: targetZ,
    endX: targetX,
    endZ: targetZ,
    curX: targetX,
    curZ: targetZ,
    curYaw: targetYaw,
    targetYaw,
    progress: 1,
    hopHeight: 0,
    duration: 0.16,
  });

  useEffect(() => {
    const a = animRef.current;
    const dx = targetX - a.curX;
    const dz = targetZ - a.curZ;
    const dist = Math.hypot(dx, dz);

    a.targetYaw = targetYaw;

    if (dist > 0.01) {
      a.startX = a.curX;
      a.startZ = a.curZ;
      a.endX = targetX;
      a.endZ = targetZ;
      a.progress = 0;

      if (dist > 2.4) {
        a.targetYaw = Math.atan2(dx, dz);
        a.hopHeight = 2.4;
        a.duration = 0.48 / botSpeed;
      } else if (dist > 0.55) {
        a.targetYaw = Math.atan2(dx, dz);
        a.hopHeight = 0.6;
        a.duration = 0.165 / botSpeed;
      } else {
        a.hopHeight = 0.08;
        a.duration = 0.14;
      }
    }
  }, [targetX, targetZ, targetYaw, botSpeed]);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    const a = animRef.current;
    const elapsed = state.clock.elapsedTime;
    let y = TILE_TOP_Y;
    let limbSwing = 0;
    let scaleY = 1;
    let scaleXZ = 1;

    if (a.progress < 1) {
      a.progress = Math.min(1, a.progress + delta / Math.max(0.05, a.duration));
      const t = a.progress;
      const smooth = t * t * (3 - 2 * t);
      a.curX = THREE.MathUtils.lerp(a.startX, a.endX, smooth);
      a.curZ = THREE.MathUtils.lerp(a.startZ, a.endZ, smooth);
      const arc = Math.sin(t * Math.PI);
      y = TILE_TOP_Y + arc * a.hopHeight;
      limbSwing = Math.sin(t * Math.PI * 2) * 0.9;
      // Cartoon squash-and-stretch during hop!
      scaleY = 1 + arc * 0.14 - (t > 0.85 ? (1 - t) * 0.45 : 0);
      scaleXZ = 1 / Math.sqrt(Math.max(0.75, scaleY));
    } else {
      a.curX = a.endX;
      a.curZ = a.endZ;
      a.targetYaw = targetYaw;
      // Friendly breathing idle for all characters; lively cheer hop for active player!
      if (isCurrentTurn) {
        const bounce = Math.abs(Math.sin(elapsed * 4.0));
        y = TILE_TOP_Y + bounce * 0.065;
        limbSwing = Math.sin(elapsed * 4.0) * 0.22;
        scaleY = 1 + bounce * 0.04;
        scaleXZ = 1 - bounce * 0.02;
      } else {
        const breath = Math.sin(elapsed * 2.2 + slotIndex * 1.4);
        scaleY = 1 + breath * 0.022;
        scaleXZ = 1 - breath * 0.011;
      }
    }

    a.curYaw = lerpAngle(a.curYaw, a.targetYaw, Math.min(1, delta * 14));

    if (rootRef.current) {
      rootRef.current.position.set(a.curX, y, a.curZ);
    }
    if (bodyRef.current) {
      bodyRef.current.rotation.y = a.curYaw;
      bodyRef.current.scale.set(scaleXZ, scaleY, scaleXZ);
    }
    if (leftArmRef.current && rightArmRef.current) {
      leftArmRef.current.rotation.x = limbSwing;
      rightArmRef.current.rotation.x = -limbSwing;
    }
    if (leftLegRef.current && rightLegRef.current) {
      leftLegRef.current.rotation.x = -limbSwing * 0.8;
      rightLegRef.current.rotation.x = limbSwing * 0.8;
    }
    if (pointerRef.current) {
      pointerRef.current.position.y =
        1.15 + Math.sin(elapsed * 5.2) * 0.08;
      pointerRef.current.rotation.y += delta * 2.2;
    }
  });

  if (player.bankrupt) return null;

  return (
    <group ref={rootRef} position={[targetX, TILE_TOP_Y, targetZ]}>
      {/* Warm Toy-Pawn Wooden & Gold Pedestal Disc */}
      <mesh position={[0, 0.022, 0]} receiveShadow castShadow>
        <cylinderGeometry args={[0.23, 0.26, 0.045, 24]} />
        <meshStandardMaterial color={player.color} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.048, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.225, 0.022, 10, 28]} />
        <meshStandardMaterial
          color={isCurrentTurn ? '#FDE047' : '#FFFDF7'}
          emissive={isCurrentTurn ? '#F59E0B' : '#000000'}
          emissiveIntensity={isCurrentTurn ? 0.55 : 0}
          metalness={0.5}
          roughness={0.25}
        />
      </mesh>

      {/* Expressive Cute Chibi Toy Character */}
      <group ref={bodyRef} rotation={[0, targetYaw, 0]} position={[0, 0.045, 0]}>
        {/* Cute Stubby Shoes & Legs */}
        <mesh ref={leftLegRef} position={[-0.062, 0.085, 0]} castShadow>
          <capsuleGeometry args={[0.044, 0.065, 6, 10]} />
          <meshStandardMaterial color="#334155" roughness={0.48} />
        </mesh>
        <mesh ref={rightLegRef} position={[0.062, 0.085, 0]} castShadow>
          <capsuleGeometry args={[0.044, 0.065, 6, 10]} />
          <meshStandardMaterial color="#334155" roughness={0.48} />
        </mesh>

        {/* Rounded Toy Outfit Torso */}
        <mesh position={[0, 0.255, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.105, 0.145, 0.23, 16]} />
          <meshStandardMaterial
            color={player.color}
            roughness={0.36}
            metalness={0.08}
          />
        </mesh>
        {/* Cream Collar & Golden Scarf Accent */}
        <mesh position={[0, 0.365, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.105, 0.028, 8, 18]} />
          <meshStandardMaterial color="#FFFBEB" roughness={0.4} />
        </mesh>

        {/* Chibi Arms */}
        <mesh
          ref={leftArmRef}
          position={[-0.155, 0.265, 0]}
          rotation={[0, 0, 0.25]}
          castShadow
        >
          <capsuleGeometry args={[0.038, 0.095, 6, 10]} />
          <meshStandardMaterial color={player.color} roughness={0.38} />
        </mesh>
        <mesh
          ref={rightArmRef}
          position={[0.155, 0.265, 0]}
          rotation={[0, 0, -0.25]}
          castShadow
        >
          <capsuleGeometry args={[0.038, 0.095, 6, 10]} />
          <meshStandardMaterial color={player.color} roughness={0.38} />
        </mesh>

        {/* Big Adorable Chibi Head */}
        <mesh position={[0, 0.57, 0]} castShadow>
          <sphereGeometry args={[0.19, 22, 22]} />
          <meshStandardMaterial color="#FFE2C4" roughness={0.42} />
        </mesh>

        {/* Expressive Glossy Cartoon Eyes + Catchlight */}
        <mesh position={[-0.065, 0.575, 0.165]}>
          <sphereGeometry args={[0.031, 12, 12]} />
          <meshStandardMaterial color="#1E1B18" roughness={0.12} />
        </mesh>
        <mesh position={[0.065, 0.575, 0.165]}>
          <sphereGeometry args={[0.031, 12, 12]} />
          <meshStandardMaterial color="#1E1B18" roughness={0.12} />
        </mesh>
        <mesh position={[-0.056, 0.586, 0.191]}>
          <sphereGeometry args={[0.011, 8, 8]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>
        <mesh position={[0.074, 0.586, 0.191]}>
          <sphereGeometry args={[0.011, 8, 8]} />
          <meshBasicMaterial color="#FFFFFF" />
        </mesh>

        {/* Warm Rosy Cheeks */}
        <mesh position={[-0.112, 0.535, 0.145]}>
          <sphereGeometry args={[0.026, 8, 8]} />
          <meshBasicMaterial color="#FB7185" transparent opacity={0.55} />
        </mesh>
        <mesh position={[0.112, 0.535, 0.145]}>
          <sphereGeometry args={[0.026, 8, 8]} />
          <meshBasicMaterial color="#FB7185" transparent opacity={0.55} />
        </mesh>

        {/* Happy Cartoon Smile */}
        <mesh position={[0, 0.515, 0.175]} rotation={[0.1, 0, Math.PI]}>
          <torusGeometry args={[0.028, 0.008, 6, 12, Math.PI]} />
          <meshBasicMaterial color="#9A3412" />
        </mesh>

        {/* Hair & Signature Hat */}
        <ChibiHairAndHat icon={player.icon} color={player.color} />
      </group>

      {/* Active Turn Floating Golden Pointer Above Head (Signature Mobile Board Game Indicator!) */}
      {isCurrentTurn && (
        <group ref={pointerRef} position={[0, 1.15, 0]}>
          <mesh rotation={[Math.PI, 0, 0]} castShadow>
            <coneGeometry args={[0.1, 0.2, 6]} />
            <meshStandardMaterial
              color="#FBBF24"
              emissive="#F59E0B"
              emissiveIntensity={0.45}
              metalness={0.5}
              roughness={0.22}
            />
          </mesh>
          <mesh position={[0, 0.13, 0]}>
            <sphereGeometry args={[0.05, 10, 10]} />
            <meshStandardMaterial
              color="#FEF08A"
              emissive="#F59E0B"
              emissiveIntensity={0.5}
            />
          </mesh>
        </group>
      )}

      {/* Wooden Bamboo Cage when stuck on Hoang Đảo */}
      {player.inJail && (
        <group position={[0, 0.42, 0]}>
          {[0, 1, 2, 3, 4, 5].map((i) => {
            const ang = (i / 6) * Math.PI * 2;
            return (
              <mesh
                key={i}
                position={[Math.cos(ang) * 0.25, 0, Math.sin(ang) * 0.25]}
              >
                <cylinderGeometry args={[0.015, 0.015, 0.78, 6]} />
                <meshStandardMaterial color="#92400E" roughness={0.65} />
              </mesh>
            );
          })}
        </group>
      )}
    </group>
  );
};
