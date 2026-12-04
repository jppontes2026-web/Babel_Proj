import { useEffect, useState } from "react";
import { HandHeart, Sparkles, ThumbsDown } from "lucide-react";
import {
  computeParticipantScores,
  getTurnStatus,
  LANGUAGE_MAP,
  MAX_TOWER_BLOCKS,
  PUPPET_MAP,
  TOWER_SLOTS,
  type BabelMessage,
  type LanguageCode,
  type ParticipantSession,
  type StageChallenge,
  type TowerBlock,
} from "@/lib/babel";
import type { ActiveSpeech, MessageBlockMeta } from "@/hooks/useBabelRoom";
import { PuppetFigure, PuppetHeadAvatar, type RigMotionState } from "./PuppetAvatar";

interface BabelSceneProps {
  participants: ParticipantSession[];
  currentParticipantId: string;
  viewerLanguage: LanguageCode;
  messages: BabelMessage[];
  messageMeta: Record<string, MessageBlockMeta>;
  onApplaud: (messageId: string) => void;
  onBoo: (messageId: string) => void;
  towerBlocks: TowerBlock[];
  latestBlockId: string | null;
  activeSpeech: ActiveSpeech | null;
  currentChallenge: StageChallenge;
  challengeIndex: number;
  isBonusRound: boolean;
  lastBlockParticipantId: string | null;
  translations: Record<string, Partial<Record<LanguageCode, string>>>;
  pendingIds: Set<string>;
  failedIds: Set<string>;
}

type WalkPhase = "idle" | "approaching" | "gesturing" | "returning";

const STAGE_SPOTS: ReadonlyArray<{ x: number; side: "left" | "right" }> = [
  { x: 162, side: "left" },
  { x: 478, side: "right" },
  { x: 96, side: "left" },
  { x: 544, side: "right" },
  { x: 205, side: "left" },
  { x: 435, side: "right" },
  { x: 58, side: "left" },
  { x: 582, side: "right" },
  { x: 132, side: "left" },
  { x: 508, side: "right" },
];

function truncateSpeech(text: string, max = 92): string {
  return text.length <= max ? text : `${text.slice(0, max - 1).trimEnd()}…`;
}

export function BabelScene({
  participants,
  currentParticipantId,
  viewerLanguage,
  messages,
  messageMeta,
  onApplaud,
  onBoo,
  towerBlocks,
  latestBlockId,
  activeSpeech,
  currentChallenge,
  challengeIndex,
  isBonusRound,
  lastBlockParticipantId,
  translations,
  pendingIds,
  failedIds,
}: BabelSceneProps) {
  const isCapped = towerBlocks.length >= MAX_TOWER_BLOCKS;
  const visibleParticipants = participants.slice(0, STAGE_SPOTS.length);
  const extraCount = Math.max(0, participants.length - STAGE_SPOTS.length);
  const orderedBlocks = [...towerBlocks]
    .sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at))
    .slice(0, MAX_TOWER_BLOCKS);
  const scores = computeParticipantScores(participants, orderedBlocks);
  const turnStatus = getTurnStatus(participants, currentParticipantId, lastBlockParticipantId);
  const voteMessages = messages.filter((message) => {
    const meta = messageMeta[message.id];
    if (meta?.status === "pending_applause") {
      return meta.challengeIndex === challengeIndex;
    }
    return (
      meta?.status === "awarded" &&
      participants.length >= 3 &&
      message.participant_id !== currentParticipantId &&
      !meta.applaudedBy.includes(currentParticipantId) &&
      towerBlocks.length < MAX_TOWER_BLOCKS
    );
  });

  // Multi-phase bipedal walk -> gesture -> walk-back controller
  const [walkState, setWalkState] = useState<{
    messageId: string | null;
    participantId: string | null;
    phase: WalkPhase;
  }>({ messageId: null, participantId: null, phase: "idle" });

  useEffect(() => {
    if (!activeSpeech) {
      setWalkState({ messageId: null, participantId: null, phase: "idle" });
      return;
    }

    const { messageId, participantId } = activeSpeech;
    setWalkState({ messageId, participantId, phase: "approaching" });

    const tGesture = setTimeout(() => {
      setWalkState((cur) =>
        cur.messageId === messageId ? { ...cur, phase: "gesturing" } : cur,
      );
    }, 920);

    const tReturn = setTimeout(() => {
      setWalkState((cur) =>
        cur.messageId === messageId ? { ...cur, phase: "returning" } : cur,
      );
    }, 4550);

    const tIdle = setTimeout(() => {
      setWalkState((cur) =>
        cur.messageId === messageId
          ? { messageId: null, participantId: null, phase: "idle" }
          : cur,
      );
    }, 5500);

    return () => {
      clearTimeout(tGesture);
      clearTimeout(tReturn);
      clearTimeout(tIdle);
    };
  }, [activeSpeech]);

  // Resolve speech balloon text in viewer's language
  let balloonText: string | null = null;
  let balloonPending = false;
  if (activeSpeech) {
    const isOwn = activeSpeech.participantId === currentParticipantId;
    const sameLang = activeSpeech.sourceLanguage === viewerLanguage;
    if (isOwn || sameLang) {
      balloonText = activeSpeech.originalText;
    } else {
      const translated = translations[activeSpeech.messageId]?.[viewerLanguage];
      if (translated) {
        balloonText = translated;
      } else if (failedIds.has(activeSpeech.messageId)) {
        balloonText = activeSpeech.originalText;
      } else if (pendingIds.has(activeSpeech.messageId)) {
        balloonPending = true;
        balloonText = "Traduzindo…";
      } else {
        balloonText = activeSpeech.originalText;
      }
    }
  }

  const speakingIndex = activeSpeech
    ? visibleParticipants.findIndex((p) => p.id === activeSpeech.participantId)
    : -1;
  const speakingSpot = speakingIndex >= 0 ? STAGE_SPOTS[speakingIndex] : null;

  return (
    <section
      aria-label="Cena teatral da TORRE CÊNICA"
      className="noir-panel relative flex flex-col overflow-hidden"
    >
      {/* Minimalist ink stage header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="h-2 w-2 rounded-full bg-foreground" aria-hidden="true" />
          <span className="label-noir text-foreground">Cena · Sala Principal</span>
        </div>
        <span className="label-noir text-noir-gold">
          {isCapped
            ? `Torre Completa · ${MAX_TOWER_BLOCKS}/${MAX_TOWER_BLOCKS}`
            : `${orderedBlocks.length} / ${MAX_TOWER_BLOCKS} blocos`}
        </span>
      </div>

      {/* Stage Challenge + Persistent Turn Banner */}
      {!isCapped && (
        <>
          <div
            aria-label="Desafio atual do palco"
            className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-[#302719] px-4 py-2"
          >
            <div className="flex min-w-0 items-center gap-2">
              <span className="label-noir shrink-0 text-noir-gold">
                Desafio #{challengeIndex + 1}
              </span>
              <span className="truncate text-xs font-semibold text-foreground sm:text-sm">
                {currentChallenge.label}
              </span>
            </div>
            {isBonusRound && (
              <span className="label-noir inline-flex items-center gap-1 border border-noir-gold bg-noir-gold/15 px-2 py-0.5 text-noir-gold">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                Bônus ×2 blocos
              </span>
            )}
          </div>

          <div
            aria-label="Quadro de vez do jogador"
            aria-live="polite"
            className={`m-2.5 flex items-center justify-between gap-3 border-2 px-3.5 py-2.5 ${
              turnStatus.mode === "your_turn"
                ? "border-noir-gold bg-noir-gold/20 text-noir-gold"
                : turnStatus.mode === "waiting"
                  ? "border-foreground/45 bg-card text-foreground"
                  : "border-noir-gold/50 bg-card/70 text-foreground"
            }`}
          >
            <div className="flex min-w-0 items-center gap-2.5">
              {turnStatus.activeParticipant ? (
                <PuppetHeadAvatar
                  puppet={turnStatus.activeParticipant.puppet}
                  accentColor={PUPPET_MAP[turnStatus.activeParticipant.puppet].cssVar}
                  size={28}
                  className="shrink-0"
                />
              ) : (
                <span
                  className="h-3 w-3 shrink-0 bg-noir-gold"
                  aria-hidden="true"
                />
              )}
              <div className="min-w-0">
                <p className="label-noir text-[10px] opacity-80">
                  {turnStatus.mode === "waiting" ? "Vez do outro jogador" : "Vez atual"}
                </p>
                <p className="truncate text-sm font-bold leading-tight">
                  {turnStatus.label}
                </p>
              </div>
            </div>
            <span
              className={`label-noir shrink-0 border px-2 py-1 text-[10px] ${
                turnStatus.isYourTurn
                  ? "border-noir-gold bg-noir-gold text-background"
                  : "border-border bg-background text-muted-foreground"
              }`}
            >
              {turnStatus.isYourTurn ? "Pode responder" : "Aguarde"}
            </span>
          </div>
        </>
      )}

      {voteMessages.length > 0 && !isCapped && (
        <section
          aria-label="Aplausos e vaias do palco"
          className="border-b border-border bg-card/70 px-3 py-3 sm:px-4"
        >
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1">
            <h2 className="label-noir text-foreground">Decisão do palco</h2>
            <p className="text-[11px] text-muted-foreground">
              Vaia não pontua e passa a vez ao próximo jogador.
            </p>
          </div>
          <div className="space-y-2">
            {voteMessages.map((message) => {
              const meta = messageMeta[message.id];
              if (!meta) return null;
              const isOwn = message.participant_id === currentParticipantId;
              const hasAlreadyApplauded = meta.applaudedBy.includes(currentParticipantId);
              const translated =
                message.source_language === viewerLanguage
                  ? message.original_text
                  : translations[message.id]?.[viewerLanguage] ?? message.original_text;

              return (
                <article
                  key={message.id}
                  className="flex flex-col gap-2 border border-border bg-background px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="label-noir text-[10px] text-muted-foreground">
                      {message.sender?.display_name ?? "Visitante"}
                      {isOwn ? " · sua fala" : ""}
                    </p>
                    <p className="break-words text-sm text-foreground">{translated}</p>
                  </div>
                  {meta.status === "pending_applause" &&
                    (isOwn ? (
                      <span className="shrink-0 text-[11px] text-muted-foreground">
                        Aguardando a decisão da sala
                      </span>
                    ) : (
                      <div className="flex shrink-0 flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onApplaud(message.id)}
                          disabled={hasAlreadyApplauded}
                          className="label-noir inline-flex cursor-pointer items-center gap-1.5 border border-noir-gold/80 bg-noir-gold/15 px-2.5 py-1.5 text-[10px] text-noir-gold transition-colors hover:bg-noir-gold hover:text-background disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <HandHeart className="h-3 w-3" aria-hidden="true" />
                          {meta.isBonus ? "Aplaudir (+2)" : "Aplaudir (+1)"}
                        </button>
                        <button
                          type="button"
                          onClick={() => onBoo(message.id)}
                          className="label-noir inline-flex cursor-pointer items-center gap-1.5 border border-border px-2.5 py-1.5 text-[10px] text-muted-foreground transition-colors hover:border-noir-red hover:text-noir-red"
                        >
                          <ThumbsDown className="h-3 w-3" aria-hidden="true" />
                          Vaiar · passa a vez
                        </button>
                      </div>
                    ))}
                  {meta.status === "awarded" && (
                    <button
                      type="button"
                      onClick={() => onApplaud(message.id)}
                      className="label-noir inline-flex shrink-0 cursor-pointer items-center gap-1.5 border border-noir-gold/80 bg-noir-gold/15 px-2.5 py-1.5 text-[10px] text-noir-gold transition-colors hover:bg-noir-gold hover:text-background"
                    >
                      <HandHeart className="h-3 w-3" aria-hidden="true" />
                      Ovacionar (+1 bônus)
                    </button>
                  )}
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Pure minimalist dark ink stage */}
      <div className="relative w-full bg-background">
        <svg
          viewBox="0 0 640 400"
          className="block h-auto w-full select-none"
          role="img"
          aria-label={`TORRE CÊNICA com ${towerBlocks.length} de ${MAX_TOWER_BLOCKS} blocos e ${participants.length} participantes em cena`}
        >
          {/* Stark matte dark void */}
          <rect x="0" y="0" width="640" height="400" fill="var(--background)" />

          {/* Subtle hand-drawn ground horizon */}
          <path
            d="M 24 352 Q 170 350.5 320 352 T 616 351.2"
            fill="none"
            stroke="var(--foreground)"
            strokeOpacity="0.22"
            strokeWidth="1.4"
            strokeLinecap="round"
          />

          {/* Hand-inked ghosted 10-block pyramid silhouette guide */}
          <g
            opacity="0.18"
            fill="none"
            stroke="var(--foreground)"
            strokeWidth="1"
            strokeDasharray="4 4"
            strokeLinecap="round"
          >
            <path d="M 244 342 L 244 314 L 396 314 L 396 342" />
            <path d="M 263 314 L 263 284 L 377 284 L 377 314" />
            <path d="M 282 284 L 282 254 L 358 254 L 358 284" />
            <path d="M 301 254 L 301 224 L 339 224 L 339 254" />
          </g>

          {/* Minimalist hand-inked tower base & ground shadow smear */}
          <path
            d="M 218 355 C 254 350, 386 350, 422 355 C 392 360, 248 360, 218 355 Z"
            fill="var(--foreground)"
            fillOpacity="0.14"
          />
          <path
            d="M 242 343 L 398 342.4 L 399 352.5 L 241 352.8 Z"
            fill="var(--background)"
            stroke="var(--foreground)"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />

          {/* Placed tower blocks (up to 60) — always stacked sequentially from the bottom base */}
          {orderedBlocks.map((block, index) => {
            const slot = TOWER_SLOTS[index];
            if (!slot) return null;
            const blockColor = block.puppet
              ? PUPPET_MAP[block.puppet].cssVar
              : LANGUAGE_MAP[block.language].cssVar;
            const isLatest = block.id === latestBlockId;
            return (
              <g
                key={block.id}
                className={isLatest ? "tower-block-enter" : undefined}
              >
                <rect
                  x={slot.x}
                  y={slot.y}
                  width={slot.width}
                  height={slot.height}
                  rx="0.6"
                  fill={blockColor}
                  stroke="var(--foreground)"
                  strokeOpacity="0.78"
                  strokeWidth="1.15"
                />
                <line
                  x1={slot.x + 3}
                  y1={slot.y + slot.height - 2.2}
                  x2={slot.x + slot.width - 3}
                  y2={slot.y + slot.height - 2.2}
                  stroke="var(--background)"
                  strokeOpacity="0.35"
                  strokeWidth="1"
                />
              </g>
            );
          })}

          {/* Hand-inked crowned summit when tower reaches 10 blocks */}
          {isCapped && (
            <g className="tower-crown-pulse">
              <path
                d="M 294 224 L 346 224 L 338 211 L 302 211 Z"
                fill="var(--background)"
                stroke="var(--noir-gold)"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M 304 211 L 336 211 L 320 187 Z"
                fill="var(--noir-gold)"
                fillOpacity="0.2"
                stroke="var(--noir-gold)"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <line x1="320" y1="176" x2="320" y2="185" stroke="var(--noir-gold)" strokeWidth="1.6" />
              <line x1="305" y1="181" x2="311" y2="187" stroke="var(--noir-gold)" strokeWidth="1.3" />
              <line x1="335" y1="181" x2="329" y2="187" stroke="var(--noir-gold)" strokeWidth="1.3" />
              <text
                x="320"
                y="167"
                textAnchor="middle"
                fill="var(--noir-gold)"
                fontSize="8.5"
                fontWeight="700"
                letterSpacing="2.2"
              >
                TORRE COROADA
              </text>
            </g>
          )}

          {/* Articulated characters on stage */}
          {visibleParticipants.map((person, index) => {
            const spot = STAGE_SPOTS[index];
            if (!spot) return null;

            const isActor = walkState.participantId === person.id;
            const phase: WalkPhase = isActor ? walkState.phase : "idle";
            const atTower = phase === "approaching" || phase === "gesturing";
            const targetX = spot.side === "left" ? 214 : 426;
            const walkOffset = atTower ? targetX - spot.x : 0;

            // Natural facing direction: face tower when idle/approaching/gesturing, face home when walking back
            const inwardFacing: "left" | "right" = spot.side === "left" ? "right" : "left";
            const outwardFacing: "left" | "right" = spot.side === "left" ? "left" : "right";
            const facing: "left" | "right" =
              phase === "returning" ? outwardFacing : inwardFacing;

            let motionState: RigMotionState = "idle";
            if (phase === "approaching" || phase === "returning") {
              motionState = "walking";
            } else if (phase === "gesturing" && activeSpeech) {
              motionState = activeSpeech.gesture;
            }

            const puppetMeta = PUPPET_MAP[person.puppet];

            return (
              <g
                key={person.id}
                className="puppet-walker"
                style={{
                  transform: `translateX(${walkOffset}px)`,
                  transition: "transform 920ms linear",
                }}
              >
                {/* Full articulated character standing cleanly on floor line (y=351) */}
                <g transform={`translate(${spot.x - 32.4}, 256) scale(0.72)`}>
                  <PuppetFigure
                    puppet={person.puppet}
                    accentColor={puppetMeta.cssVar}
                    motionState={motionState}
                    facing={facing}
                    phaseOffsetSec={(index % 5) * 0.85}
                  />
                </g>

                {/* Minimalist nameplate below feet */}
                <g transform={`translate(${spot.x}, 373)`}>
                  <circle cx="-26" cy="-1" r="2.8" fill={puppetMeta.cssVar} />
                  <text
                    x="4"
                    y="2.5"
                    textAnchor="middle"
                    fill={person.id === currentParticipantId ? "var(--foreground)" : "var(--muted-foreground)"}
                    fontSize="8.8"
                    fontWeight={person.id === currentParticipantId ? "600" : "400"}
                    letterSpacing="0.8"
                  >
                    {person.display_name.length > 10
                      ? `${person.display_name.slice(0, 9)}…`
                      : person.display_name}
                  </text>
                </g>
              </g>
            );
          })}
        </svg>

        {/* Minimalist hand-inked speech balloon */}
        {activeSpeech && balloonText && (
          <div
            className={`speech-balloon-enter pointer-events-none absolute top-4 z-20 max-w-[82%] sm:max-w-[54%] ${
              speakingSpot?.side === "right"
                ? "right-3 sm:right-6"
                : speakingSpot?.side === "left"
                  ? "left-3 sm:left-6"
                  : "left-1/2 -translate-x-1/2"
            }`}
            aria-live="polite"
          >
            <div className="border border-foreground/85 bg-background/95 px-3.5 py-2.5">
              <div className="flex items-center gap-2">
                <span
                  className="h-2 w-2 shrink-0"
                  style={{
                    backgroundColor: activeSpeech.puppet
                      ? PUPPET_MAP[activeSpeech.puppet].cssVar
                      : LANGUAGE_MAP[activeSpeech.sourceLanguage].cssVar,
                  }}
                />
                <span className="label-noir text-foreground">{activeSpeech.senderName}</span>
              </div>
              <p
                className={`mt-1 text-xs leading-snug sm:text-sm ${
                  balloonPending ? "italic text-muted-foreground" : "text-foreground"
                }`}
              >
                “{truncateSpeech(balloonText)}”
              </p>
            </div>
          </div>
        )}

        <div className="pointer-events-none absolute inset-0 noir-vignette" aria-hidden="true" />
      </div>

      {/* Live participant scoreboard at the bottom of the stage */}
      <div
        aria-label="Placar dos participantes"
        className="border-t border-border bg-card/60 px-4 py-2.5"
      >
        <div className="flex flex-wrap items-center gap-2">
          {scores.map(({ participant: person, score }) => {
            const puppetMeta = PUPPET_MAP[person.puppet];
            const isSelf = person.id === currentParticipantId;
            return (
              <div
                key={person.id}
                className={`flex items-center gap-2 border bg-background/85 px-2.5 py-1 ${
                  isSelf ? "border-noir-gold/70" : "border-border"
                }`}
              >
                <PuppetHeadAvatar
                  puppet={person.puppet}
                  accentColor={puppetMeta.cssVar}
                  size={26}
                  className="shrink-0"
                />
                <span className="max-w-[110px] truncate text-xs font-medium text-foreground">
                  {person.display_name}
                </span>
                <span
                  className="border-l border-border pl-2 font-mono text-xs font-bold tabular-nums"
                  style={{ color: puppetMeta.cssVar }}
                >
                  {score}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Architectural footer caption */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2 text-xs text-muted-foreground">
        <span>
          {isCapped
            ? `A torre atingiu ${MAX_TOWER_BLOCKS} blocos e foi coroada.`
            : participants.length >= 2
              ? "Cumpra o desafio com uma frase real e receba aplausos da sala para subir blocos."
              : "Cumpra o desafio com uma frase real para erguer blocos (com 2+ pessoas exige aplauso e turno)."}
        </span>
        {extraCount > 0 && (
          <span className="label-noir text-foreground">+{extraCount} nos bastidores</span>
        )}
      </div>
    </section>
  );
}
