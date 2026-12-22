import React, { useEffect, useState } from 'react';
import {
  Check,
  Clock,
  Crown,
  History,
  LogIn,
  LogOut,
  Trophy,
  User,
  X,
} from 'lucide-react';
import { formatMoney } from '../engine/rules';
import { SupabaseAccountState } from '../hooks/useSupabaseAccount';
import { TokenIconId, VictoryReason } from '../types/game';
import { ChibiAvatarSVG } from './ChibiAvatarSVG';
import { GuestProfileData } from './LandingView';
import { PLAYER_COLOR_OPTIONS, TOKEN_ICON_OPTIONS } from './TokenIcon';

interface ProfileModalProps {
  account: SupabaseAccountState;
  guestProfile?: GuestProfileData | null;
  onSaveGuest?: (next: GuestProfileData) => void;
  onSwitchToAuth?: () => void;
  onClose: () => void;
  onSignedOut?: () => void;
}

const WIN_REASON_LABELS: Record<VictoryReason, string> = {
  triple_monopoly: '3 Cụm màu',
  full_line: 'Trọn 1 cạnh',
  all_beaches: '4 Bãi biển',
  bankruptcy: 'Phá sản',
};

function formatPlayedAt(iso: string): string {
  try {
    return new Date(iso).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  account,
  guestProfile,
  onSaveGuest,
  onSwitchToAuth,
  onClose,
  onSignedOut,
}) => {
  const isGuestMode = !account.user && Boolean(guestProfile);
  const [editName, setEditName] = useState(
    isGuestMode
      ? (guestProfile?.name ?? 'Khách')
      : (account.profile?.display_name ?? 'Tỷ Phú'),
  );
  const [editColor, setEditColor] = useState(
    isGuestMode
      ? (guestProfile?.color ?? PLAYER_COLOR_OPTIONS[0].hex)
      : (account.profile?.avatar_color ?? PLAYER_COLOR_OPTIONS[0].hex),
  );
  const [editIcon, setEditIcon] = useState<TokenIconId>(
    isGuestMode
      ? (guestProfile?.icon ?? 'crown')
      : (account.profile?.avatar_icon ?? 'crown'),
  );
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null,
  );

  useEffect(() => {
    if (!isGuestMode) {
      void account.refreshMatches();
    }
  }, [account.refreshMatches, isGuestMode]);

  useEffect(() => {
    if (isGuestMode && guestProfile) {
      setEditName(guestProfile.name);
      setEditColor(guestProfile.color);
      setEditIcon(guestProfile.icon);
    } else if (account.profile) {
      setEditName(account.profile.display_name);
      setEditColor(account.profile.avatar_color);
      setEditIcon(account.profile.avatar_icon);
    }
  }, [account.profile, guestProfile, isGuestMode]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isGuestMode) {
      onSaveGuest?.({
        name: editName.trim().slice(0, 14) || 'Khách',
        color: editColor,
        icon: editIcon,
      });
      onClose();
      return;
    }
    setSaving(true);
    setNotice(null);
    const res = await account.saveProfile({
      display_name: editName,
      avatar_color: editColor,
      avatar_icon: editIcon,
    });
    setSaving(false);
    setNotice(
      res.error
        ? { kind: 'err', text: res.error }
        : { kind: 'ok', text: 'Đã lưu hồ sơ!' },
    );
  };

  const handleSignOut = async () => {
    setSaving(true);
    await account.signOut();
    setSaving(false);
    onClose();
    onSignedOut?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2B1D16]/60 backdrop-blur-[3px] flex items-center justify-center p-3 sm:p-4 pointer-events-auto"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md max-h-[88dvh] game-clay-card rounded-3xl flex flex-col overflow-hidden animate-modal-pop"
      >
        <div className="game-modal-header px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2">
          <h3 className="font-display text-sm sm:text-base font-black flex items-center gap-2">
            {isGuestMode ? (
              <User className="w-4 h-4 text-amber-300" aria-hidden="true" />
            ) : (
              <Crown className="w-4 h-4 text-amber-300" aria-hidden="true" />
            )}
            {isGuestMode ? 'Khách' : 'Hồ Sơ Tỷ Phú'}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng hồ sơ"
            className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto thin-scroll space-y-4">
          {/* 3 Compact Stats (hidden in Guest mode) */}
          {!isGuestMode && (
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#E2CCA8] p-2.5 text-center">
                <div className="text-[10px] font-bold text-[#6F5643]">Số trận</div>
                <div className="font-num text-base font-black text-[#2B1D16]">
                  {account.profile?.games_played ?? 0}
                </div>
              </div>
              <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#E2CCA8] p-2.5 text-center">
                <div className="text-[10px] font-bold text-[#6F5643]">Trận thắng</div>
                <div className="font-num text-base font-black text-emerald-700">
                  {account.profile?.wins ?? 0}
                </div>
              </div>
              <div className="rounded-2xl bg-[#FFFDF7] border-2 border-[#E2CCA8] p-2.5 text-center">
                <div className="text-[10px] font-bold text-[#6F5643]">
                  Tài sản cao nhất
                </div>
                <div className="font-num text-base font-black text-amber-700">
                  {formatMoney(account.profile?.best_net_worth ?? 0)}
                </div>
              </div>
            </div>
          )}

          {/* Profile Customization Form (Name + Color + Chibi Skin) */}
          <form onSubmit={handleSave} className="space-y-3">
            <div className="flex items-center gap-3">
              <div
                className="w-14 h-14 shrink-0 rounded-2xl overflow-hidden border-[3px] bg-[#FFFDF7] flex items-center justify-center shadow"
                style={{ borderColor: editColor }}
              >
                <ChibiAvatarSVG
                  icon={editIcon}
                  color={editColor}
                  className="w-12 h-12"
                />
              </div>
              <div className="flex-1 min-w-0">
                {!isGuestMode && (
                  <div className="text-[11px] font-semibold text-[#6F5643] truncate mb-1">
                    {account.user?.email}
                  </div>
                )}
                <input
                  type="text"
                  maxLength={14}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Tên hiển thị"
                  aria-label="Tên hiển thị"
                  className="w-full h-10 px-3 rounded-xl bg-[#FFFDF7] border-2 border-[#D4B078] text-[#2B1D16] font-display font-black text-sm"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              {PLAYER_COLOR_OPTIONS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  aria-label={`Màu ${c.label}`}
                  onClick={() => setEditColor(c.hex)}
                  className={`w-8 h-8 rounded-full border-2 border-white shadow cursor-pointer transition ${
                    editColor === c.hex
                      ? 'ring-2 ring-[#2B1D16] scale-110'
                      : 'opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>

            <div className="grid grid-cols-4 gap-2">
              {TOKEN_ICON_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  aria-label={opt.label}
                  onClick={() => setEditIcon(opt.id)}
                  className={`h-11 rounded-xl border-2 flex items-center justify-center cursor-pointer transition overflow-hidden ${
                    editIcon === opt.id
                      ? 'bg-amber-200 border-amber-600 shadow-sm scale-[1.03]'
                      : 'bg-[#FFFDF7] border-[#E2CCA8] hover:border-amber-400'
                  }`}
                >
                  <ChibiAvatarSVG
                    icon={opt.id}
                    color={editColor}
                    className="w-9 h-9"
                  />
                </button>
              ))}
            </div>

            {notice && (
              <div
                className={`rounded-xl px-3 py-2 text-xs font-bold border ${
                  notice.kind === 'ok'
                    ? 'bg-emerald-100 border-emerald-400 text-emerald-900'
                    : 'bg-rose-100 border-rose-400 text-rose-900'
                }`}
              >
                {notice.text}
              </div>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="submit"
                disabled={saving}
                className="game-btn-emerald min-h-[44px] py-2 rounded-2xl font-display font-black text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Check className="w-4 h-4" aria-hidden="true" />
                {isGuestMode ? 'Lưu' : 'Lưu hồ sơ'}
              </button>
              {isGuestMode ? (
                <button
                  type="button"
                  onClick={onSwitchToAuth}
                  className="game-btn-gold min-h-[44px] py-2 rounded-2xl font-display font-black text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogIn className="w-4 h-4" aria-hidden="true" />
                  Đăng nhập
                </button>
              ) : (
                <button
                  type="button"
                  disabled={saving}
                  onClick={handleSignOut}
                  className="game-btn-cream min-h-[44px] py-2 rounded-2xl font-display font-black text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" aria-hidden="true" />
                  Đăng xuất
                </button>
              )}
            </div>
          </form>

          {/* Latest 10 Matches (hidden in Guest mode) */}
          {!isGuestMode && (
            <div className="pt-2 border-t border-[#E2CCA8] space-y-2">
              <div className="flex items-center justify-between text-xs font-black text-[#4A3425]">
                <span className="inline-flex items-center gap-1.5">
                  <History className="w-3.5 h-3.5 text-amber-700" aria-hidden="true" />
                  Ván gần đây
                </span>
                <span className="font-num text-[11px] font-bold text-[#785D47]">
                  {account.matches.length}/10
                </span>
              </div>

              <div className="space-y-1.5 max-h-[210px] overflow-y-auto thin-scroll pr-0.5">
                {account.matches.length === 0 ? (
                  <div className="text-center py-5 text-xs font-bold text-[#8C7055]">
                    Chưa có lịch sử ván đấu
                  </div>
                ) : (
                  account.matches.map((m) => (
                    <div
                      key={m.id}
                      className="rounded-2xl bg-[#FFFDF7] border-2 border-[#E2CCA8] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 border ${
                            m.won
                              ? 'bg-amber-100 border-amber-400 text-amber-700'
                              : 'bg-slate-100 border-slate-300 text-slate-500'
                          }`}
                        >
                          <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 font-black text-[#2B1D16]">
                            <span
                              className={
                                m.won ? 'text-emerald-700' : 'text-rose-600'
                              }
                            >
                              {m.won ? 'Thắng' : 'Thua'}
                            </span>
                            <span className="px-1.5 rounded bg-[#EFE2CC] text-[10px] font-black text-[#4A3425]">
                              {m.map_id === 'vn' ? 'VN' : 'TG'}
                            </span>
                            <span className="text-[10px] font-bold text-[#6F5643]">
                              {m.mode === 'online' ? 'Online' : 'Bot'}
                            </span>
                          </div>
                          <div className="font-num text-[10px] font-semibold text-[#6F5643] flex items-center gap-1.5 truncate">
                            <span>
                              L{m.turns}
                              {m.win_reason
                                ? ` · ${WIN_REASON_LABELS[m.win_reason]}`
                                : ''}
                            </span>
                            <span className="inline-flex items-center gap-0.5 opacity-80">
                              <Clock className="w-2.5 h-2.5" aria-hidden="true" />
                              {formatPlayedAt(m.played_at)}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="font-num font-black text-emerald-700 shrink-0">
                        {formatMoney(m.final_net_worth)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
