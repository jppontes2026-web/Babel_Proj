import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, HandHeart, Send, Sparkles, ThumbsDown } from "lucide-react";
import {
  evaluateMessageForBlock,
  getTurnStatus,
  LANGUAGE_MAP,
  MAX_MESSAGE_LENGTH,
  MAX_TOWER_BLOCKS,
  PUPPET_MAP,
  shouldTranslateForViewer,
  type BabelMessage,
  type LanguageCode,
  type ParticipantSession,
  type StageChallenge,
} from "@/lib/babel";
import type { MessageBlockMeta } from "@/hooks/useBabelRoom";

interface ChatPanelProps {
  messages: BabelMessage[];
  participants: ParticipantSession[];
  currentParticipantId: string;
  viewerLanguage: LanguageCode;
  currentChallenge: StageChallenge;
  challengeIndex: number;
  isBonusRound: boolean;
  onlineCount: number;
  lastBlockParticipantId: string | null;
  towerBlockCount: number;
  messageMeta: Record<string, MessageBlockMeta>;
  translations: Record<string, Partial<Record<LanguageCode, string>>>;
  pendingIds: Set<string>;
  failedIds: Set<string>;
  loading: boolean;
  sending: boolean;
  onSend: (text: string) => Promise<{ ok: boolean; error?: string }>;
  onApplaud: (messageId: string) => void;
  onBoo: (messageId: string) => void;
}

function formatTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function ChatPanel({
  messages,
  participants,
  currentParticipantId,
  viewerLanguage,
  currentChallenge,
  challengeIndex,
  isBonusRound,
  onlineCount,
  lastBlockParticipantId,
  towerBlockCount,
  messageMeta,
  translations,
  pendingIds,
  failedIds,
  loading,
  sending,
  onSend,
  onApplaud,
  onBoo,
}: ChatPanelProps) {
  const [draft, setDraft] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "auto" });
  }, [messages.length]);

  const previousOwnMessage = [...messages]
    .reverse()
    .find((m) => m.participant_id === currentParticipantId)?.original_text;

  const draftEvaluation =
    draft.trim().length > 0
      ? evaluateMessageForBlock({
          text: draft,
          participantId: currentParticipantId,
          previousOwnMessage,
          onlineParticipantCount: onlineCount,
          lastBlockParticipantId,
          challenge: currentChallenge,
          currentBlockCount: towerBlockCount,
        })
      : null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (sending) return;
    const result = await onSend(draft);
    if (result.ok) {
      setDraft("");
      setInputError(null);
    } else {
      setInputError(result.error ?? "Não foi possível enviar.");
    }
  }

  const viewerLangMeta = LANGUAGE_MAP[viewerLanguage];
  const turnStatus = getTurnStatus(participants, currentParticipantId, lastBlockParticipantId);

  return (
    <section
      aria-label="Chat em tempo real"
      className="noir-panel flex h-[380px] flex-col sm:h-[420px] lg:h-[calc(100vh-6.5rem)]"
    >
      {/* Panel header */}
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
        <span className="label-noir text-foreground">Chat ao Vivo</span>
        <span
          className={`label-noir truncate px-2 py-0.5 text-[10px] ${
            turnStatus.mode === "your_turn"
              ? "border border-noir-gold/70 bg-noir-gold/15 text-noir-gold"
              : turnStatus.mode === "waiting"
                ? "border border-border bg-background text-foreground"
                : "text-muted-foreground"
          }`}
        >
          {turnStatus.label}
        </span>
      </div>

      {/* Messages feed */}
      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-4">
        {loading ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            Carregando histórico da sala…
          </p>
        ) : messages.length === 0 ? (
          <div className="border border-dashed border-border px-4 py-8 text-center">
            <p className="font-display text-xl text-foreground">O palco está em silêncio</p>
            <p className="mt-1.5 text-xs text-muted-foreground">
              Envie a primeira mensagem. Cada fala aciona seu personagem no palco e ergue um bloco colorido na torre.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isOwn = msg.participant_id === currentParticipantId;
            const sourceMeta = LANGUAGE_MAP[msg.source_language];
            const senderPuppet = msg.sender?.puppet ? PUPPET_MAP[msg.sender.puppet] : null;
            const senderColor = senderPuppet?.cssVar ?? sourceMeta.cssVar;
            const needsTranslation =
              !isOwn && shouldTranslateForViewer(msg.source_language, viewerLanguage);
            const translatedText = translations[msg.id]?.[viewerLanguage];
            const isPending = needsTranslation && !translatedText && pendingIds.has(msg.id);
            const hasFailed = needsTranslation && !translatedText && failedIds.has(msg.id);

            return (
              <article
                key={msg.id}
                className={`border bg-background/85 px-3.5 py-2.5 ${
                  isOwn ? "border-noir-gold/60" : "border-border"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 shrink-0"
                      style={{ backgroundColor: senderColor }}
                      aria-hidden="true"
                    />
                    <span className="truncate text-xs font-semibold text-foreground">
                      {msg.sender?.display_name ?? "Visitante"}
                      {isOwn ? " (Você)" : ""}
                    </span>
                    {senderPuppet && (
                      <span className="label-noir text-muted-foreground">
                        {senderPuppet.name}
                      </span>
                    )}
                  </div>
                  <time className="shrink-0 text-[11px] text-muted-foreground">
                    {formatTime(msg.created_at)}
                  </time>
                </div>

                {needsTranslation ? (
                  <div className="mt-1.5 space-y-1.5">
                    {translatedText ? (
                      <p className="break-words text-sm leading-relaxed text-foreground">
                        {translatedText}
                      </p>
                    ) : isPending ? (
                      <p className="text-xs italic text-noir-gold">
                        Traduzindo para {viewerLangMeta.labelPt}…
                      </p>
                    ) : hasFailed ? (
                      <p className="text-xs text-muted-foreground">
                        Tradução indisponível no momento — exibindo original.
                      </p>
                    ) : (
                      <p className="text-xs italic text-muted-foreground">
                        Preparando tradução…
                      </p>
                    )}
                    <p className="break-words border-t border-border/70 pt-1.5 text-xs text-muted-foreground">
                      <span className="label-noir mr-1.5 text-muted-foreground/80">
                        Original ({sourceMeta.code}):
                      </span>
                      {msg.original_text}
                    </p>
                  </div>
                ) : (
                  <p className="mt-1.5 break-words text-sm leading-relaxed text-foreground">
                    {msg.original_text}
                  </p>
                )}

                {(() => {
                  const meta = messageMeta[msg.id];
                  if (!meta) return null;
                  const alreadyApplauded = meta.applaudedBy.includes(currentParticipantId);
                  const canApplaudPending =
                    meta.status === "pending_applause" &&
                    meta.challengeIndex === challengeIndex &&
                    !isOwn &&
                    !alreadyApplauded &&
                    towerBlockCount < MAX_TOWER_BLOCKS;
                  const canBooPending =
                    meta.status === "pending_applause" &&
                    meta.challengeIndex === challengeIndex &&
                    !isOwn;
                  const canOvateExtra =
                    meta.status === "awarded" &&
                    !isOwn &&
                    !alreadyApplauded &&
                    onlineCount >= 3 &&
                    towerBlockCount < MAX_TOWER_BLOCKS;

                  return (
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-border/60 pt-1.5">
                      {meta.status === "chat_only" && (
                        <span className="text-[11px] text-muted-foreground">
                          Só conversa · {meta.reason ?? "não pontuou"}
                        </span>
                      )}

                      {meta.status === "pending_applause" && (
                        <span className="inline-flex items-center gap-1 text-[11px] text-noir-gold">
                          <Sparkles className="h-3 w-3" aria-hidden="true" />
                          {isOwn
                            ? "Cumpriu o desafio · aguardando aplauso da sala"
                            : `Válida · vale ${meta.isBonus ? "2 blocos" : "1 bloco"}`}
                        </span>
                      )}

                      {meta.status === "awarded" && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-noir-gold">
                          <Check className="h-3 w-3" aria-hidden="true" />
                          +{meta.blocksAwarded}{" "}
                          {meta.blocksAwarded === 1 ? "bloco" : "blocos"}
                          {meta.applaudedBy.length > 0 &&
                            ` · ${meta.applaudedBy.length} ${
                              meta.applaudedBy.length === 1 ? "aplauso" : "aplausos"
                            }`}
                        </span>
                      )}

                      {meta.status === "booed" && (
                        <span className="text-[11px] text-muted-foreground">
                          Vaiada · rodada avançada sem pontuar
                        </span>
                      )}

                      {(canApplaudPending || canOvateExtra || canBooPending) && (
                        <div className="flex flex-wrap gap-2">
                          {(canApplaudPending || canOvateExtra) && (
                            <button
                              type="button"
                              onClick={() => onApplaud(msg.id)}
                              className="label-noir inline-flex cursor-pointer items-center gap-1.5 border border-noir-gold/80 bg-noir-gold/15 px-2.5 py-1 text-[10px] text-noir-gold transition-colors hover:bg-noir-gold hover:text-background"
                            >
                              <HandHeart className="h-3 w-3" aria-hidden="true" />
                              <span>
                                {canApplaudPending
                                  ? meta.isBonus
                                    ? "Aplaudir (+2 blocos)"
                                    : "Aplaudir (+1 bloco)"
                                  : "Ovacionar (+1 bônus)"}
                              </span>
                            </button>
                          )}
                          {canBooPending && (
                            <button
                              type="button"
                              onClick={() => onBoo(msg.id)}
                              className="label-noir inline-flex cursor-pointer items-center gap-1.5 border border-border px-2.5 py-1 text-[10px] text-muted-foreground transition-colors hover:border-noir-red hover:text-noir-red"
                            >
                              <ThumbsDown className="h-3 w-3" aria-hidden="true" />
                              <span>Vaiar · próxima rodada</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })()}
              </article>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Composer */}
      <form onSubmit={handleSubmit} className="border-t border-border bg-background/80 p-3">
        {draftEvaluation && (
          <div className="mb-2 flex items-center justify-between gap-2 text-[11px]">
            <span
              className={
                draftEvaluation.eligible ? "font-medium text-noir-gold" : "text-muted-foreground"
              }
            >
              {draftEvaluation.eligible
                ? isBonusRound
                  ? "✓ Pronta para concorrer (Bônus ×2 blocos)"
                  : onlineCount >= 2
                    ? "✓ Pronta · envie e receba aplauso para pontuar"
                    : "✓ Pronta para erguer bloco!"
                : `Só conversa · ${draftEvaluation.reason}`}
            </span>
          </div>
        )}
        {inputError && (
          <p role="alert" className="mb-2 text-xs text-noir-red">
            {inputError}
          </p>
        )}
        <div className="flex items-center gap-2">
          <label htmlFor="babel-chat-input" className="sr-only">
            Escrever mensagem em {viewerLangMeta.labelPt}
          </label>
          <input
            id="babel-chat-input"
            type="text"
            maxLength={MAX_MESSAGE_LENGTH}
            value={draft}
            onChange={(e) => {
              setDraft(e.target.value);
              if (inputError) setInputError(null);
            }}
            placeholder="Escreva sua mensagem…"
            className="min-w-0 flex-1 border border-border bg-card px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-noir-gold focus:outline-none"
          />
          <button
            type="submit"
            disabled={sending || draft.trim().length === 0}
            aria-label="Enviar mensagem"
            className="label-noir inline-flex shrink-0 cursor-pointer items-center gap-1.5 border border-noir-red bg-noir-red px-4 py-2.5 text-primary-foreground transition-colors hover:bg-noir-red/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Enviar</span>
          </button>
        </div>
      </form>
    </section>
  );
}