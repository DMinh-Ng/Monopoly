import React, { useMemo, useState } from 'react';
import { ArrowLeft, Bot, Flame, Play, Scale, Shield } from 'lucide-react';
import {
  BotPersonality,
  GameSetupConfig,
  MapId,
  TokenIconId,
} from '../types/game';
import { ChibiAvatarSVG } from './ChibiAvatarSVG';
import {
  PLAYER_COLOR_OPTIONS,
  TOKEN_ICON_OPTIONS,
  TokenIcon,
} from './TokenIcon';

interface SetupViewProps {
  mapId: MapId;
  onBack: () => void;
  onStartGame: (config: GameSetupConfig) => void;
}

const DIFFICULTIES: {
  id: BotPersonality;
  label: string;
  accent: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'safe',
    label: 'Dễ',
    accent: 'text-emerald-700',
    icon: <Shield className="w-4 h-4" aria-hidden="true" />,
  },
  {
    id: 'balanced',
    label: 'Vừa',
    accent: 'text-amber-700',
    icon: <Scale className="w-4 h-4" aria-hidden="true" />,
  },
  {
    id: 'aggressive',
    label: 'Khó',
    accent: 'text-rose-700',
    icon: <Flame className="w-4 h-4" aria-hidden="true" />,
  },
];

const BOT_PREVIEW_NAMES = ['Bot Minh', 'Bot Lan', 'Bot Khôi'];

export const SetupView: React.FC<SetupViewProps> = ({
  mapId,
  onBack,
  onStartGame,
}) => {
  const [botCount, setBotCount] = useState<1 | 2 | 3>(3);
  const [playerName, setPlayerName] = useState('Tỷ Phú');
  const [playerColor, setPlayerColor] = useState(PLAYER_COLOR_OPTIONS[0].hex);
  const [playerIcon, setPlayerIcon] = useState<TokenIconId>('crown');
  const [botPersonality, setBotPersonality] =
    useState<BotPersonality>('balanced');

  const botPreviews = useMemo(() => {
    const colors = PLAYER_COLOR_OPTIONS.map((c) => c.hex).filter(
      (hex) => hex !== playerColor,
    );
    const icons = TOKEN_ICON_OPTIONS.map((i) => i.id).filter(
      (id) => id !== playerIcon,
    );
    return Array.from({ length: botCount }, (_, idx) => ({
      name: BOT_PREVIEW_NAMES[idx] ?? `Bot ${idx + 1}`,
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
      className="relative z-10 w-full max-w-xl game-clay-card rounded-3xl overflow-hidden mx-4 animate-modal-pop"
    >
      {/* Carved Wood Header */}
      <div className="game-modal-header px-4 sm:px-5 py-3 flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-xl bg-white/12 hover:bg-white/20 border border-[#C99846]/55 text-[#FFF8EB] transition cursor-pointer text-xs font-extrabold"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Quay lại
        </button>

        <span className="font-num px-3 py-1 rounded-full bg-amber-400 border-2 border-[#FFF8EB] text-[#3B1D06] font-display text-xs font-black shadow-sm">
          {mapId === 'vn' ? 'Việt Nam · 32 Ô' : 'Thế Giới · 32 Ô'}
        </span>
      </div>

      <div className="p-4 sm:p-6 space-y-4">
        {/* Hero Character Showcase + Live Squad Lineup */}
        <div className="rounded-2xl bg-gradient-to-b from-[#FFFDF8] to-[#F3E5CE] border-2 border-[#DFC59B] p-3.5 shadow-inner flex flex-col sm:flex-row items-center gap-3.5">
          {/* Framed Hero Chibi Medallion */}
          <div className="relative shrink-0">
            <div
              className="w-16 h-16 rounded-2xl overflow-hidden flex items-center justify-center shadow-lg border-[3px] bg-[#FFFDF7]"
              style={{
                borderColor: playerColor,
                boxShadow: `0 6px 16px ${playerColor}44`,
              }}
            >
              <ChibiAvatarSVG
                icon={playerIcon}
                color={playerColor}
                className="w-14 h-14"
              />
            </div>
            <span
              className="font-num absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-black text-white border-2 border-[#FFF8EB] shadow"
              style={{ backgroundColor: playerColor }}
            >
              1
            </span>
          </div>

          <div className="w-full flex-1 space-y-2">
            <div className="flex items-center gap-2">
              <label htmlFor="player-name-input" className="sr-only">
                Tên nhân vật
              </label>
              <input
                id="player-name-input"
                type="text"
                maxLength={14}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                placeholder="Tên của bạn"
                className="w-full h-11 px-3.5 rounded-xl bg-[#FFFDF7] border-2 border-[#D4B078] text-[#2B1D16] font-display font-black text-sm focus:border-amber-500 transition"
              />
            </div>

            {/* Live Table Lineup Strip (You + 1..3 Bots) */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-extrabold text-[#6F5643] inline-flex items-center gap-1">
                <Bot className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                Đội hình ({botCount + 1})
              </span>
              <div className="flex items-center gap-1.5">
                {botPreviews.map((bot, idx) => (
                  <div
                    key={bot.name}
                    title={bot.name}
                    className="relative w-8 h-8 rounded-lg overflow-hidden border-2 bg-[#FFFDF7] shadow-sm"
                    style={{ borderColor: bot.color }}
                  >
                    <ChibiAvatarSVG
                      icon={bot.icon}
                      color={bot.color}
                      className="w-7 h-7"
                    />
                    <span className="font-num absolute bottom-0 right-0 px-0.5 text-[8px] font-black bg-black/65 text-white rounded-tl">
                      {idx + 2}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Color Swatches + Bot Count */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3.5 items-end">
          <div className="sm:col-span-7">
            <span className="block text-xs font-extrabold text-[#5C4332] mb-2">
              Màu nhân vật
            </span>
            <div className="flex items-center gap-2 flex-nowrap">
              {PLAYER_COLOR_OPTIONS.map((c) => {
                const selected = playerColor === c.hex;
                return (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={`Chọn màu ${c.label}`}
                    aria-pressed={selected}
                    onClick={() => setPlayerColor(c.hex)}
                    className={`w-10 h-10 shrink-0 rounded-full border-[2.5px] border-white shadow-md transition cursor-pointer ${
                      selected
                        ? 'ring-2 ring-[#2B1D16] ring-offset-2 ring-offset-[#FFF8EB] scale-110'
                        : 'opacity-80 hover:opacity-100 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
            </div>
          </div>

          <div className="sm:col-span-5">
            <span className="block text-xs font-extrabold text-[#5C4332] mb-2">
              Số Bot
            </span>
            <div className="grid grid-cols-3 gap-2">
              {([1, 2, 3] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  aria-pressed={botCount === cnt}
                  onClick={() => setBotCount(cnt)}
                  className={`font-num min-h-[44px] rounded-xl font-black text-sm border-2 transition cursor-pointer ${
                    botCount === cnt
                      ? 'bg-amber-400 text-[#3B1D06] border-amber-600 shadow-sm'
                      : 'bg-[#FFFDF7] text-[#5C4332] border-[#E2CCA8] hover:border-amber-400'
                  }`}
                >
                  {cnt}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Touch-Friendly Character Icon Grid (>= 44px on mobile) */}
        <div>
          <span className="block text-xs font-extrabold text-[#5C4332] mb-2">
            Kiểu Chibi
          </span>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
            {TOKEN_ICON_OPTIONS.map((opt) => {
              const selected = playerIcon === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-label={opt.label}
                  aria-pressed={selected}
                  onClick={() => setPlayerIcon(opt.id)}
                  className={`min-h-[44px] rounded-xl flex items-center justify-center border-2 transition cursor-pointer ${
                    selected
                      ? 'bg-amber-400 border-amber-600 text-[#3B1D06] shadow-sm scale-[1.03]'
                      : 'bg-[#FFFDF7] border-[#E2CCA8] text-[#6F5643] hover:text-[#2B1D16] hover:border-amber-400'
                  }`}
                >
                  <TokenIcon icon={opt.id} className="w-5 h-5" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Bot Difficulty: Dễ / Vừa / Khó */}
        <div>
          <span className="block text-xs font-extrabold text-[#5C4332] mb-2">
            Độ khó Bot
          </span>
          <div className="grid grid-cols-3 gap-2">
            {DIFFICULTIES.map((d) => {
              const selected = botPersonality === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setBotPersonality(d.id)}
                  className={`min-h-[46px] py-2 rounded-xl border-2 font-display font-black text-xs sm:text-sm flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    selected
                      ? 'bg-amber-400 border-amber-600 text-[#3B1D06] shadow-sm'
                      : 'bg-[#FFFDF7] border-[#E2CCA8] text-[#5C4332] hover:border-amber-400'
                  }`}
                >
                  <span className={selected ? 'text-[#3B1D06]' : d.accent}>
                    {d.icon}
                  </span>
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Tactile VÀO BÀN CTA */}
        <button
          type="submit"
          className="game-btn-emerald w-full min-h-[54px] py-3.5 rounded-2xl font-display font-black text-base tracking-wider flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play className="w-5 h-5 fill-white" aria-hidden="true" />
          VÀO BÀN
        </button>
      </div>
    </form>
  );
};
