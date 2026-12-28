"use client";

import { useEffect, useState } from "react";

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
};

export function isStandaloneDisplay() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.matchMedia("(display-mode: fullscreen)").matches ||
    Boolean((navigator as Navigator & { standalone?: boolean }).standalone)
  );
}

export function InstallPrompt({ hidden = false }: { hidden?: boolean }) {
  const [deferred, setDeferred] = useState<BeforeInstallPromptEvent | null>(
    null,
  );
  const [ready, setReady] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [iosHint, setIosHint] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setReady(true);
    if (isStandaloneDisplay()) {
      setInstalled(true);
      return;
    }

    setIosHint(/iPad|iPhone|iPod/.test(navigator.userAgent));

    const onPrompt = (event: Event) => {
      event.preventDefault();
      setDeferred(event as BeforeInstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
      setOpen(false);
    };

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!ready || installed || hidden) return null;

  return (
    <div className="absolute top-[max(0.75rem,env(safe-area-inset-top))] left-[max(0.75rem,env(safe-area-inset-left))] z-10 flex max-w-[min(18rem,calc(100%-5.5rem))] flex-col items-start gap-2">
      <button
        type="button"
        onClick={async () => {
          if (deferred) {
            await deferred.prompt();
            const choice = await deferred.userChoice;
            if (choice.outcome === "accepted") setInstalled(true);
            setDeferred(null);
            return;
          }
          setOpen((value) => !value);
        }}
        className="flex h-11 touch-manipulation items-center rounded-md bg-black/70 px-3 text-sm text-white"
      >
        Install
      </button>
      {open ? (
        <p className="rounded-md bg-black/80 px-3 py-2 text-left text-sm text-white">
          {iosHint
            ? "On iPhone, tap Share, then Add to Home Screen. Open Zomies from the home screen to play without the browser bar."
            : "Install Zomies from the browser menu to play without the address bar."}
        </p>
      ) : null}
    </div>
  );
}
