import { useEffect, useState } from "react";
import {
<<<<<<< HEAD
  computeParticipantScores,
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
  LANGUAGE_MAP,
  MAX_TOWER_BLOCKS,
  PUPPET_MAP,
  TOWER_SLOTS,
  type LanguageCode,
  type ParticipantSession,
  type TowerBlock,
} from "@/lib/babel";
import type { ActiveSpeech } from "@/hooks/useBabelRoom";
<<<<<<< HEAD
import { PuppetFigure, PuppetHeadAvatar, type RigMotionState } from "./PuppetAvatar";
=======
import { PuppetFigure, type RigMotionState } from "./PuppetAvatar";
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11

interface BabelSceneProps {
  participants: ParticipantSession[];
  currentParticipantId: string;
  viewerLanguage: LanguageCode;
  towerBlocks: TowerBlock[];
  latestBlockId: string | null;
  activeSpeech: ActiveSpeech | null;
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
  towerBlocks,
  latestBlockId,
  activeSpeech,
  translations,
  pendingIds,
  failedIds,
}: BabelSceneProps) {
  const isCapped = towerBlocks.length >= MAX_TOWER_BLOCKS;
  const visibleParticipants = participants.slice(0, STAGE_SPOTS.length);
  const extraCount = Math.max(0, participants.length - STAGE_SPOTS.length);
<<<<<<< HEAD
  const orderedBlocks = [...towerBlocks]
    .sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at))
    .slice(0, MAX_TOWER_BLOCKS);
  const scores = computeParticipantScores(participants, orderedBlocks);
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11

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
      aria-label="Cena teatral da Torre de Babel"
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
            : `${towerBlocks.length} / ${MAX_TOWER_BLOCKS} blocos`}
        </span>
      </div>

      {/* Pure minimalist dark ink stage */}
      <div className="relative w-full bg-background">
        <svg
          viewBox="0 0 640 400"
          className="block h-auto w-full select-none"
          role="img"
          aria-label={`Torre de Babel com ${towerBlocks.length} de ${MAX_TOWER_BLOCKS} blocos e ${participants.length} participantes em cena`}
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

          {/* Hand-inked ghosted tower silhouette guide */}
          <g
            opacity="0.18"
            fill="none"
            stroke="var(--foreground)"
            strokeWidth="1"
            strokeDasharray="4 4"
            strokeLinecap="round"
          >
            <path d="M 256 342 L 256 282 L 384 282 L 384 342" />
            <path d="M 272 282 L 272 210 L 368 210 L 368 282" />
            <path d="M 288 210 L 288 78 L 352 78 L 352 210" />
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

<<<<<<< HEAD
          {/* Placed tower blocks (up to 60) — always stacked sequentially from the bottom base */}
          {orderedBlocks.map((block, index) => {
            const slot = TOWER_SLOTS[index];
=======
          {/* Placed tower blocks (up to 60) — hand-inked outline with puppet color fill */}
          {towerBlocks.slice(0, MAX_TOWER_BLOCKS).map((block) => {
            const slot = TOWER_SLOTS[block.position - 1];
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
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

          {/* Hand-inked crowned summit when tower reaches 60 blocks */}
          {isCapped && (
            <g className="tower-crown-pulse">
              <path
                d="M 286 78 L 354 78 L 344 65 L 296 65 Z"
                fill="var(--background)"
                stroke="var(--noir-gold)"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M 298 65 L 342 65 L 320 41 Z"
                fill="var(--noir-gold)"
                fillOpacity="0.2"
                stroke="var(--noir-gold)"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <line x1="320" y1="30" x2="320" y2="39" stroke="var(--noir-gold)" strokeWidth="1.6" />
              <line x1="305" y1="35" x2="311" y2="41" stroke="var(--noir-gold)" strokeWidth="1.3" />
              <line x1="335" y1="35" x2="329" y2="41" stroke="var(--noir-gold)" strokeWidth="1.3" />
              <text
                x="320"
                y="21"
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

<<<<<<< HEAD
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

=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
      {/* Architectural footer caption */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2 text-xs text-muted-foreground">
        <span>
          {isCapped
            ? "A torre atingiu 60 blocos e foi coroada. A conversa continua aberta."
            : "Cada fala acrescenta um bloco com a cor do personagem à torre."}
        </span>
        {extraCount > 0 && (
          <span className="label-noir text-foreground">+{extraCount} nos bastidores</span>
        )}
      </div>
    </section>
  );
}