import React from 'react';
import { Player } from '../../types/game';

interface CashStacks3DProps {
  players: Player[];
}

/**
 * 4 anchors rendered INSIDE the diamond board's `<group rotation={[0, -Math.PI / 4, 0]}>`
 * so each plinth tray sits strictly horizontal & parallel to its corresponding outer board edge
 * (0, ±Math.PI/2, Math.PI — zero crooked diagonal misalignment!).
 */
const STACK_ANCHORS: { pos: [number, number, number]; rotY: number }[] = [
  // Player 1 (Bottom-Right outer edge: tiles 25..31)
  { pos: [7.55, -0.52, 0], rotY: Math.PI / 2 },
  // Player 2 (Bottom-Left outer edge: tiles 1..7)
  { pos: [0, -0.52, 7.55], rotY: 0 },
  // Player 3 (Top-Left outer edge: tiles 9..15)
  { pos: [-7.55, -0.52, 0], rotY: -Math.PI / 2 },
  // Player 4 (Top-Right outer edge: tiles 17..23)
  { pos: [0, -0.52, -7.55], rotY: Math.PI },
];

interface BillTheme {
  body: string;
  face: string;
  inner: string;
  strap: string;
}

// 4 authentic currency bundle colors: green, blue, gold, purple
const BILL_THEMES: BillTheme[] = [
  { body: '#DCFCE7', face: '#22C55E', inner: '#15803D', strap: '#FACC15' }, // Xanh lá
  { body: '#DBEAFE', face: '#0EA5E9', inner: '#0369A1', strap: '#FEF08A' }, // Xanh dương
  { body: '#FEF3C7', face: '#F59E0B', inner: '#B45309', strap: '#FFFBEB' }, // Vàng
  { body: '#F3E8FF', face: '#A855F7', inner: '#6B21A8', strap: '#FDE047' }, // Tím
];

/**
 * Map player cash (in K; 1000 = 1M) directly to realistic bundle counts:
 * - <= 0       -> 0 (trống)
 * - < 3M       -> 1 xấp nhỏ
 * - 3M .. < 8M -> 2 xấp
 * - 8M .. <15M -> 4 xấp xếp chồng
 * - 15M.. <20M -> 6 xấp cao
 * - >= 20M     -> 8 xấp cao nhất
 */
function getBundleCount(cashInK: number): number {
  if (cashInK <= 0) return 0;
  if (cashInK < 3000) return 1;
  if (cashInK < 8000) return 2;
  if (cashInK < 15000) return 4;
  if (cashInK < 20000) return 6;
  return 8;
}

const BillPile: React.FC<{
  cash: number;
  color: string;
  anchor: { pos: [number, number, number]; rotY: number };
}> = ({ cash, color, anchor }) => {
  const totalBundles = getBundleCount(cash);

  return (
    <group position={anchor.pos} rotation={[0, anchor.rotY, 0]}>
      {/* Grounded Carved-Wood & Player-Accent Plinth Tray parallel to the board edge */}
      <mesh position={[0, 0.032, 0]} receiveShadow castShadow>
        <boxGeometry args={[2.86, 0.064, 1.24]} />
        <meshStandardMaterial color="#7C5E3B" roughness={0.64} />
      </mesh>
      <mesh position={[0, 0.072, 0]} receiveShadow>
        <boxGeometry args={[2.68, 0.018, 1.08]} />
        <meshStandardMaterial color={color} roughness={0.44} />
      </mesh>

      {Array.from({ length: totalBundles }).map((_, idx) => {
        const isSingle = totalBundles === 1;
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = isSingle ? 0 : (col === 0 ? -0.66 : 0.66);
        const y = 0.155 + row * 0.158;
        const zJitter = (((idx * 13) % 5) - 2) * 0.014;
        const rotJitter = (((idx * 7) % 5) - 2) * 0.018;
        const theme = BILL_THEMES[idx % BILL_THEMES.length];

        return (
          <group
            key={idx}
            position={[x, y, zJitter]}
            rotation={[0, rotJitter, 0]}
          >
            {/* Chunky Stacked Banknote Block (horizontal parallel to edge) */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[1.14, 0.145, 0.68]} />
              <meshStandardMaterial color={theme.body} roughness={0.45} />
            </mesh>

            {/* Colored Top Banknote Print Surface */}
            <mesh position={[0, 0.075, 0]}>
              <boxGeometry args={[1.04, 0.01, 0.58]} />
              <meshStandardMaterial color={theme.face} roughness={0.42} />
            </mesh>

            {/* Inner Printed Currency Border */}
            <mesh position={[0, 0.081, 0]}>
              <boxGeometry args={[0.84, 0.008, 0.42]} />
              <meshStandardMaterial color={theme.inner} roughness={0.44} />
            </mesh>

            {/* Center Gold Seal Medallion */}
            <mesh position={[0, 0.086, 0]}>
              <cylinderGeometry args={[0.11, 0.11, 0.008, 16]} />
              <meshStandardMaterial
                color="#FDE047"
                metalness={0.45}
                roughness={0.3}
              />
            </mesh>

            {/* Crisp Wrap-Around Currency Strap Band Around the Middle */}
            <mesh position={[0, 0.004, 0]} castShadow>
              <boxGeometry args={[0.24, 0.162, 0.71]} />
              <meshStandardMaterial
                color={theme.strap}
                metalness={0.28}
                roughness={0.32}
              />
            </mesh>

            {/* Decorative Accent Line on Strap */}
            <mesh position={[0, 0.087, 0]}>
              <boxGeometry args={[0.1, 0.006, 0.715]} />
              <meshStandardMaterial color="#B45309" roughness={0.38} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

export const CashStacks3D: React.FC<CashStacks3DProps> = ({ players }) => {
  return (
    <group>
      {players.slice(0, 4).map((p, idx) => {
        if (p.bankrupt) return null;
        return (
          <BillPile
            key={p.id}
            cash={p.cash}
            color={p.color}
            anchor={STACK_ANCHORS[idx]}
          />
        );
      })}
    </group>
  );
};
