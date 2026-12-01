import {
  createClient,
  type AuthChangeEvent,
  type SupabaseClient,
  type User,
} from '@supabase/supabase-js';
import type { LanguageCode, SavedCircuitProject } from './types/hardware';
import type { AppTheme } from './engine/theme';
import {
  sanitizeFirestoreId,
  sanitizeSavedProjectPayload,
  sanitizeUserProfilePayload,
  type CloudUserProgress,
} from './engine/cloudSync';

export interface CloudAuthUser {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
}

export interface SignUpResult {
  user: CloudAuthUser | null;
  needsEmailConfirmation: boolean;
}

const runtimeEnv =
  (import.meta as { env?: Record<string, string | undefined> }).env ?? {};

const SUPABASE_URL = (runtimeEnv.VITE_SUPABASE_URL || '').trim();
const SUPABASE_PUBLISHABLE_KEY = (
  runtimeEnv.VITE_SUPABASE_PUBLISHABLE_KEY ||
  runtimeEnv.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

export const supabase: SupabaseClient | null = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        persistSession: typeof window !== 'undefined',
        autoRefreshToken: typeof window !== 'undefined',
        detectSessionInUrl: typeof window !== 'undefined',
      },
    })
  : null;

function requireSupabase(): SupabaseClient {
  if (!supabase) {
    throw new Error('Supabase Cloud is not configured yet (missing VITE_SUPABASE_URL or publishable key).');
  }
  return supabase;
}

function getAuthRedirectUrl(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  return `${window.location.origin}/`;
}

export function mapSupabaseUser(user: User | null | undefined): CloudAuthUser | null {
  if (!user) return null;
  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const rawName =
    (typeof meta.display_name === 'string' && meta.display_name.trim()) ||
    (typeof meta.full_name === 'string' && meta.full_name.trim()) ||
    (typeof meta.name === 'string' && meta.name.trim()) ||
    (user.email ? user.email.split('@')[0] : '') ||
    'Hardware Maker';

  const avatar =
    (typeof meta.avatar_url === 'string' && meta.avatar_url.trim()) ||
    (typeof meta.picture === 'string' && meta.picture.trim()) ||
    '';

  return {
    uid: user.id,
    email: user.email || '',
    displayName: rawName.slice(0, 80),
    photoURL: avatar.slice(0, 500),
  };
}

export async function getInitialCloudUser(): Promise<CloudAuthUser | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getSession();
  if (error) {
    console.warn('Supabase session lookup warning:', error.message);
    return null;
  }
  return mapSupabaseUser(data.session?.user);
}

export function onCloudAuthStateChange(
  callback: (user: CloudAuthUser | null, event: AuthChangeEvent) => void,
): () => void {
  if (!supabase) {
    return () => {};
  }
  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((event, session) => {
    callback(mapSupabaseUser(session?.user), event);
  });
  return () => {
    subscription.unsubscribe();
  };
}

export async function signInWithEmailPassword(
  email: string,
  password: string,
): Promise<CloudAuthUser> {
  const client = requireSupabase();
  const { data, error } = await client.auth.signInWithPassword({
    email: email.trim(),
    password,
  });
  if (error) throw error;
  const mapped = mapSupabaseUser(data.user);
  if (!mapped) throw new Error('Signed in, but user session was not returned.');
  return mapped;
}

export async function signUpWithEmailPassword(
  email: string,
  password: string,
  displayName: string,
): Promise<SignUpResult> {
  const client = requireSupabase();
  const cleanedName = displayName.trim().slice(0, 80);
  const { data, error } = await client.auth.signUp({
    email: email.trim(),
    password,
    options: {
      emailRedirectTo: getAuthRedirectUrl(),
      data: cleanedName ? { display_name: cleanedName } : undefined,
    },
  });
  if (error) throw error;
  const mapped = mapSupabaseUser(data.user);
  return {
    user: mapped,
    needsEmailConfirmation: !data.session,
  };
}

export async function resendSignupConfirmation(email: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.auth.resend({
    type: 'signup',
    email: email.trim(),
    options: {
      emailRedirectTo: getAuthRedirectUrl(),
    },
  });
  if (error) throw error;
}

export async function sendMagicLinkEmail(email: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.auth.signInWithOtp({
    email: email.trim(),
    options: {
      emailRedirectTo: getAuthRedirectUrl(),
      shouldCreateUser: true,
    },
  });
  if (error) throw error;
}

export async function verifyEmailOtpToken(
  email: string,
  token: string,
  type: 'signup' | 'email' = 'email',
): Promise<CloudAuthUser> {
  const client = requireSupabase();
  const { data, error } = await client.auth.verifyOtp({
    email: email.trim(),
    token: token.trim(),
    type,
  });
  if (error) throw error;
  const mapped = mapSupabaseUser(data.user);
  if (!mapped) throw new Error('Verification succeeded, but session could not start.');
  return mapped;
}

export async function sendPasswordReset(email: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
    redirectTo: getAuthRedirectUrl(),
  });
  if (error) throw error;
}

export async function updateCloudPassword(newPassword: string): Promise<void> {
  const client = requireSupabase();
  const { error } = await client.auth.updateUser({
    password: newPassword,
  });
  if (error) throw error;
}

export async function signOutCloudUser(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

export function formatSupabaseAuthError(err: unknown, isHi = false): string {
  const rawMessage =
    typeof err === 'object' && err !== null && 'message' in err
      ? String((err as { message?: unknown }).message || '')
      : String(err || '');
  const lower = rawMessage.toLowerCase();

  if (lower.includes('invalid login credentials')) {
    return isHi
      ? 'Email ya password galat hai. Dobara check karo ya Create Account try karo.'
      : 'Incorrect email or password. Double-check your details or create an account.';
  }
  if (lower.includes('email not confirmed')) {
    return isHi
      ? 'Apna email verify karna baaki hai — inbox/spam me verification link click karo aur phir Sign In dabao.'
      : 'Your email is not confirmed yet. Click the verification link in your inbox (or spam), then sign in.';
  }
  if (lower.includes('user already registered')) {
    return isHi
      ? 'Yeh email pehle se registered hai! Sign In tab me login karo.'
      : 'This email is already registered. Switch to Sign In to access your account.';
  }
  if (lower.includes('password should be at least')) {
    return isHi
      ? 'Password kam se kam 6 characters ka hona chahiye.'
      : 'Password must be at least 6 characters long.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests') || lower.includes('for security purposes')) {
    return isHi
      ? 'Abhi thodi der me dobara try karo (email rate limit active hai). Local save सुरक्षित hai!'
      : 'Please wait a short moment before requesting another email. Your local save remains active.';
  }
  if (lower.includes('token has expired') || lower.includes('invalid token') || lower.includes('otp_expired')) {
    return isHi
      ? 'Yeh verification code ya link expire ho chuka hai. Naya email bhejo.'
      : 'That verification code or link has expired. Please request a fresh one.';
  }
  if (lower.includes('unable to validate email address') || lower.includes('invalid format')) {
    return isHi
      ? 'Valid email address enter karo (jaise name@gmail.com).'
      : 'Please enter a valid email address.';
  }

  return rawMessage || (isHi ? 'Cloud authentication fail ho gaya.' : 'Cloud authentication failed.');
}

interface UserProfileRow {
  id: string;
  display_name: string;
  photo_url: string;
  preferred_lang: string;
  preferred_theme: string;
  completed_mission_ids: unknown;
  completed_code_ids: unknown;
  best_arcade_score: number;
  best_arcade_wave: number;
}

interface SavedProjectRow {
  owner_id: string;
  id: string;
  name: string;
  board_id: string;
  board_name: string;
  components: unknown;
  wires: unknown;
  active_gpio_pins: unknown;
  code_language: string;
  code_snippet: string;
  saved_at: number;
}

function mapProfileRow(row: UserProfileRow): CloudUserProgress {
  return sanitizeUserProfilePayload({
    uid: row.id,
    displayName: row.display_name,
    photoURL: row.photo_url,
    preferredLang: row.preferred_lang as LanguageCode,
    preferredTheme: row.preferred_theme as AppTheme,
    completedMissionIds: Array.isArray(row.completed_mission_ids)
      ? (row.completed_mission_ids as string[])
      : [],
    completedCodeIds: Array.isArray(row.completed_code_ids)
      ? (row.completed_code_ids as string[])
      : [],
    bestArcadeScore: row.best_arcade_score,
    bestArcadeWave: row.best_arcade_wave,
  });
}

function mapProjectRow(row: SavedProjectRow, userId: string): SavedCircuitProject {
  const sanitized = sanitizeSavedProjectPayload(
    {
      id: row.id,
      name: row.name,
      boardId: row.board_id,
      boardName: row.board_name,
      components: Array.isArray(row.components)
        ? (row.components as SavedCircuitProject['components'])
        : [],
      wires: Array.isArray(row.wires)
        ? (row.wires as SavedCircuitProject['wires'])
        : [],
      activeGpioPins: Array.isArray(row.active_gpio_pins)
        ? (row.active_gpio_pins as string[])
        : [],
      codeLanguage: row.code_language,
      codeSnippet: row.code_snippet,
      savedAt: Number(row.saved_at) || Date.now(),
    },
    userId,
  );
  return {
    id: sanitized.id,
    name: sanitized.name,
    boardId: sanitized.boardId,
    boardName: sanitized.boardName,
    components: sanitized.components,
    wires: sanitized.wires,
    activeGpioPins: sanitized.activeGpioPins,
    codeLanguage: sanitized.codeLanguage,
    codeSnippet: sanitized.codeSnippet,
    savedAt: sanitized.savedAt,
  };
}

export async function fetchUserCloudProfile(userId: string): Promise<CloudUserProgress | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('user_profiles')
    .select(
      'id, display_name, photo_url, preferred_lang, preferred_theme, completed_mission_ids, completed_code_ids, best_arcade_score, best_arcade_wave',
    )
    .eq('id', userId)
    .maybeSingle<UserProfileRow>();

  if (error) {
    throw error;
  }
  return data ? mapProfileRow(data) : null;
}

export async function saveUserCloudProfile(profile: CloudUserProgress): Promise<void> {
  if (!supabase) return;
  const clean = sanitizeUserProfilePayload(profile);
  const { error } = await supabase.from('user_profiles').upsert(
    {
      id: clean.uid,
      display_name: clean.displayName || 'Hardware Maker',
      photo_url: clean.photoURL,
      preferred_lang: clean.preferredLang,
      preferred_theme: clean.preferredTheme,
      completed_mission_ids: clean.completedMissionIds,
      completed_code_ids: clean.completedCodeIds,
      best_arcade_score: clean.bestArcadeScore,
      best_arcade_wave: clean.bestArcadeWave,
    },
    { onConflict: 'id' },
  );

  if (error) {
    throw error;
  }
}

export function subscribeUserCloudProfile(
  userId: string,
  onChange: (profile: CloudUserProgress | null) => void,
): () => void {
  if (!supabase) return () => {};

  const client = supabase;
  const channel = client
    .channel(`profile_sync_${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'user_profiles',
        filter: `id=eq.${userId}`,
      },
      (payload) => {
        if (payload.eventType === 'DELETE') {
          onChange(null);
          return;
        }
        const row = payload.new as UserProfileRow | undefined;
        if (row && row.id) {
          onChange(mapProfileRow(row));
        }
      },
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}

export async function fetchUserCloudProjects(userId: string): Promise<SavedCircuitProject[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('saved_projects')
    .select(
      'owner_id, id, name, board_id, board_name, components, wires, active_gpio_pins, code_language, code_snippet, saved_at',
    )
    .eq('owner_id', userId)
    .order('saved_at', { ascending: false })
    .limit(30)
    .returns<SavedProjectRow[]>();

  if (error) {
    throw error;
  }
  return (data ?? []).map((row) => mapProjectRow(row, userId));
}

export function subscribeUserCloudProjects(
  userId: string,
  onChange: (projects: SavedCircuitProject[]) => void,
): () => void {
  if (!supabase) return () => {};

  const client = supabase;
  const channel = client
    .channel(`projects_sync_${userId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'saved_projects',
        filter: `owner_id=eq.${userId}`,
      },
      () => {
        void fetchUserCloudProjects(userId)
          .then(onChange)
          .catch((err) => console.warn('Realtime project refresh error:', err));
      },
    )
    .subscribe();

  return () => {
    void client.removeChannel(channel);
  };
}

export async function saveUserCloudProject(
  userId: string,
  project: SavedCircuitProject,
): Promise<void> {
  if (!supabase) return;
  const clean = sanitizeSavedProjectPayload(project, userId);
  const { error } = await supabase.from('saved_projects').upsert(
    {
      owner_id: clean.ownerId,
      id: clean.id,
      name: clean.name,
      board_id: clean.boardId,
      board_name: clean.boardName,
      components: clean.components,
      wires: clean.wires,
      active_gpio_pins: clean.activeGpioPins,
      code_language: clean.codeLanguage,
      code_snippet: clean.codeSnippet,
      saved_at: clean.savedAt,
    },
    { onConflict: 'owner_id,id' },
  );

  if (error) {
    throw error;
  }
}

export async function deleteUserCloudProject(userId: string, projectId: string): Promise<void> {
  if (!supabase) return;
  const cleanId = sanitizeFirestoreId(projectId, 'proj');
  const { error } = await supabase
    .from('saved_projects')
    .delete()
    .eq('owner_id', userId)
    .eq('id', cleanId);

  if (error) {
    throw error;
  }
}
