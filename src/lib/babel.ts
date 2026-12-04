export const DEFAULT_ROOM_ID = "00000000-0000-0000-0000-000000000001";
export const DEFAULT_LANGUAGE: LanguageCode = "pt";
export const BACKGROUND_MUSIC_YOUTUBE_ID = "QdjND8rynGI";
export const MAX_TOWER_BLOCKS = 10;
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
  fresh_tower?: boolean;
  tower_since?: string;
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
  participant_id?: string;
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

export interface TowerSlot {
  position: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Computes 10 exact architectural pyramid slots centered on x = 320 in a 640x400 stage SVG.
 * Tier 1 (base): 1 row x 4 blocks = 4
 * Tier 2 (mid):  1 row x 3 blocks = 3
 * Tier 3 (high): 1 row x 2 blocks = 2
 * Tier 4 (apex): 1 row x 1 block  = 1
 * Total = 10 blocks.
 */
export function buildTowerSlots(): TowerSlot[] {
  const centerX = 320;
  const baseY = 342;
  const blockW = 34;
  const blockH = 26;
  const gapX = 4;
  const gapY = 4;
  const tiers = [
    { rows: 1, cols: 4 },
    { rows: 1, cols: 3 },
    { rows: 1, cols: 2 },
    { rows: 1, cols: 1 },
  ];

  const slots: TowerSlot[] = [];
  let rowIndex = 0;
  let position = 1;

  for (const tier of tiers) {
    const rowWidth = tier.cols * blockW + (tier.cols - 1) * gapX;
    const startX = centerX - rowWidth / 2;
    for (let r = 0; r < tier.rows; r++) {
      const y = baseY - (rowIndex + 1) * blockH - rowIndex * gapY;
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

export type ChallengeKind = "keyword" | "mission";
export type MissionType =
  | "question"
  | "exclamation"
  | "number"
  | "first_person"
  | "color";

export interface StageChallenge {
  id: string;
  kind: ChallengeKind;
  label: string;
  hint: string;
  keyword?: string;
  missionType?: MissionType;
}

export const STAGE_CHALLENGES: readonly StageChallenge[] = [
  {
    id: "kw-segredo",
    kind: "keyword",
    label: 'Inclua a palavra "segredo"',
    hint: "Escreva uma frase contendo a palavra segredo",
    keyword: "segredo",
  },
  {
    id: "ms-pergunta",
    kind: "mission",
    label: "Faça uma pergunta (?)",
    hint: "Termine ou inclua uma pergunta usando ?",
    missionType: "question",
  },
  {
    id: "kw-ponte",
    kind: "keyword",
    label: 'Inclua a palavra "ponte"',
    hint: "Escreva uma frase contendo a palavra ponte",
    keyword: "ponte",
  },
  {
    id: "ms-exclamacao",
    kind: "mission",
    label: "Fale com emoção (!)",
    hint: "Use uma exclamação (!) na sua fala",
    missionType: "exclamation",
  },
  {
    id: "kw-sombra",
    kind: "keyword",
    label: 'Inclua a palavra "sombra"',
    hint: "Escreva uma frase contendo a palavra sombra",
    keyword: "sombra",
  },
  {
    id: "ms-eu",
    kind: "mission",
    label: 'Comece com "Eu..."',
    hint: "Inicie a frase com a palavra Eu",
    missionType: "first_person",
  },
  {
    id: "kw-estrela",
    kind: "keyword",
    label: 'Inclua a palavra "estrela"',
    hint: "Escreva uma frase contendo a palavra estrela",
    keyword: "estrela",
  },
  {
    id: "ms-numero",
    kind: "mission",
    label: "Cite um número",
    hint: "Inclua um algarismo (ex: 2, 10) ou número por extenso",
    missionType: "number",
  },
  {
    id: "kw-tempo",
    kind: "keyword",
    label: 'Inclua a palavra "tempo"',
    hint: "Escreva uma frase contendo a palavra tempo",
    keyword: "tempo",
  },
  {
    id: "ms-cor",
    kind: "mission",
    label: "Mencione uma cor",
    hint: "Cite uma cor (azul, ouro, vermelho, verde, preto…)",
    missionType: "color",
  },
  {
    id: "kw-espelho",
    kind: "keyword",
    label: 'Inclua a palavra "espelho"',
    hint: "Escreva uma frase contendo a palavra espelho",
    keyword: "espelho",
  },
  {
    id: "kw-fogo",
    kind: "keyword",
    label: 'Inclua a palavra "fogo"',
    hint: "Escreva uma frase contendo a palavra fogo",
    keyword: "fogo",
  },
] as const;

export function getChallengeById(id: string | undefined): StageChallenge {
  return STAGE_CHALLENGES.find((c) => c.id === id) ?? STAGE_CHALLENGES[0]!;
}

export function getChallengeForIndex(challengeIndex: number): StageChallenge {
  const safeIdx = Math.max(0, challengeIndex) % STAGE_CHALLENGES.length;
  return STAGE_CHALLENGES[safeIdx] ?? STAGE_CHALLENGES[0]!;
}

export function pickNextChallenge(
  currentId?: string,
  nextChallengeIndex?: number,
): StageChallenge {
  if (typeof nextChallengeIndex === "number") {
    return getChallengeForIndex(nextChallengeIndex);
  }
  const currentIdx = STAGE_CHALLENGES.findIndex((c) => c.id === currentId);
  return getChallengeForIndex(currentIdx >= 0 ? currentIdx + 1 : 1);
}

/**
 * Every 3rd challenge (index 2, 5, 8...) is a Bonus x2 round worth 2 blocks.
 */
export function isBonusChallengeRound(challengeIndex: number): boolean {
  return (challengeIndex + 1) % 3 === 0;
}

function normalizeForMatch(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

const NUMBER_WORDS = [
  "zero",
  "um",
  "uma",
  "dois",
  "duas",
  "tres",
  "quatro",
  "cinco",
  "seis",
  "sete",
  "oito",
  "nove",
  "dez",
  "cem",
  "mil",
];

const COLOR_WORDS = [
  "azul",
  "vermelho",
  "vermelha",
  "verde",
  "amarelo",
  "amarela",
  "dourado",
  "dourada",
  "ouro",
  "preto",
  "preta",
  "branco",
  "branca",
  "roxo",
  "roxa",
  "violeta",
  "rosa",
  "laranja",
  "cinza",
  "carmesim",
  "prata",
];

function containsWord(normalizedText: string, word: string): boolean {
  const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const re = new RegExp(`(?:^|[^a-z0-9])${escaped}(?:s|es)?(?:$|[^a-z0-9])`);
  return re.test(normalizedText);
}

export function evaluateChallengeMatch(
  text: string,
  challenge: StageChallenge,
): boolean {
  const normalized = normalizeForMatch(text);
  if (challenge.kind === "keyword" && challenge.keyword) {
    return containsWord(normalized, normalizeForMatch(challenge.keyword));
  }

  switch (challenge.missionType) {
    case "question":
      return text.includes("?");
    case "exclamation":
      return text.includes("!");
    case "first_person":
      return /^\s*eu(?:$|[^a-z0-9])/i.test(normalized);
    case "number":
      return /\d/.test(text) || NUMBER_WORDS.some((w) => containsWord(normalized, w));
    case "color":
      return COLOR_WORDS.some((w) => containsWord(normalized, w));
    default:
      return false;
  }
}

export interface MessageBlockEligibilityInput {
  text: string;
  participantId: string;
  previousOwnMessage?: string | null | undefined;
  onlineParticipantCount: number;
  lastBlockParticipantId?: string | null | undefined;
  challenge: StageChallenge;
  currentBlockCount: number;
}

export interface MessageBlockEligibilityResult {
  eligible: boolean;
  reason: string | null;
  meetsPhraseRule: boolean;
  meetsTurnRule: boolean;
  meetsChallengeRule: boolean;
}

export function evaluateMessageForBlock(
  input: MessageBlockEligibilityInput,
): MessageBlockEligibilityResult {
  const trimmed = input.text.trim();
  const collapsed = trimmed.replace(/\s+/g, " ");
  const words = collapsed.length > 0 ? collapsed.split(" ") : [];
  const uniqueAlphaNum = new Set(
    normalizeForMatch(collapsed).replace(/[^a-z0-9]/g, ""),
  );

  const hasMinLength = collapsed.length >= 8 && words.length >= 2;
  const hasRepeatSpam = /(.)\1{4,}/i.test(collapsed) || uniqueAlphaNum.size < 4;
  const isDuplicateOfPrevious =
    typeof input.previousOwnMessage === "string" &&
    normalizeForMatch(input.previousOwnMessage.trim().replace(/\s+/g, " ")) ===
      normalizeForMatch(collapsed);

  const meetsPhraseRule = hasMinLength && !hasRepeatSpam && !isDuplicateOfPrevious;
  const meetsTurnRule =
    input.onlineParticipantCount < 2 ||
    input.lastBlockParticipantId !== input.participantId;
  const meetsChallengeRule = evaluateChallengeMatch(collapsed, input.challenge);

  if (input.currentBlockCount >= MAX_TOWER_BLOCKS) {
    return {
      eligible: false,
      reason: "Torre completa",
      meetsPhraseRule,
      meetsTurnRule,
      meetsChallengeRule,
    };
  }

  if (!hasMinLength) {
    return {
      eligible: false,
      reason: "Mín. 2 palavras (8+ letras)",
      meetsPhraseRule,
      meetsTurnRule,
      meetsChallengeRule,
    };
  }

  if (hasRepeatSpam) {
    return {
      eligible: false,
      reason: "Evite letras repetidas",
      meetsPhraseRule,
      meetsTurnRule,
      meetsChallengeRule,
    };
  }

  if (isDuplicateOfPrevious) {
    return {
      eligible: false,
      reason: "Não repita a mesma frase",
      meetsPhraseRule,
      meetsTurnRule,
      meetsChallengeRule,
    };
  }

  if (!meetsTurnRule) {
    return {
      eligible: false,
      reason: "Aguarde outro jogador pontuar",
      meetsPhraseRule,
      meetsTurnRule,
      meetsChallengeRule,
    };
  }

  if (!meetsChallengeRule) {
    return {
      eligible: false,
      reason: "Cumpra o desafio do palco",
      meetsPhraseRule,
      meetsTurnRule,
      meetsChallengeRule,
    };
  }

  return {
    eligible: true,
    reason: null,
    meetsPhraseRule: true,
    meetsTurnRule: true,
    meetsChallengeRule: true,
  };
}

const SESSION_STORAGE_KEY = "torre_de_babel_participant_v1";

export function loadSavedParticipant(): ParticipantSession | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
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
    }
    return null;
  } catch {
    return null;
  }
}

export function saveParticipant(session: ParticipantSession): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } catch {
    // ignore storage quota errors
  }
}

export function clearSavedParticipant(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export type TurnMode = "solo" | "free" | "your_turn" | "waiting";

export interface TurnStatus {
  mode: TurnMode;
  label: string;
  isYourTurn: boolean;
  activeParticipant: ParticipantSession | null;
}

/**
 * Resolves a clear, persistent turn message for the stage and chat.
 */
export function getTurnStatus(
  participants: readonly ParticipantSession[],
  currentParticipantId: string,
  lastBlockParticipantId: string | null | undefined,
): TurnStatus {
  const self = participants.find((p) => p.id === currentParticipantId) ?? null;

  if (participants.length < 2) {
    return {
      mode: "solo",
      label: "Modo solo · cumpra o desafio para erguer blocos",
      isYourTurn: true,
      activeParticipant: self,
    };
  }

  if (!lastBlockParticipantId) {
    return {
      mode: "free",
      label: "Vez livre · quem cumprir o desafio primeiro pontua!",
      isYourTurn: true,
      activeParticipant: null,
    };
  }

  if (lastBlockParticipantId === currentParticipantId) {
    const eligibleOthers = participants.filter((p) => p.id !== lastBlockParticipantId);
    if (eligibleOthers.length === 1 && eligibleOthers[0]) {
      return {
        mode: "waiting",
        label: `Vez de ${eligibleOthers[0].display_name} jogar`,
        isYourTurn: false,
        activeParticipant: eligibleOthers[0],
      };
    }
    return {
      mode: "waiting",
      label: "Aguarde outro jogador pontuar",
      isYourTurn: false,
      activeParticipant: null,
    };
  }

  return {
    mode: "your_turn",
    label:
      participants.length === 2
        ? "Sua vez de jogar!"
        : "Sua vez! (ou de outro colega)",
    isYourTurn: true,
    activeParticipant: self,
  };
}
