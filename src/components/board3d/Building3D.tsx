import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface Building3DProps {
  /** 0 = none, 1..3 = toy houses/buildings, 4 = Iconic Miniature Landmark (Kỳ Quan) */
  houses: number;
  tileId: number;
  tileName: string;
  ownerColor?: string;
  stripZ: number;
  baseY: number;
}

/**
 * Ensures every house (level 1-3) and landmark (level 4) facade (+Z) on all 4 edges
 * (0..7 bottom, 8..15 left, 16..23 top, 24..31 right) faces uniformly toward the viewer/front
 * and stands cleanly on the rear edge behind the tile's city name.
 */
function getBuildingFacingRotY(tileId: number): number {
  if ((tileId >= 9 && tileId <= 15) || (tileId >= 17 && tileId <= 23)) {
    return Math.PI;
  }
  return 0;
}

type LandmarkType =
  | 'hanoi'
  | 'hcm'
  | 'danang'
  | 'cantho'
  | 'baclieu'
  | 'haiphong'
  | 'hue'
  | 'hoian'
  | 'quynhon'
  | 'vinh'
  | 'taynguyen'
  | 'ninhbinh'
  | 'nhatrang'
  | 'vungtau'
  | 'binhduong'
  | 'phanthiet'
  | 'thaibinh'
  | 'namdinh'
  | 'dalat'
  | 'eiffel'
  | 'bigben'
  | 'liberty'
  | 'torii'
  | 'opera'
  | 'pyramid'
  | 'castle';

function pickLandmarkType(name: string): LandmarkType {
  const n = name.toLowerCase();
  // 19 authentic Vietnamese landmarks matching 360mobi Cờ Tỷ Phú (2game.vn)
  if (n.includes('hà nội')) return 'hanoi';
  if (n.includes('tp.hcm') || n.includes('sài gòn') || n.includes('bến thành')) return 'hcm';
  if (n.includes('đà nẵng')) return 'danang';
  if (n.includes('cần thơ')) return 'cantho';
  if (n.includes('bạc liêu')) return 'baclieu';
  if (n.includes('hải phòng')) return 'haiphong';
  if (n.includes('huế')) return 'hue';
  if (n.includes('hội an')) return 'hoian';
  if (n.includes('quy nhơn')) return 'quynhon';
  if (n.includes('vinh') || n.includes('nghệ an')) return 'vinh';
  if (n.includes('tây nguyên')) return 'taynguyen';
  if (n.includes('ninh bình')) return 'ninhbinh';
  if (n.includes('nha trang')) return 'nhatrang';
  if (n.includes('vũng tàu')) return 'vungtau';
  if (n.includes('bình dương')) return 'binhduong';
  if (n.includes('phan thiết')) return 'phanthiet';
  if (n.includes('thái bình')) return 'thaibinh';
  if (n.includes('nam định')) return 'namdinh';
  if (n.includes('đà lạt')) return 'dalat';
  // World map landmarks
  if (n.includes('paris')) return 'eiffel';
  if (n.includes('london') || n.includes('prague') || n.includes('berlin')) return 'bigben';
  if (n.includes('new york') || n.includes('sao paulo')) return 'liberty';
  if (n.includes('tokyo') || n.includes('seoul') || n.includes('taipei')) return 'torii';
  if (n.includes('sydney') || n.includes('singapore')) return 'opera';
  if (n.includes('cairo') || n.includes('rome') || n.includes('new delhi')) return 'pyramid';
  if (n.includes('bắc kinh') || n.includes('bangkok')) return 'hue';
  return 'castle';
}

/** Larger, crisp cartoon miniature houses (1..3) tinted by owner color so details pop clearly */
const ToyHouseMesh: React.FC<{
  tier: number;
  ownerColor?: string;
  x: number;
  z: number;
  baseY: number;
}> = ({ tier, ownerColor, x, z, baseY }) => {
  const groupRef = useRef<THREE.Group>(null);
  const mountedAtRef = useRef<number>(performance.now());
  const settledRef = useRef(false);

  useFrame(() => {
    if (!groupRef.current || settledRef.current) return;
    const p = Math.min(1, Math.max(0, (performance.now() - mountedAtRef.current) / 222));
    if (p >= 1) {
      settledRef.current = true;
      groupRef.current.scale.set(1, 1, 1);
      return;
    }
    const s = 1 + Math.sin(p * Math.PI * 1.4) * (1 - p) * 0.35;
    const finalS = p < 0.25 ? (p / 0.25) * 1.08 : s;
    groupRef.current.scale.set(finalS, finalS, finalS);
  });

  const wallColor =
    tier === 0 ? '#FFFDF6' : tier === 1 ? '#F0F9FF' : '#FEF9E7';
  const defaultRoof =
    tier === 0 ? '#EF4444' : tier === 1 ? '#0284C7' : '#D97706';
  const roofColor = ownerColor ?? defaultRoof;
  const bodyH = tier === 0 ? 0.22 : tier === 1 ? 0.29 : 0.36;
  const bodyW = tier === 2 ? 0.265 : 0.235;

  return (
    <group ref={groupRef} position={[x, baseY, z]}>
      {/* Sculpted owner-synced foundation plinth with crisp white separator */}
      <mesh position={[0, 0.014, 0]} receiveShadow>
        <boxGeometry args={[bodyW + 0.06, 0.028, bodyW + 0.06]} />
        <meshStandardMaterial color={roofColor} roughness={0.35} />
      </mesh>
      <mesh position={[0, 0.034, 0]} receiveShadow>
        <boxGeometry args={[bodyW + 0.04, 0.014, bodyW + 0.04]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
      </mesh>
      {/* House walls */}
      <mesh position={[0, 0.04 + bodyH / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[bodyW, bodyH, bodyW]} />
        <meshStandardMaterial color={wallColor} roughness={0.42} />
      </mesh>
      {/* Door + awning */}
      <mesh position={[0, 0.04 + 0.055, bodyW / 2 + 0.008]}>
        <boxGeometry args={[0.075, 0.11, 0.014]} />
        <meshStandardMaterial color="#6D3518" roughness={0.5} />
      </mesh>
      <mesh position={[0, 0.04 + 0.12, bodyW / 2 + 0.022]}>
        <boxGeometry args={[0.11, 0.022, 0.035]} />
        <meshStandardMaterial color={roofColor} roughness={0.38} />
      </mesh>
      {/* Bright windows (front & back so visible from all sides!) */}
      {tier >= 1 && (
        <>
          <mesh position={[-0.06, 0.04 + bodyH * 0.72, bodyW / 2 + 0.008]}>
            <boxGeometry args={[0.065, 0.065, 0.014]} />
            <meshStandardMaterial color="#7DD3FC" emissive="#BAE6FD" emissiveIntensity={0.25} roughness={0.18} />
          </mesh>
          <mesh position={[0.06, 0.04 + bodyH * 0.72, bodyW / 2 + 0.008]}>
            <boxGeometry args={[0.065, 0.065, 0.014]} />
            <meshStandardMaterial color="#7DD3FC" emissive="#BAE6FD" emissiveIntensity={0.25} roughness={0.18} />
          </mesh>
          <mesh position={[0, 0.04 + bodyH * 0.65, -(bodyW / 2 + 0.008)]}>
            <boxGeometry args={[0.12, 0.07, 0.014]} />
            <meshStandardMaterial color="#7DD3FC" roughness={0.2} />
          </mesh>
        </>
      )}
      {tier >= 2 && (
        <mesh position={[0, 0.04 + bodyH * 0.44, bodyW / 2 + 0.016]}>
          <boxGeometry args={[bodyW + 0.02, 0.026, 0.032]} />
          <meshStandardMaterial color="#F59E0B" metalness={0.35} roughness={0.35} />
        </mesh>
      )}
      {/* Pitched colorful roof (tinted by owner color like 360mobi) */}
      <mesh
        position={[0, 0.04 + bodyH + 0.088, 0]}
        rotation={[0, Math.PI / 4, 0]}
        castShadow
      >
        <coneGeometry args={[bodyW * 0.9, 0.18, 4]} />
        <meshStandardMaterial color={roofColor} roughness={0.36} />
      </mesh>
      {/* Chimney */}
      {tier !== 1 && (
        <mesh position={[0.07, 0.04 + bodyH + 0.1, -0.05]} castShadow>
          <boxGeometry args={[0.045, 0.12, 0.045]} />
          <meshStandardMaterial color="#B45309" roughness={0.55} />
        </mesh>
      )}
    </group>
  );
};

/** Iconic 3D Miniature Landmarks (Kỳ Quan — Level 4, 1.26x grander & matching 2game.vn 360mobi VN) */
const LandmarkModel: React.FC<{
  type: LandmarkType;
  ownerColor?: string;
  z: number;
  baseY: number;
}> = ({ type, ownerColor = '#22C55E', z, baseY }) => {
  const groupRef = useRef<THREE.Group>(null);
  const starRef = useRef<THREE.Mesh>(null);
  const mountedAtRef = useRef<number>(performance.now());
  const settledRef = useRef(false);
  const BASE_SCALE = 1.26;

  useFrame((state, rawDelta) => {
    const delta = Math.min(rawDelta, 0.05);
    if (groupRef.current && !settledRef.current) {
      const p = Math.min(1, Math.max(0, (performance.now() - mountedAtRef.current) / 263));
      if (p >= 1) {
        settledRef.current = true;
        groupRef.current.scale.set(BASE_SCALE, BASE_SCALE, BASE_SCALE);
      } else {
        const overshoot = 1 + Math.sin(p * Math.PI * 1.5) * (1 - p) * 0.28;
        const s = (p < 0.2 ? (p / 0.2) * 1.05 : overshoot) * BASE_SCALE;
        groupRef.current.scale.set(s, s, s);
      }
    }
    if (starRef.current) {
      starRef.current.rotation.y += delta * 1.6;
      starRef.current.position.y =
        0.96 + Math.sin(state.clock.elapsedTime * 3.2) * 0.035;
    }
  });

  return (
    <group ref={groupRef} position={[0, baseY, z]} scale={[BASE_SCALE, BASE_SCALE, BASE_SCALE]}>
      {/* Sculpted Owner-Synced Heritage Plinth with crisp white trim */}
      <mesh position={[0, 0.024, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.7, 0.048, 0.42]} />
        <meshStandardMaterial color={ownerColor} roughness={0.34} />
      </mesh>
      <mesh position={[0, 0.052, 0]} receiveShadow>
        <boxGeometry args={[0.66, 0.014, 0.38]} />
        <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.062, 0]} receiveShadow>
        <boxGeometry args={[0.62, 0.014, 0.34]} />
        <meshStandardMaterial color="#D99B26" metalness={0.5} roughness={0.3} />
      </mesh>

      {/* 1. HÀ NỘI — Tháp Rùa (3-tier arched tower on Hoan Kiem emerald water) */}
      {type === 'hanoi' && (
        <group>
          <mesh position={[0, 0.072, 0]}>
            <boxGeometry args={[0.58, 0.02, 0.32]} />
            <meshStandardMaterial color="#2DD4BF" roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.16, 0]} castShadow>
            <boxGeometry args={[0.4, 0.16, 0.24]} />
            <meshStandardMaterial color="#E5D5BA" roughness={0.62} />
          </mesh>
          {[-0.1, 0, 0.1].map((ax, i) => (
            <mesh key={i} position={[ax, 0.14, 0.124]}>
              <boxGeometry args={[0.06, 0.1, 0.015]} />
              <meshStandardMaterial color="#4A2511" />
            </mesh>
          ))}
          <mesh position={[0, 0.27, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.34, 0.08, 4]} />
            <meshStandardMaterial color={ownerColor} roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.36, 0]} castShadow>
            <boxGeometry args={[0.29, 0.14, 0.19]} />
            <meshStandardMaterial color="#EFE2C8" roughness={0.58} />
          </mesh>
          <mesh position={[0, 0.46, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.26, 0.08, 4]} />
            <meshStandardMaterial color={ownerColor} roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.54, 0]} castShadow>
            <boxGeometry args={[0.18, 0.12, 0.14]} />
            <meshStandardMaterial color="#F7EFE0" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.65, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.18, 0.12, 4]} />
            <meshStandardMaterial color="#B91C1C" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.74, 0]}>
            <sphereGeometry args={[0.036, 10, 10]} />
            <meshStandardMaterial color="#FDE047" metalness={0.7} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* 2. TP.HCM — Chợ Bến Thành (Iconic Clock Tower & Market Eaves from 2game.vn) */}
      {type === 'hcm' && (
        <group>
          {/* Side market wings */}
          <mesh position={[0, 0.16, 0]} castShadow>
            <boxGeometry args={[0.56, 0.18, 0.24]} />
            <meshStandardMaterial color="#FEF3C7" roughness={0.52} />
          </mesh>
          <mesh position={[-0.2, 0.27, 0]} castShadow>
            <boxGeometry args={[0.18, 0.06, 0.27]} />
            <meshStandardMaterial color="#DC2626" roughness={0.45} />
          </mesh>
          <mesh position={[0.2, 0.27, 0]} castShadow>
            <boxGeometry args={[0.18, 0.06, 0.27]} />
            <meshStandardMaterial color="#DC2626" roughness={0.45} />
          </mesh>
          {/* Central Clock Tower */}
          <mesh position={[0, 0.34, 0.01]} castShadow>
            <boxGeometry args={[0.24, 0.44, 0.22]} />
            <meshStandardMaterial color="#FFFBEB" roughness={0.45} />
          </mesh>
          {/* Arched front gate */}
          <mesh position={[0, 0.15, 0.125]}>
            <boxGeometry args={[0.12, 0.15, 0.015]} />
            <meshStandardMaterial color="#5C2D16" />
          </mesh>
          {/* Iconic Round Clock Face */}
          <mesh position={[0, 0.4, 0.126]}>
            <circleGeometry args={[0.072, 18]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0, 0.4, 0.129]}>
            <ringGeometry args={[0.064, 0.076, 18]} />
            <meshBasicMaterial color="#B45309" />
          </mesh>
          {/* Tall terracotta spire roof */}
          <mesh position={[0, 0.65, 0.01]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.19, 0.22, 4]} />
            <meshStandardMaterial color="#DC2626" roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.8, 0.01]} castShadow>
            <cylinderGeometry args={[0.008, 0.018, 0.14, 6]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.7} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* 3. ĐÀ NẴNG — Cầu Rồng (Golden Dragon Bridge) */}
      {type === 'danang' && (
        <group>
          <mesh position={[0, 0.075, 0]}>
            <boxGeometry args={[0.58, 0.02, 0.3]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.15, 0]} castShadow>
            <boxGeometry args={[0.6, 0.055, 0.17]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.4} />
          </mesh>
          <mesh position={[-0.15, 0.25, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <torusGeometry args={[0.12, 0.036, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.6} roughness={0.25} />
          </mesh>
          <mesh position={[0.08, 0.28, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <torusGeometry args={[0.14, 0.04, 8, 16, Math.PI]} />
            <meshStandardMaterial color="#FBBF24" metalness={0.65} roughness={0.22} />
          </mesh>
          <mesh position={[0.24, 0.38, 0]} castShadow>
            <boxGeometry args={[0.13, 0.11, 0.11]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.65} roughness={0.22} />
          </mesh>
          <mesh position={[0.31, 0.43, 0]} rotation={[0, 0, -0.5]}>
            <coneGeometry args={[0.048, 0.11, 6]} />
            <meshStandardMaterial color="#EF4444" emissive="#F97316" emissiveIntensity={0.45} />
          </mesh>
        </group>
      )}

      {/* 4. CẦN THƠ — Bến Ninh Kiều (Curved bridge + Lotus-petal pavilion) */}
      {type === 'cantho' && (
        <group>
          <mesh position={[0, 0.075, 0]}>
            <boxGeometry args={[0.6, 0.022, 0.32]} />
            <meshStandardMaterial color="#0EA5E9" roughness={0.24} />
          </mesh>
          <mesh position={[-0.16, 0.13, 0]} rotation={[0, 0, 0.22]} castShadow>
            <boxGeometry args={[0.3, 0.04, 0.11]} />
            <meshStandardMaterial color="#FFFBEB" roughness={0.45} />
          </mesh>
          <mesh position={[0.1, 0.16, 0]} castShadow>
            <cylinderGeometry args={[0.17, 0.19, 0.12, 12]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.45} />
          </mesh>
          {/* Wide lotus petal canopy */}
          <mesh position={[0.1, 0.36, 0]} castShadow>
            <cylinderGeometry args={[0.03, 0.035, 0.28, 8]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.5} roughness={0.3} />
          </mesh>
          <mesh position={[0.1, 0.5, 0]} castShadow>
            <coneGeometry args={[0.26, 0.14, 8]} />
            <meshStandardMaterial color="#F472B6" roughness={0.35} />
          </mesh>
          <mesh position={[0.1, 0.56, 0]} castShadow>
            <coneGeometry args={[0.14, 0.12, 8]} />
            <meshStandardMaterial color="#FDE047" roughness={0.3} />
          </mesh>
        </group>
      )}

      {/* 5. BẠC LIÊU — Nhà Công Tử Bạc Liêu (2-story French colonial mansion) */}
      {type === 'baclieu' && (
        <group>
          <mesh position={[0, 0.23, 0]} castShadow>
            <boxGeometry args={[0.48, 0.32, 0.26]} />
            <meshStandardMaterial color="#FFFBEB" roughness={0.48} />
          </mesh>
          {/* Balcony & colonnade */}
          <mesh position={[0, 0.22, 0.145]}>
            <boxGeometry args={[0.44, 0.035, 0.05]} />
            <meshStandardMaterial color="#E5D5BA" roughness={0.5} />
          </mesh>
          {[-0.17, -0.06, 0.06, 0.17].map((cx, i) => (
            <mesh key={i} position={[cx, 0.23, 0.14]} castShadow>
              <cylinderGeometry args={[0.018, 0.02, 0.3, 8]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
            </mesh>
          ))}
          <mesh position={[0, 0.14, 0.135]}>
            <boxGeometry args={[0.1, 0.13, 0.015]} />
            <meshStandardMaterial color="#7C3F1D" />
          </mesh>
          <mesh position={[0, 0.45, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.36, 0.16, 4]} />
            <meshStandardMaterial color={ownerColor} roughness={0.4} />
          </mesh>
        </group>
      )}

      {/* 6. HẢI PHÒNG — Cảng Hải Phòng (Blue port gantry crane + containers + ship) */}
      {type === 'haiphong' && (
        <group>
          <mesh position={[0, 0.075, 0.09]}>
            <boxGeometry args={[0.58, 0.02, 0.14]} />
            <meshStandardMaterial color="#0284C7" roughness={0.25} />
          </mesh>
          {/* Port gantry crane */}
          <mesh position={[-0.14, 0.34, -0.05]} castShadow>
            <boxGeometry args={[0.06, 0.54, 0.06]} />
            <meshStandardMaterial color="#0284C7" metalness={0.35} roughness={0.35} />
          </mesh>
          <mesh position={[0.04, 0.54, -0.03]} rotation={[0, 0, 0.12]} castShadow>
            <boxGeometry args={[0.44, 0.055, 0.06]} />
            <meshStandardMaterial color="#38BDF8" metalness={0.35} roughness={0.35} />
          </mesh>
          {/* Colorful containers */}
          <mesh position={[0.14, 0.14, -0.07]} castShadow>
            <boxGeometry args={[0.2, 0.12, 0.1]} />
            <meshStandardMaterial color="#EF4444" roughness={0.45} />
          </mesh>
          <mesh position={[0.14, 0.25, -0.07]} castShadow>
            <boxGeometry args={[0.18, 0.1, 0.095]} />
            <meshStandardMaterial color="#F59E0B" roughness={0.45} />
          </mesh>
          {/* Mini cargo ship */}
          <mesh position={[-0.02, 0.12, 0.09]} castShadow>
            <boxGeometry args={[0.34, 0.08, 0.1]} />
            <meshStandardMaterial color="#1E293B" roughness={0.5} />
          </mesh>
          <mesh position={[0.08, 0.2, 0.09]} castShadow>
            <boxGeometry args={[0.09, 0.09, 0.08]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
          </mesh>
        </group>
      )}

      {/* 7. HUẾ — Chùa Thiên Mụ (Tall octagonal Phước Duyên pagoda) */}
      {type === 'hue' && (
        <group>
          {[0, 1, 2, 3, 4].map((lvl) => {
            const r = 0.22 - lvl * 0.03;
            const y = 0.14 + lvl * 0.135;
            return (
              <group key={lvl} position={[0, y, 0]}>
                <mesh castShadow>
                  <cylinderGeometry args={[r * 0.78, r * 0.84, 0.1, 8]} />
                  <meshStandardMaterial color="#E6C99E" roughness={0.55} />
                </mesh>
                <mesh position={[0, 0.068, 0]} castShadow>
                  <coneGeometry args={[r * 1.18, 0.065, 8]} />
                  <meshStandardMaterial color={lvl % 2 === 0 ? '#B91C1C' : ownerColor} roughness={0.42} />
                </mesh>
              </group>
            );
          })}
          <mesh position={[0, 0.84, 0]} castShadow>
            <coneGeometry args={[0.045, 0.12, 8]} />
            <meshStandardMaterial color="#FDE047" metalness={0.7} roughness={0.2} />
          </mesh>
        </group>
      )}

      {/* 8. HỘI AN — Chùa Cầu & Lanterns */}
      {type === 'hoian' && (
        <group>
          <mesh position={[0, 0.075, 0]}>
            <boxGeometry args={[0.58, 0.02, 0.3]} />
            <meshStandardMaterial color="#38BDF8" roughness={0.28} />
          </mesh>
          <mesh position={[0, 0.19, 0]} castShadow>
            <boxGeometry args={[0.52, 0.17, 0.19]} />
            <meshStandardMaterial color="#FDE047" roughness={0.46} />
          </mesh>
          <mesh position={[0, 0.33, 0]} castShadow>
            <boxGeometry args={[0.56, 0.1, 0.24]} />
            <meshStandardMaterial color="#B45309" roughness={0.48} />
          </mesh>
          {/* Red-gold rooftop crest */}
          <mesh position={[0, 0.44, 0]} castShadow>
            <boxGeometry args={[0.09, 0.07, 0.015]} />
            <meshStandardMaterial color="#DC2626" />
          </mesh>
          {[-0.19, 0, 0.19].map((lx, i) => (
            <mesh key={i} position={[lx, 0.22, 0.12]}>
              <sphereGeometry args={[0.038, 10, 10]} />
              <meshStandardMaterial
                color={i === 1 ? '#F59E0B' : '#EF4444'}
                emissive={i === 1 ? '#F59E0B' : '#EF4444'}
                emissiveIntensity={0.45}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* 9. QUY NHƠN — Tháp Đôi (Twin stepped Cham brick towers) */}
      {type === 'quynhon' && (
        <group>
          {/* Tall left tower */}
          <group position={[-0.13, 0, 0]}>
            <mesh position={[0, 0.22, 0]} castShadow>
              <boxGeometry args={[0.2, 0.3, 0.2]} />
              <meshStandardMaterial color="#C2673A" roughness={0.68} />
            </mesh>
            <mesh position={[0, 0.44, 0]} castShadow>
              <boxGeometry args={[0.15, 0.16, 0.15]} />
              <meshStandardMaterial color="#B4532A" roughness={0.68} />
            </mesh>
            <mesh position={[0, 0.59, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <coneGeometry args={[0.12, 0.16, 4]} />
              <meshStandardMaterial color="#9A3412" roughness={0.62} />
            </mesh>
          </group>
          {/* Shorter right tower */}
          <group position={[0.14, 0, 0.02]}>
            <mesh position={[0, 0.18, 0]} castShadow>
              <boxGeometry args={[0.17, 0.22, 0.17]} />
              <meshStandardMaterial color="#C2673A" roughness={0.68} />
            </mesh>
            <mesh position={[0, 0.35, 0]} castShadow>
              <boxGeometry args={[0.12, 0.13, 0.12]} />
              <meshStandardMaterial color="#B4532A" roughness={0.68} />
            </mesh>
            <mesh position={[0, 0.47, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <coneGeometry args={[0.095, 0.13, 4]} />
              <meshStandardMaterial color="#9A3412" roughness={0.62} />
            </mesh>
          </group>
        </group>
      )}

      {/* 10. VINH — Thành Cổ Vinh (Stepped stone citadel gate + 2-tier watchtower) */}
      {type === 'vinh' && (
        <group>
          <mesh position={[0, 0.18, 0]} castShadow>
            <boxGeometry args={[0.52, 0.22, 0.25]} />
            <meshStandardMaterial color="#A8A29E" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.15, 0.13]}>
            <boxGeometry args={[0.14, 0.15, 0.015]} />
            <meshStandardMaterial color="#292524" />
          </mesh>
          <mesh position={[0, 0.36, 0]} castShadow>
            <boxGeometry args={[0.3, 0.15, 0.18]} />
            <meshStandardMaterial color="#FEF3C7" roughness={0.55} />
          </mesh>
          <mesh position={[0, 0.48, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.28, 0.11, 4]} />
            <meshStandardMaterial color={ownerColor} roughness={0.42} />
          </mesh>
          <mesh position={[0, 0.6, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.2, 0.12, 4]} />
            <meshStandardMaterial color="#B91C1C" roughness={0.4} />
          </mesh>
        </group>
      )}

      {/* 11. TÂY NGUYÊN — Nhà Rông (Tall soaring steep-pitched stilt house) */}
      {type === 'taynguyen' && (
        <group>
          {/* Wooden stilts */}
          {[-0.16, 0.16].map((sx, i) => (
            <mesh key={i} position={[sx, 0.13, 0]} castShadow>
              <cylinderGeometry args={[0.025, 0.03, 0.14, 6]} />
              <meshStandardMaterial color="#78350F" roughness={0.75} />
            </mesh>
          ))}
          <mesh position={[0, 0.21, 0]} castShadow>
            <boxGeometry args={[0.42, 0.06, 0.22]} />
            <meshStandardMaterial color="#B45309" roughness={0.68} />
          </mesh>
          {/* Soaring steep blade roof */}
          <mesh position={[0, 0.52, 0]} scale={[1.2, 1, 0.65]} castShadow>
            <coneGeometry args={[0.25, 0.6, 4]} />
            <meshStandardMaterial color="#92400E" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.44, 0.12]}>
            <boxGeometry args={[0.24, 0.04, 0.015]} />
            <meshStandardMaterial color="#F59E0B" />
          </mesh>
        </group>
      )}

      {/* 12. NINH BÌNH — Cố Đô Hoa Lư (Stone Tam Quan triple-arch gate + pavilion) */}
      {type === 'ninhbinh' && (
        <group>
          <mesh position={[0, 0.19, 0]} castShadow>
            <boxGeometry args={[0.54, 0.24, 0.22]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.65} />
          </mesh>
          {[-0.16, 0, 0.16].map((ax, i) => (
            <mesh key={i} position={[ax, 0.15, 0.115]}>
              <boxGeometry args={[0.085, 0.14, 0.015]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
          ))}
          <mesh position={[0, 0.37, 0]} castShadow>
            <boxGeometry args={[0.32, 0.14, 0.18]} />
            <meshStandardMaterial color="#F1F5F9" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.5, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.3, 0.14, 4]} />
            <meshStandardMaterial color={ownerColor} roughness={0.42} />
          </mesh>
        </group>
      )}

      {/* 13. NHA TRANG — Tháp Trầm Hương (Pink-gold lotus-bud tower) */}
      {type === 'nhatrang' && (
        <group>
          <mesh position={[0, 0.14, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.26, 0.14, 10]} />
            <meshStandardMaterial color="#FED7AA" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.34, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.18, 0.28, 8]} />
            <meshStandardMaterial color="#FB7185" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.58, 0]} castShadow>
            <coneGeometry args={[0.18, 0.28, 8]} />
            <meshStandardMaterial color="#F43F5E" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.76, 0]}>
            <sphereGeometry args={[0.055, 12, 12]} />
            <meshStandardMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={0.5} />
          </mesh>
        </group>
      )}

      {/* 14. VŨNG TÀU — Ngọn Hải Đăng (Tall white cylindrical lighthouse) */}
      {type === 'vungtau' && (
        <group>
          <mesh position={[0, 0.13, 0]} castShadow>
            <boxGeometry args={[0.34, 0.12, 0.24]} />
            <meshStandardMaterial color="#FEF3C7" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.42, 0]} castShadow>
            <cylinderGeometry args={[0.095, 0.125, 0.52, 14]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.32} />
          </mesh>
          <mesh position={[0, 0.68, 0]} castShadow>
            <cylinderGeometry args={[0.14, 0.13, 0.04, 14]} />
            <meshStandardMaterial color={ownerColor} roughness={0.38} />
          </mesh>
          <mesh position={[0, 0.75, 0]}>
            <cylinderGeometry args={[0.075, 0.08, 0.1, 12]} />
            <meshStandardMaterial color="#FEF08A" emissive="#FBBF24" emissiveIntensity={0.75} />
          </mesh>
          <mesh position={[0, 0.84, 0]} castShadow>
            <coneGeometry args={[0.09, 0.09, 12]} />
            <meshStandardMaterial color="#DC2626" roughness={0.35} />
          </mesh>
        </group>
      )}

      {/* 15. BÌNH DƯƠNG — Nhà Thờ Chánh Tòa (Gothic twin spires + central dome) */}
      {type === 'binhduong' && (
        <group>
          <mesh position={[0, 0.22, 0]} castShadow>
            <boxGeometry args={[0.42, 0.28, 0.26]} />
            <meshStandardMaterial color="#FFF7ED" roughness={0.48} />
          </mesh>
          {/* Twin Gothic spires */}
          {[-0.14, 0.14].map((tx, i) => (
            <group key={i} position={[tx, 0, 0.05]}>
              <mesh position={[0, 0.44, 0]} castShadow>
                <boxGeometry args={[0.1, 0.24, 0.1]} />
                <meshStandardMaterial color="#FFEDD5" roughness={0.45} />
              </mesh>
              <mesh position={[0, 0.68, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
                <coneGeometry args={[0.085, 0.28, 4]} />
                <meshStandardMaterial color={ownerColor} roughness={0.38} />
              </mesh>
            </group>
          ))}
          {/* Central rear dome */}
          <mesh position={[0, 0.42, -0.04]} castShadow>
            <sphereGeometry args={[0.11, 14, 12]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.4} roughness={0.35} />
          </mesh>
        </group>
      )}

      {/* 16. PHAN THIẾT — Hải Đăng Kê Gà (Tall octagonal stone lighthouse) */}
      {type === 'phanthiet' && (
        <group>
          <mesh position={[0, 0.12, 0]} castShadow>
            <cylinderGeometry args={[0.22, 0.26, 0.1, 8]} />
            <meshStandardMaterial color="#94A3B8" roughness={0.72} />
          </mesh>
          <mesh position={[0, 0.44, 0]} castShadow>
            <cylinderGeometry args={[0.095, 0.14, 0.56, 8]} />
            <meshStandardMaterial color="#D6D3D1" roughness={0.62} />
          </mesh>
          <mesh position={[0, 0.72, 0]} castShadow>
            <cylinderGeometry args={[0.13, 0.12, 0.045, 8]} />
            <meshStandardMaterial color="#475569" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.79, 0]}>
            <sphereGeometry args={[0.075, 12, 12]} />
            <meshStandardMaterial color="#FDE047" emissive="#F59E0B" emissiveIntensity={0.75} />
          </mesh>
        </group>
      )}

      {/* 17. THÁI BÌNH — Đền Tiên La (Multi-tier curved stone temple gate from 2game.vn) */}
      {type === 'thaibinh' && (
        <group>
          <mesh position={[0, 0.18, 0]} castShadow>
            <boxGeometry args={[0.46, 0.22, 0.24]} />
            <meshStandardMaterial color="#B8B2A6" roughness={0.65} />
          </mesh>
          <mesh position={[0, 0.14, 0.125]}>
            <boxGeometry args={[0.12, 0.13, 0.015]} />
            <meshStandardMaterial color="#5C2D16" />
          </mesh>
          <mesh position={[0, 0.32, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.36, 0.12, 4]} />
            <meshStandardMaterial color={ownerColor} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.44, 0]} castShadow>
            <boxGeometry args={[0.24, 0.14, 0.18]} />
            <meshStandardMaterial color="#D6D3C9" roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.58, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <coneGeometry args={[0.25, 0.16, 4]} />
            <meshStandardMaterial color={ownerColor} roughness={0.38} />
          </mesh>
        </group>
      )}

      {/* 18. NAM ĐỊNH — Bảo Tàng Tỉnh Nam Định (Colonnade museum + VN flag from 2game.vn) */}
      {type === 'namdinh' && (
        <group>
          <mesh position={[0, 0.2, 0]} castShadow>
            <boxGeometry args={[0.52, 0.24, 0.24]} />
            <meshStandardMaterial color="#E7E5E4" roughness={0.55} />
          </mesh>
          {[-0.2, -0.1, 0, 0.1, 0.2].map((cx, i) => (
            <mesh key={i} position={[cx, 0.2, 0.135]} castShadow>
              <cylinderGeometry args={[0.018, 0.02, 0.23, 8]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
            </mesh>
          ))}
          <mesh position={[0, 0.35, 0]} castShadow>
            <boxGeometry args={[0.56, 0.08, 0.28]} />
            <meshStandardMaterial color={ownerColor} roughness={0.4} />
          </mesh>
          <mesh position={[0, 0.42, 0]} castShadow>
            <boxGeometry args={[0.32, 0.07, 0.18]} />
            <meshStandardMaterial color={ownerColor} roughness={0.38} />
          </mesh>
          {/* Flagpole with Vietnamese Red-Gold Flag */}
          <mesh position={[0, 0.58, 0]} castShadow>
            <cylinderGeometry args={[0.012, 0.014, 0.28, 6]} />
            <meshStandardMaterial color="#F59E0B" metalness={0.65} roughness={0.25} />
          </mesh>
          <mesh position={[0.08, 0.65, 0]}>
            <boxGeometry args={[0.15, 0.1, 0.014]} />
            <meshStandardMaterial color="#DC2626" roughness={0.4} />
          </mesh>
          <mesh position={[0.08, 0.65, 0.01]}>
            <circleGeometry args={[0.024, 5]} />
            <meshBasicMaterial color="#FDE047" />
          </mesh>
        </group>
      )}

      {/* 19. ĐÀ LẠT — Ga Đà Lạt / Biệt Thự Hoa (3-peak pink roof + pine + flowers) */}
      {type === 'dalat' && (
        <group>
          <mesh position={[0, 0.075, 0]}>
            <boxGeometry args={[0.58, 0.025, 0.32]} />
            <meshStandardMaterial color="#4ADE80" roughness={0.7} />
          </mesh>
          <mesh position={[-0.04, 0.2, 0]} castShadow>
            <boxGeometry args={[0.4, 0.22, 0.2]} />
            <meshStandardMaterial color="#FEF08A" roughness={0.45} />
          </mesh>
          {[-0.14, -0.04, 0.06].map((rx, idx) => (
            <mesh key={idx} position={[rx, 0.38, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
              <coneGeometry args={[0.11, 0.18, 4]} />
              <meshStandardMaterial color="#EC4899" roughness={0.38} />
            </mesh>
          ))}
          <mesh position={[0.21, 0.16, 0.02]} castShadow>
            <cylinderGeometry args={[0.025, 0.032, 0.14, 6]} />
            <meshStandardMaterial color="#78350F" />
          </mesh>
          <mesh position={[0.21, 0.34, 0.02]} castShadow>
            <coneGeometry args={[0.11, 0.28, 7]} />
            <meshStandardMaterial color="#16A34A" roughness={0.55} />
          </mesh>
        </group>
      )}

      {/* WORLD MAP LANDMARKS (Preserved) */}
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

      {type === 'pyramid' && (
        <mesh position={[0, 0.28, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.29, 0.48, 4]} />
          <meshStandardMaterial color="#EAB308" roughness={0.45} />
        </mesh>
      )}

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
      <mesh ref={starRef} position={[0, 0.96, 0]} castShadow>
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
  tileId,
  tileName,
  ownerColor,
  stripZ,
  baseY,
}) => {
  if (houses <= 0) return null;

  const facingRotY = getBuildingFacingRotY(tileId);

  if (houses >= 4) {
    return (
      <group rotation={[0, facingRotY, 0]}>
        <LandmarkModel
          type={pickLandmarkType(tileName)}
          ownerColor={ownerColor}
          z={stripZ}
          baseY={baseY}
        />
      </group>
    );
  }

  const spacing = 0.32;
  const startX = -((houses - 1) * spacing) / 2;

  return (
    <group rotation={[0, facingRotY, 0]}>
      {Array.from({ length: houses }).map((_, idx) => (
        <ToyHouseMesh
          key={idx}
          tier={idx}
          ownerColor={ownerColor}
          x={startX + idx * spacing}
          z={stripZ}
          baseY={baseY}
        />
      ))}
    </group>
  );
};
