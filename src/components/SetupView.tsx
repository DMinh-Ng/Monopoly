import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Pencil,
  Sparkles,
  User,
} from 'lucide-react';
import {
  BotPersonality,
  GameSetupConfig,
  MapId,
  TokenIconId,
} from '../types/game';
import { CHARACTER_CARD_META, ChibiAvatarSVG } from './ChibiAvatarSVG';
import { PLAYER_COLOR_OPTIONS } from './TokenIcon';

interface SetupViewProps {
  mapId: MapId;
  initialProfile?: { name: string; color: string; icon: TokenIconId } | null;
  onBack: () => void;
  onStartGame: (config: GameSetupConfig) => void;
}

const ALL_CHIBI_PRESETS: TokenIconId[] = [
  'crown',
  'rocket',
  'car',
  'ship',
  'gem',
  'compass',
  'flame',
  'star',
];
const CHIBI_PAGE_SIZE = 4;

const DIFFICULTIES: { id: BotPersonality; label: string }[] = [
  { id: 'safe', label: 'Dễ' },
  { id: 'balanced', label: 'Vừa' },
  { id: 'aggressive', label: 'Khó' },
];

const BOT_NAMES = ['Bot Minh', 'Bot Lan', 'Bot Khôi'];

export const SetupView: React.FC<SetupViewProps> = ({
  mapId,
  initialProfile,
  onBack,
  onStartGame,
}) => {
  const [botCount, setBotCount] = useState<1 | 2 | 3>(3);
  const [playerName, setPlayerName] = useState(initialProfile?.name ?? 'Tỷ Phú');
  const [playerColor, setPlayerColor] = useState(
    initialProfile?.color ?? PLAYER_COLOR_OPTIONS[0].hex,
  );
  const [playerIcon, setPlayerIcon] = useState<TokenIconId>(
    initialProfile?.icon ?? 'crown',
  );
  const [chibiPage, setChibiPage] = useState(0);
  const [botPersonality, setBotPersonality] =
    useState<BotPersonality>('balanced');

  const totalChibiPages = Math.ceil(ALL_CHIBI_PRESETS.length / CHIBI_PAGE_SIZE);
  const visibleChibis = ALL_CHIBI_PRESETS.slice(
    chibiPage * CHIBI_PAGE_SIZE,
    chibiPage * CHIBI_PAGE_SIZE + CHIBI_PAGE_SIZE,
  );

  // Always compute all 3 bot seat previews so the 4-seat lobby strip stays visually steady
  const botSeats = useMemo(() => {
    const colors = PLAYER_COLOR_OPTIONS.map((c) => c.hex).filter(
      (hex) => hex !== playerColor,
    );
    const icons: TokenIconId[] = [
      'rocket',
      'car',
      'ship',
      'gem',
      'compass',
      'crown',
    ].filter((id): id is TokenIconId => id !== playerIcon);

    return [0, 1, 2].map((idx) => ({
      seatNumber: idx + 2,
      active: idx < botCount,
      name: BOT_NAMES[idx] ?? `Bot ${idx + 1}`,
      color: colors[idx % colors.length],
      icon: icons[idx % icons.length],
    }));
  }, [botCount, playerColor, playerIcon]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onStartGame({
      mapId,
      playerName: playerName.trim() || 'Bạn',
      playerColor,
      playerIcon,
      botCount,
      botPersonality,
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="relative z-10 w-full max-w-[660px] mx-3 sm:mx-4 animate-modal-pop select-none"
    >
      {/* Warm Golden-Wood Thick Game Card Frame (Zero Blue Header, Crisp over 3D Board) */}
      <div className="rounded-[30px] p-[6px] bg-gradient-to-b from-[#FCE69B] via-[#D8A24A] to-[#A46F23] shadow-[0_24px_52px_rgba(24,14,4,0.48),0_6px_0_#6B4214]">
        <div className="rounded-[24px] bg-gradient-to-b from-[#FFFDF7] via-[#FCF4E3] to-[#F5E8CE] border-2 border-[#E6D2AC] px-4 py-4 sm:px-6 sm:py-5 space-y-4">
          {/* Clean Top Header Row: Back Button | Dead-Center Carved Title */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-[#EAD9BA]">
            <button
              type="button"
              onClick={onBack}
              aria-label="Quay lại chọn bản đồ"
              className="w-11 h-11 rounded-2xl border-2 border-[#B37E3E] bg-gradient-to-b from-[#FFFDF7] to-[#EED9B5] text-[#6B3E14] shadow-[0_3px_0_#9A6930,inset_0_1.5px_0_rgba(255,255,255,0.9)] hover:brightness-105 active:translate-y-0.5 flex items-center justify-center transition cursor-pointer shrink-0"
            >
              <ArrowLeft className="w-5 h-5 stroke-[2.8]" aria-hidden="true" />
            </button>

            <h2
              className="flex-1 font-display font-black text-xl sm:text-[26px] tracking-tight text-center leading-none"
              style={{
                color: '#F5B027',
                WebkitTextStroke: '1.5px #5C2C0C',
                textShadow: '0 2.5px 0 #5C2C0C',
              }}
            >
              CHỌN ĐỘI HÌNH
            </h2>

            <div className="w-11 shrink-0" aria-hidden="true" />
          </div>

          {/* 4-Seat Horizontal Game Lobby Strip (Seat 1 = You, Seats 2-4 = Bots / Empty) */}
          <div className="grid grid-cols-4 gap-2 sm:gap-3.5 pt-2">
            {/* Seat 1: Human Player (Golden Highlighted Frame + "BẠN" Ribbon) */}
            <div className="relative rounded-2xl p-[3px] bg-gradient-to-b from-[#FEF08A] via-[#F5B024] to-[#C2780E] shadow-[0_8px_18px_rgba(180,83,9,0.32),0_3px_0_#78350F]">
              <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 z-10 px-2.5 py-[1px] rounded-full bg-gradient-to-b from-[#FEF08A] to-[#F59E0B] border border-[#78350F] text-[#451A03] font-display font-black text-[9px] sm:text-[10px] tracking-wider uppercase shadow">
                BẠN
              </span>

              <div className="rounded-[13px] bg-gradient-to-b from-[#FFFDF7] to-[#FCECC5] p-1.5 sm:p-2 flex flex-col items-center gap-1.5">
                <div
                  className="w-full aspect-square rounded-xl overflow-hidden border-2 shadow-inner"
                  style={{ borderColor: playerColor }}
                >
                  <ChibiAvatarSVG
                    icon={playerIcon}
                    color={playerColor}
                    className="w-full h-full"
                  />
                </div>
                <span className="font-display font-black text-[11px] sm:text-sm text-[#3B1D06] truncate w-full text-center">
                  {playerName.trim() || 'Bạn'}
                </span>
              </div>
            </div>

            {/* Seats 2-4: Bot Seats (Active vs Softly Dimmed Empty) */}
            {botSeats.map((seat) => (
              <div
                key={seat.seatNumber}
                className={`relative rounded-2xl p-[3px] transition-all duration-200 ${
                  seat.active
                    ? 'bg-gradient-to-b from-[#D2A36B] via-[#A9753E] to-[#7D5023] shadow-[0_6px_14px_rgba(59,36,16,0.22),0_3px_0_#593716]'
                    : 'bg-[#DFCEB2]/75 opacity-45'
                }`}
              >
                <div className="rounded-[13px] bg-gradient-to-b from-[#FFFDF7] to-[#F4E7CF] p-1.5 sm:p-2 flex flex-col items-center gap-1.5 h-full">
                  <div
                    className={`w-full aspect-square rounded-xl overflow-hidden border-2 flex items-center justify-center ${
                      seat.active
                        ? 'shadow-inner'
                        : 'border-dashed border-[#C7B293] bg-[#EFE3CC]/70'
                    }`}
                    style={seat.active ? { borderColor: seat.color } : undefined}
                  >
                    {seat.active ? (
                      <ChibiAvatarSVG
                        icon={seat.icon}
                        color={seat.color}
                        className="w-full h-full"
                      />
                    ) : (
                      <User
                        className="w-7 h-7 sm:w-9 sm:h-9 text-[#B49B78]"
                        aria-hidden="true"
                      />
                    )}
                  </div>
                  <span
                    className={`font-display font-black text-[11px] sm:text-sm truncate w-full text-center ${
                      seat.active ? 'text-[#3B2614]' : 'text-[#967E60]'
                    }`}
                  >
                    {seat.active ? seat.name : 'Trống'}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Player Name Pill + 5 Distinct Color Orbs */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-0.5">
            <div className="flex-1 flex items-center gap-2 h-11 px-3.5 rounded-full bg-[#EFE3CC] border-2 border-[#D4B98C] focus-within:border-amber-500 transition shadow-inner">
              <label
                htmlFor="player-name-input"
                className="text-xs font-extrabold text-[#6F5338] shrink-0"
              >
                Tên:
              </label>
              <input
                id="player-name-input"
                type="text"
                maxLength={14}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Tên của bạn"
                className="w-full bg-transparent text-[#2B1D16] font-display font-black text-sm focus:outline-none"
              />
              <Pencil
                className="w-3.5 h-3.5 text-[#8C6D4F] shrink-0"
                aria-hidden="true"
              />
            </div>

            {/* 5 Distinct Glossy Color Swatches */}
            <div className="flex items-center justify-center gap-2.5 shrink-0">
              {PLAYER_COLOR_OPTIONS.map((c) => {
                const selected = playerColor === c.hex;
                return (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={`Chọn màu ${c.label}`}
                    aria-pressed={selected}
                    onClick={() => setPlayerColor(c.hex)}
                    className={`w-9 h-9 rounded-full border-[2.5px] border-white shadow-[0_3px_8px_rgba(43,29,22,0.28)] transition cursor-pointer ${
                      selected
                        ? 'ring-[3px] ring-[#9A5B14] ring-offset-2 ring-offset-[#FCF4E3] scale-110'
                        : 'opacity-85 hover:opacity-100 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
            </div>
          </div>

          {/* Direct 8 Chibi Character Carousel (4 visible + < / > page buttons) */}
          <div className="rounded-2xl bg-[#EFE3CC]/90 border-2 border-[#DFC9A4] p-2 flex items-center gap-1.5 sm:gap-2">
            <span className="text-xs font-extrabold text-[#5C4332] pl-1.5 sm:pl-2 w-[58px] sm:w-[68px] shrink-0">
              Nhân vật
            </span>

            <button
              type="button"
              aria-label="Nhóm nhân vật trước"
              onClick={() =>
                setChibiPage((p) => (p - 1 + totalChibiPages) % totalChibiPages)
              }
              className="w-8 h-9 rounded-xl border-2 border-[#C8AA7D] bg-gradient-to-b from-[#FFFDF7] to-[#EDD9B6] text-[#5C3A16] hover:border-amber-500 active:translate-y-0.5 flex items-center justify-center shrink-0 transition cursor-pointer shadow-sm"
            >
              <ChevronLeft className="w-4 h-4 stroke-[2.8]" aria-hidden="true" />
            </button>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 sm:gap-2 flex-1 min-w-0">
              {visibleChibis.map((iconId) => {
                const selected = playerIcon === iconId;
                const title = CHARACTER_CARD_META[iconId].title;
                return (
                  <button
                    key={iconId}
                    type="button"
                    aria-label={title}
                    aria-pressed={selected}
                    onClick={() => setPlayerIcon(iconId)}
                    className={`group flex items-center gap-1.5 p-1 pr-1.5 rounded-xl border-2 transition cursor-pointer min-w-0 ${
                      selected
                        ? 'bg-gradient-to-b from-[#FEF08A] to-[#F5B024] border-[#B45309] text-[#451A03] shadow-sm scale-[1.02]'
                        : 'bg-[#FFFDF7] border-[#DCC59E] text-[#5C4332] hover:border-amber-400'
                    }`}
                  >
                    <div className="w-8 h-8 rounded-lg overflow-hidden border border-black/20 shrink-0">
                      <ChibiAvatarSVG
                        icon={iconId}
                        color={playerColor}
                        className="w-full h-full"
                      />
                    </div>
                    <span className="font-display font-black text-[10px] sm:text-[11px] truncate">
                      {title}
                    </span>
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-label="Nhóm nhân vật tiếp theo"
              onClick={() => setChibiPage((p) => (p + 1) % totalChibiPages)}
              className="w-8 h-9 rounded-xl border-2 border-[#C8AA7D] bg-gradient-to-b from-[#FFFDF7] to-[#EDD9B6] text-[#5C3A16] hover:border-amber-500 active:translate-y-0.5 flex items-center justify-center shrink-0 transition cursor-pointer shadow-sm"
            >
              <ChevronRight className="w-4 h-4 stroke-[2.8]" aria-hidden="true" />
            </button>
          </div>

          {/* Compact Tactile Rows: Số Bot (1/2/3) & Độ khó (Dễ/Vừa/Khó) */}
          <div className="space-y-2.5">
            <div className="rounded-full bg-[#EFE3CC]/90 border-2 border-[#DFC9A4] p-1.5 flex items-center gap-2.5">
              <span className="text-xs font-extrabold text-[#5C4332] pl-3 w-[70px] sm:w-[80px] shrink-0">
                Số Bot
              </span>
              <div className="grid grid-cols-3 gap-2 flex-1">
                {([1, 2, 3] as const).map((cnt) => {
                  const active = botCount === cnt;
                  return (
                    <button
                      key={cnt}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setBotCount(cnt)}
                      className={`font-num min-h-[38px] rounded-full font-black text-sm border-2 transition cursor-pointer ${
                        active
                          ? 'bg-gradient-to-b from-[#FFE066] via-[#F7AC18] to-[#D97706] text-white border-[#9A4E08] shadow-[0_2px_0_#78350F,inset_0_1.5px_0_rgba(255,255,255,0.65)]'
                          : 'bg-[#FFFDF7] text-[#4A321F] border-[#D8C19A] hover:border-amber-400'
                      }`}
                    >
                      {cnt}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="rounded-full bg-[#EFE3CC]/90 border-2 border-[#DFC9A4] p-1.5 flex items-center gap-2.5">
              <span className="text-xs font-extrabold text-[#5C4332] pl-3 w-[70px] sm:w-[80px] shrink-0">
                Độ khó
              </span>
              <div className="grid grid-cols-3 gap-2 flex-1">
                {DIFFICULTIES.map((d) => {
                  const active = botPersonality === d.id;
                  return (
                    <button
                      key={d.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setBotPersonality(d.id)}
                      className={`min-h-[38px] rounded-full font-display font-black text-xs sm:text-sm border-2 transition cursor-pointer ${
                        active
                          ? 'bg-gradient-to-b from-[#FFE066] via-[#F7AC18] to-[#D97706] text-white border-[#9A4E08] shadow-[0_2px_0_#78350F,inset_0_1.5px_0_rgba(255,255,255,0.65)]'
                          : 'bg-[#FFFDF7] text-[#4A321F] border-[#D8C19A] hover:border-amber-400'
                      }`}
                    >
                      {d.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Hero Tactile 3D "VÀO BÀN" CTA */}
          <div className="pt-1 flex justify-center">
            <div className="p-[4px] rounded-full bg-gradient-to-b from-[#FEF08A] to-[#D49D42] shadow-[0_10px_22px_rgba(20,83,45,0.34),0_4px_0_#14532D] w-full sm:w-auto">
              <button
                type="submit"
                className="group relative w-full sm:min-w-[244px] min-h-[54px] px-8 py-3 rounded-full border-t-2 border-t-[#D1FAE5]/90 border-b-[5px] border-b-[#14532D] bg-gradient-to-b from-[#4ADE80] via-[#22C55E] to-[#15803D] text-white font-display font-black text-xl tracking-wide flex items-center justify-center gap-2 shadow-[inset_0_2px_0_rgba(255,255,255,0.65)] transition-all duration-100 hover:brightness-105 hover:-translate-y-0.5 active:translate-y-1 active:border-b-[2px] cursor-pointer overflow-hidden"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-4 top-1.5 h-3 rounded-full bg-gradient-to-b from-white/50 to-white/0"
                />
                <Sparkles className="relative z-10 w-5 h-5 text-amber-200" aria-hidden="true" />
                <span className="relative z-10 drop-shadow-[0_2px_0_rgba(16,66,32,0.85)]">
                  VÀO BÀN
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </form>
  );
};
