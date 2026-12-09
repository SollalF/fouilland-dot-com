const WORDMARKS = [
  "Intact",
  "Solomon Learning",
  "goodclass.ai",
  "PolyU",
  "Radiance Tech",
  "PolyHack",
  "GDSC Hong Kong",
] as const;

export function LogoMarquee() {
  const loop = [...WORDMARKS, ...WORDMARKS];

  return (
    <section aria-label="Organizations" className="border-y border-border">
      <h2 className="sr-only">Organizations</h2>
      <div className="overflow-hidden">
        <ul className="brand-marquee items-center gap-16 py-6">
          {loop.map((name, index) => (
            <li
              key={`${name}-${index}`}
              aria-hidden={index >= WORDMARKS.length}
              className="font-display text-2xl font-semibold tracking-[-0.02em] text-foreground/55 uppercase transition-colors duration-300 hover:text-foreground"
            >
              {name}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
