"use client";

import { DATA } from "@/data/resume";
import { motion, useReducedMotion } from "motion/react";
import Image from "next/image";
import type { CSSProperties } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

const nameClass =
  "w-full min-w-0 text-center font-display text-[length:clamp(28px,9.4cqi,200px)] font-extrabold uppercase leading-[0.82] tracking-[-0.045em] whitespace-nowrap text-foreground";

function NameLine({
  text,
  delay,
  className,
}: {
  text: string;
  delay: number;
  className?: string;
}) {
  const reduce = useReducedMotion();

  return (
    <div className={`w-full min-w-0 ${className ?? ""}`} aria-hidden>
      <div className="overflow-hidden">
        <motion.p
          initial={reduce ? false : { y: "110%" }}
          animate={{ y: 0 }}
          transition={{ duration: 1, delay, ease }}
          className={nameClass}
        >
          {text}
        </motion.p>
      </div>
    </div>
  );
}

function Portrait({
  className,
  style,
}: {
  className: string;
  style?: CSSProperties;
}) {
  const reduce = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, scale: 1.06 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 1.2, delay: 0.3, ease }}
    >
      <div className="relative h-full w-full" style={style}>
        <Image
          src={DATA.avatarUrl}
          alt="Portrait of Sollal Fouilland"
          fill
          priority
          sizes="(min-width: 768px) 720px, 100vw"
          className="object-cover object-[80%_32%]"
        />
      </div>
    </motion.div>
  );
}

const portraitMask = {
  WebkitMaskImage:
    "linear-gradient(to right, transparent, #000 16%, #000 84%, transparent), linear-gradient(to bottom, transparent, #000 10%, #000 88%, transparent)",
  maskImage:
    "linear-gradient(to right, transparent, #000 16%, #000 84%, transparent), linear-gradient(to bottom, transparent, #000 10%, #000 88%, transparent)",
  WebkitMaskComposite: "source-in",
  maskComposite: "intersect",
} as const;

export function ProfileHero() {
  const reduce = useReducedMotion();
  const [first, last] = DATA.name.split(" ");

  return (
    <section className="flex min-h-[100dvh] flex-col overflow-x-clip px-4 pt-[72px] pb-8 md:px-10">
      <h1 className="sr-only">{DATA.name}</h1>
      <motion.p
        initial={reduce ? false : { opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, ease }}
        className="brand-label pt-4 text-center text-primary md:pt-6"
      >
        Full stack developer
      </motion.p>

      <div className="@container flex w-full min-w-0 flex-1 flex-col justify-center">
        <div className="md:hidden">
          <NameLine text={first} delay={0} />
          <NameLine text={last} delay={0.12} />
          <Portrait
            className="relative mx-auto mt-8 h-[42vh] w-full max-w-md"
            style={portraitMask}
          />
        </div>

        <div className="relative isolate hidden md:block">
          <NameLine text={first} delay={0} className="relative z-0" />
          <Portrait
            className="pointer-events-none relative z-10 mx-auto -mt-[16vw] h-[min(72vh,780px)] w-[min(48vw,520px)]"
            style={portraitMask}
          />
          <NameLine
            text={last}
            delay={0.12}
            className="relative z-20 -mt-[22vw] mix-blend-normal"
          />
        </div>
      </div>

      <motion.p
        initial={reduce ? false : { opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8, delay: 0.5, ease }}
        className="brand-body mx-auto max-w-3xl text-center text-foreground"
      >
        {DATA.description}
      </motion.p>
    </section>
  );
}
