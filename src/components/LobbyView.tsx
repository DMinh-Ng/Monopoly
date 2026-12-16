import React, { useState } from 'react';
import {
  ArrowLeft,
  DoorOpen,
  Globe2,
  Landmark,
  Plus,
  Wifi,
} from 'lucide-react';
import { PeerConnectionStatus } from '../network/peerMultiplayer';
import { BotPersonality, MapId, TokenIconId } from '../types/game';
import { ChibiAvatarSVG } from './ChibiAvatarSVG';
import {
  PLAYER_COLOR_OPTIONS,
  TOKEN_ICON_OPTIONS,
  TokenIcon,
} from './TokenIcon';

interface LobbyViewProps {
  connectionStatus: PeerConnectionStatus;
  errorMessage: string | null;
  onBack: () => void;
  onCreateRoom: (params: {
    playerName: string;
    color: string;
    icon: TokenIconId;
    mapId: MapId;
    botPersonality: BotPersonality;
  }) => void;
  onJoinRoom: (params: {
    roomCode: string;
    playerName: string;
    color: string;
    icon: TokenIconId;
  }) => void;
}

export const LobbyView: React.FC<LobbyViewProps> = ({
  connectionStatus,
  errorMessage,
  onBack,
  onCreateRoom,
  onJoinRoom,
}) => {
  const [playerName, setPlayerName] = useState('Tỷ Phú');
  const [playerColor, setPlayerColor] = useState(PLAYER_COLOR_OPTIONS[0].hex);
  const [playerIcon, setPlayerIcon] = useState<TokenIconId>('crown');
  const [mapId, setMapId] = useState<MapId>('vn');
  const [botPersonality, setBotPersonality] =
    useState<BotPersonality>('balanced');
  const [roomCodeInput, setRoomCodeInput] = useState('');

  const isBusy =
    connectionStatus === 'connecting' || connectionStatus === 'reconnecting';

  const handleCreate = () => {
    if (isBusy) return;
    onCreateRoom({
      playerName: playerName.trim() || 'Chủ Phòng',
      color: playerColor,
      icon: playerIcon,
      mapId,
      botPersonality,
    });
  };

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = roomCodeInput.trim().toUpperCase();
    if (isBusy || cleaned.length < 4) return;
    onJoinRoom({
      roomCode: cleaned,
      playerName: playerName.trim() || 'Người chơi',
      color: playerColor,
      icon: playerIcon,
    });
  };

  return (
    <div className="relative z-10 w-full max-w-3xl px-4 py-4 flex flex-col">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-2 mb-4">
        <button
          type="button"
          onClick={onBack}
          className="game-wood-pill inline-flex items-center gap-2 min-h-[42px] px-4 rounded-2xl text-[#FFF8EB] hover:text-amber-300 transition cursor-pointer text-sm font-extrabold"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Quay lại
        </button>

        <div className="game-wood-pill rounded-full px-3.5 py-1.5 flex items-center gap-2 text-xs font-extrabold text-emerald-200">
          <Wifi className="w-4 h-4 text-emerald-300" aria-hidden="true" />
          <span>{isBusy ? 'Đang kết nối...' : 'P2P Online'}</span>
        </div>
      </div>

      {/* Main Claymorphic Lobby Card (Visual-First, Zero Extra Filler) */}
      <div className="game-clay-card rounded-3xl p-5 space-y-4 animate-modal-pop">
        {/* Player Profile Strip (Single Clean Row for 6 Colors) */}
        <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#E2CCA8] p-3.5 grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-5 flex items-center gap-2.5">
            <div
              className="w-12 h-12 rounded-2xl overflow-hidden border-[3px] shrink-0 bg-[#FFF8EB] shadow-sm"
              style={{ borderColor: playerColor }}
            >
              <ChibiAvatarSVG
                icon={playerIcon}
                color={playerColor}
                className="w-11 h-11"
              />
            </div>
            <div className="flex-1 min-w-0">
              <label
                htmlFor="lobby-name"
                className="block text-[11px] font-extrabold text-[#6F5643] mb-0.5"
              >
                Tên bạn
              </label>
              <input
                id="lobby-name"
                type="text"
                maxLength={14}
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="w-full h-9 px-2.5 rounded-xl bg-[#FFF8EB] border-2 border-[#D4B078] text-[#2B1D16] font-extrabold text-sm focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="md:col-span-3 flex items-center justify-center gap-1.5 flex-nowrap">
            {PLAYER_COLOR_OPTIONS.map((c) => (
              <button
                key={c.hex}
                type="button"
                aria-label={`Chọn màu ${c.label}`}
                onClick={() => setPlayerColor(c.hex)}
                className={`w-6 h-6 rounded-full border-2 border-white shadow cursor-pointer transition shrink-0 ${
                  playerColor === c.hex
                    ? 'ring-2 ring-[#2B1D16] scale-110'
                    : 'opacity-75 hover:opacity-100'
                }`}
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>

          <div className="md:col-span-4 grid grid-cols-8 gap-1">
            {TOKEN_ICON_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                aria-label={opt.label}
                onClick={() => setPlayerIcon(opt.id)}
                className={`h-8 rounded-lg flex items-center justify-center border-2 cursor-pointer transition ${
                  playerIcon === opt.id
                    ? 'bg-amber-400 border-amber-600 text-[#3B1D06]'
                    : 'bg-[#FFF8EB] border-[#E2CCA8] text-[#6F5643]'
                }`}
              >
                <TokenIcon icon={opt.id} className="w-3.5 h-3.5" />
              </button>
            ))}
          </div>
        </div>

        {errorMessage && (
          <div className="rounded-2xl bg-rose-100 border-2 border-rose-300 px-3.5 py-2 text-xs font-extrabold text-rose-800">
            {errorMessage}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Card 1: Tạo Phòng */}
          <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#E2CCA8] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-3">
              <h2 className="font-display text-base font-black text-[#2B1D16] flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-700" aria-hidden="true" />
                Tạo Phòng
              </h2>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setMapId('vn')}
                  className={`py-2.5 px-3 rounded-xl border-2 font-display font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                    mapId === 'vn'
                      ? 'bg-amber-400 border-amber-600 text-[#3B1D06]'
                      : 'bg-[#FFF8EB] border-[#E2CCA8] text-[#5C4332]'
                  }`}
                >
                  <Landmark className="w-4 h-4" aria-hidden="true" />
                  Việt Nam
                </button>
                <button
                  type="button"
                  onClick={() => setMapId('world')}
                  className={`py-2.5 px-3 rounded-xl border-2 font-display font-black text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                    mapId === 'world'
                      ? 'bg-sky-500 border-sky-700 text-white'
                      : 'bg-[#FFF8EB] border-[#E2CCA8] text-[#5C4332]'
                  }`}
                >
                  <Globe2 className="w-4 h-4" aria-hidden="true" />
                  Thế Giới
                </button>
              </div>

              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    ['safe', 'Bot Dễ'],
                    ['balanced', 'Bot Vừa'],
                    ['aggressive', 'Bot Khó'],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setBotPersonality(id)}
                    className={`py-2 rounded-xl border-2 font-display font-black text-[11px] cursor-pointer ${
                      botPersonality === id
                        ? 'bg-amber-200 border-amber-500 text-[#3B1D06]'
                        : 'bg-[#FFF8EB] border-[#E2CCA8] text-[#6F5643]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              disabled={isBusy}
              onClick={handleCreate}
              className="game-btn-gold w-full min-h-[46px] py-2.5 rounded-2xl font-display font-black text-sm disabled:opacity-45 cursor-pointer"
            >
              Tạo Phòng Ngay
            </button>
          </div>

          {/* Card 2: Vào Phòng bằng Mã 6 ký tự */}
          <form
            onSubmit={handleJoinByCode}
            className="rounded-2xl bg-[#FFFDF7] border-2 border-[#E2CCA8] p-4 flex flex-col justify-between gap-3"
          >
            <div className="space-y-3">
              <h2 className="font-display text-base font-black text-[#2B1D16] flex items-center gap-2">
                <DoorOpen className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                Vào Phòng
              </h2>

              <div>
                <label
                  htmlFor="join-room-code"
                  className="block text-[11px] font-extrabold text-[#6F5643] mb-1"
                >
                  Mã phòng (6 ký tự)
                </label>
                <input
                  id="join-room-code"
                  type="text"
                  maxLength={6}
                  placeholder="VD: AB12CD"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                  className="w-full h-12 px-3 rounded-xl bg-[#FFF8EB] border-2 border-[#D4B078] font-display font-black text-lg text-center tracking-[0.25em] uppercase text-[#2B1D16] focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isBusy || roomCodeInput.trim().length < 4}
              className="game-btn-emerald w-full min-h-[46px] py-2.5 rounded-2xl font-display font-black text-sm disabled:opacity-40 cursor-pointer"
            >
              {isBusy ? 'Đang vào...' : 'Vào Phòng'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
