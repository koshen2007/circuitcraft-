import type { LanguageCode, SavedCircuitProject } from '../types/hardware';
import type { AppTheme } from './theme';

// Volumetric bounds synchronized verbatim with supabase/migrations SQL CHECK constraints
export const CLOUD_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]{1,128}$/,
  MAX_DISPLAY_NAME: 80,
  MAX_PHOTO_URL: 500,
  MAX_MISSIONS: 60,
  MAX_CODE_IDS: 80,
  MAX_ARCADE_SCORE: 1_000_000,
  MAX_ARCADE_WAVE: 100,
  MAX_PROJECT_NAME: 80,
  MAX_BOARD_ID: 80,
  MAX_BOARD_NAME: 80,
  MAX_COMPONENTS: 40,
  MAX_WIRES: 100,
  MAX_GPIO_PINS: 40,
  MAX_CODE_LANGUAGE: 40,
  MAX_CODE_SNIPPET: 8000,
} as const;

const ALLOWED_LANGS = new Set<LanguageCode>([
  'hinglish',
  'en',
  'hi',
  'bn',
  'ta',
  'te',
  'mr',
  'gu',
  'ur',
  'es',
  'fr',
  'ar',
]);

export interface CloudUserProgress {
  uid: string;
  displayName: string;
  photoURL: string;
  preferredLang: LanguageCode;
  preferredTheme: AppTheme;
  completedMissionIds: string[];
  completedCodeIds: string[];
  bestArcadeScore: number;
  bestArcadeWave: number;
}

export function sanitizeFirestoreId(raw: string, fallbackPrefix = 'item'): string {
  const cleaned = String(raw || '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 128);
  if (cleaned && CLOUD_LIMITS.ID_PATTERN.test(cleaned)) {
    return cleaned;
  }
  return `${fallbackPrefix}_${Date.now().toString(36)}`;
}

export const sanitizeCloudId = sanitizeFirestoreId;

function clampString(val: unknown, maxLen: number, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim().slice(0, maxLen);
}

function sanitizeStringList(list: unknown, maxItems: number): string[] {
  if (!Array.isArray(list)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of list) {
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, 128);
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    out.push(trimmed);
    if (out.length >= maxItems) break;
  }
  return out;
}

export function sanitizeUserProfilePayload(input: Partial<CloudUserProgress> & { uid: string }): CloudUserProgress {
  const preferredLang = ALLOWED_LANGS.has(input.preferredLang as LanguageCode)
    ? (input.preferredLang as LanguageCode)
    : 'hinglish';
  const preferredTheme: AppTheme = input.preferredTheme === 'dark' ? 'dark' : 'light';

  return {
    uid: sanitizeFirestoreId(input.uid, 'user'),
    displayName: clampString(input.displayName, CLOUD_LIMITS.MAX_DISPLAY_NAME, ''),
    photoURL: clampString(input.photoURL, CLOUD_LIMITS.MAX_PHOTO_URL, ''),
    preferredLang,
    preferredTheme,
    completedMissionIds: sanitizeStringList(input.completedMissionIds, CLOUD_LIMITS.MAX_MISSIONS),
    completedCodeIds: sanitizeStringList(input.completedCodeIds, CLOUD_LIMITS.MAX_CODE_IDS),
    bestArcadeScore: Math.max(
      0,
      Math.min(CLOUD_LIMITS.MAX_ARCADE_SCORE, Math.round(Number(input.bestArcadeScore) || 0)),
    ),
    bestArcadeWave: Math.max(
      0,
      Math.min(CLOUD_LIMITS.MAX_ARCADE_WAVE, Math.round(Number(input.bestArcadeWave) || 0)),
    ),
  };
}

export interface SanitizedCloudProject extends SavedCircuitProject {
  ownerId: string;
}

export function sanitizeSavedProjectPayload(
  project: SavedCircuitProject,
  ownerId: string,
): SanitizedCloudProject {
  const id = sanitizeFirestoreId(project.id, 'proj');
  const safeOwnerId = sanitizeFirestoreId(ownerId, 'user');
  const name = clampString(project.name, CLOUD_LIMITS.MAX_PROJECT_NAME, 'Untitled Circuit') || 'Untitled Circuit';
  const boardId = clampString(project.boardId, CLOUD_LIMITS.MAX_BOARD_ID, 'arduino-uno') || 'arduino-uno';
  const boardName = clampString(project.boardName, CLOUD_LIMITS.MAX_BOARD_NAME, 'Arduino Uno') || 'Arduino Uno';
  const codeLanguage =
    clampString(project.codeLanguage, CLOUD_LIMITS.MAX_CODE_LANGUAGE, 'Arduino C++') || 'Arduino C++';
  const codeSnippet = typeof project.codeSnippet === 'string'
    ? project.codeSnippet.slice(0, CLOUD_LIMITS.MAX_CODE_SNIPPET)
    : '';

  const components = Array.isArray(project.components)
    ? project.components.slice(0, CLOUD_LIMITS.MAX_COMPONENTS).map((c) => ({
        instanceId: clampString(c.instanceId, 64, 'part'),
        typeId: c.typeId,
        label: clampString(c.label, 64, String(c.typeId)),
        x: Math.round(Number(c.x) || 0),
        y: Math.round(Number(c.y) || 0),
        rotation: Number(c.rotation) || 0,
        controlValue: Number(c.controlValue) || 0,
      }))
    : [];

  const wires = Array.isArray(project.wires)
    ? project.wires.slice(0, CLOUD_LIMITS.MAX_WIRES).map((w) => ({
        id: clampString(w.id, 80, 'wire'),
        from: {
          nodeId: clampString(w.from?.nodeId, 64, 'board'),
          pinId: clampString(w.from?.pinId, 32, 'GND1'),
        },
        to: {
          nodeId: clampString(w.to?.nodeId, 64, 'board'),
          pinId: clampString(w.to?.pinId, 32, 'GND1'),
        },
        color: clampString(w.color, 24, '#1E56C5'),
      }))
    : [];

  return {
    id,
    ownerId: safeOwnerId,
    name,
    boardId,
    boardName,
    components,
    wires,
    activeGpioPins: sanitizeStringList(project.activeGpioPins, CLOUD_LIMITS.MAX_GPIO_PINS),
    codeLanguage,
    codeSnippet,
    savedAt: Math.max(0, Math.min(9_999_999_999_999, Math.round(Number(project.savedAt) || Date.now()))),
  };
}

/**
 * Pure union merge of local guest progress and remote cloud profile so signing in
 * never loses locally earned XP, missions, lessons, or arcade high scores.
 */
export function mergeUserCloudProgress(
  local: {
    completedMissionIds: string[];
    completedCodeIds: string[];
    bestArcadeScore: number;
    bestArcadeWave: number;
    preferredLang: LanguageCode;
    preferredTheme: AppTheme;
  },
  remote: CloudUserProgress | null,
  userMeta: { uid: string; displayName: string; photoURL: string },
): CloudUserProgress {
  const mergedMissions = sanitizeStringList(
    [...(remote?.completedMissionIds ?? []), ...local.completedMissionIds],
    CLOUD_LIMITS.MAX_MISSIONS,
  );
  const mergedCode = sanitizeStringList(
    [...(remote?.completedCodeIds ?? []), ...local.completedCodeIds],
    CLOUD_LIMITS.MAX_CODE_IDS,
  );

  return sanitizeUserProfilePayload({
    uid: userMeta.uid,
    displayName: userMeta.displayName || remote?.displayName || 'Hardware Maker',
    photoURL: userMeta.photoURL || remote?.photoURL || '',
    preferredLang: remote?.preferredLang ?? local.preferredLang,
    preferredTheme: remote?.preferredTheme ?? local.preferredTheme,
    completedMissionIds: mergedMissions,
    completedCodeIds: mergedCode,
    bestArcadeScore: Math.max(remote?.bestArcadeScore ?? 0, local.bestArcadeScore),
    bestArcadeWave: Math.max(remote?.bestArcadeWave ?? 0, local.bestArcadeWave),
  });
}

export function mergeSavedProjects(
  local: SavedCircuitProject[],
  remote: SavedCircuitProject[],
): SavedCircuitProject[] {
  const byId = new Map<string, SavedCircuitProject>();
  for (const p of local) {
    byId.set(p.id, p);
  }
  for (const p of remote) {
    const existing = byId.get(p.id);
    if (!existing || p.savedAt >= existing.savedAt) {
      byId.set(p.id, p);
    }
  }
  return Array.from(byId.values())
    .sort((a, b) => b.savedAt - a.savedAt)
    .slice(0, 30);
}
