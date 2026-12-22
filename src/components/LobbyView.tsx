import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  DoorOpen,
  Globe2,
  KeyRound,
  Landmark,
  Pencil,
  RefreshCw,
  Users,
} from 'lucide-react';
import {
  PeerConnectionStatus,
  subscribeOpenRooms,
} from '../network/peerMultiplayer';
import { BotPersonality, MapId, TokenIconId } from '../types/game';
import { RoomSummary } from '../types/multiplayer';
import { ChibiAvatarSVG } from './ChibiAvatarSVG';
import { PLAYER_COLOR_OPTIONS } from './TokenIcon';

const AVATAR_CYCLE: TokenIconId[] = [
  'crown',
  'rocket',
  'car',
  'ship',
  'gem',
  'compass',
  'flame',
  'star',
];

interface LobbyViewProps {
  connectionStatus: PeerConnectionStatus;
  errorMessage: string | null;
  initialProfile?: { name: string; color: string; icon: TokenIconId } | null;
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
  initialProfile,
  onBack,
  onCreateRoom,
  onJoinRoom,
}) => {
  const [playerName, setPlayerName] = useState(initialProfile?.name ?? 'Tỷ Phú');
  const [playerColor, setPlayerColor] = useState(
    initialProfile?.color ?? PLAYER_COLOR_OPTIONS[0].hex,
  );
  const [playerIcon, setPlayerIcon] = useState<TokenIconId>(
    initialProfile?.icon ?? 'crown',
  );
  const [mapId, setMapId] = useState<MapId>('vn');
  const [botPersonality, setBotPersonality] =
    useState<BotPersonality>('balanced');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [openRooms, setOpenRooms] = useState<RoomSummary[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const refreshFnRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    const sub = subscribeOpenRooms((rooms) => {
      setOpenRooms(rooms);
    });
    refreshFnRef.current = sub.refresh;
    return () => {
      refreshFnRef.current = null;
      sub.unsubscribe();
    };
  }, []);

  const handleRefreshRooms = () => {
    setRefreshing(true);
    refreshFnRef.current?.();
    window.setTimeout(() => setRefreshing(false), 450);
  };

  const handleQuickJoin = (roomCode: string) => {
    if (isBusy) return;
    onJoinRoom({
      roomCode,
      playerName: playerName.trim() || 'Người chơi',
      color: playerColor,
      icon: playerIcon,
    });
  };

  const isBusy =
    connectionStatus === 'connecting' || connectionStatus === 'reconnecting';

  const handleCycleAvatar = () => {
    const idx = AVATAR_CYCLE.indexOf(playerIcon);
    setPlayerIcon(AVATAR_CYCLE[(idx + 1) % AVATAR_CYCLE.length]);
  };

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
    <div className="relative z-10 w-full max-w-[700px] mx-3 sm:mx-4 animate-modal-pop select-none">
      {/* Cohesive Warm Golden-Wood Thick Game Card Frame (Matches SetupView) */}
      <div className="rounded-[30px] p-[6px] bg-gradient-to-b from-[#FCE69B] via-[#D8A24A] to-[#A46F23] shadow-[0_24px_52px_rgba(24,14,4,0.48),0_6px_0_#6B4214]">
        <div className="rounded-[24px] bg-gradient-to-b from-[#FFFDF7] via-[#FCF4E3] to-[#F5E8CE] border-2 border-[#E6D2AC] px-4 py-4 sm:px-6 sm:py-5 space-y-4">
          {/* Integrated Top Header Row: Back Button | Carved Title | Balanced Spacer */}
          <div className="flex items-center justify-between gap-2 pb-3 border-b-2 border-[#EAD9BA]">
            <button
              type="button"
              onClick={onBack}
              aria-label="Quay lại trang chủ"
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
              CHƠI ONLINE
            </h2>

            <div className="w-11 shrink-0" aria-hidden="true" />
          </div>

          {/* Spacious Profile Row: Clickable Chibi Portrait + Name Pill + 5 Distinct Color Orbs */}
          <div className="rounded-2xl bg-[#F3E7CF]/90 border-2 border-[#DFC79F] px-3.5 py-2.5 flex flex-col sm:flex-row items-center gap-3 sm:gap-4 shadow-inner">
            <div className="flex items-center gap-3 w-full sm:flex-1 min-w-0">
              <button
                type="button"
                onClick={handleCycleAvatar}
                title="Đổi nhân vật Chibi"
                aria-label="Đổi nhân vật Chibi"
                className="relative w-14 h-14 rounded-full overflow-hidden border-[3px] shrink-0 bg-[#FFFDF7] shadow-[0_4px_10px_rgba(69,26,3,0.28)] hover:scale-105 active:scale-95 transition cursor-pointer"
                style={{ borderColor: playerColor }}
              >
                <ChibiAvatarSVG
                  icon={playerIcon}
                  color={playerColor}
                  className="w-full h-full"
                />
              </button>

              <div className="flex-1 min-w-0 flex items-center gap-2 h-11 px-3.5 rounded-full bg-[#FFFDF7] border-2 border-[#D4B98C] focus-within:border-amber-500 transition shadow-inner">
                <label htmlFor="lobby-name" className="sr-only">
                  Tên người chơi
                </label>
                <input
                  id="lobby-name"
                  type="text"
                  maxLength={14}
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  placeholder="Tên của bạn"
                  className="w-full bg-transparent text-[#2B1D16] font-display font-black text-sm sm:text-base focus:outline-none"
                />
                <Pencil
                  className="w-3.5 h-3.5 text-[#8C6D4F] shrink-0"
                  aria-hidden="true"
                />
              </div>
            </div>

            {/* 5 Distinct Glossy Color Orbs with Clean Breathing Room */}
            <div className="flex items-center justify-center gap-3 shrink-0">
              {PLAYER_COLOR_OPTIONS.map((c) => {
                const selected = playerColor === c.hex;
                return (
                  <button
                    key={c.hex}
                    type="button"
                    aria-label={`Chọn màu ${c.label}`}
                    aria-pressed={selected}
                    onClick={() => setPlayerColor(c.hex)}
                    className={`w-9 h-9 rounded-full border-[2.5px] border-white shadow-[0_3px_8px_rgba(43,29,22,0.28)] cursor-pointer transition shrink-0 ${
                      selected
                        ? 'ring-[3px] ring-[#9A5B14] ring-offset-2 ring-offset-[#F3E7CF] scale-110'
                        : 'opacity-85 hover:opacity-100 hover:scale-105'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                );
              })}
            </div>
          </div>

          {errorMessage && (
            <div className="rounded-2xl bg-rose-100 border-2 border-rose-300 px-3.5 py-2 text-xs font-extrabold text-rose-800">
              {errorMessage}
            </div>
          )}

          {/* Two Warm Framed Panels: Tạo Phòng & Vào Phòng */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Panel 1: Tạo Phòng */}
            <div className="rounded-2xl border-[2.5px] border-[#CFA96D] bg-gradient-to-b from-[#FFFDF7] to-[#F6EAD2] overflow-hidden shadow-[0_4px_12px_rgba(68,42,16,0.12)] flex flex-col justify-between">
              <div className="px-4 py-2 bg-gradient-to-b from-[#F2E2C1] to-[#E8D2A7] border-b-2 border-[#D7B983] text-center">
                <h3 className="font-display text-base font-black text-[#4A2C12]">
                  Tạo Phòng
                </h3>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  {/* Map Selector Row */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#5C4332] w-[54px] shrink-0">
                      Bản đồ:
                    </span>
                    <div className="grid grid-cols-2 gap-1.5 flex-1">
                      <button
                        type="button"
                        onClick={() => setMapId('vn')}
                        className={`py-2 px-2 rounded-full border-2 font-display font-black text-xs inline-flex items-center justify-center gap-1 transition cursor-pointer ${
                          mapId === 'vn'
                            ? 'bg-gradient-to-b from-[#FEF08A] to-[#F5B024] border-[#B45309] text-[#3B1D06] shadow-sm'
                            : 'bg-[#FFFDF7] border-[#D9C198] text-[#5C4332] hover:border-amber-400'
                        }`}
                      >
                        <Landmark className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        Việt Nam
                      </button>
                      <button
                        type="button"
                        onClick={() => setMapId('world')}
                        className={`py-2 px-2 rounded-full border-2 font-display font-black text-xs inline-flex items-center justify-center gap-1 transition cursor-pointer ${
                          mapId === 'world'
                            ? 'bg-gradient-to-b from-[#7DD3FC] to-[#0284C7] border-[#0369A1] text-white shadow-sm'
                            : 'bg-[#FFFDF7] border-[#D9C198] text-[#5C4332] hover:border-sky-400'
                        }`}
                      >
                        <Globe2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        Thế Giới
                      </button>
                    </div>
                  </div>

                  {/* Bot Difficulty Row */}
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-extrabold text-[#5C4332] w-[54px] shrink-0">
                      Mức độ:
                    </span>
                    <div className="grid grid-cols-3 gap-1.5 flex-1">
                      {(
                        [
                          ['safe', 'Dễ', 'from-[#4ADE80] to-[#16A34A] border-[#15803D] text-white'],
                          ['balanced', 'Vừa', 'from-[#FCD34D] to-[#EA580C] border-[#B45309] text-white'],
                          ['aggressive', 'Khó', 'from-[#FB7185] to-[#DC2626] border-[#991B1B] text-white'],
                        ] as const
                      ).map(([id, label, activeClasses]) => (
                        <button
                          key={id}
                          type="button"
                          onClick={() => setBotPersonality(id)}
                          className={`py-1.5 rounded-full border-2 font-display font-black text-xs transition cursor-pointer ${
                            botPersonality === id
                              ? `bg-gradient-to-b ${activeClasses} shadow-sm`
                              : 'bg-[#FFFDF7] border-[#D9C198] text-[#5C4332] hover:border-amber-400'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Tactile Amber "TẠO PHÒNG" Button */}
                <button
                  type="button"
                  disabled={isBusy}
                  onClick={handleCreate}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl border-t-2 border-t-[#FFFDF0]/90 border-b-[5px] border-b-[#9A4E08] bg-gradient-to-b from-[#FFE066] via-[#F5AA16] to-[#D97706] text-white font-display font-black text-sm sm:text-base tracking-wide inline-flex items-center justify-center gap-2 shadow-[0_6px_14px_rgba(146,64,14,0.28)] hover:brightness-105 active:translate-y-0.5 active:border-b-[2px] disabled:opacity-45 transition cursor-pointer"
                >
                  <KeyRound className="w-4 h-4 drop-shadow" aria-hidden="true" />
                  <span className="drop-shadow-[0_1.5px_0_rgba(120,53,15,0.85)]">
                    TẠO PHÒNG
                  </span>
                </button>
              </div>
            </div>

            {/* Panel 2: Vào Phòng */}
            <form
              onSubmit={handleJoinByCode}
              className="rounded-2xl border-[2.5px] border-[#CFA96D] bg-gradient-to-b from-[#FFFDF7] to-[#F6EAD2] overflow-hidden shadow-[0_4px_12px_rgba(68,42,16,0.12)] flex flex-col justify-between"
            >
              <div className="px-4 py-2 bg-gradient-to-b from-[#F2E2C1] to-[#E8D2A7] border-b-2 border-[#D7B983] text-center">
                <h3 className="font-display text-base font-black text-[#4A2C12]">
                  Vào Phòng
                </h3>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                <div className="my-auto">
                  <label
                    htmlFor="join-room-code"
                    className="block text-center text-[11px] font-extrabold text-[#6F5338] mb-1.5"
                  >
                    Nhập mã phòng
                  </label>
                  <div className="p-1.5 rounded-2xl bg-[#FBE8B6] border-2 border-dashed border-[#C7933B]">
                    <input
                      id="join-room-code"
                      type="text"
                      maxLength={6}
                      placeholder="AB12CD"
                      value={roomCodeInput}
                      onChange={(e) =>
                        setRoomCodeInput(e.target.value.toUpperCase())
                      }
                      className="w-full h-11 px-3 rounded-xl bg-[#FFFDF7] border border-[#DFC59B] font-num font-black text-xl text-center tracking-[0.22em] uppercase text-[#3B220B] placeholder:text-[#C5AE8A] focus:outline-none focus:border-emerald-500"
                    />
                  </div>
                </div>

                {/* Tactile Emerald "VÀO PHÒNG" Button */}
                <button
                  type="submit"
                  disabled={isBusy || roomCodeInput.trim().length < 4}
                  className="w-full min-h-[48px] px-4 py-2.5 rounded-2xl border-t-2 border-t-[#D1FAE5]/90 border-b-[5px] border-b-[#14532D] bg-gradient-to-b from-[#4ADE80] via-[#22C55E] to-[#15803D] text-white font-display font-black text-sm sm:text-base tracking-wide inline-flex items-center justify-center gap-2 shadow-[0_6px_14px_rgba(20,83,45,0.28)] hover:brightness-105 active:translate-y-0.5 active:border-b-[2px] disabled:bg-[#DDD0B8] disabled:bg-none disabled:border-b-[#B8A27E] disabled:border-t-[#EFE5D3] disabled:text-[#6E563B] disabled:shadow-none disabled:cursor-not-allowed transition cursor-pointer"
                >
                  <DoorOpen className="w-4 h-4" aria-hidden="true" />
                  <span>{isBusy ? 'ĐANG VÀO...' : 'VÀO PHÒNG'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Open Waiting Rooms Section (Rooms not full yet) */}
          <div className="rounded-2xl border-[2.5px] border-[#CFA96D] bg-gradient-to-b from-[#FFFDF7] to-[#F6EAD2] overflow-hidden shadow-[0_4px_12px_rgba(68,42,16,0.12)]">
            <div className="px-4 py-2 bg-gradient-to-b from-[#F2E2C1] to-[#E8D2A7] border-b-2 border-[#D7B983] flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-[#784415]" aria-hidden="true" />
                <h3 className="font-display text-sm sm:text-base font-black text-[#4A2C12]">
                  Phòng chưa đủ người
                </h3>
                <span className="font-num px-2 py-0.5 rounded-full bg-[#784415] text-[#FEF08A] text-[11px] font-black leading-none">
                  {openRooms.length}
                </span>
              </div>

              <button
                type="button"
                onClick={handleRefreshRooms}
                aria-label="Làm mới danh sách phòng"
                title="Làm mới"
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#FFFDF7] hover:bg-amber-50 border border-[#C9A66B] text-[#5C3A16] font-display font-extrabold text-[11px] transition cursor-pointer"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>Làm mới</span>
              </button>
            </div>

            <div className="p-3">
              {openRooms.length === 0 ? (
                <div className="py-3 text-center text-xs font-bold text-[#7A5E42]">
                  Chưa có phòng nào đang chờ — hãy tạo phòng mới hoặc nhập mã phòng!
                </div>
              ) : (
                <div className="max-h-[164px] overflow-y-auto thin-scroll space-y-2 pr-0.5">
                  {openRooms.map((room) => (
                    <div
                      key={room.roomCode}
                      className="rounded-xl bg-[#FFFDF8] border-2 border-[#E2CCA8] px-3 py-2 flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 shadow-sm"
                    >
                      <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <span
                          className={`px-2 py-1 rounded-lg font-display font-black text-[10px] inline-flex items-center gap-1 shrink-0 ${
                            room.mapId === 'vn'
                              ? 'bg-amber-100 text-[#78350F] border border-amber-300'
                              : 'bg-sky-100 text-sky-900 border border-sky-300'
                          }`}
                        >
                          {room.mapId === 'vn' ? (
                            <Landmark className="w-3 h-3" aria-hidden="true" />
                          ) : (
                            <Globe2 className="w-3 h-3" aria-hidden="true" />
                          )}
                          {room.mapId === 'vn' ? 'VN' : 'TG'}
                        </span>

                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="font-display font-black text-xs sm:text-sm text-[#2B1D16] truncate">
                              {room.hostName}
                            </span>
                            <span className="font-num px-1.5 py-0.5 rounded bg-[#F5E4C3] border border-[#D4B078] text-[#5C330E] text-[10px] font-black tracking-wider shrink-0">
                              {room.roomCode}
                            </span>
                          </div>
                          <div className="font-num text-[11px] font-bold text-[#6F5643] flex items-center gap-1">
                            <Users className="w-3 h-3 text-emerald-700" aria-hidden="true" />
                            <span>
                              {room.seatCount}/{room.maxSeats} người · Còn{' '}
                              {room.maxSeats - room.seatCount} chỗ
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleQuickJoin(room.roomCode)}
                        className="min-h-[38px] px-3.5 py-1.5 rounded-xl border-t border-t-[#D1FAE5] border-b-[3px] border-b-[#14532D] bg-gradient-to-b from-[#4ADE80] via-[#22C55E] to-[#15803D] text-white font-display font-black text-xs inline-flex items-center gap-1 shadow-sm hover:brightness-105 active:translate-y-0.5 disabled:opacity-45 transition cursor-pointer shrink-0"
                      >
                        <DoorOpen className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Vào ngay</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
