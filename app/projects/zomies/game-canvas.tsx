"use client";

import { Maximize, Minimize } from "lucide-react";
import { useEffect, useRef, useState } from "react";

type BuildInfo = {
  loaderUrl: string;
  dataUrl: string;
  frameworkUrl: string;
  codeUrl: string;
  productName: string;
  productVersion: string;
};

type UnityInstance = {
  Quit?: () => Promise<void>;
};

declare global {
  interface Window {
    createUnityInstance?: (
      canvas: HTMLCanvasElement,
      config: {
        dataUrl: string;
        frameworkUrl: string;
        codeUrl: string;
        streamingAssetsUrl: string;
        companyName: string;
        productName: string;
        productVersion: string;
        autoSyncPersistentDataPath: boolean;
      },
      onProgress?: (progress: number) => void,
    ) => Promise<UnityInstance>;
  }
}

type FullscreenDocument = Document & {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => void;
};

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => void;
};

function fullscreenElement() {
  const doc = document as FullscreenDocument;
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

export function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState("Loading the arena");
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    let refit = 0;

    const fit = () => {
      const active = fullscreenElement() === frame;
      const canvas = canvasRef.current;
      setFullscreen(active);
      if (canvas) {
        canvas.style.width = "100%";
        canvas.style.height = "100%";
      }

      if (active) {
        frame.style.width = "100%";
        frame.style.height = "100%";
        return;
      }

      frame.style.width = "";
      const top = frame.getBoundingClientRect().top;
      const seen = window.visualViewport?.height;
      const inner = window.innerHeight;
      const viewport = seen && inner ? Math.min(seen, inner) : (seen ?? inner);
      frame.style.height = `${Math.max(240, Math.round(viewport - top))}px`;
    };

    const fitSoon = () => {
      fit();
      window.clearTimeout(refit);
      refit = window.setTimeout(fit, 250);
    };

    fit();
    window.addEventListener("resize", fitSoon);
    window.addEventListener("orientationchange", fitSoon);
    window.visualViewport?.addEventListener("resize", fitSoon);
    document.addEventListener("fullscreenchange", fitSoon);
    document.addEventListener("webkitfullscreenchange", fitSoon);
    return () => {
      window.clearTimeout(refit);
      window.removeEventListener("resize", fitSoon);
      window.removeEventListener("orientationchange", fitSoon);
      window.visualViewport?.removeEventListener("resize", fitSoon);
      document.removeEventListener("fullscreenchange", fitSoon);
      document.removeEventListener("webkitfullscreenchange", fitSoon);
    };
  }, []);

  function toggleFullscreen() {
    const frame = frameRef.current;
    if (!frame) return;

    if (fullscreenElement() === frame) {
      const doc = document as FullscreenDocument;
      if (document.exitFullscreen) {
        void document.exitFullscreen();
      } else {
        doc.webkitExitFullscreen?.();
      }
      return;
    }

    const target = frame as FullscreenElement;
    try {
      if (frame.requestFullscreen) {
        void Promise.resolve(
          frame.requestFullscreen({ navigationUI: "hide" }),
        ).catch(() => setFullscreen(false));
        return;
      }

      target.webkitRequestFullscreen?.();
    } catch {
      setFullscreen(false);
    }
  }

  useEffect(() => {
    let cancelled = false;
    let instance: UnityInstance | null = null;

    async function boot() {
      const response = await fetch("/projects/zomies/build.json");
      if (!response.ok) {
        if (!cancelled)
          setMessage("The playable build is not on the site yet.");
        return;
      }

      const info = (await response.json()) as BuildInfo;
      await loadScript(info.loaderUrl);
      const canvas = canvasRef.current;
      if (cancelled || !canvas || !window.createUnityInstance) return;

      setMessage("");
      instance = await window.createUnityInstance(canvas, {
        dataUrl: info.dataUrl,
        frameworkUrl: info.frameworkUrl,
        codeUrl: info.codeUrl,
        streamingAssetsUrl: "/projects/zomies/StreamingAssets",
        companyName: "Zomies",
        productName: info.productName,
        productVersion: info.productVersion,
        autoSyncPersistentDataPath: true,
      });
    }

    boot().catch((error: unknown) => {
      if (!cancelled) {
        setMessage(
          error instanceof Error ? error.message : "The game failed to start.",
        );
      }
    });

    return () => {
      cancelled = true;
      void instance?.Quit?.();
    };
  }, []);

  return (
    <div ref={frameRef} className="relative w-full overflow-hidden bg-black">
      <canvas
        ref={canvasRef}
        id="zomies-canvas"
        className="h-full w-full touch-none"
      />
      {message ? (
        <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-white">
          {message}
        </p>
      ) : null}
      <button
        type="button"
        onClick={toggleFullscreen}
        aria-pressed={fullscreen}
        aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
        className="absolute top-3 right-3 z-10 flex size-11 items-center justify-center rounded-md bg-black/70 text-white"
      >
        {fullscreen ? (
          <Minimize className="size-5" aria-hidden />
        ) : (
          <Maximize className="size-5" aria-hidden />
        )}
      </button>
    </div>
  );
}

function loadScript(src: string) {
  return new Promise<void>((resolve, reject) => {
    if (document.querySelector(`script[src="${src}"]`)) {
      resolve();
      return;
    }

    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Could not load the game."));
    document.body.appendChild(script);
  });
}
