import React, { useState } from 'react';
import { ArrowLeft, Flame, Play, Scale, Shield } from 'lucide-react';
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
  icon: React.ReactNode;
}[] = [
  { id: 'safe', label: 'Dễ', icon: <Shield className="w-4 h-4" aria-hidden="true" /> },
  { id: 'balanced', label: 'Vừa', icon: <Scale className="w-4 h-4" aria-hidden="true" /> },
  { id: 'aggressive', label: 'Khó', icon: <Flame className="w-4 h-4" aria-hidden="true" /> },
];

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
      className="relative z-10 w-full max-w-lg game-clay-card rounded-3xl p-6 mx-4 animate-modal-pop"
    >
      <div className="flex items-center justify-between mb-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#E8D8BE] hover:bg-[#DEC8A4] border-b-2 border-[#BFA582] text-[#4A3425] transition cursor-pointer text-xs font-extrabold"
        >
          <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
          Quay lại
        </button>
        <span className="px-3 py-1 rounded-full bg-amber-400 border-2 border-[#FFF8EB] text-[#3B1D06] font-display text-xs font-black shadow-sm">
          {mapId === 'vn' ? 'Việt Nam · 32 Ô' : 'Thế Giới · 32 Ô'}
        </span>
      </div>

      <div className="space-y-4">
        {/* Live Chibi Portrait Preview + Name + Bot Count */}
        <div className="grid grid-cols-12 gap-3 items-end">
          <div className="col-span-7">
            <label
              htmlFor="player-name-input"
              className="block text-xs font-extrabold text-[#5C4332] mb-1.5"
            >
              Tên nhân vật
            </label>
            <div className="flex items-center gap-2.5">
              <div
                className="w-12 h-12 shrink-0 rounded-2xl overflow-hidden flex items-center justify-center shadow-md border-[3px] bg-[#FFFDF7]"
                style={{ borderColor: playerColor }}
              >
                <ChibiAvatarSVG
                  icon={playerIcon}
                  color={playerColor}
                  className="w-11 h-11"
                />
              </div>
              <input
                id="player-name-input"
                type="text"
                maxLength={14}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="w-full h-11 px-3 rounded-xl bg-[#FFFDF7] border-2 border-[#D4B078] text-[#2B1D16] font-extrabold text-sm focus:outline-none focus:border-amber-500 transition"
              />
            </div>
          </div>

          <div className="col-span-5">
            <label className="block text-xs font-extrabold text-[#5C4332] mb-1.5">
              Số Bot
            </label>
            <div className="grid grid-cols-3 gap-1.5">
              {([1, 2, 3] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setBotCount(cnt)}
                  className={`h-11 rounded-xl font-display font-black text-sm border-2 transition cursor-pointer ${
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

        {/* Chibi Color & Character */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-extrabold text-[#5C4332] mb-2">
              Màu Chibi
            </label>
            <div className="flex items-center gap-2.5">
              {PLAYER_COLOR_OPTIONS.map((c) => {
                const selected = playerColor === c.hex;
                return (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={`Chọn màu ${c.label}`}
                    onClick={() => setPlayerColor(c.hex)}
                    className={`w-8 h-8 rounded-full border-2 border-white shadow transition cursor-pointer ${
                      selected
                        ? 'ring-2 ring-[#2B1D16] ring-offset-2 ring-offset-[#FFF9EE] scale-110'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-[#5C4332] mb-2">
              Kiểu nhân vật
            </label>
            <div className="grid grid-cols-8 gap-1.5">
              {TOKEN_ICON_OPTIONS.map((opt) => {
                const selected = playerIcon === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-label={opt.label}
                    onClick={() => setPlayerIcon(opt.id)}
                    className={`h-8 rounded-lg flex items-center justify-center border-2 transition cursor-pointer ${
                      selected
                        ? 'bg-amber-400 border-amber-600 text-[#3B1D06]'
                        : 'bg-[#FFFDF7] border-[#E2CCA8] text-[#6F5643] hover:text-[#2B1D16]'
                    }`}
                  >
                    <TokenIcon icon={opt.id} className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Bot Difficulty: Dễ / Vừa / Khó */}
        <div>
          <label className="block text-xs font-extrabold text-[#5C4332] mb-2">
            Độ khó Bot
          </label>
          <div className="grid grid-cols-3 gap-2">
            {DIFFICULTIES.map((d) => {
              const selected = botPersonality === d.id;
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setBotPersonality(d.id)}
                  className={`min-h-[42px] py-2 rounded-xl border-2 font-display font-black text-xs flex items-center justify-center gap-1.5 transition cursor-pointer ${
                    selected
                      ? 'bg-amber-400 border-amber-600 text-[#3B1D06] shadow-sm'
                      : 'bg-[#FFFDF7] border-[#E2CCA8] text-[#5C4332] hover:border-amber-400'
                  }`}
                >
                  {d.icon}
                  {d.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Tactile VÀO BÀN CTA */}
      <button
        type="submit"
        className="game-btn-emerald mt-6 w-full min-h-[52px] py-3.5 rounded-2xl font-display font-black text-base tracking-wider flex items-center justify-center gap-2 cursor-pointer"
      >
        <Play className="w-5 h-5 fill-white" aria-hidden="true" />
        VÀO BÀN
      </button>
    </form>
  );
};
