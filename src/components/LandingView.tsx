import React, { useState } from 'react';
import { Bot, ChevronRight, Users } from 'lucide-react';
import { DicePair } from './Dice3D';

interface LandingViewProps {
  onPlayWithBot: () => void;
  onPlayOnline: () => void;
}

export const LandingView: React.FC<LandingViewProps> = ({
  onPlayWithBot,
  onPlayOnline,
}) => {
  const [hoverPlay, setHoverPlay] = useState(false);

  return (
    <div className="relative z-10 flex flex-col items-center text-center max-w-xl w-full px-4">
      {/* Sculpted 3D Cartoon Board-Game Title */}
      <h1
        className="font-display text-5xl sm:text-7xl font-black tracking-tight bg-gradient-to-b from-[#FFFDF2] via-[#FDE047] to-[#F59E0B] bg-clip-text text-transparent select-none"
        style={{
          filter:
            'drop-shadow(0 6px 0 #5C2D16) drop-shadow(0 12px 24px rgba(43, 29, 22, 0.55))',
        }}
      >
        CỜ TỶ PHÚ
      </h1>

      {/* 2 Floating Toy 3D Dice */}
      <div className="my-12 py-4 px-8">
        <DicePair values={[5, 6]} size={90} heroMode shake={hoverPlay} />
      </div>

      {/* 2 Chunky Tactile Toy-World Game Buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 w-full max-w-lg">
        <button
          type="button"
          onClick={onPlayWithBot}
          onMouseEnter={() => setHoverPlay(true)}
          onMouseLeave={() => setHoverPlay(false)}
          className="game-btn-gold group relative flex items-center justify-center gap-3 min-h-[60px] px-6 py-4 rounded-2xl font-display font-black text-lg cursor-pointer"
        >
          <Bot className="w-6 h-6 transition-transform group-hover:scale-110" aria-hidden="true" />
          <span>Chơi với Bot</span>
          <ChevronRight className="w-5 h-5 opacity-80 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </button>

        <button
          type="button"
          onClick={onPlayOnline}
          onMouseEnter={() => setHoverPlay(true)}
          onMouseLeave={() => setHoverPlay(false)}
          className="game-btn-emerald group relative flex items-center justify-center gap-2.5 min-h-[60px] px-6 py-4 rounded-2xl font-display font-black text-lg cursor-pointer"
        >
          <span className="absolute -top-3 right-3 px-2.5 py-0.5 rounded-full bg-amber-300 border-2 border-[#FFF8EB] text-[10px] font-black uppercase tracking-wider text-[#3B1D06] shadow">
            Online
          </span>
          <Users className="w-5 h-5 transition-transform group-hover:scale-110" aria-hidden="true" />
          <span>Chơi với Người thật</span>
        </button>
      </div>
    </div>
  );
};
