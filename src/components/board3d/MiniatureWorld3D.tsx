import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';

/**
 * Procedural illustrated vintage world-map parchment texture (disposed cleanly on unmount).
 * Creates the warm tabletop miniature-world backdrop inspired by classic 3D isometric board games.
 */
function createParchmentMapTexture(): THREE.CanvasTexture {
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    // 1. Warm vintage ocean-parchment radial base
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      size * 0.14,
      size / 2,
      size / 2,
      size * 0.65,
    );
    grad.addColorStop(0, '#E8DAC2');
    grad.addColorStop(0.52, '#DECBA8');
    grad.addColorStop(0.85, '#CBB38D');
    grad.addColorStop(1, '#B3976F');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);

    // 2. Soft vintage coastal water washes around outer map regions
    const seaPatches = [
      { x: 180, y: 210, rx: 170, ry: 120, rot: -0.3 },
      { x: 840, y: 220, rx: 180, ry: 130, rot: 0.25 },
      { x: 170, y: 810, rx: 190, ry: 125, rot: 0.2 },
      { x: 845, y: 800, rx: 175, ry: 130, rot: -0.25 },
      { x: 512, y: 110, rx: 220, ry: 80, rot: 0 },
      { x: 512, y: 920, rx: 220, ry: 85, rot: 0 },
    ];
    for (const p of seaPatches) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      const sg = ctx.createRadialGradient(0, 0, 10, 0, 0, p.rx);
      sg.addColorStop(0, 'rgba(130, 178, 196, 0.36)');
      sg.addColorStop(0.7, 'rgba(148, 188, 200, 0.18)');
      sg.addColorStop(1, 'rgba(148, 188, 200, 0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.ellipse(0, 0, p.rx, p.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 3. Illustrated stylized landmass continents with warm shoreline contour
    const islands: [number, number][][] = [
      // Top-left archipelago
      [
        [60, 140],
        [155, 95],
        [240, 150],
        [210, 235],
        [110, 265],
        [55, 210],
      ],
      // Top-right continent
      [
        [755, 110],
        [890, 90],
        [975, 185],
        [930, 275],
        [815, 260],
        [740, 190],
      ],
      // Bottom-left coast
      [
        [65, 720],
        [190, 695],
        [265, 795],
        [215, 915],
        [90, 925],
        [45, 825],
      ],
      // Bottom-right peninsula
      [
        [775, 710],
        [915, 700],
        [975, 810],
        [925, 925],
        [795, 905],
        [745, 800],
      ],
      // Left coastal hills
      [
        [40, 440],
        [130, 415],
        [165, 515],
        [115, 600],
        [35, 565],
      ],
      // Right coastal hills
      [
        [880, 425],
        [980, 445],
        [990, 565],
        [900, 600],
        [855, 510],
      ],
    ];

    for (const pts of islands) {
      // Soft shoreline ripple
      ctx.beginPath();
      pts.forEach(([x, y], i) => {
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      });
      ctx.closePath();
      ctx.fillStyle = 'rgba(181, 152, 108, 0.34)';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(138, 107, 68, 0.36)';
      ctx.stroke();

      // Inner green meadow tint
      ctx.save();
      ctx.globalAlpha = 0.2;
      ctx.fillStyle = '#7AA66E';
      ctx.fill();
      ctx.restore();
    }

    // 4. Delicate cartographic latitude/longitude grid & compass rhumb lines
    ctx.strokeStyle = 'rgba(122, 93, 59, 0.14)';
    ctx.lineWidth = 1.25;
    for (let i = 64; i < size; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }

    // Dashed sea-trade arcs
    ctx.save();
    ctx.setLineDash([7, 9]);
    ctx.strokeStyle = 'rgba(139, 98, 56, 0.28)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(512, 512, 390, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(512, 512, 465, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 5. Two decorative vintage compass roses on outer corners
    const drawCompass = (cx: number, cy: number, r: number) => {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.strokeStyle = 'rgba(122, 86, 46, 0.32)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      for (let k = 0; k < 8; k++) {
        ctx.save();
        ctx.rotate((k * Math.PI) / 4);
        const len = k % 2 === 0 ? r * 1.12 : r * 0.78;
        ctx.beginPath();
        ctx.moveTo(0, -len);
        ctx.lineTo(7, 0);
        ctx.lineTo(0, len * 0.25);
        ctx.lineTo(-7, 0);
        ctx.closePath();
        ctx.fillStyle =
          k % 2 === 0
            ? 'rgba(146, 98, 48, 0.34)'
            : 'rgba(186, 146, 94, 0.26)';
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    };
    drawCompass(155, 512, 42);
    drawCompass(868, 512, 42);

    // 6. Subtle warm paper speckles for tactile vintage feel
    for (let i = 0; i < 1800; i++) {
      const px = (Math.sin(i * 12.9898) * 43758.5453) % 1;
      const py = (Math.sin(i * 78.233) * 24634.6345) % 1;
      const x = Math.abs(px) * size;
      const y = Math.abs(py) * size;
      ctx.fillStyle =
        i % 2 === 0
          ? 'rgba(120, 88, 52, 0.06)'
          : 'rgba(255, 248, 232, 0.09)';
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2.1, 2.1);
  tex.anisotropy = 4;
  return tex;
}

const CartoonPineTree: React.FC<{
  position: [number, number, number];
  scale?: number;
  tint?: string;
}> = ({ position, scale = 1, tint = '#4ea855' }) => (
  <group position={position} scale={[scale, scale, scale]}>
    <mesh position={[0, 0.16, 0]} castShadow>
      <cylinderGeometry args={[0.055, 0.08, 0.32, 7]} />
      <meshStandardMaterial color="#7c4f2b" roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.42, 0]} castShadow>
      <coneGeometry args={[0.28, 0.42, 8]} />
      <meshStandardMaterial color={tint} roughness={0.65} />
    </mesh>
    <mesh position={[0, 0.66, 0]} castShadow>
      <coneGeometry args={[0.21, 0.34, 8]} />
      <meshStandardMaterial color="#65c466" roughness={0.6} />
    </mesh>
  </group>
);

const CartoonRoundTree: React.FC<{
  position: [number, number, number];
  scale?: number;
  foliage?: string;
}> = ({ position, scale = 1, foliage = '#5cb85c' }) => (
  <group position={position} scale={[scale, scale, scale]}>
    <mesh position={[0, 0.18, 0]} castShadow>
      <cylinderGeometry args={[0.05, 0.075, 0.36, 7]} />
      <meshStandardMaterial color="#835531" roughness={0.8} />
    </mesh>
    <mesh position={[0, 0.46, 0]} castShadow>
      <sphereGeometry args={[0.24, 12, 10]} />
      <meshStandardMaterial color={foliage} roughness={0.62} />
    </mesh>
    <mesh position={[0.14, 0.42, 0.08]} castShadow>
      <sphereGeometry args={[0.15, 10, 8]} />
      <meshStandardMaterial color="#7dd369" roughness={0.62} />
    </mesh>
  </group>
);

const MiniToyCottage: React.FC<{
  position: [number, number, number];
  rotationY?: number;
  wall?: string;
  roof?: string;
}> = ({ position, rotationY = 0, wall = '#fff3db', roof = '#e05a47' }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    <mesh position={[0, 0.2, 0]} castShadow receiveShadow>
      <boxGeometry args={[0.48, 0.4, 0.42]} />
      <meshStandardMaterial color={wall} roughness={0.55} />
    </mesh>
    <mesh position={[0, 0.51, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
      <coneGeometry args={[0.38, 0.26, 4]} />
      <meshStandardMaterial color={roof} roughness={0.5} />
    </mesh>
    {/* Tiny warm window */}
    <mesh position={[0, 0.22, 0.215]}>
      <boxGeometry args={[0.12, 0.12, 0.015]} />
      <meshStandardMaterial color="#fde68a" roughness={0.3} />
    </mesh>
  </group>
);

const MiniSailboat: React.FC<{
  position: [number, number, number];
  rotationY?: number;
}> = ({ position, rotationY = 0 }) => (
  <group position={position} rotation={[0, rotationY, 0]}>
    {/* Soft water ring */}
    <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <circleGeometry args={[0.52, 16]} />
      <meshStandardMaterial color="#7cc4d9" transparent opacity={0.45} roughness={0.4} />
    </mesh>
    {/* Hull */}
    <mesh position={[0, 0.08, 0]} castShadow>
      <boxGeometry args={[0.24, 0.12, 0.48]} />
      <meshStandardMaterial color="#b45309" roughness={0.55} />
    </mesh>
    {/* Mast */}
    <mesh position={[0, 0.34, 0]}>
      <cylinderGeometry args={[0.016, 0.018, 0.46, 6]} />
      <meshStandardMaterial color="#78350f" />
    </mesh>
    {/* Cream sail */}
    <mesh position={[0.02, 0.36, 0.04]} castShadow>
      <boxGeometry args={[0.02, 0.34, 0.24]} />
      <meshStandardMaterial color="#fffbeb" roughness={0.45} />
    </mesh>
  </group>
);

const MiniLighthouse: React.FC<{ position: [number, number, number] }> = ({
  position,
}) => (
  <group position={position}>
    <mesh position={[0, 0.04, 0]} receiveShadow>
      <cylinderGeometry args={[0.42, 0.52, 0.08, 12]} />
      <meshStandardMaterial color="#d4b483" roughness={0.75} />
    </mesh>
    <mesh position={[0, 0.28, 0]} castShadow>
      <cylinderGeometry args={[0.13, 0.18, 0.44, 12]} />
      <meshStandardMaterial color="#fff7ed" roughness={0.45} />
    </mesh>
    <mesh position={[0, 0.32, 0]} castShadow>
      <cylinderGeometry args={[0.145, 0.16, 0.14, 12]} />
      <meshStandardMaterial color="#ef4444" roughness={0.42} />
    </mesh>
    <mesh position={[0, 0.56, 0]} castShadow>
      <cylinderGeometry args={[0.11, 0.11, 0.12, 10]} />
      <meshStandardMaterial color="#fef08a" emissive="#fbbf24" emissiveIntensity={0.45} />
    </mesh>
    <mesh position={[0, 0.68, 0]} castShadow>
      <coneGeometry args={[0.14, 0.14, 10]} />
      <meshStandardMaterial color="#dc2626" roughness={0.4} />
    </mesh>
  </group>
);

export const MiniatureWorld3D: React.FC = () => {
  const mapTexture = useMemo(() => createParchmentMapTexture(), []);

  useEffect(() => {
    return () => {
      mapTexture.dispose();
    };
  }, [mapTexture]);

  const groundY = -0.54;

  return (
    <group>
      {/* Illustrated Vintage Parchment World-Map Tabletop */}
      <mesh
        position={[0, groundY, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <planeGeometry args={[72, 72]} />
        <meshStandardMaterial
          map={mapTexture}
          roughness={0.82}
          metalness={0.03}
        />
      </mesh>

      {/* Stylized Miniature Diorama Scenery framing the outer corners (never overlapping the board!) */}
      {/* Far Left Scenic Grove & Lighthouse (tucked inside standard viewport crop!) */}
      <group position={[-8.8, groundY, 0.2]}>
        <MiniLighthouse position={[-0.4, 0, -1.6]} />
        <CartoonPineTree position={[0.4, 0, -2.5]} scale={1.1} />
        <CartoonRoundTree position={[-0.3, 0, 1.8]} scale={1.05} foliage="#66bb6a" />
        <CartoonPineTree position={[0.5, 0, 2.5]} scale={0.9} tint="#3f9142" />
        <MiniToyCottage position={[-0.9, 0, 0.6]} rotationY={0.5} wall="#fff3db" roof="#e05a47" />
      </group>

      {/* Far Right Scenic Harbor & Cottages */}
      <group position={[8.8, groundY, 0.2]}>
        <MiniSailboat position={[0.1, 0, -2.0]} rotationY={-0.6} />
        <CartoonRoundTree position={[-0.2, 0, 1.9]} scale={1.05} foliage="#f59e0b" />
        <CartoonPineTree position={[0.6, 0, 1.1]} scale={0.95} />
        <MiniToyCottage position={[0.7, 0, 2.3]} rotationY={-0.7} wall="#fef3c7" roof="#0ea5e9" />
        <CartoonRoundTree position={[-0.1, 0, -0.5]} scale={0.9} foliage="#52b788" />
      </group>

      {/* Top Scenic Foothills behind Triển Lãm / World Cup */}
      <group position={[0, groundY, -10.2]}>
        <CartoonPineTree position={[-3.2, 0, 0.6]} scale={1.15} />
        <CartoonRoundTree position={[-2.3, 0, 0.1]} scale={1.0} foliage="#fb7185" />
        <MiniToyCottage position={[2.8, 0, 0.3]} rotationY={-0.3} wall="#fde68a" roof="#c026d3" />
        <CartoonPineTree position={[3.6, 0, 0.8]} scale={1.1} />
        <CartoonRoundTree position={[1.9, 0, -0.3]} scale={0.92} foliage="#4ade80" />
      </group>

      {/* Soft Miniature Clouds / Rolling Meadow Hills in far periphery */}
      <group position={[-8.2, groundY, 6.8]}>
        <CartoonRoundTree position={[0, 0, 0]} scale={0.95} foliage="#65c466" />
        <MiniSailboat position={[1.4, 0, 0.8]} rotationY={0.8} />
      </group>
      <group position={[8.2, groundY, 6.8]}>
        <CartoonPineTree position={[0, 0, 0]} scale={0.95} tint="#43a047" />
        <CartoonRoundTree position={[-0.9, 0, 0.6]} scale={0.85} foliage="#f472b6" />
      </group>
    </group>
  );
};
