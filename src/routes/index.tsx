import { useEffect, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import {
  BACKGROUND_MUSIC_YOUTUBE_ID,
  clearSavedParticipant,
  loadSavedParticipant,
  saveParticipant,
  type ParticipantSession,
} from "@/lib/babel";
import {
  BackgroundMusicPlayer,
  type BackgroundMusicHandle,
} from "@/components/BackgroundMusicPlayer";
import { JoinScreen } from "@/components/JoinScreen";
import { RoomScreen } from "@/components/RoomScreen";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Torre de Babel — Teatro em Tempo Real" },
      {
        name: "description",
        content:
          "Entre na sala, escolha seu boneco colorido e converse em tempo real enquanto a Torre de Babel cresce no palco.",
      },
      { property: "og:title", content: "Torre de Babel — Teatro em Tempo Real" },
      {
        property: "og:description",
        content:
          "Sala em tempo real com bonecos animados de cores distintas e uma torre construída a cada fala.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const [hydrated, setHydrated] = useState(false);
  const [session, setSession] = useState<ParticipantSession | null>(null);
  const [musicPrimed, setMusicPrimed] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
<<<<<<< HEAD
  const [victoryActive, setVictoryActive] = useState(false);
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
  const musicRef = useRef<BackgroundMusicHandle | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function restoreSession() {
      const saved = loadSavedParticipant();
      if (!saved) {
        if (!cancelled) setHydrated(true);
        return;
      }

      // Verify saved participant record still exists in the database
      const { data } = await supabase
        .from("participants")
        .select("id")
        .eq("id", saved.id)
        .maybeSingle();

      if (cancelled) return;
      if (data) {
        setSession(saved);
      } else {
        clearSavedParticipant();
      }
      setHydrated(true);
    }

    void restoreSession();
    return () => {
      cancelled = true;
    };
  }, []);

  function handleJoinStart() {
    setMusicPrimed(true);
    musicRef.current?.play();
  }

  function handleJoinAbort() {
    setMusicPrimed(false);
    musicRef.current?.pause();
  }

  function handleJoined(newSession: ParticipantSession) {
    saveParticipant(newSession);
    setSession(newSession);
  }

  function handleLeave() {
<<<<<<< HEAD
    setVictoryActive(false);
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
    setMusicPrimed(false);
    musicRef.current?.pause();
    clearSavedParticipant();
    setSession(null);
  }

  if (!hydrated) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="text-center">
          <p className="label-noir text-noir-gold">Abrindo as cortinas…</p>
          <h1 className="font-display mt-2 text-4xl text-foreground">Torre de Babel</h1>
        </div>
      </main>
    );
  }

  return (
    <>
      <BackgroundMusicPlayer
        ref={musicRef}
        videoId={BACKGROUND_MUSIC_YOUTUBE_ID}
<<<<<<< HEAD
        active={(Boolean(session) || musicPrimed) && !victoryActive}
=======
        active={Boolean(session) || musicPrimed}
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
        muted={musicMuted}
      />
      {!session ? (
        <JoinScreen
          onJoined={handleJoined}
          onJoinStart={handleJoinStart}
          onJoinAbort={handleJoinAbort}
        />
      ) : (
        <RoomScreen
          participant={session}
          musicMuted={musicMuted}
          onToggleMusicMute={() => setMusicMuted((m) => !m)}
<<<<<<< HEAD
          onVictoryChange={setVictoryActive}
=======
>>>>>>> 99167cafd868a760858b12c920027c14c2391a11
          onLeave={handleLeave}
        />
      )}
    </>
  );
}
