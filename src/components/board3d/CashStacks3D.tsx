import React from 'react';
import { Player } from '../../types/game';

interface CashStacks3DProps {
  players: Player[];
}

// 4 world positions flanking the 4 outer edges of the Diamond board (matching 360mobi corners)
const STACK_ANCHORS: { pos: [number, number, number]; rotY: number }[] = [
  // Player 1 (Bottom-Right)
  { pos: [5.5, -0.52, 4.9], rotY: -Math.PI / 4 },
  // Player 2 (Bottom-Left)
  { pos: [-5.5, -0.52, 4.9], rotY: Math.PI / 4 },
  // Player 3 (Top-Left)
  { pos: [-5.6, -0.52, -4.6], rotY: -Math.PI / 4 },
  // Player 4 (Top-Right)
  { pos: [5.6, -0.52, -4.6], rotY: Math.PI / 4 },
];

const BillPile: React.FC<{
  cash: number;
  color: string;
  anchor: { pos: [number, number, number]; rotY: number };
}> = ({ cash, color, anchor }) => {
  if (cash <= 0) return null;

  // Map cash (0..20M+) into 1..14 crisp stacked bill bundles arranged in 2 neat columns
  const totalBundles = Math.min(14, Math.max(1, Math.ceil(cash / 1500)));

  return (
    <group position={anchor.pos} rotation={[0, anchor.rotY, 0]}>
      {/* Warm Carved Wooden Cash Tray with Player Color Trim */}
      <mesh position={[0, 0.03, 0]} receiveShadow castShadow>
        <boxGeometry args={[1.76, 0.06, 1.08]} />
        <meshStandardMaterial color="#5C3D2E" roughness={0.62} />
      </mesh>
      <mesh position={[0, 0.062, 0]} receiveShadow>
        <boxGeometry args={[1.64, 0.015, 0.96]} />
        <meshStandardMaterial color={color} roughness={0.42} />
      </mesh>

      {Array.from({ length: totalBundles }).map((_, idx) => {
        const col = idx % 2;
        const row = Math.floor(idx / 2);
        const x = col === 0 ? -0.4 : 0.4;
        const y = 0.1 + row * 0.088;
        const zJitter = (((idx * 17) % 5) - 2) * 0.014;
        return (
          <group key={idx} position={[x, y, zJitter]}>
            {/* Crisp Cream Banknote Stack */}
            <mesh castShadow receiveShadow>
              <boxGeometry args={[0.66, 0.074, 0.37]} />
              <meshStandardMaterial color="#F1ECE1" roughness={0.45} />
            </mesh>
            {/* Mint-Green Top Banknote Print */}
            <mesh position={[0, 0.039, 0]}>
              <boxGeometry args={[0.6, 0.006, 0.31]} />
              <meshStandardMaterial color="#34D399" roughness={0.48} />
            </mesh>
            {/* Gold & Crimson Currency Strap */}
            <mesh position={[0, 0.002, 0]}>
              <boxGeometry args={[0.14, 0.08, 0.38]} />
              <meshStandardMaterial
                color="#F59E0B"
                metalness={0.45}
                roughness={0.28}
              />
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
