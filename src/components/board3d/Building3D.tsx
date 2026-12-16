import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface Building3DProps {
  /** 0 = none, 1..3 = toy houses/buildings, 4 = Iconic Miniature Landmark (Kỳ Quan) */
  houses: number;
  tileName: string;
  stripZ: number;
  baseY: number;
}

type LandmarkType =
  | 'hanoi'
  | 'hcm'
  | 'danang'
  | 'hue'
  | 'dalat'
  | 'hoian'
  | 'eiffel'
  | 'bigben'
  | 'liberty'
  | 'torii'
  | 'opera'
  | 'pyramid'
  | 'castle';

function pickLandmarkType(name: string): LandmarkType {
  const n = name.toLowerCase();
  if (n.includes('hà nội')) return 'hanoi';
  if (n.includes('tp.hcm') || n.includes('landmark 81') || n.includes('singapore')) {
    return 'hcm';
  }
  if (n.includes('đà nẵng')) return 'danang';
  if (n.includes('huế') || n.includes('bắc kinh') || n.includes('bangkok')) {
    return 'hue';
  }
  if (n.includes('đà lạt') || n.includes('tây nguyên')) return 'dalat';
  if (n.includes('hội an') || n.includes('ninh bình') || n.includes('cần thơ')) {
    return 'hoian';
  }
  if (n.includes('paris')) return 'eiffel';
  if (n.includes('london') || n.includes('prague') || n.includes('berlin')) {
    return 'bigben';
  }
  if (n.includes('new york') || n.includes('sao paulo')) return 'liberty';
  if (n.includes('tokyo') || n.includes('seoul') || n.includes('taipei')) {
    return 'torii';
  }
  if (n.includes('sydney') || n.includes('nha trang') || n.includes('vũng tàu') || n.includes('quy nhơn')) {
    return 'opera';
  }
  if (n.includes('cairo') || n.includes('rome') || n.includes('new delhi')) {
    return 'pyramid';
  }
  return 'castle';
}

/** Bouncy cartoon miniature house — 3 distinct progressive toy building designs (Villa / Townhouse / Boutique Hotel) */
const ToyHouseMesh: React.FC<{
  tier: number;
  x: number;
  z: number;
  baseY: number;
}> = ({ tier, x, z, baseY }) => {
  const groupRef = useRef<THREE.Group>(null);
  const tRef = useRef(0);

  useFrame((_, rawDelta) => {
    if (!groupRef.current) return;
    if (tRef.current < 1) {
      tRef.current = Math.min(1, tRef.current + Math.min(rawDelta, 0.05) * 4.5);
      // Elastic spring overshoot for tactile toy pop-in
      const p = tRef.current;
      const s = 1 + Math.sin(p * Math.PI * 1.4) * (1 - p) * 0.35;
      const finalS = p < 0.25 ? (p / 0.25) * 1.08 : s;
      groupRef.current.scale.set(finalS, finalS, finalS);
    }
  });

  // Progressive pastel/toy palette: Tier 0 = Cozy Red-Roof Cottage, Tier 1 = Blue Townhouse, Tier 2 = Coral Hotel
  const wallColor =
    tier === 0 ? '#FFF7E8' : tier === 1 ? '#E0F2FE' : '#FEF3C7';
  const roofColor =
    tier === 0 ? '#EF4444' : tier === 1 ? '#0284C7' : '#D97706';
  const bodyH = tier === 0 ? 0.17 : tier === 1 ? 0.22 : 0.26;
  const bodyW = tier === 2 ? 0.21 : 0.185;

  return (
    <group ref={groupRef} position={[x, baseY, z]}>
      {/* Warm stone foundation */}
      <mesh position={[0, 0.015, 0]} receiveShadow>
        <boxGeometry args={[bodyW + 0.03, 0.03, bodyW + 0.03]} />
        <meshStandardMaterial color="#D6C7B2" roughness={0.75} />
      </mesh>
      {/* House walls */}
      <mesh position={[0, 0.03 + bodyH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyW, bodyH, bodyW]} />
        <meshStandardMaterial color={wallColor} roughness={0.45} />
      </mesh>
      {/* Tiny door / warm glowing window */}
      <mesh position={[0, 0.03 + bodyH * 0.42, bodyW / 2 + 0.006]}>
        <boxGeometry args={[0.065, 0.075, 0.012]} />
        <meshStandardMaterial color="#7C3F1D" roughness={0.5} />
      </mesh>
      {tier >= 1 && (
        <mesh position={[0, 0.03 + bodyH * 0.78, bodyW / 2 + 0.006]}>
          <boxGeometry args={[0.09, 0.045, 0.012]} />
          <meshStandardMaterial color="#7DD3FC" roughness={0.2} />
        </mesh>
      )}
      {/* Pitched colorful toy roof */}
      <mesh
        position={[0, 0.03 + bodyH + 0.068, 0]}
        rotation={[0, Math.PI / 4, 0]}
        castShadow
      >
        <coneGeometry args={[bodyW * 0.88, 0.14, 4]} />
        <meshStandardMaterial color={roofColor} roughness={0.38} />
      </mesh>
      {/* Cute chimney on Cottage & Hotel */}
      {tier !== 1 && (
        <mesh position={[0.055, 0.03 + bodyH + 0.08, -0.04]} castShadow>
          <boxGeometry args={[0.035, 0.09, 0.035]} />
          <meshStandardMaterial color="#B45309" roughness={0.6} />
        </mesh>
      )}
    </group>
  );
};

/** Iconic Sculpted Cartoon 3D Miniature Landmarks (Kỳ Quan — Level 4, permanently locked!) */
const LandmarkModel: React.FC<{
  type: LandmarkType;
  z: number;
  baseY: number;
}> = ({ type, z, baseY }) => {
  const groupRef = useRef<THREE.Group>(null);
  const starRef = useRef<THREE.Mesh>(null);
  const tRef = useRef(0);

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (groupRef.current && tRef.current < 1) {
      tRef.current = Math.min(1, tRef.current + delta * 3.8);
      const p = tRef.current;
      const overshoot = 1 + Math.sin(p * Math.PI * 1.5) * (1 - p) * 0.32;
      const s = p < 0.2 ? (p / 0.2) * 1.05 : overshoot;
      groupRef.current.scale.set(s, s, s);
    }
    if (starRef.current) {
      starRef.current.rotation.y += delta * 1.6;
      starRef.current.position.y =
        0.92 + Math.sin(state.clock.elapsedTime * 3.2) * 0.035;
    }
  });

  return (
    <group ref={groupRef} position={[0, baseY, z]}>
      {/* Sculpted Cream Marble & Gold Heritage Plinth */}
      <mesh position={[0, 0.025, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.64, 0.05, 0.36]} />
        <meshStandardMaterial color="#F5E6CC" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.055, 0]} receiveShadow>
        <boxGeometry args={[0.58, 0.022, 0.31]} />
        <meshStandardMaterial color="#D99B26" metalness={0.5} roughness={0.32} />
      </mesh>

      {/* HÀ NỘI — Khuê Văn Các / Tháp Rùa (Imperial Red & Gold Pavilion) */}
      {type === 'hanoi' && (
        <group>
          {/* Brick lower archway */}
          <mesh position={[0, 0.16, 0]} castShadow>
            <boxGeometry args={[0.38, 0.2, 0.24]} />
            <meshStandardMaterial color="#E6CFA8" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.13, 0.122]}>
            <boxGeometry args={[0.12, 0.13, 0.015]} />
            <meshStandardMaterial color="#5C2D16" />
          </mesh>
          {/* Lower terracotta curved roof */}
          <mesh position={[0, 0.28, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.32, 0.1, 4]} />
            <meshStandardMaterial color="#B91C1C" roughness={0.42} />
          </mesh>
          {/* Upper crimson pavilion with golden round sun window */}
          <mesh position={[0, 0.39, 0]} castShadow>
            <boxGeometry args={[0.25, 0.16, 0.18]} />
            <meshStandardMaterial color="#DC2626" roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.39, 0.095]}>
            <circleGeometry args={[0.052, 16]} />
            <meshStandardMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={0.35} />
          </mesh>
          {/* Double-tier golden-trimmed roof */}
          <mesh position={[0, 0.52, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.24, 0.13, 4]} />
            <meshStandardMaterial color="#991B1B" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.62, 0]} castShadow>
            <coneGeometry args={[0.05, 0.11, 8]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.65} roughness={0.22} />
          </mesh>
        </group>
      )}

      {/* TP.HCM — Landmark 81 Bundled Skyscraper + Park */}
      {type === 'hcm' && (
        <group>
          <mesh position={[-0.14, 0.22, 0]} castShadow>
            <boxGeometry args={[0.11, 0.34, 0.18]} />
            <meshStandardMaterial color="#38BDF8" metalness={0.45} roughness={0.22} />
          </mesh>
          <mesh position={[0.14, 0.27, 0]} castShadow>
            <boxGeometry args={[0.11, 0.44, 0.18]} />
            <meshStandardMaterial color="#0EA5E9" metalness={0.45} roughness={0.22} />
          </mesh>
          <mesh position={[0, 0.4, 0]} castShadow>
            <boxGeometry args={[0.15, 0.7, 0.2]} />
            <meshStandardMaterial color="#BAE6FD" metalness={0.55} roughness={0.18} />
          </mesh>
          {/* Decorative horizontal glass bands */}
          <mesh position={[0, 0.56, 0.005]}>
            <boxGeometry args={[0.16, 0.025, 0.21]} />
            <meshStandardMaterial color="#FDE047" metalness={0.6} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0.81, 0]} castShadow>
            <cylinderGeometry args={[0.01, 0.026, 0.16, 8]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.75} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* ĐÀ NẴNG — Cầu Rồng (Golden Dragon Bridge) */}
      {type === 'danang' && (
        <group>
          {/* Blue river strip */}
          <mesh position={[0, 0.075, 0]}>
            <boxGeometry args={[0.56, 0.02, 0.28]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.25} />
          </mesh>
          {/* White bridge deck */}
          <mesh position={[0, 0.15, 0]} castShadow>
            <boxGeometry args={[0.58, 0.05, 0.16]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.4} />
          </mesh>
          {/* Golden dragon undulating arches */}
          <mesh position={[-0.14, 0.24, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <torusGeometry args={[0.11, 0.032, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.6} roughness={0.25} />
          </mesh>
          <mesh position={[0.08, 0.27, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <torusGeometry args={[0.13, 0.036, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#FBBF24" metalness={0.65} roughness={0.22} />
          </mesh>
          {/* Sculpted Dragon Head */}
          <mesh position={[0.23, 0.36, 0]} castShadow>
            <boxGeometry args={[0.12, 0.1, 0.1]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.65} roughness={0.22} />
          </mesh>
          <mesh position={[0.29, 0.41, 0]} rotation={[0, 0, -0.5]}>
            <coneGeometry args={[0.045, 0.1, 6]} />
            <meshStandardMaterial color="#EF4444" emissive="#F97316" emissiveIntensity={0.4} />
          </mesh>
        </group>
      )}

      {/* HUẾ — Ngọ Môn Imperial Citadel */}
      {type === 'hue' && (
        <group>
          {/* Ochre fortress base */}
          <mesh position={[0, 0.16, 0]} castShadow>
            <boxGeometry args={[0.52, 0.18, 0.24]} />
            <meshStandardMaterial color="#D9A86C" roughness={0.62} />
          </mesh>
          {/* Three imperial arches */}
          {[-0.14, 0, 0.14].map((ax, i) => (
            <mesh key={i} position={[ax, 0.13, 0.124]}>
              <boxGeometry args={[0.07, 0.11, 0.014]} />
              <meshStandardMaterial color="#4A2511" />
            </mesh>
          ))}
          {/* Red-lacquered Five-Phoenix Pavilion */}
          <mesh position={[0, 0.31, 0]} castShadow>
            <boxGeometry args={[0.36, 0.14, 0.18]} />
            <meshStandardMaterial color="#B91C1C" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.44, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.32, 0.14, 4]} />
            <meshStandardMaterial color="#EAB308" metalness={0.4} roughness={0.35} />
          </mesh>
          {/* Side twin roofs */}
          <mesh position={[-0.2, 0.34, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.12, 0.1, 4]} />
            <meshStandardMaterial color="#D97706" roughness={0.4} />
          </mesh>
          <mesh position={[0.2, 0.34, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.12, 0.1, 4]} />
            <meshStandardMaterial color="#D97706" roughness={0.4} />
          </mesh>
        </group>
      )}

      {/* ĐÀ LẠT — French Pine Villa & Flower Garden */}
      {type === 'dalat' && (
        <group>
          {/* Green garden turf */}
          <mesh position={[0, 0.075, 0]}>
            <boxGeometry args={[0.56, 0.025, 0.3]} />
            <meshStandardMaterial color="#4ADE80" roughness={0.7} />
          </mesh>
          {/* Charming yellow/pink French hill villa */}
          <mesh position={[-0.04, 0.21, 0]} castShadow>
            <boxGeometry args={[0.26, 0.24, 0.2]} />
            <meshStandardMaterial color="#FEF08A" roughness={0.45} />
          </mesh>
          <mesh position={[-0.04, 0.39, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.22, 0.16, 4]} />
            <meshStandardMaterial color="#EC4899" roughness={0.4} />
          </mesh>
          {/* Miniature pine tree beside villa */}
          <mesh position={[0.18, 0.16, 0.02]} castShadow>
            <cylinderGeometry args={[0.025, 0.032, 0.14, 6]} />
            <meshStandardMaterial color="#78350F" />
          </mesh>
          <mesh position={[0.18, 0.32, 0.02]} castShadow>
            <coneGeometry args={[0.11, 0.26, 7]} />
            <meshStandardMaterial color="#16A34A" roughness={0.55} />
          </mesh>
          {/* Tiny colorful flowers */}
          {[-0.22, -0.15, 0.08].map((fx, idx) => (
            <mesh key={idx} position={[fx, 0.1, 0.1]}>
              <sphereGeometry args={[0.035, 8, 8]} />
              <meshStandardMaterial
                color={idx === 0 ? '#F43F5E' : idx === 1 ? '#A855F7' : '#FB923C'}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* HỘI AN — Chùa Cầu & Lanterns */}
      {type === 'hoian' && (
        <group>
          <mesh position={[0, 0.075, 0]}>
            <boxGeometry args={[0.56, 0.02, 0.28]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.3} />
          </mesh>
          <mesh position={[0, 0.18, 0]} castShadow>
            <boxGeometry args={[0.48, 0.16, 0.18]} />
            <meshStandardMaterial color="#FDE047" roughness={0.48} />
          </mesh>
          <mesh position={[0, 0.31, 0]} castShadow>
            <boxGeometry args={[0.52, 0.09, 0.23]} />
            <meshStandardMaterial color="#B45309" roughness={0.5} />
          </mesh>
          {/* Hanging warm red/gold lanterns */}
          {[-0.18, 0, 0.18].map((lx, i) => (
            <mesh key={i} position={[lx, 0.22, 0.115]}>
              <sphereGeometry args={[0.036, 10, 10]} />
              <meshStandardMaterial
                color={i === 1 ? '#F59E0B' : '#EF4444'}
                emissive={i === 1 ? '#F59E0B' : '#EF4444'}
                emissiveIntensity={0.4}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* PARIS — Eiffel Tower */}
      {type === 'eiffel' && (
        <group>
          <mesh position={[0, 0.2, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <cylinderGeometry args={[0.11, 0.24, 0.3, 4]} />
            <meshStandardMaterial color="#0369A1" metalness={0.55} roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.36, 0]} castShadow>
            <boxGeometry args={[0.2, 0.045, 0.2]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.6} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.56, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.1, 0.38, 4]} />
            <meshStandardMaterial color="#0284C7" metalness={0.55} roughness={0.25} />
          </mesh>
        </group>
      )}

      {/* LONDON — Big Ben */}
      {type === 'bigben' && (
        <group>
          <mesh position={[0, 0.3, 0]} castShadow>
            <boxGeometry args={[0.22, 0.5, 0.2]} />
            <meshStandardMaterial color="#D9A359" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.45, 0.105]}>
            <circleGeometry args={[0.065, 16]} />
            <meshBasicMaterial color="#FFFBEB" />
          </mesh>
          <mesh position={[0, 0.45, -0.105]} rotation={[0, Math.PI, 0]}>
            <circleGeometry args={[0.065, 16]} />
            <meshBasicMaterial color="#FFFBEB" />
          </mesh>
          <mesh position={[0, 0.65, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.15, 0.22, 4]} />
            <meshStandardMaterial color="#334155" roughness={0.4} />
          </mesh>
        </group>
      )}

      {/* NEW YORK — Statue of Liberty */}
      {type === 'liberty' && (
        <group>
          <mesh position={[0, 0.16, 0]} castShadow>
            <boxGeometry args={[0.24, 0.2, 0.22]} />
            <meshStandardMaterial color="#D6C2A1" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.4, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.11, 0.3, 10]} />
            <meshStandardMaterial color="#2DD4BF" roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.59, 0]} castShadow>
            <sphereGeometry args={[0.065, 12, 12]} />
            <meshStandardMaterial color="#2DD4BF" roughness={0.38} />
          </mesh>
          <mesh position={[0.09, 0.64, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.022, 0.2, 8]} />
            <meshStandardMaterial color="#2DD4BF" />
          </mesh>
          <mesh position={[0.09, 0.76, 0]}>
            <sphereGeometry args={[0.04, 10, 10]} />
            <meshStandardMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={0.65} />
          </mesh>
        </group>
      )}

      {/* TOKYO / SEOUL — Vermilion Torii Gate */}
      {type === 'torii' && (
        <group>
          <mesh position={[-0.17, 0.28, 0]} castShadow>
            <cylinderGeometry args={[0.036, 0.042, 0.46, 10]} />
            <meshStandardMaterial color="#DC2626" roughness={0.4} />
          </mesh>
          <mesh position={[0.17, 0.28, 0]} castShadow>
            <cylinderGeometry args={[0.036, 0.042, 0.46, 10]} />
            <meshStandardMaterial color="#DC2626" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.39, 0]} castShadow>
            <boxGeometry args={[0.46, 0.048, 0.07]} />
            <meshStandardMaterial color="#EF4444" roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.51, 0]} castShadow>
            <boxGeometry args={[0.56, 0.06, 0.1]} />
            <meshStandardMaterial color="#1E293B" roughness={0.4} />
          </mesh>
        </group>
      )}

      {/* SYDNEY / COASTAL — Opera Sails */}
      {type === 'opera' && (
        <group>
          <mesh position={[-0.15, 0.22, 0]} rotation={[0, 0, 0.22]} castShadow>
            <coneGeometry args={[0.14, 0.34, 4]} />
            <meshStandardMaterial color="#FFFDF7" roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.29, 0]} rotation={[0, 0, -0.05]} castShadow>
            <coneGeometry args={[0.16, 0.46, 4]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.25} />
          </mesh>
          <mesh position={[0.15, 0.2, 0]} rotation={[0, 0, -0.25]} castShadow>
            <coneGeometry args={[0.13, 0.3, 4]} />
            <meshStandardMaterial color="#FEF3C7" roughness={0.3} />
          </mesh>
        </group>
      )}

      {/* CAIRO / ROME — Golden Pyramid */}
      {type === 'pyramid' && (
        <mesh position={[0, 0.28, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.29, 0.48, 4]} />
          <meshStandardMaterial color="#EAB308" roughness={0.45} />
        </mesh>
      )}

      {/* DEFAULT — Grand Toy Castle Tower */}
      {type === 'castle' && (
        <group>
          <mesh position={[0, 0.23, 0]} castShadow>
            <cylinderGeometry args={[0.15, 0.19, 0.36, 8]} />
            <meshStandardMaterial color="#FFF7E8" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.52, 0]} castShadow>
            <coneGeometry args={[0.19, 0.26, 8]} />
            <meshStandardMaterial color="#7C3AED" roughness={0.35} />
          </mesh>
          <mesh position={[-0.17, 0.18, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.085, 0.24, 8]} />
            <meshStandardMaterial color="#FEF3C7" roughness={0.5} />
          </mesh>
          <mesh position={[0.17, 0.18, 0]} castShadow>
            <cylinderGeometry args={[0.075, 0.085, 0.24, 8]} />
            <meshStandardMaterial color="#FEF3C7" roughness={0.5} />
          </mesh>
        </group>
      )}

      {/* Floating Golden Star Crown (signifies permanent Buyout Lock) */}
      <mesh ref={starRef} position={[0, 0.92, 0]} castShadow>
        <octahedronGeometry args={[0.06, 0]} />
        <meshStandardMaterial
          color="#FDE047"
          emissive="#F59E0B"
          emissiveIntensity={0.65}
          metalness={0.7}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
};

export const Building3D: React.FC<Building3DProps> = ({
  houses,
  tileName,
  stripZ,
  baseY,
}) => {
  if (houses <= 0) return null;

  if (houses >= 4) {
    return (
      <LandmarkModel
        type={pickLandmarkType(tileName)}
        z={stripZ}
        baseY={baseY}
      />
    );
  }

  const spacing = 0.27;
  const startX = -((houses - 1) * spacing) / 2;

  return (
    <group>
      {Array.from({ length: houses }).map((_, idx) => (
        <ToyHouseMesh
          key={idx}
          tier={idx}
          x={startX + idx * spacing}
          z={stripZ}
          baseY={baseY}
        />
      ))}
    </group>
  );
};
