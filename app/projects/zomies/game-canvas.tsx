"use client";

import { Maximize, Minimize } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { InstallPrompt, isStandaloneDisplay } from "./install-prompt";

type BuildInfo = {
  loaderUrl: string;
  dataUrl: string;
  frameworkUrl: string;
  codeUrl: string;
  productName: string;
  productVersion: string;
  buildId?: string;
};

function withBuild(url: string, buildId: string) {
  if (!buildId) return url;
  return `${url}${url.includes("?") ? "&" : "?"}v=${encodeURIComponent(buildId)}`;
}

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
  webkitFullscreenEnabled?: boolean;
  webkitExitFullscreen?: () => void;
};

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => void;
};

const immersiveClass = "zomies-immersive";

function fullscreenElement() {
  const doc = document as FullscreenDocument;
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

function nativeFullscreenAvailable(frame: HTMLElement) {
  const doc = document as FullscreenDocument;
  const enabled = document.fullscreenEnabled || doc.webkitFullscreenEnabled;
  const target = frame as FullscreenElement;
  return Boolean(
    enabled && (target.requestFullscreen || target.webkitRequestFullscreen),
  );
}

async function enterNativeFullscreen(frame: FullscreenElement) {
  if (frame.requestFullscreen) {
    await frame.requestFullscreen({ navigationUI: "hide" });
    return;
  }

  frame.webkitRequestFullscreen?.();
}

function leaveNativeFullscreen() {
  const doc = document as FullscreenDocument;
  if (document.exitFullscreen) {
    void document.exitFullscreen();
    return;
  }

  doc.webkitExitFullscreen?.();
}

export function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const immersiveRef = useRef(false);
  const [message, setMessage] = useState("Loading the arena");
  const [fullscreen, setFullscreen] = useState(false);
  const [immersive, setImmersive] = useState(false);
  const [standalone, setStandalone] = useState(false);

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    let refit = 0;

    const fit = () => {
      const native = fullscreenElement() === frame;
      const active = native || immersiveRef.current;
      const canvas = canvasRef.current;
      setFullscreen(active);
      if (canvas) {
        canvas.style.width = "100%";
        canvas.style.height = "100%";
      }

      if (immersiveRef.current) {
        const view = window.visualViewport;
        frame.style.top = `${view?.offsetTop ?? 0}px`;
        frame.style.left = `${view?.offsetLeft ?? 0}px`;
        frame.style.right = "auto";
        frame.style.bottom = "auto";
        frame.style.width = `${view?.width ?? window.innerWidth}px`;
        frame.style.height = `${view?.height ?? window.innerHeight}px`;
        return;
      }

      frame.style.top = "";
      frame.style.left = "";
      frame.style.right = "";
      frame.style.bottom = "";

      if (native) {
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

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || !immersiveRef.current) return;
      if (isStandaloneDisplay()) return;
      leaveImmersive();
      fitSoon();
    };

    if (isStandaloneDisplay()) {
      setStandalone(true);
      enterImmersive();
    }

    fit();
    window.addEventListener("resize", fitSoon);
    window.addEventListener("orientationchange", fitSoon);
    window.addEventListener("keydown", onKeyDown);
    window.visualViewport?.addEventListener("resize", fitSoon);
    window.visualViewport?.addEventListener("scroll", fitSoon);
    document.addEventListener("fullscreenchange", fitSoon);
    document.addEventListener("webkitfullscreenchange", fitSoon);
    return () => {
      window.clearTimeout(refit);
      window.removeEventListener("resize", fitSoon);
      window.removeEventListener("orientationchange", fitSoon);
      window.removeEventListener("keydown", onKeyDown);
      window.visualViewport?.removeEventListener("resize", fitSoon);
      window.visualViewport?.removeEventListener("scroll", fitSoon);
      document.removeEventListener("fullscreenchange", fitSoon);
      document.removeEventListener("webkitfullscreenchange", fitSoon);
      document.documentElement.classList.remove(immersiveClass);
    };
  }, []);

  function enterImmersive() {
    immersiveRef.current = true;
    document.documentElement.classList.add(immersiveClass);
    setImmersive(true);
    setFullscreen(true);
    window.dispatchEvent(new Event("resize"));
  }

  function leaveImmersive() {
    immersiveRef.current = false;
    document.documentElement.classList.remove(immersiveClass);
    setImmersive(false);
    setFullscreen(false);
    window.dispatchEvent(new Event("resize"));
  }

  async function toggleFullscreen() {
    const frame = frameRef.current;
    if (!frame) return;

    if (immersiveRef.current) {
      if (standalone) return;
      leaveImmersive();
      return;
    }

    if (fullscreenElement() === frame) {
      leaveNativeFullscreen();
      return;
    }

    if (nativeFullscreenAvailable(frame)) {
      try {
        await enterNativeFullscreen(frame as FullscreenElement);
        if (fullscreenElement() === frame) return;
        await new Promise((resolve) => window.setTimeout(resolve, 50));
        if (fullscreenElement() === frame) return;
      } catch {
        // iPhone browsers expose no element fullscreen, and some refuse it.
      }
    }

    enterImmersive();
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
      const buildId = info.buildId || info.productVersion;
      await loadScript(withBuild(info.loaderUrl, buildId));
      const canvas = canvasRef.current;
      if (cancelled || !canvas || !window.createUnityInstance) return;

      setMessage("");
      instance = await window.createUnityInstance(canvas, {
        dataUrl: withBuild(info.dataUrl, buildId),
        frameworkUrl: withBuild(info.frameworkUrl, buildId),
        codeUrl: withBuild(info.codeUrl, buildId),
        streamingAssetsUrl: "/projects/zomies/StreamingAssets",
        companyName: "Zomies",
        productName: info.productName,
        productVersion: `${info.productVersion}+${buildId}`,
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
    <div
      ref={frameRef}
      className={
        immersive
          ? "fixed inset-0 z-[200] overflow-hidden bg-black"
          : "relative w-full overflow-hidden bg-black"
      }
    >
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
      <InstallPrompt hidden={fullscreen} />
      {standalone ? null : (
        <button
          type="button"
          onClick={() => {
            void toggleFullscreen();
          }}
          aria-pressed={fullscreen}
          aria-label={fullscreen ? "Exit fullscreen" : "Enter fullscreen"}
          className="absolute top-[max(0.75rem,env(safe-area-inset-top))] right-[max(0.75rem,env(safe-area-inset-right))] z-10 flex size-11 touch-manipulation items-center justify-center rounded-md bg-black/70 text-white"
        >
          {fullscreen ? (
            <Minimize className="size-5" aria-hidden />
          ) : (
            <Maximize className="size-5" aria-hidden />
          )}
        </button>
      )}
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
