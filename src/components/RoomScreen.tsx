import { useEffect, useRef, useState, type FormEvent } from "react";
import { LogOut, Send, Volume2, VolumeX } from "lucide-react";
import {
  computeParticipantScores,
  computeWinner,
  MAX_MESSAGE_LENGTH,
  PUPPET_MAP,
  type ParticipantSession,
} from "@/lib/babel";
import { playVictorySound } from "@/lib/sound";
import { useBabelRoom } from "@/hooks/useBabelRoom";
import { BabelScene } from "./BabelScene";
import { ChatPanel } from "./ChatPanel";
import { ParticipantsPanel } from "./ParticipantsPanel";
import { WinnerOverlay } from "./WinnerOverlay";

type MobileTab = "cena" | "chat" | "participantes";

interface RoomScreenProps {
  participant: ParticipantSession;
  musicMuted: boolean;
  onToggleMusicMute: () => void;
  onVictoryChange?: (active: boolean) => void;
  onLeave: () => void;
}

export function RoomScreen({
  participant,
  musicMuted,
  onToggleMusicMute,
  onVictoryChange,
  onLeave,
}: RoomScreenProps) {
  const [mobileTab, setMobileTab] = useState<MobileTab>("cena");
  const [quickDraft, setQuickDraft] = useState("");
  const room = useBabelRoom(participant);
  const viewerPuppet = PUPPET_MAP[participant.puppet];
  const winner = computeWinner(room.onlineParticipants, room.towerBlocks);
  const scores = computeParticipantScores(room.onlineParticipants, room.towerBlocks);
  const victoryPlayedRef = useRef(false);

  useEffect(() => {
    const isVictory = Boolean(winner);
    onVictoryChange?.(isVictory);
    if (isVictory && !victoryPlayedRef.current) {
      victoryPlayedRef.current = true;
      if (!musicMuted) {
        playVictorySound();
      }
    } else if (!isVictory) {
      victoryPlayedRef.current = false;
    }
  }, [winner, musicMuted, onVictoryChange]);

  useEffect(() => {
    return () => {
      onVictoryChange?.(false);
    };
  }, [onVictoryChange]);

  async function handleQuickSend(e: FormEvent) {
    e.preventDefault();
    if (room.sending || quickDraft.trim().length === 0) return;
    const res = await room.sendMessage(quickDraft);
    if (res.ok) setQuickDraft("");
  }

  async function handleLeaveClick() {
    if (room.leaving) return;
    await room.leaveRoom();
    onLeave();
  }

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden bg-background">
      {/* Top poster marquee header */}
      <header className="border-b border-border bg-card/90 px-3 py-2.5 sm:px-6">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
          <div className="flex min-w-0 items-baseline gap-3">
            <h1 className="font-display truncate text-base font-normal leading-none tracking-[0.08em] text-foreground sm:text-2xl sm:tracking-[0.14em]">
              TORRE CÊNICA
            </h1>
            <span className="label-noir hidden text-muted-foreground sm:inline">
              Sala Principal
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-4">
            <div className="flex items-center gap-2 border border-border bg-background px-2.5 py-1">
              <span
                className="h-2.5 w-2.5 shrink-0"
                style={{ backgroundColor: viewerPuppet.cssVar }}
                aria-hidden="true"
              />
              <span className="max-w-[110px] truncate text-xs font-medium text-foreground sm:max-w-[180px]">
                {participant.display_name}
              </span>
              <span className="label-noir hidden text-muted-foreground sm:inline">
                {viewerPuppet.name}
              </span>
            </div>

            <button
              type="button"
              onClick={onToggleMusicMute}
              aria-pressed={musicMuted}
              aria-label={musicMuted ? "Ativar música" : "Mutar música"}
              title={musicMuted ? "Ativar música" : "Mutar música"}
              className={`label-noir inline-flex cursor-pointer items-center gap-1.5 border px-2.5 py-1.5 transition-colors ${
                musicMuted
                  ? "border-noir-red/60 bg-background text-noir-red hover:border-noir-red"
                  : "border-border bg-background text-muted-foreground hover:border-foreground/60 hover:text-foreground"
              }`}
            >
              {musicMuted ? (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {musicMuted ? "Mutado" : "Mutar"}
              </span>
            </button>

            <button
              type="button"
              onClick={handleLeaveClick}
              disabled={room.leaving}
              className="label-noir inline-flex cursor-pointer items-center gap-1.5 border border-border bg-background px-2.5 py-1.5 text-muted-foreground transition-colors hover:border-foreground/60 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {room.leaving ? "Saindo…" : "Sair"}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile segmented control */}
      <nav
        aria-label="Áreas da sala"
        className="border-b border-border bg-card px-3 py-2 lg:hidden"
      >
        <div className="grid grid-cols-3 border border-border bg-background">
          {(
            [
              { id: "cena", label: "Cena" },
              { id: "chat", label: `Chat (${room.messages.length})` },
              { id: "participantes", label: `Pessoas (${room.onlineParticipants.length})` },
            ] as const
          ).map((tab) => {
            const active = mobileTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setMobileTab(tab.id)}
                aria-pressed={active}
                className={`label-noir cursor-pointer py-2 text-center transition-colors ${
                  active
                    ? "bg-noir-red text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main three-area stage */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-3 py-3 sm:px-6 sm:py-4">
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left hero column: Scene + Participants */}
          <div className="flex flex-col gap-4 lg:col-span-7">
            <div className={mobileTab === "cena" ? "block" : "hidden lg:block"}>
              <BabelScene
                participants={room.onlineParticipants}
                currentParticipantId={participant.id}
                viewerLanguage={participant.language}
                towerBlocks={room.towerBlocks}
                latestBlockId={room.latestBlockId}
                activeSpeech={room.activeSpeech}
                currentChallenge={room.currentChallenge}
                challengeIndex={room.challengeIndex}
                isBonusRound={room.isBonusRound}
                lastBlockParticipantId={room.lastBlockParticipantId}
                translations={room.translations}
                pendingIds={room.pendingIds}
                failedIds={room.failedIds}
              />

              {/* Quick mobile message composer below the scene so users can watch puppets act live */}
              <form
                onSubmit={handleQuickSend}
                className="noir-panel mt-3 flex items-center gap-2 p-2.5 lg:hidden"
              >
                <label htmlFor="babel-scene-quick-input" className="sr-only">
                  Enviar mensagem rápida
                </label>
                <input
                  id="babel-scene-quick-input"
                  type="text"
                  maxLength={MAX_MESSAGE_LENGTH}
                  value={quickDraft}
                  onChange={(e) => setQuickDraft(e.target.value)}
                  placeholder="Fale no palco…"
                  className="min-w-0 flex-1 border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:border-noir-gold focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={room.sending || quickDraft.trim().length === 0}
                  aria-label="Enviar mensagem"
                  className="label-noir inline-flex shrink-0 cursor-pointer items-center border border-noir-red bg-noir-red px-3.5 py-2 text-primary-foreground disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </form>
            </div>

            <div className={mobileTab === "participantes" ? "block" : "hidden lg:block"}>
              <ParticipantsPanel
                participants={room.onlineParticipants}
                currentParticipantId={participant.id}
              />
            </div>
          </div>

          {/* Right column: Real-time chat */}
          <div
            className={`lg:col-span-5 ${
              mobileTab === "chat" ? "block" : "hidden lg:block"
            }`}
          >
            <ChatPanel
              messages={room.messages}
              currentParticipantId={participant.id}
              viewerLanguage={participant.language}
              currentChallenge={room.currentChallenge}
              isBonusRound={room.isBonusRound}
              onlineCount={room.onlineParticipants.length}
              lastBlockParticipantId={room.lastBlockParticipantId}
              towerBlockCount={room.towerBlocks.length}
              messageMeta={room.messageMeta}
              translations={room.translations}
              pendingIds={room.pendingIds}
              failedIds={room.failedIds}
              loading={room.loadingRoom}
              sending={room.sending}
              onSend={room.sendMessage}
              onApplaud={(messageId) => {
                void room.applaudMessage(messageId);
              }}
            />
          </div>
        </div>
      </main>

      {winner && (
        <WinnerOverlay
          winner={winner}
          scores={scores}
          currentParticipantId={participant.id}
          restarting={room.restarting}
          leaving={room.leaving}
          onRestart={() => {
            void room.restartRound();
          }}
          onLeave={() => {
            void handleLeaveClick();
          }}
        />
      )}
    </div>
  );
}
