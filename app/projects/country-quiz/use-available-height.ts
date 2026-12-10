"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

/**
 * Fits the quiz to the visible screen. The column shrinks to the area above
 * the keyboard, and follows that area if the browser pans the page up.
 */
export function useAvailableHeight() {
  const ref = useRef<HTMLDivElement>(null);
  const [style, setStyle] = useState<CSSProperties>();

  useEffect(() => {
    const element = ref.current;
    if (!element) return;

    const update = () => {
      if (window.scrollX !== 0 || window.scrollY !== 0) {
        window.scrollTo(0, 0);
      }
      const viewport = window.visualViewport;
      const viewportHeight = viewport?.height ?? window.innerHeight;
      const viewportTop = viewport?.offsetTop ?? 0;
      const headerHeight = element.offsetTop;
      const top = Math.max(headerHeight, viewportTop);
      const available = viewportTop + viewportHeight - top;
      if (available < 160) return;
      const shift = top - headerHeight;
      setStyle({
        height: Math.round(available),
        transform: shift > 0 ? `translateY(${Math.round(shift)}px)` : "none",
      });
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

  return { ref, style };
}
