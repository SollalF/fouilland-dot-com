"use client";

import { useEffect, useState } from "react";

function canUseShareSheet() {
  return (
    typeof navigator.share === "function" &&
    window.matchMedia("(hover: none) and (pointer: coarse)").matches
  );
}

export function useShareAction(text: string) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );

  useEffect(() => {
    if (copyState === "idle") return;
    const id = window.setTimeout(() => setCopyState("idle"), 2000);
    return () => window.clearTimeout(id);
  }, [copyState]);

  async function share() {
    if (canUseShareSheet()) {
      try {
        await navigator.share({ text });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  const copyMessage =
    copyState === "copied"
      ? "Copied to clipboard"
      : copyState === "failed"
        ? "Couldn't copy"
        : "";

  return { copyState, share, copyMessage };
}
