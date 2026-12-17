"use client";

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
      config: Record<string, string>,
      onProgress?: (progress: number) => void,
    ) => Promise<UnityInstance>;
  }
}

export function GameCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const [message, setMessage] = useState("Loading the arena");

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;

    const fit = () => {
      const top = frame.getBoundingClientRect().top;
      const viewport = window.visualViewport?.height ?? window.innerHeight;
      frame.style.height = `${Math.max(240, Math.round(viewport - top))}px`;
    };

    fit();
    window.addEventListener("resize", fit);
    window.visualViewport?.addEventListener("resize", fit);
    return () => {
      window.removeEventListener("resize", fit);
      window.visualViewport?.removeEventListener("resize", fit);
    };
  }, []);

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
    <div ref={frameRef} className="relative w-full bg-black">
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
