import { LogOut, RotateCcw, Trophy } from "lucide-react";
import {
  MAX_TOWER_BLOCKS,
  PUPPET_MAP,
  type ParticipantScoreEntry,
  type WinnerResult,
} from "@/lib/babel";
import { CelebratingPuppetAvatar, PuppetHeadAvatar } from "./PuppetAvatar";

interface WinnerOverlayProps {
  winner: WinnerResult;
  scores: ParticipantScoreEntry[];
  currentParticipantId: string;
  restarting: boolean;
  leaving: boolean;
  onRestart: () => void;
  onLeave: () => void;
}

export function WinnerOverlay({
  winner,
  scores,
  currentParticipantId,
  restarting,
  leaving,
  onRestart,
  onLeave,
}: WinnerOverlayProps) {
  const winnerPuppet = PUPPET_MAP[winner.participant.puppet];
  const isSelf = winner.participant.id === currentParticipantId;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="winner-dialog-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden p-4"
    >
      {/* Closing Left Theater Curtain */}
      <div
        aria-hidden="true"
        className="curtain-panel-left pointer-events-none fixed inset-y-0 left-0 w-1/2 border-r-2 border-noir-gold/70"
        style={{
          background:
            "repeating-linear-gradient(90deg, #3c090c 0px, #581014 26px, #2b0608 52px)",
          boxShadow: "inset -24px 0 48px rgba(0, 0, 0, 0.72)",
        }}
      />

      {/* Closing Right Theater Curtain */}
      <div
        aria-hidden="true"
        className="curtain-panel-right pointer-events-none fixed inset-y-0 right-0 w-1/2 border-l-2 border-noir-gold/70"
        style={{
          background:
            "repeating-linear-gradient(90deg, #2b0608 0px, #581014 26px, #3c090c 52px)",
          boxShadow: "inset 24px 0 48px rgba(0, 0, 0, 0.72)",
        }}
      />

      {/* Centerpiece Spotlight Card */}
      <div className="winner-spotlight-enter noir-panel relative z-10 w-full max-w-lg border-noir-gold/80 bg-background/95 p-6 text-center shadow-2xl sm:p-8">
        <div className="inline-flex items-center gap-2 border border-noir-gold/60 bg-noir-gold/10 px-3 py-1">
          <Trophy className="h-3.5 w-3.5 text-noir-gold" aria-hidden="true" />
          <span className="label-noir text-noir-gold">
            Torre Coroada · {MAX_TOWER_BLOCKS}/{MAX_TOWER_BLOCKS} Blocos
          </span>
        </div>

        <h2
          id="winner-dialog-title"
          className="font-display mt-4 text-3xl font-light text-foreground sm:text-4xl"
        >
          {winner.isTie ? "Vitória no Desempate" : "Grande Vencedor"}
        </h2>

        {/* Celebrating Full Character */}
        <div className="my-4 flex flex-col items-center justify-center">
          <div
            className="relative flex items-center justify-center border border-border/80 bg-card/60 px-8 py-4"
            style={{
              boxShadow: `0 0 42px -12px ${winnerPuppet.cssVar}`,
            }}
          >
            <CelebratingPuppetAvatar
              puppet={winner.participant.puppet}
              accentColor={winnerPuppet.cssVar}
              size={140}
            />
          </div>

          <div className="mt-4 flex items-center justify-center gap-2">
            <span
              className="h-3 w-3 shrink-0"
              style={{ backgroundColor: winnerPuppet.cssVar }}
              aria-hidden="true"
            />
            <span className="text-xl font-semibold text-foreground">
              {winner.participant.display_name}
              {isSelf ? " (Você)" : ""}
            </span>
          </div>
          <p className="label-noir mt-1 text-muted-foreground">{winnerPuppet.name}</p>

          <div className="mt-3 inline-flex items-baseline gap-2 border border-noir-gold/60 bg-card px-5 py-2">
            <span
              className="font-display text-3xl font-semibold tabular-nums"
              style={{ color: winnerPuppet.cssVar }}
            >
              {winner.score}
            </span>
            <span className="label-noir text-foreground">
              {winner.score === 1 ? "ponto" : "pontos"}
            </span>
          </div>
        </div>

        {/* Participant Score Summary */}
        {scores.length > 1 && (
          <div className="mt-4 border-t border-border pt-3">
            <p className="label-noir mb-2 text-muted-foreground">Placar Final</p>
            <div className="flex flex-wrap justify-center gap-2">
              {scores.map(({ participant, score }) => {
                const meta = PUPPET_MAP[participant.puppet];
                return (
                  <div
                    key={participant.id}
                    className="flex items-center gap-1.5 border border-border bg-card/80 px-2.5 py-1 text-xs"
                  >
                    <PuppetHeadAvatar
                      puppet={participant.puppet}
                      accentColor={meta.cssVar}
                      size={20}
                    />
                    <span className="max-w-[90px] truncate text-foreground">
                      {participant.display_name}
                    </span>
                    <span
                      className="font-mono font-bold tabular-nums"
                      style={{ color: meta.cssVar }}
                    >
                      {score}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Actions: Restart or Leave */}
        <div className="mt-6 flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:justify-center">
          <button
            type="button"
            onClick={onRestart}
            disabled={restarting || leaving}
            className="label-noir inline-flex cursor-pointer items-center justify-center gap-2 border border-noir-gold bg-noir-gold px-6 py-3 text-background transition-colors hover:bg-noir-gold/90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>{restarting ? "Reiniciando…" : "Reiniciar"}</span>
          </button>

          <button
            type="button"
            onClick={onLeave}
            disabled={restarting || leaving}
            className="label-noir inline-flex cursor-pointer items-center justify-center gap-2 border border-border bg-card px-6 py-3 text-foreground transition-colors hover:border-foreground/60 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            <span>{leaving ? "Saindo…" : "Sair"}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
