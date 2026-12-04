import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { BookOpen, Sparkles, Theater, Trophy } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { resetRoomFn } from "@/lib/room.functions";
import {
  DEFAULT_LANGUAGE,
  DEFAULT_ROOM_ID,
  MAX_NAME_LENGTH,
  MAX_TOWER_BLOCKS,
  PUPPET_MAP,
  PUPPETS,
  shouldResetRoomOnJoin,
  validateDisplayName,
  type LanguageCode,
  type ParticipantSession,
  type PuppetId,
} from "@/lib/babel";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { PuppetAvatar } from "./PuppetAvatar";

interface RoomProbeResult {
  onlineIds: string[];
  anyFreshTower: boolean;
  earliestTowerSince: string | null;
}

async function probeOnlineParticipants(roomId: string): Promise<RoomProbeResult | null> {
  return new Promise((resolve) => {
    let settled = false;
    const probeChannel = supabase.channel(`torre-de-babel-presence-${roomId}`, {
      config: { presence: { enabled: true } },
    });

    const finish = async (result: RoomProbeResult | null) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        await supabase.removeChannel(probeChannel);
      } catch {
        // ignore channel cleanup errors
      }
      resolve(result);
    };

    const timer = setTimeout(() => {
      void finish(null);
    }, 1500);

    probeChannel
      .on("presence", { event: "sync" }, () => {
        const state = probeChannel.presenceState<{
          id?: string;
          fresh_tower?: boolean;
          tower_since?: string;
          joined_at?: string;
        }>();
        const onlineIds: string[] = [];
        let anyFreshTower = false;
        let earliestTowerSince: string | null = null;

        for (const [key, entries] of Object.entries(state)) {
          const first = entries[0];
          const id = typeof first?.id === "string" ? first.id : key;
          if (id) onlineIds.push(id);
          if (first?.fresh_tower) {
            anyFreshTower = true;
            const anchor = first.tower_since ?? first.joined_at ?? null;
            if (anchor && (!earliestTowerSince || anchor < earliestTowerSince)) {
              earliestTowerSince = anchor;
            }
          }
        }
        void finish({ onlineIds, anyFreshTower, earliestTowerSince });
      })
      .subscribe((status) => {
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          void finish(null);
        }
      });
  });
}

interface JoinScreenProps {
  onJoined: (session: ParticipantSession) => void;
  onJoinStart?: () => void;
  onJoinAbort?: () => void;
}

export function JoinScreen({ onJoined, onJoinStart, onJoinAbort }: JoinScreenProps) {
  const [displayName, setDisplayName] = useState("");
  const [puppet, setPuppet] = useState<PuppetId>("pierrot");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const runResetRoom = useServerFn(resetRoomFn);

  const selectedPuppet = PUPPET_MAP[puppet];

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const check = validateDisplayName(displayName);
    if (!check.valid) {
      setError(check.error);
      return;
    }
    setError(null);
    setSubmitting(true);
    onJoinStart?.();

    try {
      let freshTower = false;
      let towerSince: string | undefined;
      const probe = await probeOnlineParticipants(DEFAULT_ROOM_ID);
      if (probe !== null && shouldResetRoomOnJoin(probe.onlineIds)) {
        try {
          const resetRes = await runResetRoom({ data: { roomId: DEFAULT_ROOM_ID } });
          if (!resetRes?.ok) {
            freshTower = true;
          }
        } catch {
          freshTower = true;
        }
      } else if (probe?.anyFreshTower) {
        freshTower = true;
        towerSince = probe.earliestTowerSince ?? undefined;
      }

      const { data, error: insertError } = await supabase
        .from("participants")
        .insert({
          room_id: DEFAULT_ROOM_ID,
          display_name: check.trimmed,
          language: DEFAULT_LANGUAGE,
          puppet,
        })
        .select("id, room_id, display_name, language, puppet, joined_at")
        .single();

      if (insertError || !data) {
        onJoinAbort?.();
        setError("Não foi possível entrar na sala agora. Tente novamente.");
        setSubmitting(false);
        return;
      }

      onJoined({
        id: data.id,
        room_id: data.room_id,
        display_name: data.display_name,
        language: data.language as LanguageCode,
        puppet: data.puppet as PuppetId,
        joined_at: data.joined_at,
        ...(freshTower ? { fresh_tower: true } : {}),
        ...(towerSince ? { tower_since: towerSince } : {}),
      });
    } catch {
      onJoinAbort?.();
      setError("Falha de conexão ao entrar na sala. Tente novamente.");
      setSubmitting(false);
    }
  }

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center overflow-x-hidden px-4 py-8 sm:py-12">
      <div
        className="pointer-events-none fixed inset-0 noir-vignette"
        aria-hidden="true"
      />

      <div className="relative z-10 w-full max-w-3xl xl:relative">
        {/* Minimalist dark ink poster header */}
        <header className="mb-8 border-b border-border pb-6 text-center">
          <p className="label-noir text-muted-foreground">
            Sala de Teatro em Tempo Real
          </p>
          <h1 className="font-display mt-3 text-4xl font-light leading-none text-foreground sm:text-6xl">
            TORRE CÊNICA
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm text-muted-foreground sm:text-base">
            Escolha seu personagem e entre no palco. Cada fala ergue um bloco colorido na torre central.
          </p>
        </header>

        <div className="relative">
          <form
            onSubmit={handleSubmit}
            className="noir-panel space-y-6 p-5 sm:p-8"
            noValidate
          >
          {/* Display name */}
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <label htmlFor="babel-name" className="label-noir text-foreground">
                Seu nome no palco
              </label>
              <span className="text-xs text-muted-foreground">
                {displayName.trim().length}/{MAX_NAME_LENGTH}
              </span>
            </div>
            <input
              id="babel-name"
              name="display_name"
              type="text"
              maxLength={MAX_NAME_LENGTH}
              autoComplete="nickname"
              placeholder="Ex.: Clara, Mateo, Kenji..."
              value={displayName}
              onChange={(e) => {
                setDisplayName(e.target.value);
                if (error) setError(null);
              }}
              className="mt-2 w-full border border-border bg-background px-3.5 py-2.5 text-base text-foreground placeholder:text-muted-foreground focus:border-noir-gold focus:outline-none"
            />
          </div>

          {/* Puppet picker (4 cards, each with its own color) */}
          <fieldset>
            <legend className="label-noir text-foreground">Escolha seu personagem</legend>
            <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {PUPPETS.map((item) => {
                const selected = puppet === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setPuppet(item.id)}
                    aria-pressed={selected}
                    className={`flex flex-col items-center border p-3 text-center transition-colors focus:outline-none ${
                      selected
                        ? "border-foreground bg-background ring-1 ring-foreground/60"
                        : "border-border bg-background/50 hover:border-foreground/50"
                    }`}
                  >
                    <PuppetAvatar
                      puppet={item.id}
                      accentColor={item.cssVar}
                      size={50}
                    />
                    <span className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <span
                        className="h-2.5 w-2.5 shrink-0"
                        style={{ backgroundColor: item.cssVar }}
                        aria-hidden="true"
                      />
                      {item.name}
                    </span>
                    <span className="mt-0.5 text-[11px] leading-tight text-muted-foreground">
                      {item.subtitle}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Os blocos que você erguer na torre terão a cor de{" "}
              <span className="font-medium text-foreground">{selectedPuppet.name}</span>.
            </p>
          </fieldset>

          {error && (
            <p
              role="alert"
              className="border-l-2 border-noir-red bg-noir-red/10 px-3 py-2 text-sm text-foreground"
            >
              {error}
            </p>
          )}

          <div className="flex flex-col gap-3 border-t border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-muted-foreground">
              Sala Principal · Entrada imediata sem cadastro
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="label-noir cursor-pointer border border-noir-red bg-noir-red px-7 py-3.5 text-primary-foreground transition-colors hover:bg-noir-red/90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? "Entrando..." : "Entrar"}
            </button>
          </div>
          </form>

          {/* Compact, discreet golden "Como Jogar" card on the right */}
          <aside className="mt-4 flex justify-end xl:mt-0 xl:block xl:w-40 xl:absolute xl:left-[calc(100%+1rem)] xl:top-0">
            <Dialog>
              <DialogTrigger asChild>
                <button
                  type="button"
                  className="group flex cursor-pointer items-center gap-2.5 border border-noir-gold bg-noir-gold/90 px-3.5 py-2.5 text-left text-background transition-colors hover:bg-noir-gold focus:outline-none focus:ring-2 focus:ring-foreground xl:w-full xl:flex-col xl:items-start xl:gap-1.5"
                >
                  <div className="flex items-center gap-1.5">
                    <Theater className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="font-display text-sm font-semibold leading-none text-background">
                      Como Jogar
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-background/80 xl:w-full xl:justify-between xl:border-t xl:border-background/20 xl:pt-1.5">
                    <span className="inline-flex items-center gap-1">
                      <BookOpen className="h-3 w-3" aria-hidden="true" />
                      Tutorial
                    </span>
                    <span className="transition-transform group-hover:translate-x-0.5">→</span>
                  </div>
                </button>
              </DialogTrigger>

              <DialogContent className="max-h-[90vh] overflow-y-auto rounded-none border-2 border-noir-gold bg-card p-0 text-foreground sm:max-w-xl">
                {/* Theatrical proscenium graphic header */}
                <div className="relative overflow-hidden border-b border-border bg-background px-6 pt-6 pb-5">
                  <svg
                    viewBox="0 0 480 88"
                    className="mb-3 block h-auto w-full"
                    aria-hidden="true"
                  >
                    {/* Left & right draped curtains */}
                    <path
                      d="M 0 0 L 92 0 C 76 34 60 60 34 88 L 0 88 Z"
                      fill="var(--noir-red)"
                      fillOpacity="0.45"
                      stroke="var(--noir-gold)"
                      strokeWidth="1.2"
                    />
                    <path
                      d="M 480 0 L 388 0 C 404 34 420 60 446 88 L 480 88 Z"
                      fill="var(--noir-red)"
                      fillOpacity="0.45"
                      stroke="var(--noir-gold)"
                      strokeWidth="1.2"
                    />
                    {/* Spotlight cone */}
                    <polygon
                      points="240,2 142,88 338,88"
                      fill="var(--noir-gold)"
                      fillOpacity="0.1"
                    />
                    {/* Mini 10-block tower silhouette in spotlight */}
                    <g stroke="var(--foreground)" strokeOpacity="0.8" strokeWidth="1">
                      <rect x="200" y="70" width="18" height="12" fill="var(--puppet-pierrot)" />
                      <rect x="221" y="70" width="18" height="12" fill="var(--puppet-corvo)" />
                      <rect x="242" y="70" width="18" height="12" fill="var(--puppet-dama)" />
                      <rect x="263" y="70" width="18" height="12" fill="var(--puppet-relojoeiro)" />
                      <rect x="210" y="55" width="18" height="12" fill="var(--puppet-dama)" />
                      <rect x="231" y="55" width="18" height="12" fill="var(--puppet-pierrot)" />
                      <rect x="252" y="55" width="18" height="12" fill="var(--puppet-relojoeiro)" />
                      <rect x="220" y="40" width="18" height="12" fill="var(--puppet-corvo)" />
                      <rect x="241" y="40" width="18" height="12" fill="var(--puppet-pierrot)" />
                      <rect x="231" y="25" width="18" height="12" fill="var(--noir-gold)" />
                    </g>
                    {/* Tiny crown star */}
                    <path
                      d="M 240 8 L 243 15 L 250 15 L 244.5 19 L 246.5 25 L 240 21.5 L 233.5 25 L 235.5 19 L 230 15 L 237 15 Z"
                      fill="var(--noir-gold)"
                    />
                  </svg>

                  <DialogHeader className="text-left">
                    <div className="flex items-center gap-2 text-noir-gold">
                      <Sparkles className="h-4 w-4" aria-hidden="true" />
                      <span className="label-noir">Manual Rápido do Espetáculo</span>
                    </div>
                    <DialogTitle className="font-display mt-1 text-3xl font-light text-foreground">
                      Como Jogar
                    </DialogTitle>
                    <DialogDescription className="text-sm text-muted-foreground">
                      Construa a torre de {MAX_TOWER_BLOCKS} blocos antes dos outros atores cumprindo os desafios no palco.
                    </DialogDescription>
                  </DialogHeader>
                </div>

                {/* 4 quick steps */}
                <ol className="space-y-3 px-6 py-5 text-sm">
                  <li className="flex gap-3 border border-border bg-background/70 p-3">
                    <span className="label-noir flex h-6 w-6 shrink-0 items-center justify-center bg-noir-gold font-bold text-background">
                      1
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">Escolha seu personagem</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Digite seu nome e selecione um boneco. Cada bloco que você erguer terá a cor dele.
                      </p>
                    </div>
                  </li>

                  <li className="flex gap-3 border border-border bg-background/70 p-3">
                    <span className="label-noir flex h-6 w-6 shrink-0 items-center justify-center bg-noir-gold font-bold text-background">
                      2
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">Cumpra o Desafio do Palco</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Leia o desafio no topo da cena (palavra-chave ou missão) e mande uma frase real com{" "}
                        <strong className="text-foreground">2+ palavras (8+ letras)</strong>, sem repetir a anterior.
                      </p>
                    </div>
                  </li>

                  <li className="flex gap-3 border border-border bg-background/70 p-3">
                    <span className="label-noir flex h-6 w-6 shrink-0 items-center justify-center bg-noir-gold font-bold text-background">
                      3
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">Receba aplausos e alterne turnos</p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Com 2+ pessoas na sala, outro jogador clica em{" "}
                        <strong className="text-noir-gold">Aplaudir</strong> na sua fala para subir o bloco. Quem pontuou aguarda outro colega pontuar antes!
                      </p>
                    </div>
                  </li>

                  <li className="flex gap-3 border border-noir-gold/50 bg-noir-gold/10 p-3">
                    <span className="label-noir flex h-6 w-6 shrink-0 items-center justify-center bg-noir-gold font-bold text-background">
                      <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">
                        Bônus ×2 e Vitória aos {MAX_TOWER_BLOCKS} blocos
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        Fique de olho nos desafios <strong className="text-noir-gold">Bônus ×2 blocos</strong> e nos aplausos extras (<em>Ovacionar</em>). Ao fechar {MAX_TOWER_BLOCKS} blocos, as cortinas se fecham para o vencedor!
                      </p>
                    </div>
                  </li>
                </ol>

                <DialogFooter className="border-t border-border bg-background/80 px-6 py-4">
                  <DialogClose asChild>
                    <button
                      type="button"
                      className="label-noir w-full cursor-pointer border border-noir-gold bg-noir-gold px-5 py-2.5 text-background transition-colors hover:brightness-105 sm:w-auto"
                    >
                      Entendi, ir para o palco
                    </button>
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </aside>
        </div>
      </div>
    </main>
  );
}
