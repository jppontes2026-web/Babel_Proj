import { useState, type FormEvent } from "react";
<<<<<<< HEAD
import { useServerFn } from "@tanstack/react-start";
import { supabase } from "@/integrations/supabase/client";
import { resetRoomFn } from "@/lib/room.functions";
=======
import { supabase } from "@/integrations/supabase/client";
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
import {
  DEFAULT_LANGUAGE,
  DEFAULT_ROOM_ID,
  MAX_NAME_LENGTH,
  PUPPET_MAP,
  PUPPETS,
<<<<<<< HEAD
  shouldResetRoomOnJoin,
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
  validateDisplayName,
  type LanguageCode,
  type ParticipantSession,
  type PuppetId,
} from "@/lib/babel";
import { PuppetAvatar } from "./PuppetAvatar";

<<<<<<< HEAD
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

=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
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
<<<<<<< HEAD
  const runResetRoom = useServerFn(resetRoomFn);
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11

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
<<<<<<< HEAD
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

=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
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
<<<<<<< HEAD
        ...(freshTower ? { fresh_tower: true } : {}),
        ...(towerSince ? { tower_since: towerSince } : {}),
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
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

      <div className="relative z-10 w-full max-w-3xl">
        {/* Minimalist dark ink poster header */}
        <header className="mb-8 border-b border-border pb-6 text-center">
          <p className="label-noir text-muted-foreground">
            Sala de Teatro em Tempo Real
          </p>
          <h1 className="font-display mt-3 text-4xl font-light leading-none text-foreground sm:text-6xl">
            Torre de Babel
          </h1>
          <p className="mx-auto mt-3 max-w-lg text-sm text-muted-foreground sm:text-base">
            Escolha seu personagem e entre no palco. Cada fala ergue um bloco colorido na torre central.
          </p>
        </header>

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

<<<<<<< HEAD
          {/* Puppet picker (4 cards, each with its own color) */}
          <fieldset>
            <legend className="label-noir text-foreground">Escolha seu personagem</legend>
            <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
=======
          {/* Puppet picker (5 cards, each with its own color) */}
          <fieldset>
            <legend className="label-noir text-foreground">Escolha seu personagem</legend>
            <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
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
      </div>
    </main>
  );
}