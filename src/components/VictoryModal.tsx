import React from 'react';
import { Crown, Home, RotateCcw, Trophy } from 'lucide-react';
import { calculateNetWorth, formatMoney } from '../engine/rules';
import {
  Player,
  PropertyState,
  TileDefinition,
  VictoryReason,
} from '../types/game';
import { ChibiAvatarSVG } from './ChibiAvatarSVG';

const VICTORY_LABELS: Record<VictoryReason, string> = {
  triple_monopoly: '3 Cụm Màu',
  full_line: '1 Cạnh',
  all_beaches: '4 Bãi Biển',
  bankruptcy: 'Phá sản',
};

const CONFETTI_PIECES = [
  { left: '6%', delay: '0s', duration: '3.6s', color: '#FACC15', w: 10, h: 16, rot: 18 },
  { left: '14%', delay: '0.4s', duration: '4.1s', color: '#FB7185', w: 9, h: 9, rot: 45 },
  { left: '22%', delay: '1.1s', duration: '3.8s', color: '#38BDF8', w: 11, h: 15, rot: -24 },
  { left: '31%', delay: '0.2s', duration: '4.4s', color: '#4ADE80', w: 9, h: 14, rot: 35 },
  { left: '40%', delay: '0.8s', duration: '3.5s', color: '#F59E0B', w: 10, h: 10, rot: -15 },
  { left: '52%', delay: '0.1s', duration: '4.0s', color: '#F472B6', w: 12, h: 15, rot: 22 },
  { left: '61%', delay: '0.7s', duration: '3.7s', color: '#FDE047', w: 9, h: 14, rot: -40 },
  { left: '70%', delay: '1.3s', duration: '4.2s', color: '#34D399', w: 10, h: 10, rot: 14 },
  { left: '79%', delay: '0.3s', duration: '3.9s', color: '#60A5FA', w: 11, h: 15, rot: -28 },
  { left: '87%', delay: '0.9s', duration: '4.3s', color: '#FB923C', w: 9, h: 14, rot: 30 },
  { left: '94%', delay: '0.5s', duration: '3.6s', color: '#C084FC', w: 10, h: 10, rot: -18 },
  { left: '18%', delay: '1.8s', duration: '4.5s', color: '#FEF08A', w: 8, h: 13, rot: 12 },
  { left: '46%', delay: '1.6s', duration: '4.0s', color: '#F87171', w: 10, h: 14, rot: -32 },
  { left: '75%', delay: '1.5s', duration: '3.8s', color: '#2DD4BF', w: 9, h: 13, rot: 26 },
];

export interface VictoryModalProps {
  players: Player[];
  winnerId: string | null;
  winnerReason: VictoryReason | null;
  humanId: string;
  tiles: TileDefinition[];
  properties: Record<number, PropertyState>;
  turnNumber: number;
  onPlayAgain: () => void;
  onBackHome: () => void;
}

export const VictoryModal: React.FC<VictoryModalProps> = ({
  players,
  winnerId,
  winnerReason,
  humanId,
  tiles,
  properties,
  turnNumber,
  onPlayAgain,
  onBackHome,
}) => {
  const ranked = [...players].sort((a, b) => {
    if (a.id === winnerId) return -1;
    if (b.id === winnerId) return 1;
    if (a.bankrupt !== b.bankrupt) return a.bankrupt ? 1 : -1;
    return (
      calculateNetWorth(b, tiles, properties) -
      calculateNetWorth(a, tiles, properties)
    );
  });

  const champion = ranked[0];
  const runnersUp = ranked.slice(1, 4);
  const championNetWorth = champion
    ? calculateNetWorth(champion, tiles, properties)
    : 0;
  const humanWon = champion?.id === humanId;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex items-center justify-center p-3 sm:p-4 overflow-hidden select-none"
      role="dialog"
      aria-modal="true"
      aria-label="Kết quả chiến thắng"
    >
      {/* Gentle Falling Celebration Confetti */}
      <div
        className="pointer-events-none fixed inset-0 overflow-hidden"
        aria-hidden="true"
      >
        {CONFETTI_PIECES.map((c, idx) => (
          <span
            key={idx}
            className="victory-confetti-piece absolute -top-6 rounded-[3px] shadow-sm"
            style={{
              left: c.left,
              width: `${c.w}px`,
              height: `${c.h}px`,
              backgroundColor: c.color,
              animationDelay: c.delay,
              animationDuration: c.duration,
              transform: `rotate(${c.rot}deg)`,
            }}
          />
        ))}
      </div>

      {/* Main Carved Wood-Gold & Warm Cream Victory Frame */}
      <div className="relative z-10 w-full max-w-[436px] rounded-[28px] p-[7px] sm:p-[8px] victory-wood-frame animate-modal-pop">
        <div className="rounded-[21px] victory-cream-panel px-4 sm:px-5 pt-5 pb-4 sm:pb-5 flex flex-col items-center text-center">
          {/* Top Golden Embossed Title & Victory Reason Badge */}
          <div className="flex flex-col items-center gap-1.5 mb-3.5">
            <div className="relative inline-flex items-center justify-center px-5 py-1 rounded-full bg-gradient-to-b from-[#6B3F1A] to-[#43230C] border-2 border-[#F5C55B] shadow-[0_4px_12px_rgba(43,24,10,0.38),inset_0_1.5px_0_rgba(255,244,205,0.45)]">
              <Trophy
                className="w-5 h-5 sm:w-6 sm:h-6 text-[#FDE047] mr-2 shrink-0 drop-shadow"
                aria-hidden="true"
              />
              <h2 className="font-display font-black uppercase tracking-wider text-2xl sm:text-[28px] leading-none victory-title-text">
                CHIẾN THẮNG!
              </h2>
            </div>

            {winnerReason && (
              <span className="font-num inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#F5DFB0] border border-[#C99846] text-[#5C330E] text-[11px] sm:text-xs font-black tracking-wide shadow-sm">
                <span>{VICTORY_LABELS[winnerReason]}</span>
                <span aria-hidden="true">•</span>
                <span>Lượt {turnNumber}</span>
              </span>
            )}
          </div>

          {/* #1 Champion Golden Showcase Card */}
          {champion && (
            <div className="relative w-full rounded-[22px] p-3.5 sm:p-4 mb-3 overflow-hidden border-[3px] border-[#D98816] bg-gradient-to-b from-[#FFF9DB] via-[#FDE68A] to-[#FBBF24]/85 shadow-[0_8px_20px_rgba(146,64,14,0.28),inset_0_2px_0_rgba(255,255,255,0.85)]">
              {/* Rotating Golden Sunburst Rays Behind Avatar */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[300px] h-[300px] opacity-35 victory-sunburst"
              />

              <div className="relative z-10 flex flex-col items-center">
                {/* Enlarged Chibi Portrait + Floating Golden Crown */}
                <div className="relative mb-2">
                  <div className="absolute -top-4 left-1/2 -translate-x-1/2 z-20 drop-shadow-[0_3px_4px_rgba(69,26,3,0.55)]">
                    <Crown
                      className="w-8 h-8 sm:w-9 sm:h-9 fill-[#FDE047] text-[#92400E] stroke-[2.2]"
                      aria-hidden="true"
                    />
                  </div>
                  <div
                    className="w-[82px] h-[82px] sm:w-[96px] sm:h-[96px] rounded-[20px] p-[3.5px] shadow-[0_8px_18px_rgba(69,26,3,0.4)]"
                    style={{
                      background:
                        'linear-gradient(180deg, #FEF08A 0%, #F59E0B 55%, #92400E 100%)',
                    }}
                  >
                    <div
                      className="w-full h-full rounded-[16px] overflow-hidden bg-[#FFFDF7] border-2"
                      style={{ borderColor: champion.color }}
                    >
                      <ChibiAvatarSVG
                        icon={champion.icon}
                        color={champion.color}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                  <span className="font-num absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-gradient-to-b from-[#B45309] to-[#78350F] border-2 border-[#FEF08A] text-[#FEF08A] text-[10px] font-black tracking-wide shadow">
                    #1 {humanWon ? 'BẠN' : 'QUÁN QUÂN'}
                  </span>
                </div>

                {/* Winner Name & Total Assets */}
                <div className="mt-1.5 font-display font-black text-xl sm:text-2xl text-[#3B1706] leading-tight truncate max-w-full drop-shadow-[0_1px_0_rgba(255,255,255,0.6)]">
                  {champion.name}
                </div>
                <div className="mt-1 inline-flex items-baseline gap-1.5 px-3.5 py-1 rounded-full bg-[#3B1706]/90 border border-[#FDE047]/80 shadow-inner">
                  <span className="text-[11px] font-bold text-[#FDE68A]/90">
                    Tổng tài sản
                  </span>
                  <span className="font-num tabular-nums font-black text-lg sm:text-xl text-[#FDE047] leading-none">
                    {formatMoney(championNetWorth)}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Compact Ranking List for #2, #3, #4 */}
          {runnersUp.length > 0 && (
            <div className="w-full space-y-1.5 mb-4 text-left">
              {runnersUp.map((p, idx) => {
                const rank = idx + 2;
                const worth = calculateNetWorth(p, tiles, properties);
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-2xl border-2 text-xs shadow-sm ${
                      p.bankrupt
                        ? 'bg-[#EFE5D1]/75 border-[#D8C5A5] opacity-80'
                        : 'bg-[#FFFDF8] border-[#DFC79F]'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-num font-black text-[#8B5A2B] w-6 text-center shrink-0">
                        #{rank}
                      </span>
                      <div
                        className="w-8 h-8 rounded-xl overflow-hidden border-2 shrink-0 bg-[#FFF8EB]"
                        style={{ borderColor: p.color }}
                      >
                        <ChibiAvatarSVG
                          icon={p.icon}
                          color={p.color}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="font-display font-extrabold text-sm text-[#2B1D16] truncate">
                        {p.name}
                      </span>
                    </div>

                    <span
                      className={`font-num tabular-nums text-xs sm:text-sm font-black shrink-0 ${
                        p.bankrupt ? 'text-rose-700' : 'text-emerald-800'
                      }`}
                    >
                      {p.bankrupt ? 'Phá sản' : formatMoney(worth)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* 2 Raised 3D Tactile Action Buttons */}
          <div className="w-full grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onPlayAgain}
              className="min-h-[50px] px-4 py-2.5 rounded-2xl bg-gradient-to-b from-[#FFE066] via-[#FBBF24] to-[#F59E0B] border-2 border-[#FEF9C3] border-b-[5px] border-b-[#92400E] text-[#3B1706] font-display font-black text-sm sm:text-base inline-flex items-center justify-center gap-1.5 shadow-[0_6px_14px_rgba(146,64,14,0.3)] hover:brightness-105 active:translate-y-[3px] active:border-b-[2px] transition cursor-pointer"
            >
              <RotateCcw className="w-4 h-4 stroke-[2.8]" aria-hidden="true" />
              Chơi lại
            </button>

            <button
              type="button"
              onClick={onBackHome}
              className="min-h-[50px] px-4 py-2.5 rounded-2xl bg-gradient-to-b from-[#6EE7B7] via-[#22C55E] to-[#16A34A] border-2 border-[#DCFCE7] border-b-[5px] border-b-[#14532D] text-white font-display font-black text-sm sm:text-base inline-flex items-center justify-center gap-1.5 shadow-[0_6px_14px_rgba(20,83,45,0.3)] hover:brightness-105 active:translate-y-[3px] active:border-b-[2px] transition cursor-pointer"
            >
              <Home className="w-4 h-4 stroke-[2.6]" aria-hidden="true" />
              Trang chủ
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
