import React, { useState } from 'react';
import {
  ArrowLeft,
  DoorOpen,
  Globe2,
  Landmark,
  Plus,
  RefreshCw,
  Users,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { ConnectionStatus } from '../network/multiplayerClient';
import { BotPersonality, MapId, TokenIconId } from '../types/game';
import { RoomSummary } from '../types/multiplayer';
import { ChibiAvatarSVG } from './ChibiAvatarSVG';
import {
  PLAYER_COLOR_OPTIONS,
  TOKEN_ICON_OPTIONS,
  TokenIcon,
} from './TokenIcon';

interface LobbyViewProps {
  connectionStatus: ConnectionStatus;
  rooms: RoomSummary[];
  errorMessage: string | null;
  onBack: () => void;
  onRefreshRooms: () => void;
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
  rooms,
  errorMessage,
  onBack,
  onRefreshRooms,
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

  const isConnected = connectionStatus === 'connected';

  const handleCreate = () => {
    if (!isConnected) return;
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
    if (!isConnected || cleaned.length < 4) return;
    onJoinRoom({
      roomCode: cleaned,
      playerName: playerName.trim() || 'Người chơi',
      color: playerColor,
      icon: playerIcon,
    });
  };

  return (
    <div className="relative z-10 w-full max-w-4xl px-4 py-4 max-h-[95vh] flex flex-col">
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

        <div className="game-wood-pill rounded-full px-3.5 py-1.5 flex items-center gap-2 text-xs font-extrabold">
          {isConnected ? (
            <>
              <Wifi className="w-4 h-4 text-emerald-300" aria-hidden="true" />
              <span className="text-emerald-200">Máy chủ Online</span>
            </>
          ) : (
            <>
              <WifiOff className="w-4 h-4 text-amber-300 animate-pulse" aria-hidden="true" />
              <span className="text-amber-200">
                {connectionStatus === 'connecting' || connectionStatus === 'reconnecting'
                  ? 'Đang kết nối...'
                  : 'Chưa kết nối server'}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Main Claymorphic Lobby Card */}
      <div className="game-clay-card rounded-3xl p-5 overflow-y-auto thin-scroll space-y-4 animate-modal-pop">
        {/* Player Profile Strip */}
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
                Tên hiển thị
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

          <div className="md:col-span-3 flex items-center gap-1.5 flex-wrap">
            {PLAYER_COLOR_OPTIONS.map((c) => (
              <button
                key={c.hex}
                type="button"
                aria-label={`Chọn màu ${c.label}`}
                onClick={() => setPlayerColor(c.hex)}
                className={`w-7 h-7 rounded-full border-2 border-white shadow cursor-pointer transition ${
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

        {!isConnected && (
          <div className="rounded-2xl bg-amber-100 border-2 border-amber-300 px-3.5 py-2.5 text-xs font-bold text-amber-900">
            Khởi chạy máy chủ bằng lệnh <code className="px-1.5 py-0.5 rounded bg-amber-200 font-black">npm run server</code> để tạo &amp; vào phòng trực tuyến.
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Left: Create New Room */}
          <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#E2CCA8] p-4 flex flex-col justify-between gap-3">
            <div className="space-y-3">
              <h2 className="font-display text-base font-black text-[#2B1D16] flex items-center gap-2">
                <Plus className="w-4 h-4 text-amber-700" aria-hidden="true" />
                Tạo Phòng Mới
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
              disabled={!isConnected}
              onClick={handleCreate}
              className="game-btn-gold w-full min-h-[46px] py-2.5 rounded-2xl font-display font-black text-sm disabled:opacity-45 cursor-pointer"
            >
              Tạo Phòng Ngay
            </button>
          </div>

          {/* Right: Join Room by Code + Open Rooms List */}
          <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#E2CCA8] p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-black text-[#2B1D16] flex items-center gap-2">
                <Users className="w-4 h-4 text-emerald-700" aria-hidden="true" />
                Phòng Đang Chờ ({rooms.length})
              </h2>
              <button
                type="button"
                onClick={onRefreshRooms}
                aria-label="Làm mới danh sách phòng"
                className="w-8 h-8 rounded-xl bg-[#F3E6D0] hover:bg-[#E8D4B2] text-[#4A3425] flex items-center justify-center cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleJoinByCode} className="flex gap-2">
              <input
                type="text"
                maxLength={6}
                placeholder="Nhập mã phòng..."
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                className="flex-1 h-10 px-3 rounded-xl bg-[#FFF8EB] border-2 border-[#D4B078] font-display font-black text-sm tracking-widest uppercase text-[#2B1D16] focus:outline-none focus:border-emerald-500"
              />
              <button
                type="submit"
                disabled={!isConnected || roomCodeInput.trim().length < 4}
                className="game-btn-emerald px-4 rounded-xl font-display font-black text-xs disabled:opacity-40 cursor-pointer inline-flex items-center gap-1"
              >
                <DoorOpen className="w-4 h-4" aria-hidden="true" />
                Vào
              </button>
            </form>

            <div className="space-y-1.5 max-h-36 overflow-y-auto thin-scroll pr-1">
              {rooms.length === 0 ? (
                <div className="text-center py-5 text-xs font-bold text-[#8C7055]">
                  Chưa có phòng nào — hãy tạo phòng mới!
                </div>
              ) : (
                rooms.map((r) => (
                  <div
                    key={r.roomCode}
                    className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F8EFE0] border border-[#E2CCA8]"
                  >
                    <div>
                      <div className="font-display font-black text-xs text-[#2B1D16] flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-amber-300 text-[#3B1D06] text-[10px]">
                          {r.roomCode}
                        </span>
                        <span>{r.hostName}</span>
                      </div>
                      <div className="text-[11px] font-bold text-[#6F5643]">
                        {r.mapId === 'vn' ? 'Việt Nam' : 'Thế Giới'} · {r.seatCount}/{r.maxSeats} ghế
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={!isConnected || r.seatCount >= r.maxSeats}
                      onClick={() =>
                        onJoinRoom({
                          roomCode: r.roomCode,
                          playerName: playerName.trim() || 'Người chơi',
                          color: playerColor,
                          icon: playerIcon,
                        })
                      }
                      className="game-btn-emerald px-3 py-1.5 rounded-xl font-display font-black text-xs disabled:opacity-40 cursor-pointer"
                    >
                      Vào
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
