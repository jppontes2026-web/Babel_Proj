import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
} from "react";

interface YouTubePlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  mute: () => void;
  unMute: () => void;
  setVolume: (volume: number) => void;
  destroy: () => void;
}

interface YouTubeNamespace {
  Player: new (
    element: HTMLElement | string,
    options: {
      height?: string | number;
      width?: string | number;
      videoId: string;
      playerVars?: Record<string, string | number>;
      events?: {
        onReady?: (event: { target: YouTubePlayerInstance }) => void;
        onStateChange?: (event: {
          data: number;
          target: YouTubePlayerInstance;
        }) => void;
        onError?: (event: { data: number }) => void;
      };
    },
  ) => YouTubePlayerInstance;
}

declare global {
  interface Window {
    YT?: YouTubeNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

export interface BackgroundMusicHandle {
  play: () => void;
  pause: () => void;
}

interface BackgroundMusicPlayerProps {
  videoId: string;
  active: boolean;
  muted: boolean;
}

const YT_SCRIPT_SRC = "https://www.youtube.com/iframe_api";
const YT_STATE_ENDED = 0;
const YT_STATE_PLAYING = 1;

let ytApiPromise: Promise<YouTubeNamespace> | null = null;

function loadYouTubeIframeApi(): Promise<YouTubeNamespace> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("SSR"));
  }
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (ytApiPromise) {
    return ytApiPromise;
  }

  ytApiPromise = new Promise<YouTubeNamespace>((resolve) => {
    const previousReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      previousReady?.();
      if (window.YT) {
        resolve(window.YT);
      }
    };

    const existing = document.querySelector<HTMLScriptElement>(
      `script[src="${YT_SCRIPT_SRC}"]`,
    );
    if (!existing) {
      const script = document.createElement("script");
      script.src = YT_SCRIPT_SRC;
      script.async = true;
      document.head.appendChild(script);
    }
  });

  return ytApiPromise;
}

export const BackgroundMusicPlayer = forwardRef<
  BackgroundMusicHandle,
  BackgroundMusicPlayerProps
>(function BackgroundMusicPlayer({ videoId, active, muted }, ref) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<YouTubePlayerInstance | null>(null);
  const readyRef = useRef(false);
  const playingRef = useRef(false);
  const activeRef = useRef(active);
  const mutedRef = useRef(muted);

  activeRef.current = active;
  mutedRef.current = muted;

  const syncPlayState = () => {
    const player = playerRef.current;
    if (!player || !readyRef.current) return;
    if (mutedRef.current) {
      player.mute();
    } else {
      player.unMute();
    }
    if (activeRef.current) {
      player.playVideo();
    } else {
      player.pauseVideo();
    }
  };

  useImperativeHandle(ref, () => ({
    play: () => {
      activeRef.current = true;
      const player = playerRef.current;
      if (!player || !readyRef.current) return;
      if (mutedRef.current) {
        player.mute();
      } else {
        player.unMute();
      }
      player.playVideo();
    },
    pause: () => {
      activeRef.current = false;
      playingRef.current = false;
      const player = playerRef.current;
      if (!player || !readyRef.current) return;
      player.pauseVideo();
    },
  }));

  useEffect(() => {
    let cancelled = false;

    void loadYouTubeIframeApi().then((YT) => {
      if (cancelled || !containerRef.current) return;

      const mountNode = document.createElement("div");
      containerRef.current.innerHTML = "";
      containerRef.current.appendChild(mountNode);

      const player = new YT.Player(mountNode, {
        width: 1,
        height: 1,
        videoId,
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          loop: 1,
          modestbranding: 1,
          playlist: videoId,
          playsinline: 1,
          rel: 0,
        },
        events: {
          onReady: (event) => {
            if (cancelled) return;
            readyRef.current = true;
            event.target.setVolume(55);
            if (mutedRef.current) {
              event.target.mute();
            } else {
              event.target.unMute();
            }
            if (activeRef.current) {
              event.target.playVideo();
            }
          },
          onStateChange: (event) => {
            if (event.data === YT_STATE_PLAYING) {
              playingRef.current = true;
            } else if (event.data === YT_STATE_ENDED && activeRef.current) {
              playingRef.current = false;
              event.target.playVideo();
            } else {
              playingRef.current = false;
            }
          },
          onError: (event) => {
            console.warn("[music] YouTube player error code:", event.data);
          },
        },
      });

      playerRef.current = player;
    });

    return () => {
      cancelled = true;
      readyRef.current = false;
      playingRef.current = false;
      try {
        playerRef.current?.destroy();
      } catch {
        // ignore destroy errors
      }
      playerRef.current = null;
    };
  }, [videoId]);

  useEffect(() => {
    syncPlayState();
  }, [active, muted]);

  // If browser blocked autoplay on page reload, start playback on first user interaction
  useEffect(() => {
    if (!active || muted) return;

    const unlockPlayback = () => {
      if (!activeRef.current || mutedRef.current || playingRef.current) return;
      const player = playerRef.current;
      if (player && readyRef.current) {
        player.unMute();
        player.playVideo();
      }
    };

    window.addEventListener("pointerdown", unlockPlayback, { passive: true });
    window.addEventListener("keydown", unlockPlayback, { passive: true });
    return () => {
      window.removeEventListener("pointerdown", unlockPlayback);
      window.removeEventListener("keydown", unlockPlayback);
    };
  }, [active, muted]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      className="pointer-events-none fixed -left-[9999px] top-0 h-px w-px overflow-hidden opacity-0"
    />
  );
});
