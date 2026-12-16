import React, { useState } from 'react';
import {
  ArrowLeft,
  Bot,
  Check,
  Copy,
  Crown,
  Globe2,
  Landmark,
  Play,
  Plus,
  Trash2,
  WifiOff,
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
  onUpdateConfig: (patch: { mapId?: MapId; botPersonality?: BotPersonality }) => void;
  onStartMatch: () => void;
}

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
  const allReady = room.seats.every((s) => s.isHost || s.isBot || s.ready);
  const canStart = isHost && room.seats.length >= 2 && allReady;

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(room.roomCode).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="relative z-10 w-full max-w-2xl px-4 animate-modal-pop">
      <div className="flex items-center justify-between mb-4">
        <button
          type="button"
          onClick={onLeave}
          className="game-wood-pill inline-flex items-center gap-2 min-h-[42px] px-4 rounded-2xl text-[#FFF8EB] hover:text-rose-200 transition cursor-pointer text-sm font-extrabold"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Rời phòng
        </button>

        <button
          type="button"
          onClick={handleCopyCode}
          className="game-wood-pill inline-flex items-center gap-2 min-h-[42px] px-4 rounded-2xl text-amber-300 font-display font-black text-sm tracking-widest cursor-pointer"
          title="Sao chép mã phòng"
        >
          <span>MÃ: {room.roomCode}</span>
          {copied ? (
            <Check className="w-4 h-4 text-emerald-300" aria-hidden="true" />
          ) : (
            <Copy className="w-4 h-4 text-[#F5E6CC]" aria-hidden="true" />
          )}
        </button>
      </div>

      <div className="game-clay-card rounded-3xl p-5 space-y-4">
        {/* Room Config Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b-2 border-[#E2CCA8]">
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={!isHost}
              onClick={() => onUpdateConfig({ mapId: 'vn' })}
              className={`px-3 py-1.5 rounded-xl border-2 font-display font-black text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-default ${
                room.mapId === 'vn'
                  ? 'bg-amber-400 border-amber-600 text-[#3B1D06]'
                  : 'bg-[#FFFDF7] border-[#E2CCA8] text-[#6F5643]'
              }`}
            >
              <Landmark className="w-3.5 h-3.5" aria-hidden="true" />
              Việt Nam
            </button>
            <button
              type="button"
              disabled={!isHost}
              onClick={() => onUpdateConfig({ mapId: 'world' })}
              className={`px-3 py-1.5 rounded-xl border-2 font-display font-black text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:cursor-default ${
                room.mapId === 'world'
                  ? 'bg-sky-500 border-sky-700 text-white'
                  : 'bg-[#FFFDF7] border-[#E2CCA8] text-[#6F5643]'
              }`}
            >
              <Globe2 className="w-3.5 h-3.5" aria-hidden="true" />
              Thế Giới
            </button>
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                ['safe', 'Dễ'],
                ['balanced', 'Vừa'],
                ['aggressive', 'Khó'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                disabled={!isHost}
                onClick={() => onUpdateConfig({ botPersonality: id })}
                className={`px-2.5 py-1 rounded-lg border-2 font-display font-black text-[11px] cursor-pointer disabled:cursor-default ${
                  room.botPersonality === id
                    ? 'bg-amber-200 border-amber-500 text-[#3B1D06]'
                    : 'bg-[#FFFDF7] border-[#E2CCA8] text-[#6F5643]'
                }`}
              >
                Bot {label}
              </button>
            ))}
          </div>
        </div>

        {errorMessage && (
          <div className="rounded-xl bg-rose-100 border-2 border-rose-300 px-3 py-2 text-xs font-extrabold text-rose-800">
            {errorMessage}
          </div>
        )}

        {/* 4 Player Seats Grid (Mixed Human + Bot) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {[0, 1, 2, 3].map((slotIdx) => {
            const seat = room.seats[slotIdx];
            if (!seat) {
              return (
                <div
                  key={slotIdx}
                  className="rounded-2xl border-2 border-dashed border-[#D4B078] bg-[#FFFDF7]/60 p-3 flex items-center justify-between min-h-[76px]"
                >
                  <span className="text-xs font-extrabold text-[#8C7055]">
                    Ghế #{slotIdx + 1} · Trống
                  </span>
                  {isHost && (
                    <button
                      type="button"
                      onClick={onAddBot}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 border-2 border-amber-400 text-[#3B1D06] font-display font-black text-xs cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      Thêm Bot
                    </button>
                  )}
                </div>
              );
            }

            const isMe = seat.playerId === myPlayerId;
            return (
              <div
                key={seat.playerId}
                className={`rounded-2xl border-2 p-3 flex items-center justify-between gap-2.5 min-h-[76px] ${
                  isMe
                    ? 'bg-amber-50 border-amber-500 shadow-sm'
                    : 'bg-[#FFFDF7] border-[#E2CCA8]'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className="w-11 h-11 rounded-xl overflow-hidden border-2 shrink-0 bg-[#FFF8EB]"
                    style={{ borderColor: seat.color }}
                  >
                    <ChibiAvatarSVG
                      icon={seat.icon}
                      color={seat.color}
                      className="w-10 h-10"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-black text-sm text-[#2B1D16] flex items-center gap-1 truncate">
                      <span className="truncate">{seat.name}</span>
                      {seat.isHost && (
                        <Crown className="w-3.5 h-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                      )}
                      {seat.isBot && (
                        <Bot className="w-3.5 h-3.5 text-sky-600 shrink-0" aria-hidden="true" />
                      )}
                      {!seat.connected && !seat.isBot && (
                        <WifiOff className="w-3.5 h-3.5 text-rose-500 shrink-0" aria-hidden="true" />
                      )}
                    </div>
                    <div className="text-[11px] font-bold">
                      {seat.isHost ? (
                        <span className="text-amber-700">Chủ phòng</span>
                      ) : seat.isBot ? (
                        <span className="text-sky-700">AI Bot · Sẵn sàng</span>
                      ) : seat.ready ? (
                        <span className="text-emerald-700">Đã sẵn sàng</span>
                      ) : (
                        <span className="text-[#8C7055]">Chưa sẵn sàng</span>
                      )}
                    </div>
                  </div>
                </div>

                {isHost && seat.isBot && (
                  <button
                    type="button"
                    onClick={() => onRemoveBot(seat.playerId)}
                    aria-label={`Xóa ${seat.name}`}
                    className="w-8 h-8 rounded-xl bg-rose-100 hover:bg-rose-200 text-rose-700 flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Bottom Primary Action */}
        <div className="pt-1">
          {isHost ? (
            <button
              type="button"
              disabled={!canStart}
              onClick={onStartMatch}
              className="game-btn-emerald w-full min-h-[52px] py-3 rounded-2xl font-display font-black text-base tracking-wide flex items-center justify-center gap-2 disabled:opacity-45 cursor-pointer"
            >
              <Play className="w-5 h-5 fill-white" aria-hidden="true" />
              BẮT ĐẦU TRẬN ĐẤU ({room.seats.length} NGƯỜI)
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleReady}
              className={`w-full min-h-[52px] py-3 rounded-2xl font-display font-black text-base tracking-wide cursor-pointer ${
                me?.ready ? 'game-btn-gold' : 'game-btn-emerald'
              }`}
            >
              {me?.ready ? 'HỦY SẴN SÀNG' : 'SẴN SÀNG'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
