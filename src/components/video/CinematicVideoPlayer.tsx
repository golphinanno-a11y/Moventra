"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  ExternalLink,
  AlertCircle,
  LoaderCircle,
} from "lucide-react";
import {
  resolveYouTubeTrailerKey,
  getYouTubeWatchUrl,
  getYouTubeEmbedUrl,
  getVideoSourceKind,
} from "@/lib/video/trailer-resolver";
import { OFFICIAL_MOVIE_ASSETS } from "@/lib/data/official-movie-assets";

export type VideoPlaybackState =
  | "idle"
  | "loading"
  | "ready"
  | "playing"
  | "paused"
  | "error";

export interface CinematicVideoPlayerProps {
  source: string | null | undefined;
  title: string;
  backdropUrl?: string;
  posterUrl?: string;
  autoplay?: boolean;
  muted?: boolean;
  aspectRatio?: "video" | "full";
  className?: string;
  onStateChange?: (state: VideoPlaybackState) => void;
  onClose?: () => void;
  showCustomControls?: boolean;
  cinematicOverlay?: boolean;
}

export function CinematicVideoPlayer({
  source,
  title,
  backdropUrl,
  posterUrl,
  autoplay = true,
  muted = false,
  aspectRatio = "video",
  className = "",
  onStateChange,
  showCustomControls = true,
  cinematicOverlay = false,
}: CinematicVideoPlayerProps) {
  const [playbackState, setPlaybackState] = useState<VideoPlaybackState>("idle");
  const [isMuted, setIsMuted] = useState(muted);
  const [isMounted, setIsMounted] = useState(false);
  const [iframeLoaded, setIframeLoaded] = useState(false);
  const [failedSources, setFailedSources] = useState<Set<string>>(new Set());

  const containerRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const htmlVideoRef = useRef<HTMLVideoElement>(null);

  const sourceKind = getVideoSourceKind(source);
  const resolvedYtKey =
    sourceKind === "youtube" ? resolveYouTubeTrailerKey(source) : null;
  const watchUrl = getYouTubeWatchUrl(resolvedYtKey, title);
  const embedUrl = resolvedYtKey
    ? getYouTubeEmbedUrl(resolvedYtKey, {
        autoplay,
        muted: isMuted,
      controls: !cinematicOverlay,
      })
    : "";
  const fallbackImage =
    backdropUrl ||
    posterUrl ||
    OFFICIAL_MOVIE_ASSETS.oppenheimer.backdrop;

  // Ensure client-side only initialization
  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Sync muted prop if changed
  useEffect(() => {
    setIsMuted(muted);
  }, [muted]);

  // Notify parent of state changes
  const updateState = useCallback(
    (newState: VideoPlaybackState) => {
      setPlaybackState(newState);
      onStateChange?.(newState);
    },
    [onStateChange]
  );

  // Mark error without retrying
  const triggerError = useCallback(
    (srcKey: string) => {
      setFailedSources((prev) => new Set(prev).add(srcKey));
      updateState("error");
    },
    [updateState]
  );

  // Safe postMessage dispatcher to the YouTube iframe
  const sendYouTubeCommand = useCallback(
    (func: string, args: unknown = "") => {
      if (iframeRef.current && iframeRef.current.contentWindow) {
        try {
          iframeRef.current.contentWindow.postMessage(
            JSON.stringify({ event: "command", func, args }),
            "*"
          );
        } catch {
          // Cross-window messaging handled safely
        }
      }
    },
    []
  );

  // Listen to postMessage events from YouTube IFrame Player API
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      try {
        if (!event.data || typeof event.data !== "string") return;
        const data = JSON.parse(event.data);
        if (
          data.event === "onStateChange" ||
          (data.event === "infoDelivery" && typeof data.info?.playerState === "number")
        ) {
          const stateCode = data.info?.playerState ?? data.info;
          // YT.PlayerState: -1 (UNSTARTED), 0 (ENDED), 1 (PLAYING), 2 (PAUSED), 3 (BUFFERING), 5 (CUED)
          if (stateCode === 1) {
            updateState("playing");
          } else if (stateCode === 2) {
            updateState("paused");
          } else if (stateCode === 3) {
            updateState("loading");
          } else if (stateCode === 0) {
            updateState("paused");
          }
        }
      } catch {
        // Ignore non-json cross-window messages
      }
    };

    window.addEventListener("message", handleMessage);
    return () => window.removeEventListener("message", handleMessage);
  }, [updateState]);

  // Initialize playback depending on source kind
  useEffect(() => {
    const currentKey = source || "unknown";

    // If source has previously failed, do not retry repeatedly
    if (failedSources.has(currentKey)) {
      updateState("error");
      return;
    }

    // Unsupported source type or explicit test failure
    if (
      sourceKind === "unsupported" ||
      !source ||
      resolvedYtKey === "INVALID_ID_TEST"
    ) {
      triggerError(currentKey);
      return;
    }

    updateState("loading");
    setIframeLoaded(false);

    // Case 1: Direct HTML5 Video (MP4 with H.264 / AAC)
    if (sourceKind === "html5-mp4") {
      const videoEl = htmlVideoRef.current;
      if (videoEl) {
        videoEl.muted = isMuted;
        if (autoplay) {
          const playPromise = videoEl.play();
          if (playPromise !== undefined) {
            playPromise
              .then(() => updateState("playing"))
              .catch(() => updateState("paused"));
          }
        }
      }
      return;
    }

    // Case 2: YouTube Embed Player
    if (sourceKind === "youtube" && resolvedYtKey) {
      // Auto-transition to ready once loaded
      updateState("ready");
    }
  }, [
    source,
    sourceKind,
    resolvedYtKey,
    autoplay,
    isMuted,
    triggerError,
    updateState,
    failedSources,
  ]);

  // Clean up on component unmount
  useEffect(() => {
    return () => {
      // Send pause command to stop video audio/video cleanly on unmount
      if (iframeRef.current?.contentWindow) {
        try {
          iframeRef.current.contentWindow.postMessage(
            JSON.stringify({ event: "command", func: "pauseVideo", args: "" }),
            "*"
          );
        } catch {}
      }
    };
  }, []);

  // Handle Play toggle
  const handleTogglePlay = useCallback(() => {
    if (playbackState === "playing") {
      if (sourceKind === "html5-mp4" && htmlVideoRef.current) {
        htmlVideoRef.current.pause();
      } else {
        sendYouTubeCommand("pauseVideo");
      }
      updateState("paused");
    } else {
      if (sourceKind === "html5-mp4" && htmlVideoRef.current) {
        htmlVideoRef.current.play().catch(() => {});
      } else {
        sendYouTubeCommand("playVideo");
        if (!isMuted) {
          sendYouTubeCommand("unMute");
          sendYouTubeCommand("setVolume", [100]);
        }
      }
      updateState("playing");
    }
  }, [playbackState, sourceKind, updateState, sendYouTubeCommand, isMuted]);

  // Handle Mute toggle
  const handleToggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    setIsMuted(nextMuted);

    if (sourceKind === "html5-mp4" && htmlVideoRef.current) {
      htmlVideoRef.current.muted = nextMuted;
    } else {
      if (nextMuted) {
        sendYouTubeCommand("mute");
      } else {
        sendYouTubeCommand("unMute");
        sendYouTubeCommand("setVolume", [100]);
      }
    }
  }, [isMuted, sourceKind, sendYouTubeCommand]);

  // Handle Replay
  const handleReplay = useCallback(() => {
    if (sourceKind === "html5-mp4" && htmlVideoRef.current) {
      htmlVideoRef.current.currentTime = 0;
      htmlVideoRef.current.play().catch(() => {});
      updateState("playing");
    } else {
      sendYouTubeCommand("seekTo", [0, true]);
      sendYouTubeCommand("playVideo");
      if (!isMuted) {
        sendYouTubeCommand("unMute");
        sendYouTubeCommand("setVolume", [100]);
      }
      updateState("playing");
    }
  }, [sourceKind, isMuted, updateState, sendYouTubeCommand]);

  const isError = playbackState === "error";

  return (
    <div
      ref={containerRef}
      className={`relative w-full overflow-hidden bg-black select-none ${
        aspectRatio === "video" ? "aspect-video" : "h-full"
      } ${className}`}
    >
      {/* ------------------------------------------------------------- */}
      {/* 1. Backdrop / Poster Image (Renders underneath for zero flicker) */}
      {/* ------------------------------------------------------------- */}
      <div className="absolute inset-0 z-0">
        <img
          src={fallbackImage}
          alt={title}
          className={`w-full h-full object-cover object-center transition-opacity duration-700 ${
            iframeLoaded || playbackState === "playing"
              ? "opacity-0"
              : "opacity-100 filter brightness-50"
          }`}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-transparent pointer-events-none" />
      </div>

      {/* ------------------------------------------------------------- */}
      {/* 2. YouTube IFrame Player (Native Responsive Embed)            */}
      {/* ------------------------------------------------------------- */}
      {sourceKind === "youtube" && !isError && resolvedYtKey && isMounted && (
        <div className="absolute inset-0 z-10 w-full h-full pointer-events-auto">
          <iframe
            ref={iframeRef}
            key={resolvedYtKey}
            src={embedUrl}
            title={`${title} Trailer`}
            className="w-full h-full border-0 absolute inset-0 z-10 opacity-100"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            allowFullScreen
            loading="eager"
            onLoad={() => {
              setIframeLoaded(true);
              if (playbackState === "loading" || playbackState === "idle") {
                updateState("playing");
              }
              // Send initial handshake so YouTube sends postMessages and unmute if not muted
              try {
                iframeRef.current?.contentWindow?.postMessage(
                  JSON.stringify({ event: "listening" }),
                  "*"
                );
                if (!isMuted) {
                  iframeRef.current?.contentWindow?.postMessage(
                    JSON.stringify({ event: "command", func: "unMute", args: "" }),
                    "*"
                  );
                  iframeRef.current?.contentWindow?.postMessage(
                    JSON.stringify({ event: "command", func: "setVolume", args: [100] }),
                    "*"
                  );
                }
              } catch {}
            }}
          />
        </div>
      )}

      {/* 2.5 Cinema Play Overlay when video is paused */}
      {sourceKind === "youtube" && !isError && playbackState === "paused" && (
        <button
          type="button"
          onClick={handleTogglePlay}
          aria-label="Play cinema trailer"
          className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 hover:bg-black/25 transition-colors group cursor-pointer"
        >
          <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gradient-to-br from-[#E50914] to-[#B20710] text-white flex items-center justify-center shadow-[0_0_35px_rgba(229,9,20,0.7)] group-hover:scale-110 active:scale-95 transition-all">
            <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-white ml-1" />
          </div>
        </button>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 3. HTML5 Video Player for Self-Hosted MP4 (H.264 & AAC)       */}
      {/* ------------------------------------------------------------- */}
      {sourceKind === "html5-mp4" && !isError && source && (
        <video
          ref={htmlVideoRef}
          playsInline
          muted={isMuted}
          autoPlay={autoplay}
          loop
          onWaiting={() => updateState("loading")}
          onCanPlay={() => {
            if (playbackState === "loading") updateState("ready");
          }}
          onPlay={() => updateState("playing")}
          onPause={() => updateState("paused")}
          onError={() => {
            const currentKey = source || "mp4-error";
            triggerError(currentKey);
          }}
          className={`absolute inset-0 z-10 w-full h-full object-cover transition-opacity duration-500 ${
            playbackState === "playing" || playbackState === "paused"
              ? "opacity-100"
              : "opacity-0"
          }`}
        >
          {/* Support MP4 with H.264 video and AAC audio */}
          <source src={source} type='video/mp4; codecs="avc1.42E01E, mp4a.40.2"' />
          <source src={source} type="video/mp4" />
        </video>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 4. Buffering / Loading State Overlay                          */}
      {/* ------------------------------------------------------------- */}
      {playbackState === "loading" && !iframeLoaded && !isError && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-2.5 bg-black/60 backdrop-blur-sm pointer-events-none transition-opacity duration-300">
          <div className="relative">
            <LoaderCircle className="w-10 h-10 text-[#E50914] animate-spin" />
            <div className="absolute inset-0 rounded-full border border-red-500/30 blur-sm" />
          </div>
          <span className="text-xs font-bold text-slate-300 tracking-wide uppercase">
            Buffering cinema trailer...
          </span>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 5. Graceful Error & Fallback State (Backdrop preserved)       */}
      {/* ------------------------------------------------------------- */}
      {isError && (
        <div
          role="alert"
          aria-live="polite"
          className="absolute inset-0 z-20 flex flex-col items-center justify-center text-center p-6 bg-black/65 backdrop-blur-[2px]"
        >
          <div className="max-w-md w-full bg-[#080808]/90 border border-red-900/40 rounded-2xl p-6 sm:p-7 shadow-[0_0_35px_rgba(229,9,20,0.25)] flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-full bg-red-950/60 border border-red-600/50 flex items-center justify-center text-[#E50914] shadow-[0_0_15px_rgba(229,9,20,0.4)]">
              <AlertCircle className="w-6 h-6" />
            </div>

            <h4 className="text-base sm:text-lg font-black text-white tracking-tight">
              Trailer is currently unavailable on this device.
            </h4>

            <p className="text-xs text-zinc-400 max-w-xs leading-relaxed">
              Playback could not be decoded or was restricted by the content provider.
            </p>

            {watchUrl && watchUrl !== "#" && (
              <a
                href={watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E50914] hover:bg-[#FF3030] text-white text-xs font-black tracking-wide shadow-[0_0_20px_rgba(229,9,20,0.5)] transition-all hover:scale-105 active:scale-95"
              >
                <span>Open on YouTube</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 6. Tap-to-Unmute Floating Helper Pill (Visible when muted)     */}
      {/* ------------------------------------------------------------- */}
      {!isError && isMuted && (
        <div className="absolute top-3 left-3 sm:top-4 sm:left-4 z-20 pointer-events-auto">
          <button
            type="button"
            onClick={handleToggleMute}
            className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-bold tracking-wide text-white shadow-lg backdrop-blur-md transition-all hover:scale-105 active:scale-95 ${
              cinematicOverlay
                ? "border border-white/25 bg-black/25 shadow-black/10 hover:bg-black/40"
                : "bg-[#E50914] shadow-[0_0_15px_rgba(229,9,20,0.6)] hover:bg-[#FF3030]"
            }`}
            aria-label="Unmute trailer audio"
          >
            <VolumeX className="w-3.5 h-3.5" />
            <span>Unmute trailer</span>
          </button>
        </div>
      )}

      {/* ------------------------------------------------------------- */}
      {/* 7. Custom Interactive Controls Overlay (Red-and-Black Theme)  */}
      {/* ------------------------------------------------------------- */}
      {showCustomControls && !isError && (
        <div
          className={`absolute bottom-3 z-20 flex items-center pointer-events-none sm:bottom-5 ${
            cinematicOverlay
              ? "right-3 sm:right-5"
              : "inset-x-3 justify-between sm:inset-x-4"
          }`}
        >
          {!cinematicOverlay && (
            <div className="flex items-center gap-2 pointer-events-auto">
              <div className="flex items-center gap-1.5 rounded-full border border-zinc-800 bg-black/80 px-3 py-1 text-[11px] font-semibold text-zinc-300 backdrop-blur-md">
                <span
                  className={`h-2 w-2 rounded-full ${
                    playbackState === "playing"
                      ? "bg-green-500 animate-pulse"
                      : playbackState === "paused"
                      ? "bg-amber-500"
                      : "bg-red-500"
                  }`}
                />
                <span className="capitalize">{playbackState}</span>
              </div>
            </div>
          )}
          <div className="flex items-center gap-1.5 pointer-events-auto">
            {/* Play/Pause Button */}
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={playbackState === "playing" ? "Pause trailer" : "Play trailer"}
              className={`rounded-full p-2 text-white transition-all active:scale-95 sm:p-2.5 ${
                cinematicOverlay
                  ? "border border-white/25 bg-black/25 shadow-lg shadow-black/10 backdrop-blur-md hover:bg-white/20"
                  : "border border-zinc-700 bg-black/80 shadow-md hover:border-[#E50914] hover:bg-[#E50914]"
              }`}
            >
              {playbackState === "playing" ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 fill-current ml-0.5" />
              )}
            </button>

            {/* Mute/Unmute Button */}
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={isMuted ? "Unmute audio" : "Mute audio"}
              className={`rounded-full p-2 text-white transition-all active:scale-95 sm:p-2.5 ${
                cinematicOverlay
                  ? "border border-white/25 bg-black/25 shadow-lg shadow-black/10 backdrop-blur-md hover:bg-white/20"
                  : "border border-zinc-700 bg-black/80 shadow-md hover:bg-zinc-800"
              }`}
            >
              {isMuted ? (
                <VolumeX className="w-4 h-4 text-red-400" />
              ) : (
                <Volume2 className="w-4 h-4" />
              )}
            </button>

            {/* Replay Button */}
            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay trailer"
              className={`rounded-full p-2 text-white transition-all active:scale-95 sm:p-2.5 ${
                cinematicOverlay
                  ? "border border-white/25 bg-black/25 shadow-lg shadow-black/10 backdrop-blur-md hover:bg-white/20"
                  : "border border-zinc-700 bg-black/80 shadow-md hover:bg-zinc-800"
              }`}
            >
              <RotateCcw className="w-4 h-4" />
            </button>

            {/* Open on YouTube link */}
            {watchUrl && watchUrl !== "#" && (
              <a
                href={watchUrl}
                target="_blank"
                rel="noopener noreferrer"
                title="Open on YouTube"
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-bold text-white transition-all active:scale-95 ${
                  cinematicOverlay
                    ? "border border-white/25 bg-black/25 shadow-lg shadow-black/10 backdrop-blur-md hover:bg-white/20"
                    : "border border-zinc-700 bg-black/80 shadow-md hover:border-[#E50914] hover:bg-[#E50914]"
                }`}
              >
                <span>Open on YouTube</span>
                <ExternalLink className="w-3 h-3 ml-0.5" />
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
