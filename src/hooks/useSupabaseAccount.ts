import { useCallback, useEffect, useState } from 'react';
import { User } from '@supabase/supabase-js';
import {
  getMyMatches,
  getProfile,
  MatchRecord,
  PlayerProfile,
  RecordMatchInput,
  recordMatchResult,
  updateProfile,
} from '../lib/profileService';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { TokenIconId } from '../types/game';

function translateAuthError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('invalid login credentials')) return 'Sai email hoặc mật khẩu.';
  if (m.includes('already registered')) return 'Email này đã được đăng ký.';
  if (m.includes('email not confirmed')) return 'Vui lòng xác nhận email trước khi đăng nhập.';
  if (m.includes('password should be at least')) return 'Mật khẩu cần tối thiểu 6 ký tự.';
  if (m.includes('invalid email')) return 'Định dạng email không hợp lệ.';
  if (m.includes('rate limit')) return 'Thao tác quá nhanh, thử lại sau ít phút.';
  return message;
}

export interface SupabaseAccountState {
  configured: boolean;
  loading: boolean;
  user: User | null;
  profile: PlayerProfile | null;
  matches: MatchRecord[];
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  signUp: (
    email: string,
    password: string,
    displayName: string,
  ) => Promise<{ error: string | null; needsConfirmation?: boolean }>;
  signOut: () => Promise<void>;
  saveProfile: (patch: {
    display_name: string;
    avatar_icon: TokenIconId;
    avatar_color: string;
  }) => Promise<{ error: string | null }>;
  recordMatch: (input: RecordMatchInput) => Promise<void>;
  refreshMatches: () => Promise<void>;
}

export function useSupabaseAccount(): SupabaseAccountState {
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PlayerProfile | null>(null);
  const [matches, setMatches] = useState<MatchRecord[]>([]);

  const hydrateUser = useCallback(async (nextUser: User | null) => {
    setUser(nextUser);
    if (!nextUser) {
      setProfile(null);
      setMatches([]);
      setLoading(false);
      return;
    }
    try {
      const [prof, list] = await Promise.all([
        getProfile(nextUser),
        getMyMatches(nextUser.id, 10),
      ]);
      setProfile(prof);
      setMatches(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    let mounted = true;
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) void hydrateUser(data.session?.user ?? null);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (mounted) void hydrateUser(session?.user ?? null);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, [hydrateUser]);

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) return { error: 'Chưa cấu hình Supabase trong .env.local' };
    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    return { error: error ? translateAuthError(error.message) : null };
  }, []);

  const signUp = useCallback(
    async (email: string, password: string, displayName: string) => {
      if (!supabase) return { error: 'Chưa cấu hình Supabase trong .env.local' };
      const cleanName = displayName.trim().slice(0, 14) || 'Tỷ Phú';
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: { display_name: cleanName } },
      });
      if (error) return { error: translateAuthError(error.message) };
      return { error: null, needsConfirmation: !data.session };
    },
    [],
  );

  const signOut = useCallback(async () => {
    if (!supabase) return;
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    setMatches([]);
  }, []);

  const saveProfile = useCallback(
    async (patch: {
      display_name: string;
      avatar_icon: TokenIconId;
      avatar_color: string;
    }) => {
      if (!user) return { error: 'Chưa đăng nhập' };
      const res = await updateProfile(user.id, patch);
      if (!res.error) {
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                display_name: patch.display_name.trim().slice(0, 14) || 'Tỷ Phú',
                avatar_icon: patch.avatar_icon,
                avatar_color: patch.avatar_color,
              }
            : prev,
        );
      }
      return res;
    },
    [user],
  );

  const refreshMatches = useCallback(async () => {
    if (!user) return;
    const list = await getMyMatches(user.id, 10);
    setMatches(list);
  }, [user]);

  const recordMatch = useCallback(
    async (input: RecordMatchInput) => {
      if (!user) return;
      const res = await recordMatchResult(user.id, profile, input);
      if (res.profile) setProfile(res.profile);
      const list = await getMyMatches(user.id, 10);
      setMatches(list);
    },
    [user, profile],
  );

  return {
    configured: isSupabaseConfigured,
    loading,
    user,
    profile,
    matches,
    signIn,
    signUp,
    signOut,
    saveProfile,
    recordMatch,
    refreshMatches,
  };
}
