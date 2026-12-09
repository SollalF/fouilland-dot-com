"use client";

import { ArrowUpRight } from "lucide-react";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
} from "motion/react";
import Image from "next/image";
import { useState, type PointerEvent } from "react";

export type ExperienceItem = {
  id: string;
  title: string;
  description?: string;
  meta: string;
  period: string;
  href?: string;
  image?: string;
};

export type ExperienceGroup = {
  label: string;
  items: ExperienceItem[];
};

export function ExperienceList({ groups }: { groups: ExperienceGroup[] }) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState<ExperienceItem | null>(null);
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const springX = useSpring(x, { stiffness: 420, damping: 36, mass: 0.4 });
  const springY = useSpring(y, { stiffness: 420, damping: 36, mass: 0.4 });

  const move = (event: PointerEvent, item: ExperienceItem) => {
    if (reduce || window.matchMedia("(max-width: 767px)").matches) return;
    x.set(event.clientX + 28);
    y.set(event.clientY - 24);
    setActive((current) => {
      if (!item.image) return null;
      return current?.id === item.id ? current : item;
    });
  };

  return (
    <div className="flex flex-col gap-16">
      {groups.map((group) => (
        <div key={group.label}>
          <h3 className="font-display mb-6 text-2xl font-semibold tracking-[-0.02em]">
            {group.label}
          </h3>
          <ul>
            {group.items.map((item) => (
              <li
                key={item.id}
                className="group border-b border-border py-8"
                onPointerMove={(event) => move(event, item)}
                onPointerLeave={() => setActive(null)}
              >
                <div className="flex gap-4">
                  <ArrowUpRight
                    className="mt-2 size-6 shrink-0 text-primary transition-transform duration-300 ease-out group-hover:translate-x-2.5"
                    strokeWidth={1.5}
                    aria-hidden
                  />
                  <div className="min-w-0 flex-1 transition-transform duration-300 ease-out group-hover:translate-x-1.5">
                    <div className="flex min-w-0 flex-col gap-3 md:flex-row md:items-baseline md:justify-between md:gap-x-6">
                      {item.href ? (
                        <a
                          href={item.href}
                          target="_blank"
                          rel="noreferrer"
                          className="block w-full min-w-0 truncate font-display text-[clamp(28px,3vw,48px)] font-semibold leading-none tracking-[-0.02em] hover:text-primary md:w-auto md:flex-1"
                        >
                          {item.title}
                        </a>
                      ) : (
                        <p className="w-full min-w-0 truncate font-display text-[clamp(28px,3vw,48px)] font-semibold leading-none tracking-[-0.02em] md:w-auto md:flex-1">
                          {item.title}
                        </p>
                      )}
                      <p className="shrink-0 text-sm text-muted-foreground tabular-nums">
                        {item.period}
                      </p>
                    </div>
                    {item.description ? (
                      <p className="brand-body mt-4 max-w-[68ch] text-foreground/90">
                        {item.description}
                      </p>
                    ) : null}
                    <p className="mt-4 text-sm text-muted-foreground">
                      {item.meta}
                    </p>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ))}
      {active?.image && !reduce ? (
        <motion.div
          className="pointer-events-none fixed top-0 left-0 z-30 hidden h-32 w-48 bg-[#f2f0ee] md:block"
          style={{ x: springX, y: springY }}
        >
          <Image
            src={active.image}
            alt=""
            fill
            sizes="192px"
            className="object-contain p-3"
          />
        </motion.div>
      ) : null}
    </div>
  );
}
