import React, { useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  Copy,
  Globe2,
  Landmark,
  Plus,
  Sparkles,
  User,
  WifiOff,
  X,
} from 'lucide-react';
import { BotPersonality, MapId } from '../types/game';
import { RoomSnapshot } from '../types/multiplayer';
import { ChibiAvatarSVG } from './ChibiAvatarSVG';

interface WaitingRoomViewProps {
  room: RoomSnapshot;
  myPlayerId: string;
  errorMessage: string | null;
  onLeave: () => void;
  onToggleReady: () => void;
  onAddBot: () => void;
  onRemoveBot: (botId: string) => void;
  onUpdateConfig: (patch: {
    mapId?: MapId;
    botPersonality?: BotPersonality;
  }) => void;
  onStartMatch: () => void;
}

const BOT_DIFF_ORDER: BotPersonality[] = ['safe', 'balanced', 'aggressive'];
const BOT_DIFF_LABEL: Record<BotPersonality, string> = {
  safe: 'Dễ',
  balanced: 'Vừa',
  aggressive: 'Khó',
};

export const WaitingRoomView: React.FC<WaitingRoomViewProps> = ({
  room,
  myPlayerId,
  errorMessage,
  onLeave,
  onToggleReady,
  onAddBot,
  onRemoveBot,
  onUpdateConfig,
  onStartMatch,
}) => {
  const [copied, setCopied] = useState(false);

  const me = room.seats.find((s) => s.playerId === myPlayerId);
  const isHost = Boolean(me?.isHost);
  const hasEnoughPlayers = room.seats.length >= 2;
  const allReady = room.seats.every((s) => s.isHost || s.isBot || s.ready);
  const canStart = isHost && hasEnoughPlayers && allReady;

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(room.roomCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const handleCycleBotDifficulty = () => {
    if (!isHost) return;
    const idx = BOT_DIFF_ORDER.indexOf(room.botPersonality);
    const next = BOT_DIFF_ORDER[(idx + 1) % BOT_DIFF_ORDER.length];
    onUpdateConfig({ botPersonality: next });
  };

  return (
    <div className="relative z-10 w-full max-w-[720px] mx-3 sm:mx-4 animate-modal-pop select-none">
      {/* Cohesive Warm Golden-Wood Thick Game Card Frame (Matches SetupView & LobbyView) */}
      <div className="rounded-[30px] p-[6px] bg-gradient-to-b from-[#FCE69B] via-[#D8A24A] to-[#A46F23] shadow-[0_24px_52px_rgba(24,14,4,0.48),0_6px_0_#6B4214]">
        <div className="rounded-[24px] bg-gradient-to-b from-[#FFFDF7] via-[#FCF4E3] to-[#F5E8CE] border-2 border-[#E6D2AC] px-4 py-4 sm:px-6 sm:py-5 space-y-4">
          {/* Integrated Top Header Bar INSIDE Card: Rời phòng | PHÒNG CHỜ | MÃ: XXXXXX */}
          <div className="flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 pb-3 border-b-2 border-[#EAD9BA]">
            <button
              type="button"
              onClick={onLeave}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-full border-2 border-[#9F1239] bg-gradient-to-b from-[#FB7185] via-[#E11D48] to-[#BE123C] text-white font-display font-black text-xs shadow-[0_3px_0_#881337,inset_0_1.5px_0_rgba(255,255,255,0.45)] hover:brightness-105 active:translate-y-0.5 transition cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5 stroke-[2.8]" aria-hidden="true" />
              <span>Rời phòng</span>
            </button>

            <h2
              className="flex-1 font-display font-black text-xl sm:text-[26px] tracking-tight text-center leading-none"
              style={{
                color: '#F5B027',
                WebkitTextStroke: '1.5px #5C2C0C',
                textShadow: '0 2.5px 0 #5C2C0C',
              }}
            >
              PHÒNG CHỜ
            </h2>

            <button
              type="button"
              onClick={handleCopyCode}
              title="Sao chép mã phòng"
              className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl border-2 border-[#B37E3E] bg-gradient-to-b from-[#E5C17A] via-[#C99746] to-[#9E6E24] text-[#FFFDF7] font-num font-black text-xs sm:text-sm tracking-wider shadow-[0_3px_0_#6B4214,inset_0_1.5px_0_rgba(255,248,220,0.55)] hover:brightness-105 active:translate-y-0.5 transition cursor-pointer shrink-0"
            >
              <span className="drop-shadow-[0_1px_1px_rgba(59,29,6,0.8)]">
                MÃ: {room.roomCode}
              </span>
              {copied ? (
                <Check className="w-4 h-4 text-emerald-200" aria-hidden="true" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-[#FFF8EB]" aria-hidden="true" />
              )}
            </button>
          </div>

          {/* Centered Warm Room Config Pill Bar (Việt Nam | Thế Giới | Bot: Vừa) */}
          <div className="flex justify-center">
            <div className="inline-flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 p-1.5 rounded-full bg-[#EFE3CC] border-2 border-[#DFC9A4] shadow-inner">
              <button
                type="button"
                disabled={!isHost}
                onClick={() => onUpdateConfig({ mapId: 'vn' })}
                className={`px-3.5 py-1.5 rounded-full border-2 font-display font-black text-xs inline-flex items-center gap-1.5 transition cursor-pointer disabled:cursor-default ${
                  room.mapId === 'vn'
                    ? 'bg-gradient-to-b from-[#FFE066] via-[#F7AC18] to-[#D97706] border-[#9A4E08] text-white shadow-sm'
                    : 'bg-[#FFFDF7] border-[#D8C19A] text-[#5C4332] hover:border-amber-400'
                }`}
              >
                <Landmark className="w-3.5 h-3.5" aria-hidden="true" />
                Việt Nam
              </button>

              <button
                type="button"
                disabled={!isHost}
                onClick={() => onUpdateConfig({ mapId: 'world' })}
                className={`px-3.5 py-1.5 rounded-full border-2 font-display font-black text-xs inline-flex items-center gap-1.5 transition cursor-pointer disabled:cursor-default ${
                  room.mapId === 'world'
                    ? 'bg-gradient-to-b from-[#60A5FA] via-[#2563EB] to-[#1D4ED8] border-[#1E3A8A] text-white shadow-sm'
                    : 'bg-[#FFFDF7] border-[#D8C19A] text-[#5C4332] hover:border-sky-400'
                }`}
              >
                <Globe2 className="w-3.5 h-3.5" aria-hidden="true" />
                Thế Giới
              </button>

              <button
                type="button"
                disabled={!isHost}
                onClick={handleCycleBotDifficulty}
                title={isHost ? 'Bấm để đổi độ khó Bot' : undefined}
                className="px-3.5 py-1.5 rounded-full border-2 border-[#D8C19A] bg-[#FFFDF7] hover:border-amber-400 text-[#4A321F] font-display font-black text-xs inline-flex items-center gap-1.5 transition cursor-pointer disabled:cursor-default"
              >
                <Bot className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                <span>Bot: {BOT_DIFF_LABEL[room.botPersonality]}</span>
              </button>
            </div>
          </div>

          {errorMessage && (
            <div className="rounded-2xl bg-rose-100 border-2 border-rose-300 px-3.5 py-2 text-xs font-extrabold text-rose-800">
              {errorMessage}
            </div>
          )}

          {/* 4 Horizontal Visual Lobby Seat Cards (Matches SetupView & Reference) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3.5">
            {[0, 1, 2, 3].map((slotIdx) => {
              const seat = room.seats[slotIdx];
              if (!seat) {
                return (
                  <div
                    key={slotIdx}
                    className="rounded-2xl border-2 border-dashed border-[#D2B88C] bg-[#FAF2E1]/80 p-2.5 flex flex-col items-center justify-between gap-2.5 min-h-[168px] sm:min-h-[184px]"
                  >
                    <div className="flex-1 flex items-center justify-center">
                      <div className="w-16 h-16 rounded-full bg-[#EADBC0]/80 flex items-center justify-center">
                        <User
                          className="w-9 h-9 text-[#C3A982]"
                          aria-hidden="true"
                        />
                      </div>
                    </div>

                    {isHost ? (
                      <button
                        type="button"
                        onClick={onAddBot}
                        className="w-full py-1.5 px-2 rounded-full border-2 border-[#B45309] bg-gradient-to-b from-[#FFE066] via-[#F5AA16] to-[#D97706] text-white font-display font-black text-xs inline-flex items-center justify-center gap-1 shadow-[0_2.5px_0_#78350F] hover:brightness-105 active:translate-y-0.5 transition cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
                        <span className="drop-shadow-[0_1px_0_rgba(120,53,15,0.85)]">
                          Thêm Bot
                        </span>
                      </button>
                    ) : (
                      <span className="text-[11px] font-extrabold text-[#9A8062] pb-1">
                        Ghế trống
                      </span>
                    )}
                  </div>
                );
              }

              const isMe = seat.playerId === myPlayerId;
              const frameClasses = seat.isHost
                ? 'bg-gradient-to-b from-[#FEF08A] via-[#F5B024] to-[#C2780E] shadow-[0_8px_18px_rgba(180,83,9,0.28),0_3px_0_#78350F]'
                : seat.isBot
                  ? 'bg-gradient-to-b from-[#BAE6FD] via-[#60A5FA] to-[#2563EB] shadow-[0_8px_16px_rgba(37,99,235,0.22),0_3px_0_#1E3A8A]'
                  : isMe
                    ? 'bg-gradient-to-b from-[#A7F3D0] via-[#34D399] to-[#059669] shadow-[0_8px_16px_rgba(5,150,105,0.24),0_3px_0_#065F46]'
                    : 'bg-gradient-to-b from-[#D2A36B] via-[#A9753E] to-[#7D5023] shadow-[0_6px_14px_rgba(59,36,16,0.22),0_3px_0_#593716]';

              const innerBg = seat.isHost
                ? 'from-[#FFFDF7] to-[#FCECC5]'
                : seat.isBot
                  ? 'from-[#F8FCFF] to-[#DBEAFE]'
                  : 'from-[#FFFDF7] to-[#F4E7CF]';

              return (
                <div
                  key={seat.playerId}
                  className={`relative rounded-2xl p-[3px] min-h-[168px] sm:min-h-[184px] flex ${frameClasses}`}
                >
                  {/* Remove Bot X Button (Host only) */}
                  {isHost && seat.isBot && (
                    <button
                      type="button"
                      onClick={() => onRemoveBot(seat.playerId)}
                      aria-label={`Xóa ${seat.name}`}
                      className="absolute -top-2 -right-2 z-20 w-7 h-7 rounded-full bg-gradient-to-b from-rose-400 to-rose-600 border-2 border-white text-white flex items-center justify-center shadow-md hover:scale-110 transition cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5 stroke-[3]" aria-hidden="true" />
                    </button>
                  )}

                  {/* Disconnected Indicator */}
                  {!seat.connected && !seat.isBot && (
                    <span
                      title="Mất kết nối"
                      className="absolute top-2 right-2 z-10 w-6 h-6 rounded-full bg-rose-500 text-white flex items-center justify-center shadow"
                    >
                      <WifiOff className="w-3.5 h-3.5 animate-pulse" aria-hidden="true" />
                    </span>
                  )}

                  <div
                    className={`rounded-[13px] bg-gradient-to-b ${innerBg} p-2 flex-1 flex flex-col items-center justify-between gap-1.5`}
                  >
                    {/* Large Chibi Portrait */}
                    <div
                      className="w-full aspect-square rounded-xl overflow-hidden border-2 shadow-inner"
                      style={{ borderColor: seat.color }}
                    >
                      <ChibiAvatarSVG
                        icon={seat.icon}
                        color={seat.color}
                        className="w-full h-full"
                      />
                    </div>

                    {/* Role / Ready Ribbon Badge */}
                    <span
                      className={`-mt-3.5 relative z-10 px-2.5 py-[2px] rounded-full text-[10px] font-display font-black text-white shadow border border-white/80 ${
                        seat.isHost
                          ? 'bg-gradient-to-b from-[#B45309] to-[#78350F]'
                          : seat.isBot
                            ? 'bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8]'
                            : seat.ready
                              ? 'bg-gradient-to-b from-[#22C55E] to-[#15803D]'
                              : 'bg-gradient-to-b from-[#94A3B8] to-[#64748B]'
                      }`}
                    >
                      {seat.isHost
                        ? 'Chủ phòng'
                        : seat.isBot
                          ? 'Bot'
                          : seat.ready
                            ? 'Sẵn sàng'
                            : 'Đang chờ'}
                    </span>

                    {/* Player / Bot Name */}
                    <span className="font-display font-black text-xs sm:text-sm text-[#2B1D16] truncate w-full text-center">
                      {seat.name}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Bottom Primary CTA: High-Contrast Waiting Notice OR Glowing Emerald "BẮT ĐẦU" */}
          <div className="pt-1 flex justify-center">
            {isHost ? (
              canStart ? (
                <div className="p-[4px] rounded-full bg-gradient-to-b from-[#FEF08A] to-[#D49D42] shadow-[0_10px_22px_rgba(20,83,45,0.34),0_4px_0_#14532D] w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={onStartMatch}
                    className="group relative w-full sm:min-w-[244px] min-h-[54px] px-8 py-3 rounded-full border-t-2 border-t-[#D1FAE5]/90 border-b-[5px] border-b-[#14532D] bg-gradient-to-b from-[#4ADE80] via-[#22C55E] to-[#15803D] text-white font-display font-black text-xl tracking-wide flex items-center justify-center gap-2 shadow-[inset_0_2px_0_rgba(255,255,255,0.65)] transition-all duration-100 hover:brightness-105 hover:-translate-y-0.5 active:translate-y-1 active:border-b-[2px] cursor-pointer overflow-hidden"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-4 top-1.5 h-3 rounded-full bg-gradient-to-b from-white/50 to-white/0"
                    />
                    <Sparkles className="relative z-10 w-5 h-5 text-amber-200" aria-hidden="true" />
                    <span className="relative z-10 drop-shadow-[0_2px_0_rgba(16,66,32,0.85)]">
                      BẮT ĐẦU
                    </span>
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  disabled
                  className="w-full sm:min-w-[300px] sm:w-auto min-h-[52px] px-6 py-3 rounded-full bg-[#E8DAC0] border-2 border-[#C8AE82] text-[#4A321F] font-display font-black text-sm sm:text-base cursor-not-allowed shadow-inner"
                >
                  {!hasEnoughPlayers
                    ? 'Cần thêm 1 người hoặc Bot'
                    : 'Đang chờ người chơi sẵn sàng'}
                </button>
              )
            ) : (
              <div className="p-[4px] rounded-full bg-gradient-to-b from-[#FEF08A] to-[#D49D42] shadow-[0_10px_22px_rgba(20,83,45,0.3)] w-full sm:w-auto">
                <button
                  type="button"
                  onClick={onToggleReady}
                  className={`relative w-full sm:min-w-[244px] min-h-[54px] px-8 py-3 rounded-full border-t-2 border-b-[5px] text-white font-display font-black text-lg tracking-wide transition-all duration-100 hover:brightness-105 active:translate-y-1 active:border-b-[2px] cursor-pointer ${
                    me?.ready
                      ? 'border-t-[#FFFDF0]/90 border-b-[#9A4E08] bg-gradient-to-b from-[#FFE066] via-[#F5AA16] to-[#D97706]'
                      : 'border-t-[#D1FAE5]/90 border-b-[#14532D] bg-gradient-to-b from-[#4ADE80] via-[#22C55E] to-[#15803D]'
                  }`}
                >
                  {me?.ready ? 'HỦY SẴN SÀNG' : 'SẴN SÀNG'}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
