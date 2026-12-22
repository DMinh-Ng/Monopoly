import React, { useState } from 'react';
import { LogIn, User, UserPlus, X } from 'lucide-react';
import { SupabaseAccountState } from '../hooks/useSupabaseAccount';

interface AuthModalProps {
  account: SupabaseAccountState;
  locked?: boolean;
  onClose: () => void;
  onContinueAsGuest?: () => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  account,
  locked = false,
  onClose,
  onContinueAsGuest,
}) => {
  const [tab, setTab] = useState<'login' | 'signup'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('Tỷ Phú');
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null,
  );

  // Lock closing only when Supabase is configured & user hasn't entered yet
  const isClosable = !locked || !account.configured;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || password.length < 6) {
      setNotice({ kind: 'err', text: 'Email hợp lệ và mật khẩu >= 6 ký tự.' });
      return;
    }
    setSubmitting(true);
    setNotice(null);

    if (tab === 'login') {
      const res = await account.signIn(email, password);
      setSubmitting(false);
      if (res.error) {
        setNotice({ kind: 'err', text: res.error });
      } else {
        onClose();
      }
      return;
    }

    const res = await account.signUp(email, password, displayName);
    setSubmitting(false);
    if (res.error) {
      setNotice({ kind: 'err', text: res.error });
    } else if (res.needsConfirmation) {
      setNotice({
        kind: 'ok',
        text: 'Đăng ký thành công! Kiểm tra email để xác nhận.',
      });
    } else {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#2B1D16]/45 backdrop-blur-[2px] flex items-center justify-center p-3 sm:p-4 pointer-events-auto"
      onClick={isClosable ? onClose : undefined}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm game-clay-card rounded-3xl flex flex-col overflow-hidden animate-modal-pop"
      >
        <div className="game-modal-header px-4 sm:px-5 py-3.5 flex items-center justify-between gap-2">
          <h3 className="font-display text-sm sm:text-base font-black flex items-center gap-2">
            <User className="w-4 h-4 text-amber-300" aria-hidden="true" />
            {tab === 'login' ? 'Đăng Nhập' : 'Đăng Ký'}
          </h3>
          {isClosable && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng"
              className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="p-4 sm:p-5 space-y-3.5">
          {!account.configured && (
            <div className="rounded-2xl bg-amber-100 border-2 border-amber-400 px-3 py-2 text-xs font-bold text-[#4A3425]">
              Chưa có khóa Supabase trong{' '}
              <code className="px-1 rounded bg-white/80 text-[11px]">.env.local</code>.
              Bạn vẫn có thể chơi chế độ Khách.
            </div>
          )}

          <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#EFE2CC] border border-[#D4B078]">
            <button
              type="button"
              onClick={() => {
                setTab('login');
                setNotice(null);
              }}
              className={`min-h-[40px] rounded-xl font-display font-black text-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                tab === 'login'
                  ? 'bg-amber-400 text-[#3B1D06] shadow-sm'
                  : 'text-[#5C4332] hover:text-[#2B1D16]'
              }`}
            >
              <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => {
                setTab('signup');
                setNotice(null);
              }}
              className={`min-h-[40px] rounded-xl font-display font-black text-xs inline-flex items-center justify-center gap-1.5 transition cursor-pointer ${
                tab === 'signup'
                  ? 'bg-amber-400 text-[#3B1D06] shadow-sm'
                  : 'text-[#5C4332] hover:text-[#2B1D16]'
              }`}
            >
              <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
              Đăng ký
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3">
            {tab === 'signup' && (
              <div>
                <label
                  htmlFor="auth-display-name"
                  className="block text-xs font-extrabold text-[#5C4332] mb-1"
                >
                  Tên hiển thị
                </label>
                <input
                  id="auth-display-name"
                  type="text"
                  maxLength={14}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full h-11 px-3.5 rounded-xl bg-[#FFFDF7] border-2 border-[#D4B078] text-[#2B1D16] font-bold text-sm"
                />
              </div>
            )}

            <div>
              <label
                htmlFor="auth-email"
                className="block text-xs font-extrabold text-[#5C4332] mb-1"
              >
                Email
              </label>
              <input
                id="auth-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ban@example.com"
                className="w-full h-11 px-3.5 rounded-xl bg-[#FFFDF7] border-2 border-[#D4B078] text-[#2B1D16] font-bold text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="auth-password"
                className="block text-xs font-extrabold text-[#5C4332] mb-1"
              >
                Mật khẩu
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Tối thiểu 6 ký tự"
                className="w-full h-11 px-3.5 rounded-xl bg-[#FFFDF7] border-2 border-[#D4B078] text-[#2B1D16] font-bold text-sm"
              />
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

            <button
              type="submit"
              disabled={!account.configured || submitting}
              className="game-btn-gold w-full min-h-[46px] py-2.5 rounded-2xl font-display font-black text-sm disabled:opacity-45 cursor-pointer"
            >
              {submitting
                ? 'Đang xử lý...'
                : tab === 'login'
                  ? 'Đăng nhập'
                  : 'Đăng ký'}
            </button>

            <div className="pt-1 text-center">
              <button
                type="button"
                onClick={onContinueAsGuest ?? onClose}
                className="inline-flex items-center justify-center px-3 py-1.5 rounded-xl text-xs font-extrabold text-[#6F5643] hover:text-[#2B1D16] hover:bg-[#EFE2CC]/75 transition cursor-pointer"
              >
                Chơi với tư cách Khách
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};
