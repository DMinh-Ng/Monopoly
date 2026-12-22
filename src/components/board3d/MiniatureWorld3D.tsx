import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

/**
 * Hand-painted sunlit miniature diorama meadow texture (#74B35B -> #528C43) with:
 * - Natural lush grass tonal gradient + subtle grass blades (ZERO hexagons!)
 * - Soft curving sandy village footpaths linking the cottages & wooden footbridge
 * - Winding clear turquoise stream bed in the lower-left corner
 * - Soft grounded contact shadow under the diamond board
 */
function createDioramaMeadowTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // 1. Lush sunlit meadow gradient (#74B35B center -> #528C43 edges)
    const grad = ctx.createRadialGradient(
      size * 0.48,
      size * 0.45,
      size * 0.08,
      size * 0.5,
      size * 0.5,
      size * 0.68,
    );
    grad.addColorStop(0, '#84C368');
    grad.addColorStop(0.36, '#74B35B');
    grad.addColorStop(0.72, '#609E4E');
    grad.addColorStop(1, '#528C43');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // 2. Soft sunlit & shaded hillside dappling
    const hills: [number, number, number, string][] = [
      [220, 260, 175, 'rgba(182, 232, 118, 0.28)'],
      [810, 290, 185, 'rgba(174, 224, 114, 0.24)'],
      [790, 740, 190, 'rgba(54, 112, 42, 0.24)'],
      [250, 780, 170, 'rgba(58, 118, 44, 0.22)'],
      [512, 170, 160, 'rgba(194, 238, 132, 0.22)'],
    ];
    for (const [x, y, r, c] of hills) {
      const hg = ctx.createRadialGradient(x, y, 8, x, y, r);
      hg.addColorStop(0, c);
      hg.addColorStop(1, 'rgba(116, 179, 91, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // 3. Curving warm sandy-cream garden footpaths on left & right flanks
    const drawFootpath = (pts: [number, number][]) => {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2;
        const my = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last[0], last[1]);

      // Soft warm earth border
      ctx.strokeStyle = 'rgba(172, 138, 86, 0.55)';
      ctx.lineWidth = 34;
      ctx.stroke();

      // Sunlit sandy path core
      ctx.strokeStyle = 'rgba(232, 206, 154, 0.88)';
      ctx.lineWidth = 24;
      ctx.stroke();
      ctx.restore();
    };

    // Left footpath: Upper-left cottage -> winding down to wooden bridge
    drawFootpath([
      [185, 345],
      [225, 420],
      [212, 520],
      [246, 610],
      [220, 685],
    ]);

    // Right footpath: Upper-right cottage -> park bench -> lower-right cottage
    drawFootpath([
      [818, 355],
      [785, 455],
      [818, 560],
      [842, 650],
      [795, 735],
    ]);

    // 4. Winding clear-blue creek bed in lower-left quadrant
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(45, 535);
    ctx.bezierCurveTo(150, 560, 175, 650, 265, 705);
    ctx.bezierCurveTo(340, 750, 395, 835, 455, 985);

    // Sandy pebble riverbank edge
    ctx.strokeStyle = '#C9B382';
    ctx.lineWidth = 76;
    ctx.stroke();

    // Shallow turquoise-aqua shoreline
    ctx.strokeStyle = '#7CE4F5';
    ctx.lineWidth = 58;
    ctx.stroke();

    // Clear deep stream core
    ctx.strokeStyle = '#3DA7DC';
    ctx.lineWidth = 38;
    ctx.stroke();

    // Soft white water flow streaks
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 4;
    ctx.setLineDash([18, 22]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // 5. Fine hand-painted grass tufts & tiny daisy flecks (outside water)
    const rand = (seed: number) => {
      const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
      return s - Math.floor(s);
    };
    ctx.lineCap = 'round';
    for (let i = 0; i < 1800; i++) {
      const x = rand(i * 3 + 1) * size;
      const y = rand(i * 3 + 2) * size;
      // Skip right on top of the lower-left stream diagonal
      if (x < 460 && y > 500 && Math.abs((y - 535) - (x - 45) * 1.05) < 52) {
        continue;
      }
      const h = 5 + rand(i * 3 + 3) * 6;
      ctx.strokeStyle =
        i % 3 === 0
          ? 'rgba(178, 228, 114, 0.52)'
          : i % 3 === 1
            ? 'rgba(46, 102, 36, 0.4)'
            : 'rgba(132, 194, 86, 0.45)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 2.5, y - h);
      ctx.moveTo(x, y);
      ctx.lineTo(x + 2, y - h * 0.9);
      ctx.stroke();
    }

    // 6. Grounded warm contact shadow under the diamond board
    ctx.save();
    ctx.translate(size / 2, size / 2);
    ctx.rotate(Math.PI / 4);
    ctx.shadowColor = 'rgba(22, 54, 18, 0.52)';
    ctx.shadowBlur = 30;
    ctx.fillStyle = 'rgba(22, 54, 18, 0.36)';
    ctx.fillRect(-190, -190, 380, 380);
    ctx.restore();
    // 7. Feather outer border of the center detail overlay into transparent so zero rectangular seam ever shows
    ctx.save();
    ctx.globalCompositeOperation = 'destination-in';
    const fadeGrad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.34,
      size / 2,
      size / 2,
      size * 0.5,
    );
    fadeGrad.addColorStop(0, 'rgba(255, 255, 255, 1)');
    fadeGrad.addColorStop(0.76, 'rgba(255, 255, 255, 1)');
    fadeGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = fadeGrad;
    ctx.fillRect(0, 0, size, size);
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

/** Seamless outer tiled grass carpet (80x80) so no ground seam or stretched edge ever appears */
function createInfiniteMeadowBaseTexture(): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = '#5F9E4E';
    ctx.fillRect(0, 0, size, size);

    const rand = (seed: number) => {
      const s = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
      return s - Math.floor(s);
    };

    for (let i = 0; i < 12; i++) {
      const x = rand(i * 5 + 1) * size;
      const y = rand(i * 5 + 2) * size;
      const r = 70 + rand(i * 5 + 3) * 60;
      const col =
        i % 2 === 0
          ? 'rgba(116, 179, 91, 0.35)'
          : 'rgba(76, 134, 62, 0.28)';
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          const cx = x + ox;
          const cy = y + oy;
          if (cx + r < 0 || cx - r > size || cy + r < 0 || cy - r > size) {
            continue;
          }
          const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, r);
          g.addColorStop(0, col);
          g.addColorStop(1, 'rgba(95, 158, 78, 0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.lineCap = 'round';
    for (let i = 0; i < 420; i++) {
      const x = rand(i * 3 + 101) * size;
      const y = rand(i * 3 + 102) * size;
      const h = 5 + rand(i * 3 + 103) * 6;
      ctx.strokeStyle =
        i % 2 === 0 ? 'rgba(164, 218, 108, 0.38)' : 'rgba(54, 110, 42, 0.34)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x - 2.5, y - h);
      ctx.moveTo(x, y);
      ctx.lineTo(x + 2, y - h * 0.9);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(12, 12);
  tex.anisotropy = 8;
  return tex;
}

/** Lush multi-layered rounded foliage tree (2–3 stacked organic spheres/icosahedrons — ZERO sharp cones!) */
const LushMultiCanopyTree3D: React.FC<{
  position: [number, number, number];
  scale?: number;
  variant?: 0 | 1 | 2;
}> = ({ position, scale = 1, variant = 0 }) => {
  const palettes = [
    ['#3F8E3B', '#5BB44C', '#7DD162'],
    ['#357D38', '#4EA548', '#6EC458'],
    ['#4C9B3C', '#6CC050', '#92DA68'],
  ];
  const [dark, mid, light] = palettes[variant];

  return (
    <group position={position} scale={[scale, scale, scale]}>
      {/* Warm sturdy wooden trunk */}
      <mesh position={[0, 0.34, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.075, 0.125, 0.68, 8]} />
        <meshStandardMaterial color="#7C4F2B" roughness={0.82} />
      </mesh>
      {/* Lower shaded canopy layer */}
      <mesh position={[-0.14, 0.72, 0.08]} castShadow receiveShadow>
        <icosahedronGeometry args={[0.36, 1]} />
        <meshStandardMaterial color={dark} roughness={0.72} />
      </mesh>
      <mesh position={[0.2, 0.7, -0.06]} castShadow receiveShadow>
        <icosahedronGeometry args={[0.32, 1]} />
        <meshStandardMaterial color={dark} roughness={0.72} />
      </mesh>
      {/* Mid lush canopy puff */}
      <mesh position={[0.02, 0.94, 0.02]} castShadow receiveShadow>
        <icosahedronGeometry args={[0.42, 1]} />
        <meshStandardMaterial color={mid} roughness={0.68} />
      </mesh>
      {/* Sunlit crown highlight puff */}
      <mesh position={[-0.08, 1.18, 0.06]} castShadow>
        <sphereGeometry args={[0.26, 12, 10]} />
        <meshStandardMaterial color={light} roughness={0.64} />
      </mesh>
    </group>
  );
};

/** Cozy miniature tiled-roof village cottage with glowing windows, chimney & white picket fence */
const MiniVillageCottage3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  roofColor?: string;
  wallColor?: string;
  scale?: number;
}> = ({
  position,
  rotationY = 0,
  roofColor = '#D96B43',
  wallColor = '#FFF5DF',
  scale = 1,
}) => (
  <group position={position} rotation={[0, rotationY, 0]} scale={[scale, scale, scale]}>
    {/* Stone foundation plinth */}
    <mesh position={[0, 0.07, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.28, 0.14, 1.06]} />
      <meshStandardMaterial color="#9E9589" roughness={0.82} />
    </mesh>
    {/* Warm cream plaster walls */}
    <mesh position={[0, 0.44, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.18, 0.62, 0.94]} />
      <meshStandardMaterial color={wallColor} roughness={0.62} />
    </mesh>
    {/* Pitched terracotta/crimson roof */}
    <mesh position={[0, 0.96, 0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow>
      <coneGeometry args={[0.96, 0.56, 4]} />
      <meshStandardMaterial color={roofColor} roughness={0.52} />
    </mesh>
    {/* Cozy stone chimney */}
    <mesh position={[0.32, 1.02, -0.18]} castShadow>
      <boxGeometry args={[0.18, 0.44, 0.18]} />
      <meshStandardMaterial color="#B56A4C" roughness={0.72} />
    </mesh>
    {/* Arched wooden front door */}
    <mesh position={[0, 0.3, 0.48]}>
      <boxGeometry args={[0.24, 0.38, 0.03]} />
      <meshStandardMaterial color="#7C4722" roughness={0.65} />
    </mesh>
    {/* Warm sunlit glowing windows */}
    <mesh position={[-0.36, 0.46, 0.48]}>
      <boxGeometry args={[0.2, 0.2, 0.03]} />
      <meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={0.28} roughness={0.3} />
    </mesh>
    <mesh position={[0.36, 0.46, 0.48]}>
      <boxGeometry args={[0.2, 0.2, 0.03]} />
      <meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={0.28} roughness={0.3} />
    </mesh>
    {/* Side windows */}
    <mesh position={[0.6, 0.46, 0]}>
      <boxGeometry args={[0.03, 0.22, 0.24]} />
      <meshStandardMaterial color="#FEF08A" emissive="#F59E0B" emissiveIntensity={0.22} roughness={0.3} />
    </mesh>
    {/* Cute wooden yard picket fence flanking front */}
    {[-0.66, -0.48, 0.48, 0.66].map((fx, i) => (
      <mesh key={i} position={[fx, 0.15, 0.72]} castShadow>
        <boxGeometry args={[0.06, 0.24, 0.05]} />
        <meshStandardMaterial color="#A8743E" roughness={0.75} />
      </mesh>
    ))}
    <mesh position={[-0.57, 0.18, 0.72]}>
      <boxGeometry args={[0.26, 0.04, 0.04]} />
      <meshStandardMaterial color="#A8743E" roughness={0.75} />
    </mesh>
    <mesh position={[0.57, 0.18, 0.72]}>
      <boxGeometry args={[0.26, 0.04, 0.04]} />
      <meshStandardMaterial color="#A8743E" roughness={0.75} />
    </mesh>
  </group>
);

/** Charming arched miniature wooden footbridge spanning the lower-left stream */
const ArchedWoodBridge3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
}> = ({ position, rotationY = -0.68 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Curved timber bridge deck planks */}
    {[-0.52, -0.35, -0.18, 0, 0.18, 0.35, 0.52].map((z, i) => {
      const archY = 0.09 + Math.cos((z / 0.6) * (Math.PI / 2)) * 0.2;
      const tilt = -z * 0.42;
      return (
        <mesh
          key={i}
          position={[0, archY, z]}
          rotation={[tilt, 0, 0]}
          castShadow
          receiveShadow
        >
          <boxGeometry args={[0.88, 0.055, 0.15]} />
          <meshStandardMaterial color="#B57B44" roughness={0.74} />
        </mesh>
      );
    })}
    {/* Left & Right wooden handrail posts */}
    {[-0.4, 0.4].map((xSide, sIdx) => (
      <group key={sIdx}>
        {[-0.5, 0, 0.5].map((zPost, pIdx) => {
          const baseH = pIdx === 1 ? 0.29 : 0.14;
          return (
            <mesh key={pIdx} position={[xSide, baseH + 0.15, zPost]} castShadow>
              <boxGeometry args={[0.055, 0.3, 0.055]} />
              <meshStandardMaterial color="#7C4D25" roughness={0.78} />
            </mesh>
          );
        })}
        {/* Top rail segments */}
        <mesh position={[xSide, 0.37, -0.25]} rotation={[0.26, 0, 0]} castShadow>
          <boxGeometry args={[0.055, 0.055, 0.56]} />
          <meshStandardMaterial color="#8F5B2C" roughness={0.75} />
        </mesh>
        <mesh position={[xSide, 0.37, 0.25]} rotation={[-0.26, 0, 0]} castShadow>
          <boxGeometry args={[0.055, 0.055, 0.56]} />
          <meshStandardMaterial color="#8F5B2C" roughness={0.75} />
        </mesh>
      </group>
    ))}
  </group>
);

/** Warm glowing miniature vintage streetlamp placed neatly beside footpaths & outer board rim */
const WarmStreetLamp3D: React.FC<{ position: [number, number, number] }> = ({
  position,
}) => (
  <group position={position}>
    <mesh position={[0, 0.06, 0]} castShadow>
      <cylinderGeometry args={[0.07, 0.1, 0.12, 8]} />
      <meshStandardMaterial color="#3B322C" roughness={0.6} />
    </mesh>
    <mesh position={[0, 0.42, 0]} castShadow>
      <cylinderGeometry args={[0.026, 0.036, 0.72, 8]} />
      <meshStandardMaterial color="#3F352E" metalness={0.35} roughness={0.45} />
    </mesh>
    <mesh position={[0, 0.82, 0]}>
      <sphereGeometry args={[0.095, 10, 10]} />
      <meshStandardMaterial
        color="#FFFBEB"
        emissive="#FBBF24"
        emissiveIntensity={0.95}
      />
    </mesh>
    <mesh position={[0, 0.92, 0]}>
      <coneGeometry args={[0.11, 0.08, 8]} />
      <meshStandardMaterial color="#3B322C" roughness={0.5} />
    </mesh>
  </group>
);

/** Miniature wooden park bench tucked beside the right garden footpath */
const MiniParkBench3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
}> = ({ position, rotationY = 0 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.16, 0]} castShadow>
      <boxGeometry args={[0.62, 0.05, 0.22]} />
      <meshStandardMaterial color="#9A6232" roughness={0.75} />
    </mesh>
    <mesh position={[0, 0.29, -0.09]} rotation={[-0.18, 0, 0]} castShadow>
      <boxGeometry args={[0.62, 0.16, 0.04]} />
      <meshStandardMaterial color="#875328" roughness={0.75} />
    </mesh>
    {[-0.24, 0.24].map((lx, i) => (
      <mesh key={i} position={[lx, 0.08, 0]} castShadow>
        <boxGeometry args={[0.05, 0.16, 0.2]} />
        <meshStandardMaterial color="#3F352E" roughness={0.6} />
      </mesh>
    ))}
  </group>
);

/** Cute miniature pastel toy sedan parked beside the lower-right village cottage */
const MiniToyCar3D: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  color?: string;
}> = ({ position, rotationY = 0.5, color = '#38BDF8' }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Lower chassis */}
    <mesh position={[0, 0.14, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.42, 0.16, 0.76]} />
      <meshStandardMaterial color={color} roughness={0.32} metalness={0.12} />
    </mesh>
    {/* Rounded cabin top */}
    <mesh position={[0, 0.27, -0.04]} castShadow>
      <boxGeometry args={[0.34, 0.14, 0.42]} />
      <meshStandardMaterial color="#FFFDF7" roughness={0.3} />
    </mesh>
    {/* Windshield glass */}
    <mesh position={[0, 0.27, 0.175]}>
      <boxGeometry args={[0.29, 0.1, 0.02]} />
      <meshStandardMaterial color="#7DD3FC" roughness={0.15} metalness={0.2} />
    </mesh>
    {/* 4 tiny dark wheels */}
    {[
      [-0.21, 0.08, 0.22],
      [0.21, 0.08, 0.22],
      [-0.21, 0.08, -0.22],
      [0.21, 0.08, -0.22],
    ].map(([wx, wy, wz], i) => (
      <mesh key={i} position={[wx, wy, wz]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 0.06, 10]} />
        <meshStandardMaterial color="#27272A" roughness={0.7} />
      </mesh>
    ))}
  </group>
);

/** Smooth rounded river pebbles & gentle mossy grass hillock */
const RiverPebbleCluster3D: React.FC<{ position: [number, number, number] }> = ({
  position,
}) => (
  <group position={position}>
    <mesh position={[0, 0.06, 0]} scale={[1.2, 0.65, 0.95]} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.16, 0]} />
      <meshStandardMaterial color="#CBD5E1" roughness={0.78} />
    </mesh>
    <mesh position={[0.2, 0.05, 0.12]} scale={[1.0, 0.6, 1.1]} castShadow receiveShadow>
      <dodecahedronGeometry args={[0.12, 0]} />
      <meshStandardMaterial color="#94A3B8" roughness={0.82} />
    </mesh>
    <mesh position={[-0.16, 0.04, 0.15]} scale={[1.1, 0.55, 0.85]} receiveShadow>
      <dodecahedronGeometry args={[0.095, 0]} />
      <meshStandardMaterial color="#E2E8F0" roughness={0.75} />
    </mesh>
  </group>
);

export const MiniatureWorld3D: React.FC = () => {
  const baseGrassTexture = useMemo(() => createInfiniteMeadowBaseTexture(), []);
  const meadowTexture = useMemo(() => createDioramaMeadowTexture(), []);

  useEffect(() => {
    return () => {
      baseGrassTexture.dispose();
      meadowTexture.dispose();
    };
  }, [baseGrassTexture, meadowTexture]);

  const groundY = -0.54;

  return (
    <group>
      {/* Expansive 80x80 Seamless Tiled Meadow Ground (zero edge seams or stretched corners!) */}
      <mesh
        position={[0, groundY - 0.008, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[80, 80]} />
        <meshStandardMaterial
          map={baseGrassTexture}
          roughness={0.88}
          metalness={0.01}
        />
      </mesh>

      {/* Feathered Center Diorama Meadow Overlay (Sunlit Center + Footpaths + Winding Creek) */}
      <mesh
        position={[0, groundY, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[34, 34]} />
        <meshStandardMaterial
          map={meadowTexture}
          transparent
          roughness={0.86}
          metalness={0.02}
        />
      </mesh>

      {/* Glossy Translucent Water Shimmer Overlay Strip on Lower-Left Stream */}
      <mesh position={[-8.2, groundY + 0.012, 5.2]} rotation={[-Math.PI / 2, 0, -0.78]}>
        <planeGeometry args={[1.3, 13.5]} />
        <meshStandardMaterial
          color="#7DD3FC"
          transparent
          opacity={0.34}
          roughness={0.08}
          metalness={0.18}
          depthWrite={false}
        />
      </mesh>

      {/* ============================================================
          CLUSTER 1: UPPER-LEFT VILLAGE COTTAGE & LEAFY TREE GROVE (Flat on groundY, zero hill clipping!)
          ============================================================ */}
      <MiniVillageCottage3D
        position={[-9.55, groundY, -2.65]}
        rotationY={0.72}
        roofColor="#DE6F45"
        wallColor="#FFF6E2"
        scale={1.08}
      />
      <LushMultiCanopyTree3D position={[-11.1, groundY, -3.55]} scale={1.15} variant={0} />
      <LushMultiCanopyTree3D position={[-10.45, groundY, -1.25]} scale={0.95} variant={1} />
      <LushMultiCanopyTree3D position={[-8.3, groundY, -4.45]} scale={0.9} variant={2} />
      <WarmStreetLamp3D position={[-8.0, groundY, -2.25]} />

      {/* ============================================================
          CLUSTER 2: LOWER-LEFT WINDING STREAM, ARCHED WOOD BRIDGE & PEBBLES
          ============================================================ */}
      <ArchedWoodBridge3D position={[-8.1, groundY, 4.15]} rotationY={-0.72} />
      <RiverPebbleCluster3D position={[-9.55, groundY, 2.55]} />
      <RiverPebbleCluster3D position={[-6.85, groundY, 5.55]} />
      <RiverPebbleCluster3D position={[-8.95, groundY, 5.75]} />
      <LushMultiCanopyTree3D position={[-10.4, groundY, 1.85]} scale={1.08} variant={2} />
      <LushMultiCanopyTree3D position={[-10.8, groundY, 3.9]} scale={0.88} variant={0} />
      <LushMultiCanopyTree3D position={[-6.2, groundY, 7.2]} scale={0.95} variant={1} />

      {/* ============================================================
          CLUSTER 3: UPPER-TOP MEADOW GROVE & COZY COTTAGE
          ============================================================ */}
      <LushMultiCanopyTree3D position={[-4.1, groundY, -7.85]} scale={1.12} variant={1} />
      <LushMultiCanopyTree3D position={[-2.95, groundY, -8.5]} scale={0.86} variant={2} />
      <LushMultiCanopyTree3D position={[4.15, groundY, -7.75]} scale={1.08} variant={0} />
      <LushMultiCanopyTree3D position={[5.25, groundY, -8.35]} scale={0.85} variant={2} />
      <WarmStreetLamp3D position={[4.35, groundY, -6.2]} />

      {/* ============================================================
          CLUSTER 4: RIGHT & LOWER-RIGHT VILLAGE COTTAGES, BENCH & MINI CAR
          ============================================================ */}
      <MiniVillageCottage3D
        position={[9.55, groundY, -2.25]}
        rotationY={-0.68}
        roofColor="#D86542"
        wallColor="#FFF5DF"
        scale={1.04}
      />
      <MiniParkBench3D position={[9.45, groundY, -0.35]} rotationY={-0.55} />
      <WarmStreetLamp3D position={[8.15, groundY, -1.65]} />
      <LushMultiCanopyTree3D position={[11.15, groundY, -1.45]} scale={1.12} variant={0} />
      <LushMultiCanopyTree3D position={[10.55, groundY, -3.85]} scale={0.92} variant={2} />

      {/* Lower-Right Cozy Cottage + Cute Mini Car + Tree Cluster */}
      <MiniVillageCottage3D
        position={[9.65, groundY, 3.15]}
        rotationY={-0.9}
        roofColor="#C94B4B"
        wallColor="#FFF8E8"
        scale={0.96}
      />
      <MiniToyCar3D position={[8.05, groundY, 2.35]} rotationY={-0.65} color="#38BDF8" />
      <LushMultiCanopyTree3D position={[10.95, groundY, 1.9]} scale={0.96} variant={1} />
      <LushMultiCanopyTree3D position={[10.45, groundY, 4.7]} scale={1.06} variant={0} />
      <WarmStreetLamp3D position={[7.7, groundY, 3.8]} />
    </group>
  );
};
