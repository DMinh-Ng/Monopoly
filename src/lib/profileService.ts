import { User } from '@supabase/supabase-js';
import { MapId, TokenIconId, VictoryReason } from '../types/game';
import { supabase } from './supabase';

export interface PlayerProfile {
  id: string;
  display_name: string;
  avatar_icon: TokenIconId;
  avatar_color: string;
  games_played: number;
  wins: number;
  best_net_worth: number;
  updated_at?: string;
}

export interface MatchRecord {
  id: string;
  user_id: string;
  mode: 'bot' | 'online';
  map_id: MapId;
  won: boolean;
  win_reason: VictoryReason | null;
  turns: number;
  final_net_worth: number;
  player_count: number;
  played_at: string;
}

export interface RecordMatchInput {
  mode: 'bot' | 'online';
  mapId: MapId;
  won: boolean;
  winReason: VictoryReason | null;
  turns: number;
  finalNetWorth: number;
  playerCount: number;
}

const VALID_ICONS: TokenIconId[] = [
  'crown',
  'car',
  'rocket',
  'gem',
  'star',
  'ship',
  'compass',
  'flame',
];

function sanitizeIcon(raw: unknown): TokenIconId {
  return VALID_ICONS.includes(raw as TokenIconId) ? (raw as TokenIconId) : 'crown';
}

export function buildFallbackProfile(user: User): PlayerProfile {
  const metaName =
    typeof user.user_metadata?.display_name === 'string' &&
    user.user_metadata.display_name.trim().length > 0
      ? user.user_metadata.display_name.trim()
      : (user.email?.split('@')[0] ?? 'Tỷ Phú');
  return {
    id: user.id,
    display_name: metaName.slice(0, 14),
    avatar_icon: 'crown',
    avatar_color: '#f59e0b',
    games_played: 0,
    wins: 0,
    best_net_worth: 0,
  };
}

export async function getProfile(user: User): Promise<PlayerProfile> {
  const fallback = buildFallbackProfile(user);
  if (!supabase) return fallback;

  const { data, error } = await supabase
    .from('profiles')
    .select(
      'id, display_name, avatar_icon, avatar_color, games_played, wins, best_net_worth, updated_at',
    )
    .eq('id', user.id)
    .maybeSingle();

  if (error || !data) {
    await supabase.from('profiles').upsert(
      {
        id: fallback.id,
        display_name: fallback.display_name,
        avatar_icon: fallback.avatar_icon,
        avatar_color: fallback.avatar_color,
      },
      { onConflict: 'id' },
    );
    return fallback;
  }

  return {
    id: data.id,
    display_name: (data.display_name || fallback.display_name).slice(0, 14),
    avatar_icon: sanitizeIcon(data.avatar_icon),
    avatar_color: data.avatar_color || '#f59e0b',
    games_played: Number(data.games_played) || 0,
    wins: Number(data.wins) || 0,
    best_net_worth: Number(data.best_net_worth) || 0,
    updated_at: data.updated_at,
  };
}

export async function updateProfile(
  userId: string,
  patch: {
    display_name: string;
    avatar_icon: TokenIconId;
    avatar_color: string;
  },
): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Chưa cấu hình Supabase' };
  const cleanName = patch.display_name.trim().slice(0, 14) || 'Tỷ Phú';
  const { error } = await supabase.from('profiles').upsert(
    {
      id: userId,
      display_name: cleanName,
      avatar_icon: patch.avatar_icon,
      avatar_color: patch.avatar_color,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  );
  return { error: error ? error.message : null };
}

export async function getMyMatches(
  userId: string,
  limit = 10,
): Promise<MatchRecord[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('matches')
    .select(
      'id, user_id, mode, map_id, won, win_reason, turns, final_net_worth, player_count, played_at',
    )
    .eq('user_id', userId)
    .order('played_at', { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return data as MatchRecord[];
}

export async function recordMatchResult(
  userId: string,
  currentProfile: PlayerProfile | null,
  input: RecordMatchInput,
): Promise<{ profile: PlayerProfile | null; error: string | null }> {
  if (!supabase) return { profile: currentProfile, error: null };

  const { error: insertError } = await supabase.from('matches').insert({
    user_id: userId,
    mode: input.mode,
    map_id: input.mapId,
    won: input.won,
    win_reason: input.winReason,
    turns: Math.max(1, input.turns),
    final_net_worth: Math.max(0, Math.round(input.finalNetWorth)),
    player_count: Math.max(2, input.playerCount),
  });

  if (insertError) {
    return { profile: currentProfile, error: insertError.message };
  }

  const nextGames = (currentProfile?.games_played ?? 0) + 1;
  const nextWins = (currentProfile?.wins ?? 0) + (input.won ? 1 : 0);
  const nextBest = Math.max(
    currentProfile?.best_net_worth ?? 0,
    Math.round(input.finalNetWorth),
  );

  const { error: profileError } = await supabase.from('profiles').upsert(
    {
      id: userId,
      display_name: currentProfile?.display_name ?? 'Tỷ Phú',
      avatar_icon: currentProfile?.avatar_icon ?? 'crown',
      avatar_color: currentProfile?.avatar_color ?? '#f59e0b',
      games_played: nextGames,
      wins: nextWins,
      best_net_worth: nextBest,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  );

  if (profileError) {
    return { profile: currentProfile, error: profileError.message };
  }

  return {
    profile: currentProfile
      ? {
          ...currentProfile,
          games_played: nextGames,
          wins: nextWins,
          best_net_worth: nextBest,
        }
      : null,
    error: null,
  };
}
