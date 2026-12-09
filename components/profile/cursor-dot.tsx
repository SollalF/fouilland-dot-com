"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import { useEffect, useState } from "react";

export function CursorDot() {
  const reduce = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [label, setLabel] = useState("");
  const x = useMotionValue(-100);
  const y = useMotionValue(-100);
  const springX = useSpring(x, { stiffness: 380, damping: 28, mass: 0.35 });
  const springY = useSpring(y, { stiffness: 380, damping: 28, mass: 0.35 });

  useEffect(() => {
    const fine = window.matchMedia(
      "(hover: hover) and (pointer: fine)",
    ).matches;
    if (!fine || reduce) return;

    setEnabled(true);
    document.documentElement.classList.add("brand-cursor");

    const move = (event: PointerEvent) => {
      x.set(event.clientX);
      y.set(event.clientY);
      const next =
        (event.target as Element | null)
          ?.closest?.("[data-cursor]")
          ?.getAttribute("data-cursor") ?? "";
      setLabel((current) => (current === next ? current : next));
    };

    window.addEventListener("pointermove", move);
    return () => {
      window.removeEventListener("pointermove", move);
      document.documentElement.classList.remove("brand-cursor");
    };
  }, [reduce, x, y]);

  if (!enabled) return null;

  const expanded = label.length > 0;

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-[60] flex items-center justify-center rounded-full bg-primary text-[11px] font-medium text-primary-foreground"
      style={{ x: springX, y: springY, translateX: "-50%", translateY: "-50%" }}
      animate={{ width: expanded ? 64 : 10, height: expanded ? 64 : 10 }}
      transition={{ type: "spring", stiffness: 320, damping: 26 }}
    >
      {expanded ? label : null}
    </motion.div>
  );
}
