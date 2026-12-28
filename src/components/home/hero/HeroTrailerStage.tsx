"use client";

import React, {
  forwardRef,
  useCallback,
  useEffect,
  useImperativeHandle,
  useRef,
  useState,
} from "react";
import {
  getVideoSourceKind,
  getYouTubeWatchUrl,
  resolveYouTubeTrailerKey,
} from "@/lib/video/trailer-resolver";

export type HeroTrailerStatus = "loading" | "playing" | "paused" | "error";

export interface HeroTrailerHandle {
  play: () => void;
  pause: () => void;
  setMuted: (muted: boolean) => void;
}

interface HeroTrailerStageProps {
  source: string | null | undefined;
  title: string;
  initialMuted?: boolean;
  onStatusChange: (status: HeroTrailerStatus) => void;
  onVideoReady?: () => void;
}

function isExplicitlyUnavailable(source: string | null | undefined): boolean {
  if (!source) return true;
  const cleaned = source.trim().toLowerCase();
  return (
    cleaned === "" ||
    cleaned === "unavailable" ||
    cleaned === "error" ||
    cleaned === "none" ||
    cleaned === "invalid" ||
    cleaned === "unsupported"
  );
}

/**
 * Full-bleed background trailer player strictly contained within the hero container.
 * Supports YouTube embeds (via IFrame postMessage API) and direct HTML5 MP4/WebM streams.
 */
export const HeroTrailerStage = forwardRef<HeroTrailerHandle, HeroTrailerStageProps>(
  function HeroTrailerStage(
    { source, title, initialMuted = true, onStatusChange, onVideoReady },
    ref
  ) {
    const iframeRef = useRef<HTMLIFrameElement>(null);
    const videoRef = useRef<HTMLVideoElement>(null);
    const desiredPausedRef = useRef(false);
    const [iframeVisible, setIframeVisible] = useState(false);
    const [hasError, setHasError] = useState(false);

    const unavailable = isExplicitlyUnavailable(source);
    const sourceKind = unavailable ? "unsupported" : getVideoSourceKind(source);
    const ytKey =
      sourceKind === "youtube" ? resolveYouTubeTrailerKey(source) : null;
    const isInvalidYt = ytKey === "INVALID_ID_TEST";

    const sendYtCommand = useCallback((func: string, args: unknown = "") => {
      const win = iframeRef.current?.contentWindow;
      if (!win) return;
      try {
        win.postMessage(
          JSON.stringify({ event: "command", func, args }),
          "*"
        );
      } catch {
        // Ignore cross-origin postMessage errors
      }
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        play: () => {
          desiredPausedRef.current = false;
          if (sourceKind === "html5-mp4" && videoRef.current) {
            videoRef.current.play().catch(() => {});
            onStatusChange("playing");
          } else if (sourceKind === "youtube") {
            sendYtCommand("playVideo");
            onStatusChange("playing");
          }
        },
        pause: () => {
          desiredPausedRef.current = true;
          if (sourceKind === "html5-mp4" && videoRef.current) {
            videoRef.current.pause();
            onStatusChange("paused");
          } else if (sourceKind === "youtube") {
            sendYtCommand("pauseVideo");
            onStatusChange("paused");
          }
        },
        setMuted: (muted: boolean) => {
          if (sourceKind === "html5-mp4" && videoRef.current) {
            videoRef.current.muted = muted;
          } else if (sourceKind === "youtube") {
            if (muted) {
              sendYtCommand("mute");
            } else {
              sendYtCommand("unMute");
              sendYtCommand("setVolume", [100]);
            }
          }
        },
      }),
      [sourceKind, sendYtCommand, onStatusChange]
    );

    // Initialize / validate source
    useEffect(() => {
      desiredPausedRef.current = false;
      setIframeVisible(false);
      setHasError(false);

      if (unavailable || sourceKind === "unsupported" || isInvalidYt) {
        setHasError(true);
        onStatusChange("error");
        return;
      }

      onStatusChange("loading");

      if (sourceKind === "html5-mp4" && videoRef.current) {
        const el = videoRef.current;
        el.muted = initialMuted;
        const p = el.play();
        if (p !== undefined) {
          p.then(() => {
            setIframeVisible(true);
            onVideoReady?.();
            onStatusChange("playing");
          }).catch(() => {
            onStatusChange("paused");
          });
        }
      }
    }, [
      source,
      unavailable,
      sourceKind,
      isInvalidYt,
      initialMuted,
      onStatusChange,
      onVideoReady,
    ]);

    // Listen to YouTube IFrame postMessage events
    useEffect(() => {
      if (sourceKind !== "youtube" || hasError) return;

      const onMessage = (event: MessageEvent) => {
        if (!event.data || typeof event.data !== "string") return;
        try {
          const data = JSON.parse(event.data);
          if (data.event === "onError") {
            setHasError(true);
            onStatusChange("error");
            return;
          }
          if (
            data.event === "onStateChange" ||
            (data.event === "infoDelivery" &&
              typeof data.info?.playerState === "number")
          ) {
            const state = data.info?.playerState ?? data.info;
            if (state === 1) {
              setIframeVisible(true);
              onVideoReady?.();
              if (desiredPausedRef.current) {
                sendYtCommand("pauseVideo");
                onStatusChange("paused");
              } else {
                onStatusChange("playing");
              }
            } else if (state === 2) {
              onStatusChange("paused");
            } else if (state === 3) {
              if (!desiredPausedRef.current) {
                onStatusChange("loading");
              }
            } else if (state === 0) {
              onStatusChange("paused");
            }
          }
        } catch {
          // Ignore non-JSON messages
        }
      };

      window.addEventListener("message", onMessage);
      return () => window.removeEventListener("message", onMessage);
    }, [sourceKind, hasError, onStatusChange, onVideoReady, sendYtCommand]);

    // Pause cleanly on unmount so audio never leaks
    useEffect(() => {
      const iframe = iframeRef.current;
      const video = videoRef.current;
      return () => {
        if (video) {
          video.pause();
        }
        if (iframe?.contentWindow) {
          try {
            iframe.contentWindow.postMessage(
              JSON.stringify({ event: "command", func: "pauseVideo", args: "" }),
              "*"
            );
          } catch {
            // ignore
          }
        }
      };
    }, []);

    if (hasError) {
      return null;
    }

    const embedUrl = ytKey
      ? `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
          ytKey
        )}?autoplay=1&mute=${
          initialMuted ? 1 : 0
        }&controls=0&modestbranding=1&rel=0&iv_load_policy=3&playsinline=1&enablejsapi=1&loop=1&playlist=${encodeURIComponent(
          ytKey
        )}`
      : "";

    return (
      <div
        className="pointer-events-none absolute inset-0 z-[2] overflow-hidden bg-black/20"
        style={{ containerType: "size" }}
      >
        {sourceKind === "youtube" && ytKey && (
          <div
            className={`absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 transition-opacity duration-1000 ease-out ${
              iframeVisible ? "opacity-100" : "opacity-0"
            }`}
            style={{
              width: "max(100cqw, calc(100cqh * 16 / 9))",
              height: "max(100cqh, calc(100cqw * 9 / 16))",
            }}
          >
            <iframe
              ref={iframeRef}
              key={ytKey}
              src={embedUrl}
              title={`${title} Trailer`}
              tabIndex={-1}
              className="h-full w-full border-0 scale-[1.03]"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              loading="eager"
              onLoad={() => {
                setIframeVisible(true);
                onVideoReady?.();
                if (desiredPausedRef.current) {
                  sendYtCommand("pauseVideo");
                  onStatusChange("paused");
                } else {
                  onStatusChange("playing");
                }
                try {
                  iframeRef.current?.contentWindow?.postMessage(
                    JSON.stringify({ event: "listening" }),
                    "*"
                  );
                } catch {
                  // ignore
                }
              }}
            />
          </div>
        )}

        {sourceKind === "html5-mp4" && source && (
          <video
            ref={videoRef}
            playsInline
            muted={initialMuted}
            autoPlay
            loop
            onCanPlay={() => {
              setIframeVisible(true);
              onVideoReady?.();
            }}
            onPlay={() => {
              setIframeVisible(true);
              onStatusChange("playing");
            }}
            onPause={() => onStatusChange("paused")}
            onError={() => {
              setHasError(true);
              onStatusChange("error");
            }}
            className={`h-full w-full object-cover transition-opacity duration-1000 ease-out ${
              iframeVisible ? "opacity-100" : "opacity-0"
            }`}
          >
            <source src={source} type='video/mp4; codecs="avc1.42E01E, mp4a.40.2"' />
            <source src={source} type="video/mp4" />
          </video>
        )}
      </div>
    );
  }
);

export function getHeroTrailerExternalUrl(source: string | null | undefined): string | null {
  if (isExplicitlyUnavailable(source)) return null;
  if (getVideoSourceKind(source) !== "youtube") return null;
  const key = resolveYouTubeTrailerKey(source);
  if (!key || key === "INVALID_ID_TEST") return null;
  return getYouTubeWatchUrl(key);
}
