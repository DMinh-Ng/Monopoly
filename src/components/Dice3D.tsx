import React from 'react';

interface Die3DProps {
  value: number;
  size?: number;
  rolling?: boolean;
  variant?: 'ivory' | 'gold';
  tilt?: { x: number; y: number };
}

// 3x3 pip grid positions (0..8) for die values 1..6
const PIP_LAYOUTS: Record<number, number[]> = {
  1: [4],
  2: [2, 6],
  3: [2, 4, 6],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

// Rotation needed to bring each face to the front
const FACE_ROTATIONS: Record<number, string> = {
  1: 'rotateX(0deg) rotateY(0deg)',
  2: 'rotateX(-90deg) rotateY(0deg)',
  3: 'rotateX(0deg) rotateY(-90deg)',
  4: 'rotateX(0deg) rotateY(90deg)',
  5: 'rotateX(90deg) rotateY(0deg)',
  6: 'rotateX(180deg) rotateY(0deg)',
};

const DieFace: React.FC<{
  faceValue: number;
  transform: string;
  variant: 'ivory' | 'gold';
}> = ({ faceValue, transform, variant }) => {
  const pips = PIP_LAYOUTS[faceValue] ?? [4];
  const isIvory = variant === 'ivory';

  return (
    <div
      className="dice-face"
      style={{
        transform,
        background: isIvory
          ? 'linear-gradient(145deg, #ffffff 0%, #f1f5f9 65%, #e2e8f0 100%)'
          : 'linear-gradient(145deg, #fef3c7 0%, #fcd34d 60%, #f59e0b 100%)',
        border: isIvory
          ? '1px solid rgba(148, 163, 184, 0.45)'
          : '1px solid rgba(180, 83, 9, 0.45)',
      }}
    >
      {Array.from({ length: 9 }).map((_, idx) => {
        const active = pips.includes(idx);
        const isRedAce = faceValue === 1 && active;
        return (
          <div key={idx} className="flex items-center justify-center">
            {active && (
              <span
                className="rounded-full block shadow-inner"
                style={{
                  width: isRedAce ? '88%' : '68%',
                  height: isRedAce ? '88%' : '68%',
                  background: isRedAce
                    ? 'radial-gradient(circle at 35% 35%, #f43f5e, #be123c)'
                    : isIvory
                      ? 'radial-gradient(circle at 35% 35%, #334155, #0f172a)'
                      : 'radial-gradient(circle at 35% 35%, #451a03, #1c1917)',
                }}
              />
            )}
          </div>
        );
      })}
    </div>
  );
};

export const Die3D: React.FC<Die3DProps> = ({
  value,
  size = 54,
  rolling = false,
  variant = 'ivory',
  tilt,
}) => {
  const half = size / 2;
  const clamped = Math.min(6, Math.max(1, value));
  const extraTilt = tilt
    ? `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg) `
    : '';
  const cubeTransform = `${extraTilt}${FACE_ROTATIONS[clamped]}`;

  return (
    <div
      className="dice-scene select-none"
      style={{ width: size, height: size }}
    >
      <div
        className={`dice-cube w-full h-full ${rolling ? 'animate-dice-roll' : ''}`}
        style={{
          transform: rolling ? undefined : cubeTransform,
        }}
      >
        <DieFace
          faceValue={1}
          transform={`translateZ(${half}px)`}
          variant={variant}
        />
        <DieFace
          faceValue={6}
          transform={`rotateY(180deg) translateZ(${half}px)`}
          variant={variant}
        />
        <DieFace
          faceValue={3}
          transform={`rotateY(90deg) translateZ(${half}px)`}
          variant={variant}
        />
        <DieFace
          faceValue={4}
          transform={`rotateY(-90deg) translateZ(${half}px)`}
          variant={variant}
        />
        <DieFace
          faceValue={2}
          transform={`rotateX(90deg) translateZ(${half}px)`}
          variant={variant}
        />
        <DieFace
          faceValue={5}
          transform={`rotateX(-90deg) translateZ(${half}px)`}
          variant={variant}
        />
      </div>
    </div>
  );
};

interface DicePairProps {
  values: [number, number];
  size?: number;
  rolling?: boolean;
  heroMode?: boolean;
  shake?: boolean;
}

export const DicePair: React.FC<DicePairProps> = ({
  values,
  size = 52,
  rolling = false,
  heroMode = false,
  shake = false,
}) => {
  return (
    <div
      className={`flex items-center justify-center ${
        heroMode ? 'gap-8' : 'gap-4'
      } ${shake ? 'animate-dice-shake' : ''}`}
    >
      <div className={heroMode && !shake ? 'animate-float-1' : ''}>
        <div
          className="drop-shadow-[0_14px_22px_rgba(0,0,0,0.45)]"
          style={{ filter: heroMode ? 'drop-shadow(0 18px 28px rgba(245,158,11,0.22))' : undefined }}
        >
          <Die3D
            value={values[0]}
            size={size}
            rolling={rolling}
            variant="ivory"
            tilt={heroMode ? { x: -16, y: 20 } : { x: -10, y: 12 }}
          />
        </div>
      </div>
      <div className={heroMode && !shake ? 'animate-float-2' : ''}>
        <div
          className="drop-shadow-[0_14px_22px_rgba(0,0,0,0.45)]"
          style={{ filter: heroMode ? 'drop-shadow(0 18px 28px rgba(56,189,248,0.22))' : undefined }}
        >
          <Die3D
            value={values[1]}
            size={size}
            rolling={rolling}
            variant="gold"
            tilt={heroMode ? { x: 14, y: -22 } : { x: -10, y: -12 }}
          />
        </div>
      </div>
    </div>
  );
};
