import React from 'react';
import { User } from 'lucide-react';
import { PlayerProfile } from '../lib/profileService';
import { TokenIconId } from '../types/game';
import { ChibiAvatarSVG } from './ChibiAvatarSVG';

export interface GuestProfileData {
  name: string;
  color: string;
  icon: TokenIconId;
}

interface LandingViewProps {
  profile?: PlayerProfile | null;
  guestProfile?: GuestProfileData | null;
  onOpenAccount: () => void;
  onPlayWithBot: () => void;
  onPlayOnline: () => void;
}

/** Crisp bold Phosphor-inspired cute robot icon for "Chơi với Bot" */
const CuteBotIcon: React.FC<{ className?: string }> = ({
  className = 'w-8 h-8',
}) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden="true" fill="none">
    <line
      x1="18"
      y1="6.5"
      x2="18"
      y2="11"
      stroke="#5C2D08"
      strokeWidth="2.8"
      strokeLinecap="round"
    />
    <circle cx="18" cy="5.5" r="2.6" fill="#FFFDF7" stroke="#5C2D08" strokeWidth="2.2" />
    {/* Ears */}
    <rect x="3.5" y="16" width="4" height="8" rx="2" fill="#FFFDF7" stroke="#5C2D08" strokeWidth="2.2" />
    <rect x="28.5" y="16" width="4" height="8" rx="2" fill="#FFFDF7" stroke="#5C2D08" strokeWidth="2.2" />
    {/* Rounded Robot Head */}
    <rect
      x="6.5"
      y="10.5"
      width="23"
      height="19"
      rx="6.5"
      fill="#FFFDF7"
      stroke="#5C2D08"
      strokeWidth="2.6"
    />
    {/* Eyes */}
    <circle cx="13.5" cy="18.8" r="2.2" fill="#5C2D08" />
    <circle cx="22.5" cy="18.8" r="2.2" fill="#5C2D08" />
    {/* Happy Smile */}
    <path
      d="M14 23.8 Q18 26.8 22 23.8"
      stroke="#5C2D08"
      strokeWidth="2.3"
      strokeLinecap="round"
    />
  </svg>
);

/** Crisp bold Phosphor-inspired 3-person group icon for "Chơi Online" */
const GroupUsersIcon: React.FC<{ className?: string }> = ({
  className = 'w-8 h-8',
}) => (
  <svg viewBox="0 0 36 36" className={className} aria-hidden="true" fill="none">
    {/* Side Left Person */}
    <circle cx="9.5" cy="15.5" r="3.6" fill="#E0F2FE" stroke="#133B82" strokeWidth="2" />
    <path
      d="M3.5 26.8 C3.8 22.5, 7 20.5, 10.5 20.5 C12.5 20.5, 14 21.3, 15 22.4 L14 27.5 H4.8 C4 27.5, 3.4 27.2, 3.5 26.8 Z"
      fill="#E0F2FE"
      stroke="#133B82"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Side Right Person */}
    <circle cx="26.5" cy="15.5" r="3.6" fill="#E0F2FE" stroke="#133B82" strokeWidth="2" />
    <path
      d="M32.5 26.8 C32.2 22.5, 29 20.5, 25.5 20.5 C23.5 20.5, 22 21.3, 21 22.4 L22 27.5 H31.2 C32 27.5, 32.6 27.2, 32.5 26.8 Z"
      fill="#E0F2FE"
      stroke="#133B82"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    {/* Center Hero Person */}
    <circle cx="18" cy="13.2" r="4.8" fill="#FFFFFF" stroke="#133B82" strokeWidth="2.3" />
    <path
      d="M9.8 28.5 C10.4 22.5, 13.8 19.8, 18 19.8 C22.2 19.8, 25.6 22.5, 26.2 28.5 Z"
      fill="#FFFFFF"
      stroke="#133B82"
      strokeWidth="2.3"
      strokeLinejoin="round"
    />
  </svg>
);

export const LandingView: React.FC<LandingViewProps> = ({
  profile,
  guestProfile,
  onOpenAccount,
  onPlayWithBot,
  onPlayOnline,
}) => {
  const activeBadge = profile
    ? {
        name: profile.display_name,
        color: profile.avatar_color,
        icon: profile.avatar_icon,
      }
    : guestProfile ?? null;

  return (
    <div className="relative z-10 w-full h-full flex flex-col items-center justify-between px-4 py-6 sm:py-10 pointer-events-none select-none">
      {/* Compact Top-Right Account / Guest Pill (Wood-Gold theme) */}
      <div className="pointer-events-auto fixed top-3 right-3 sm:top-5 sm:right-5 z-20">
        <button
          type="button"
          onClick={onOpenAccount}
          className="game-wood-pill inline-flex items-center gap-2 min-h-[42px] pl-2 pr-3.5 py-1 rounded-full text-[#FFF8EB] hover:text-amber-300 transition cursor-pointer text-xs font-display font-black"
        >
          {activeBadge ? (
            <>
              <span
                className="w-7 h-7 rounded-full overflow-hidden border-2 bg-[#FFF8EB] flex items-center justify-center shrink-0"
                style={{ borderColor: activeBadge.color }}
              >
                <ChibiAvatarSVG
                  icon={activeBadge.icon}
                  color={activeBadge.color}
                  className="w-6 h-6"
                />
              </span>
              <span className="max-w-[110px] truncate">{activeBadge.name}</span>
            </>
          ) : (
            <>
              <span className="w-7 h-7 rounded-full bg-amber-400/20 border border-amber-300/60 flex items-center justify-center text-amber-300">
                <User className="w-4 h-4" aria-hidden="true" />
              </span>
              <span>Đăng nhập</span>
            </>
          )}
        </button>
      </div>

      {/* UPPER 1/3: Sculpted Arched 3D Commercial Game Emblem ("CỜ TỶ PHÚ") */}
      <header className="w-full flex flex-col items-center pt-1 sm:pt-3 animate-modal-pop">
        <h1 className="sr-only">Cờ Tỷ Phú</h1>
        <svg
          viewBox="0 0 720 190"
          className="w-full max-w-[360px] sm:max-w-[560px] lg:max-w-[660px] h-auto overflow-visible"
          style={{
            filter:
              'drop-shadow(0 8px 0 rgba(78, 34, 8, 0.92)) drop-shadow(0 18px 28px rgba(32, 16, 4, 0.45))',
          }}
          aria-hidden="true"
        >
          <defs>
            {/* Smooth shallow commercial-game arch curve */}
            <path id="logo-arch-path" d="M 42,150 Q 360,96 678,150" />

            {/* Warm Creamy-Gold Metallic Bevel Fill */}
            <linearGradient id="logo-gold-fill" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFDF2" />
              <stop offset="28%" stopColor="#FFE98A" />
              <stop offset="68%" stopColor="#F6B828" />
              <stop offset="100%" stopColor="#DC840C" />
            </linearGradient>

            {/* Subtle Glossy Top Rim Highlight */}
            <linearGradient id="logo-inner-rim" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="55%" stopColor="#FDE047" />
              <stop offset="100%" stopColor="#B45309" />
            </linearGradient>
          </defs>

          {/* Layer 1: Deep Thick Chocolate-Espresso 3D Extruded Back Outline */}
          <text
            transform="translate(0, 7)"
            fill="#472006"
            stroke="#472006"
            strokeWidth="26"
            strokeLinejoin="round"
            paintOrder="stroke fill"
            fontFamily="'Nunito', 'Be Vietnam Pro', system-ui, sans-serif"
            fontSize="94"
            fontWeight="900"
            letterSpacing="2"
          >
            <textPath href="#logo-arch-path" startOffset="50%" textAnchor="middle">
              CỜ TỶ PHÚ
            </textPath>
          </text>

          {/* Layer 2: Mid Warm-Caramel Outer Rim */}
          <text
            transform="translate(0, 2)"
            fill="#78350F"
            stroke="#6B300A"
            strokeWidth="20"
            strokeLinejoin="round"
            paintOrder="stroke fill"
            fontFamily="'Nunito', 'Be Vietnam Pro', system-ui, sans-serif"
            fontSize="94"
            fontWeight="900"
            letterSpacing="2"
          >
            <textPath href="#logo-arch-path" startOffset="50%" textAnchor="middle">
              CỜ TỶ PHÚ
            </textPath>
          </text>

          {/* Layer 3: Crisp Golden-Cream Front Face with Bright Inner Bevel */}
          <text
            fill="url(#logo-gold-fill)"
            stroke="url(#logo-inner-rim)"
            strokeWidth="5"
            strokeLinejoin="round"
            paintOrder="stroke fill"
            fontFamily="'Nunito', 'Be Vietnam Pro', system-ui, sans-serif"
            fontSize="94"
            fontWeight="900"
            letterSpacing="2"
          >
            <textPath href="#logo-arch-path" startOffset="50%" textAnchor="middle">
              CỜ TỶ PHÚ
            </textPath>
          </text>
        </svg>
      </header>

      {/* MIDDLE 1/3: Intentionally Open — Showcases Sharp 3D Board + Real Floating 3D White & Gold Dice */}
      <div className="flex-1" aria-hidden="true" />

      {/* LOWER 1/3: 2 Chunky Double-Beveled Tactile 3D Action Buttons */}
      <div className="pointer-events-auto relative w-full max-w-[596px] pb-3 sm:pb-7">
        {/* Whisper-soft radial sunlit pillow right behind buttons for effortless contrast */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -inset-x-10 -inset-y-5 rounded-full opacity-55 blur-2xl"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(255, 248, 220, 0.55) 0%, rgba(255, 248, 220, 0) 72%)',
          }}
        />

        <div className="relative grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-5">
          {/* Primary Button: Chơi với Bot (Warm Golden-Amber Cushion 3D Bevel) */}
          <div className="p-[5px] rounded-[22px] bg-gradient-to-b from-[#FFFDF5] to-[#E4D2AF] shadow-[0_12px_26px_rgba(32,18,6,0.36),0_4px_0_#B49C72]">
            <button
              type="button"
              onClick={onPlayWithBot}
              className="group relative w-full min-h-[64px] px-5 py-3.5 rounded-[17px] border-t-2 border-t-[#FFFDF0]/90 border-b-[6px] border-b-[#9A4E08] bg-gradient-to-b from-[#FFE066] via-[#F5AA16] to-[#D97706] text-white font-display font-black text-xl sm:text-[22px] tracking-tight flex items-center justify-center gap-3 shadow-[inset_0_2px_0_rgba(255,255,255,0.75)] transition-all duration-100 hover:brightness-105 hover:-translate-y-0.5 active:translate-y-1 active:border-b-[2px] cursor-pointer overflow-hidden"
            >
              {/* Crisp glossy cartoon top sheen */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-1.5 h-3.5 rounded-full bg-gradient-to-b from-white/55 to-white/0"
              />
              <CuteBotIcon className="relative z-10 w-8 h-8 shrink-0 transition-transform duration-150 group-hover:scale-110 drop-shadow-[0_2px_2px_rgba(92,45,8,0.45)]" />
              <span className="relative z-10 drop-shadow-[0_2px_0_rgba(120,53,15,0.85)]">
                Chơi với Bot
              </span>
            </button>
          </div>

          {/* Secondary Button: Chơi Online (Vibrant Sky-Azure Cushion 3D Bevel — Zero Clutter Badges) */}
          <div className="p-[5px] rounded-[22px] bg-gradient-to-b from-[#F7FBFF] to-[#C8DDF2] shadow-[0_12px_26px_rgba(14,32,70,0.36),0_4px_0_#8CAACC]">
            <button
              type="button"
              onClick={onPlayOnline}
              className="group relative w-full min-h-[64px] px-5 py-3.5 rounded-[17px] border-t-2 border-t-[#F0F9FF]/90 border-b-[6px] border-b-[#13469A] bg-gradient-to-b from-[#6CC4FF] via-[#2589F5] to-[#1666D6] text-white font-display font-black text-xl sm:text-[22px] tracking-tight flex items-center justify-center gap-3 shadow-[inset_0_2px_0_rgba(255,255,255,0.75)] transition-all duration-100 hover:brightness-105 hover:-translate-y-0.5 active:translate-y-1 active:border-b-[2px] cursor-pointer overflow-hidden"
            >
              {/* Crisp glossy cartoon top sheen */}
              <span
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-3 top-1.5 h-3.5 rounded-full bg-gradient-to-b from-white/55 to-white/0"
              />
              <GroupUsersIcon className="relative z-10 w-8 h-8 shrink-0 transition-transform duration-150 group-hover:scale-110 drop-shadow-[0_2px_2px_rgba(15,45,105,0.45)]" />
              <span className="relative z-10 drop-shadow-[0_2px_0_rgba(15,48,112,0.9)]">
                Chơi Online
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
