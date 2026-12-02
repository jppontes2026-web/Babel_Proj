import {
  PUPPET_MAP,
  type ParticipantSession,
} from "@/lib/babel";
import { PuppetAvatar } from "./PuppetAvatar";

interface ParticipantsPanelProps {
  participants: ParticipantSession[];
  currentParticipantId: string;
}

export function ParticipantsPanel({
  participants,
  currentParticipantId,
}: ParticipantsPanelProps) {
  const distinctPuppets = Array.from(new Set(participants.map((p) => p.puppet)));

  return (
    <section aria-label="Participantes na sala" className="noir-panel flex flex-col">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <span className="label-noir text-foreground">
          Participantes ({participants.length})
        </span>
        <span className="label-noir text-muted-foreground">
          {distinctPuppets.length}{" "}
          {distinctPuppets.length === 1 ? "personagem" : "personagens"}
        </span>
      </div>

      <ul className="grid grid-cols-1 gap-2 p-3 sm:grid-cols-2">
        {participants.map((person) => {
          const puppetMeta = PUPPET_MAP[person.puppet];
          const isSelf = person.id === currentParticipantId;

          return (
            <li
              key={person.id}
              className={`flex items-center gap-3 border bg-background/85 px-3 py-2 ${
                isSelf ? "border-noir-gold/70" : "border-border"
              }`}
            >
              <PuppetAvatar
                puppet={person.puppet}
                accentColor={puppetMeta.cssVar}
                size={30}
                className="shrink-0"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-sm font-medium text-foreground">
                    {person.display_name}
                  </span>
                  {isSelf && (
                    <span className="label-noir text-noir-gold">Você</span>
                  )}
                </div>
                <div className="mt-0.5 flex items-center gap-2 text-xs text-muted-foreground">
                  <span
                    className="h-2 w-2 shrink-0"
                    style={{ backgroundColor: puppetMeta.cssVar }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{puppetMeta.name}</span>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}