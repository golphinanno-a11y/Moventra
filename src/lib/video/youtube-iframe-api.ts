/**
 * YouTube IFrame Player API Singleton Loader
 * Ensures the YouTube IFrame API script is injected once and cleanly resolved.
 */

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: string | HTMLElement,
        options: {
          width?: string | number;
          height?: string | number;
          videoId?: string;
          host?: string;
          playerVars?: {
            autoplay?: 0 | 1;
            controls?: 0 | 1;
            enablejsapi?: 0 | 1;
            origin?: string;
            rel?: 0 | 1;
            modestbranding?: 0 | 1;
            playsinline?: 0 | 1;
            mute?: 0 | 1;
            [key: string]: any;
          };
          events?: {
            onReady?: (event: { target: any }) => void;
            onStateChange?: (event: { target: any; data: number }) => void;
            onError?: (event: { target: any; data: number }) => void;
          };
        }
      ) => any;
      PlayerState: {
        UNSTARTED: -1;
        ENDED: 0;
        PLAYING: 1;
        PAUSED: 2;
        BUFFERING: 3;
        CUED: 5;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

export type YouTubeApi = NonNullable<typeof window.YT>;
export type YTPlayerInstance = any;

let apiLoadPromise: Promise<YouTubeApi> | null = null;

export function loadYouTubeIframeApi(): Promise<YouTubeApi> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Cannot load YouTube IFrame API on server side"));
  }

  // Already loaded and ready
  if (window.YT && window.YT.Player) {
    return Promise.resolve(window.YT as YouTubeApi);
  }

  if (apiLoadPromise) {
    return apiLoadPromise;
  }

  apiLoadPromise = new Promise<YouTubeApi>((resolve, reject) => {
    // Safety timeout to prevent hanging forever
    const timer = setTimeout(() => {
      if (window.YT && window.YT.Player) {
        resolve(window.YT as YouTubeApi);
      } else {
        apiLoadPromise = null;
        reject(new Error("YouTube API load timed out"));
      }
    }, 6000);

    // Check if script tag already exists in DOM
    const existingScript = document.querySelector('script[src*="youtube.com/iframe_api"]');

    const previousOnReady = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      clearTimeout(timer);
      if (typeof previousOnReady === "function") {
        try {
          previousOnReady();
        } catch {
          // Ignore previous callback errors
        }
      }
      if (window.YT && window.YT.Player) {
        resolve(window.YT as YouTubeApi);
      } else {
        apiLoadPromise = null;
        reject(new Error("YouTube API failed to initialize"));
      }
    };

    if (!existingScript) {
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      script.onerror = () => {
        clearTimeout(timer);
        apiLoadPromise = null;
        reject(new Error("Failed to load YouTube IFrame API script"));
      };
      const firstScript = document.getElementsByTagName("script")[0];
      if (firstScript && firstScript.parentNode) {
        firstScript.parentNode.insertBefore(script, firstScript);
      } else {
        document.head.appendChild(script);
      }
    }
  });

  return apiLoadPromise;
}
