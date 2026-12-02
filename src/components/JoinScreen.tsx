import { useState, type FormEvent } from "react";
import { supabase } from "@/integrations/supabase/client";
import {
  DEFAULT_LANGUAGE,
  DEFAULT_ROOM_ID,
  MAX_NAME_LENGTH,
  PUPPET_MAP,
  PUPPETS,
  validateDisplayName,
  type LanguageCode,
  type ParticipantSession,
  type PuppetId,
} from "@/lib/babel";
import { PuppetAvatar } from "./PuppetAvatar";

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

          {/* Puppet picker (5 cards, each with its own color) */}
          <fieldset>
            <legend className="label-noir text-foreground">Escolha seu personagem</legend>
            <div className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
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