export const DEFAULT_ROOM_ID = "00000000-0000-0000-0000-000000000001";
export const DEFAULT_LANGUAGE: LanguageCode = "pt";
export const BACKGROUND_MUSIC_YOUTUBE_ID = "2dZjbWVkx24";
export const MAX_TOWER_BLOCKS = 60;
export const MAX_MESSAGES_HISTORY = 50;
export const MAX_NAME_LENGTH = 24;
export const MAX_MESSAGE_LENGTH = 500;

export const LANGUAGE_CODES = [
  "pt",
  "en",
  "es",
  "fr",
  "de",
  "it",
  "ja",
  "ko",
  "zh",
  "ru",
] as const;

export type LanguageCode = (typeof LANGUAGE_CODES)[number];

export interface LanguageMeta {
  code: LanguageCode;
  labelPt: string;
  nativeLabel: string;
  englishName: string;
  cssVar: string;
  textClass: string;
}

export const LANGUAGES: readonly LanguageMeta[] = [
  { code: "pt", labelPt: "Português", nativeLabel: "Português", englishName: "Portuguese", cssVar: "var(--lang-pt)", textClass: "text-lang-pt" },
  { code: "en", labelPt: "Inglês", nativeLabel: "English", englishName: "English", cssVar: "var(--lang-en)", textClass: "text-lang-en" },
  { code: "es", labelPt: "Espanhol", nativeLabel: "Español", englishName: "Spanish", cssVar: "var(--lang-es)", textClass: "text-lang-es" },
  { code: "fr", labelPt: "Francês", nativeLabel: "Français", englishName: "French", cssVar: "var(--lang-fr)", textClass: "text-lang-fr" },
  { code: "de", labelPt: "Alemão", nativeLabel: "Deutsch", englishName: "German", cssVar: "var(--lang-de)", textClass: "text-lang-de" },
  { code: "it", labelPt: "Italiano", nativeLabel: "Italiano", englishName: "Italian", cssVar: "var(--lang-it)", textClass: "text-lang-it" },
  { code: "ja", labelPt: "Japonês", nativeLabel: "日本語", englishName: "Japanese", cssVar: "var(--lang-ja)", textClass: "text-lang-ja" },
  { code: "ko", labelPt: "Coreano", nativeLabel: "한국어", englishName: "Korean", cssVar: "var(--lang-ko)", textClass: "text-lang-ko" },
  { code: "zh", labelPt: "Chinês", nativeLabel: "中文", englishName: "Chinese (Simplified)", cssVar: "var(--lang-zh)", textClass: "text-lang-zh" },
  { code: "ru", labelPt: "Russo", nativeLabel: "Русский", englishName: "Russian", cssVar: "var(--lang-ru)", textClass: "text-lang-ru" },
] as const;

export const LANGUAGE_MAP: Record<LanguageCode, LanguageMeta> = LANGUAGES.reduce(
  (acc, item) => {
    acc[item.code] = item;
    return acc;
  },
  {} as Record<LanguageCode, LanguageMeta>,
);

export function isLanguageCode(value: string): value is LanguageCode {
  return (LANGUAGE_CODES as readonly string[]).includes(value);
}

export const PUPPET_IDS = [
  "pierrot",
  "corvo",
  "dama",
  "relojoeiro",
<<<<<<< HEAD
=======
  "frankenstein",
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
] as const;
export type PuppetId = (typeof PUPPET_IDS)[number];

export interface PuppetMeta {
  id: PuppetId;
  name: string;
  subtitle: string;
  cssVar: string;
}

export const PUPPETS: readonly PuppetMeta[] = [
  {
    id: "pierrot",
    name: "Pierrot",
    subtitle: "Chapéu cônico e lágrima azul",
    cssVar: "var(--puppet-pierrot)",
  },
  {
    id: "corvo",
    name: "Corvo",
    subtitle: "Máscara de bico e cartola violeta",
    cssVar: "var(--puppet-corvo)",
  },
  {
    id: "dama",
    name: "A Dama",
    subtitle: "Véu sombrio e leque carmesim",
    cssVar: "var(--puppet-dama)",
  },
  {
    id: "relojoeiro",
    name: "Relojoeiro",
    subtitle: "Monóculo de latão e engrenagem",
    cssVar: "var(--puppet-relojoeiro)",
  },
<<<<<<< HEAD
=======
  {
    id: "frankenstein",
    name: "Frankenstein",
    subtitle: "Cabeça chata, parafusos e cicatriz",
    cssVar: "var(--puppet-frankenstein)",
  },
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
] as const;

export const PUPPET_MAP: Record<PuppetId, PuppetMeta> = PUPPETS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<PuppetId, PuppetMeta>,
);

export function isPuppetId(value: string): value is PuppetId {
  return (PUPPET_IDS as readonly string[]).includes(value);
}

export const GESTURES = ["wave", "tilt", "jump"] as const;
export type PuppetGesture = (typeof GESTURES)[number];

export function pickRandomGesture(): PuppetGesture {
  const idx = Math.floor(Math.random() * GESTURES.length);
  return GESTURES[idx] ?? "wave";
}

export interface ParticipantSession {
  id: string;
  room_id: string;
  display_name: string;
  language: LanguageCode;
  puppet: PuppetId;
  joined_at: string;
<<<<<<< HEAD
  fresh_tower?: boolean;
  tower_since?: string;
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
}

export interface BabelMessage {
  id: string;
  room_id: string;
  participant_id: string;
  original_text: string;
  source_language: LanguageCode;
  gesture: PuppetGesture;
  created_at: string;
  sender?: {
    display_name: string;
    language: LanguageCode;
    puppet: PuppetId;
  };
}

export interface TowerBlock {
  id: string;
  room_id: string;
  message_id: string;
  language: LanguageCode;
  puppet?: PuppetId;
<<<<<<< HEAD
  participant_id?: string;
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
  position: number;
  created_at: string;
}

export function validateDisplayName(raw: string): {
  valid: boolean;
  trimmed: string;
  error: string | null;
} {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { valid: false, trimmed, error: "Informe seu nome para entrar na sala." };
  }
  if (trimmed.length > MAX_NAME_LENGTH) {
    return {
      valid: false,
      trimmed,
      error: `O nome deve ter no máximo ${MAX_NAME_LENGTH} caracteres.`,
    };
  }
  return { valid: true, trimmed, error: null };
}

export function validateMessageText(raw: string): {
  valid: boolean;
  trimmed: string;
  error: string | null;
} {
  const trimmed = raw.trim();
  if (trimmed.length === 0) {
    return { valid: false, trimmed, error: "Escreva uma mensagem antes de enviar." };
  }
  if (trimmed.length > MAX_MESSAGE_LENGTH) {
    return {
      valid: false,
      trimmed,
      error: `A mensagem deve ter no máximo ${MAX_MESSAGE_LENGTH} caracteres.`,
    };
  }
  return { valid: true, trimmed, error: null };
}

export function shouldTranslateForViewer(
  sourceLanguage: LanguageCode,
  viewerLanguage: LanguageCode,
): boolean {
  return sourceLanguage !== viewerLanguage;
}

export function getCrossLanguageTargets(
  sourceLanguage: LanguageCode,
  presentLanguages: readonly LanguageCode[],
): LanguageCode[] {
  const set = new Set<LanguageCode>();
  for (const lang of presentLanguages) {
    if (lang !== sourceLanguage) set.add(lang);
  }
  return Array.from(set);
}

export function shouldAddTowerBlock(
  sourceLanguage: LanguageCode,
  _presentLanguages: readonly LanguageCode[],
  currentBlockCount: number,
): boolean {
  if (currentBlockCount >= MAX_TOWER_BLOCKS) return false;
  return isLanguageCode(sourceLanguage);
}

export function shouldResetRoomOnLeave(
  leavingParticipantId: string,
  onlineParticipantIds: readonly string[],
): boolean {
  return !onlineParticipantIds.some((id) => id !== leavingParticipantId);
}

<<<<<<< HEAD
export function shouldResetRoomOnJoin(
  onlineParticipantIds: readonly string[],
): boolean {
  return onlineParticipantIds.length === 0;
}

export interface ParticipantScoreEntry {
  participant: ParticipantSession;
  score: number;
}

/**
 * Computes each participant's score (1 point per tower block placed in the round),
 * ordered by score descending and then by join order.
 */
export function computeParticipantScores(
  participants: readonly ParticipantSession[],
  towerBlocks: readonly TowerBlock[],
): ParticipantScoreEntry[] {
  const counts = new Map<string, number>();
  for (const block of towerBlocks.slice(0, MAX_TOWER_BLOCKS)) {
    if (!block.participant_id) continue;
    counts.set(block.participant_id, (counts.get(block.participant_id) ?? 0) + 1);
  }

  return participants
    .map((participant, index) => ({
      participant,
      score: counts.get(participant.id) ?? 0,
      index,
    }))
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(({ participant, score }) => ({ participant, score }));
}

export interface WinnerResult {
  participant: ParticipantSession;
  score: number;
  isTie: boolean;
}

/**
 * Determines the winner when the tower reaches MAX_TOWER_BLOCKS.
 * In case of a tie on score, the participant who reached that score first wins.
 */
export function computeWinner(
  participants: readonly ParticipantSession[],
  towerBlocks: readonly TowerBlock[],
): WinnerResult | null {
  if (towerBlocks.length < MAX_TOWER_BLOCKS || participants.length === 0) {
    return null;
  }

  const byId = new Map<string, ParticipantSession>();
  for (const p of participants) {
    byId.set(p.id, p);
  }

  const counts = new Map<string, number>();
  const reachedTopAt = new Map<string, number>();
  const orderedBlocks = [...towerBlocks]
    .sort((a, b) => a.position - b.position)
    .slice(0, MAX_TOWER_BLOCKS);

  orderedBlocks.forEach((block, idx) => {
    const pid = block.participant_id;
    if (!pid || !byId.has(pid)) return;
    const next = (counts.get(pid) ?? 0) + 1;
    counts.set(pid, next);
    reachedTopAt.set(pid, idx);
  });

  let bestParticipant: ParticipantSession | null = null;
  let bestScore = -1;
  let bestIndex = Number.MAX_SAFE_INTEGER;
  let tieCount = 0;

  for (const p of participants) {
    const score = counts.get(p.id) ?? 0;
    const reachedIdx = reachedTopAt.get(p.id) ?? Number.MAX_SAFE_INTEGER;
    if (score > bestScore) {
      bestScore = score;
      bestIndex = reachedIdx;
      bestParticipant = p;
      tieCount = 1;
    } else if (score === bestScore) {
      tieCount++;
      if (reachedIdx < bestIndex) {
        bestIndex = reachedIdx;
        bestParticipant = p;
      }
    }
  }

  if (!bestParticipant) return null;
  return {
    participant: bestParticipant,
    score: Math.max(0, bestScore),
    isTie: tieCount > 1 && bestScore > 0,
  };
}

=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
export interface TowerSlot {
  position: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Computes 60 exact architectural block slots centered on x = 320 in a 640x400 stage SVG.
 * Tier 1 (base): 5 rows x 4 blocks = 20
 * Tier 2 (mid):  6 rows x 3 blocks = 18
 * Tier 3 (top): 11 rows x 2 blocks = 22
 * Total = 60 blocks.
 */
export function buildTowerSlots(): TowerSlot[] {
  const centerX = 320;
  const baseY = 342;
  const blockW = 30;
  const blockH = 10;
  const gapX = 2;
  const gapY = 2;
  const tiers = [
    { rows: 5, cols: 4 },
    { rows: 6, cols: 3 },
    { rows: 11, cols: 2 },
  ];

  const slots: TowerSlot[] = [];
  let rowIndex = 0;
  let position = 1;

  for (const tier of tiers) {
    const rowWidth = tier.cols * blockW + (tier.cols - 1) * gapX;
    const startX = centerX - rowWidth / 2;
    for (let r = 0; r < tier.rows; r++) {
      const y = baseY - (rowIndex + 1) * (blockH + gapY);
      for (let c = 0; c < tier.cols; c++) {
        slots.push({
          position,
          x: startX + c * (blockW + gapX),
          y,
          width: blockW,
          height: blockH,
        });
        position++;
      }
      rowIndex++;
    }
  }
  return slots;
}

export const TOWER_SLOTS: readonly TowerSlot[] = buildTowerSlots();

const SESSION_STORAGE_KEY = "torre_de_babel_participant_v1";

export function loadSavedParticipant(): ParticipantSession | null {
  if (typeof window === "undefined") return null;
  try {
<<<<<<< HEAD
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
=======
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ParticipantSession>;
    if (
      typeof parsed.id === "string" &&
      typeof parsed.room_id === "string" &&
      typeof parsed.display_name === "string" &&
      typeof parsed.language === "string" &&
      isLanguageCode(parsed.language) &&
      typeof parsed.puppet === "string" &&
      isPuppetId(parsed.puppet) &&
      typeof parsed.joined_at === "string"
    ) {
<<<<<<< HEAD
      return {
        id: parsed.id,
        room_id: parsed.room_id,
        display_name: parsed.display_name,
        language: parsed.language,
        puppet: parsed.puppet,
        joined_at: parsed.joined_at,
        ...(parsed.fresh_tower === true ? { fresh_tower: true } : {}),
        ...(typeof parsed.tower_since === "string"
          ? { tower_since: parsed.tower_since }
          : {}),
      };
=======
      return parsed as ParticipantSession;
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
    }
    return null;
  } catch {
    return null;
  }
}

export function saveParticipant(session: ParticipantSession): void {
  if (typeof window === "undefined") return;
  try {
<<<<<<< HEAD
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
=======
    window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
  } catch {
    // ignore storage quota errors
  }
}

export function clearSavedParticipant(): void {
  if (typeof window === "undefined") return;
  try {
<<<<<<< HEAD
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
=======
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
  } catch {
    // ignore
  }
}