"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Height of the quiz column inside the visible viewport, including when the
 * mobile keyboard shrinks the visual viewport.
 */
export function useAvailableHeight() {
  const ref = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState<number | null>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const update = () => {
      const viewport = window.visualViewport;
      const top = Math.max(0, element.getBoundingClientRect().top);
      const available = viewport
        ? viewport.height - top
        : window.innerHeight - top;
      if (available < 160) return;
      setHeight(Math.round(available));
    };

    update();
    const viewport = window.visualViewport;
    viewport?.addEventListener("resize", update);
    viewport?.addEventListener("scroll", update);
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);

    return () => {
      viewport?.removeEventListener("resize", update);
      viewport?.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  return { ref, height };
}
