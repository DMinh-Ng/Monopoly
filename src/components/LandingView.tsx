import React, { useState } from 'react';
import { Bot, ChevronRight, Crown, Sparkles, Users } from 'lucide-react';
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
    <div className="relative z-10 flex flex-col items-center text-center max-w-xl w-full px-4 py-4">
      {/* Sculpted Royal Wood & Gold Hero Crest */}
      <div className="relative flex flex-col items-center">
        <div className="game-hero-crest inline-flex items-center gap-1.5 px-4 py-1 rounded-full mb-3">
          <Crown className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
          <span className="font-display text-[11px] font-black uppercase tracking-[0.18em] text-[#FEF08A]">
            Miniature 3D
          </span>
          <Sparkles className="w-3.5 h-3.5 text-amber-300" aria-hidden="true" />
        </div>

        <h1
          className="font-display text-5xl sm:text-7xl font-black tracking-tight bg-gradient-to-b from-[#FFFDF4] via-[#FDE047] to-[#EA580C] bg-clip-text text-transparent select-none leading-none"
          style={{
            filter:
              'drop-shadow(0 5px 0 #5C2D16) drop-shadow(0 12px 26px rgba(43, 29, 22, 0.58))',
          }}
        >
          CỜ TỶ PHÚ
        </h1>
      </div>

      {/* 2 Floating Glossy Toy 3D Dice over Sunlit Pedestal Glow */}
      <div className="relative my-8 sm:my-11 py-5 px-8 flex flex-col items-center justify-center">
        <div
          className="pointer-events-none absolute inset-x-4 bottom-1 h-10 rounded-full bg-amber-300/35 blur-xl"
          aria-hidden="true"
        />
        <div className="relative">
          <DicePair values={[5, 6]} size={86} heroMode shake={hoverPlay} />
        </div>
        <div
          className="pointer-events-none mt-4 w-44 h-3 rounded-full bg-[#2B1D16]/45 blur-[5px]"
          aria-hidden="true"
        />
      </div>

      {/* Clear Primary & Secondary Tactile Game Buttons */}
      <div className="flex flex-col sm:grid sm:grid-cols-2 gap-3.5 w-full max-w-md sm:max-w-[548px]">
        <button
          type="button"
          onClick={onPlayWithBot}
          onMouseEnter={() => setHoverPlay(true)}
          onMouseLeave={() => setHoverPlay(false)}
          className="game-btn-gold group relative flex items-center justify-center gap-2 min-h-[60px] px-5 py-4 rounded-2xl font-display font-black text-base sm:text-[17px] whitespace-nowrap cursor-pointer"
        >
          <Bot
            className="w-5 h-5 shrink-0 transition-transform group-hover:scale-110"
            aria-hidden="true"
          />
          <span>Chơi với Bot</span>
          <ChevronRight
            className="w-5 h-5 shrink-0 opacity-85 transition-transform group-hover:translate-x-1"
            aria-hidden="true"
          />
        </button>

        <button
          type="button"
          onClick={onPlayOnline}
          onMouseEnter={() => setHoverPlay(true)}
          onMouseLeave={() => setHoverPlay(false)}
          className="game-btn-sky group relative flex items-center justify-center gap-2 min-h-[60px] px-5 py-4 rounded-2xl font-display font-black text-base sm:text-[17px] whitespace-nowrap cursor-pointer"
        >
          <span className="absolute -top-2.5 right-3 px-2.5 py-0.5 rounded-full bg-amber-300 border-2 border-[#FFF8EB] text-[10px] font-black uppercase tracking-wider text-[#3B1D06] shadow">
            Online
          </span>
          <Users
            className="w-5 h-5 shrink-0 transition-transform group-hover:scale-110"
            aria-hidden="true"
          />
          <span>Chơi với Người thật</span>
        </button>
      </div>
    </div>
  );
};
