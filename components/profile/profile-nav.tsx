"use client";

import { ModeToggle } from "@/components/mode-toggle";
import { UiSettingsPickerLazy } from "@/components/ui-settings-picker-lazy";
import { Menu, X } from "lucide-react";
import { useEffect, useState } from "react";

const LINKS = [
  { href: "#work", label: "Work" },
  { href: "#projects", label: "Projects" },
  { href: "#skills", label: "Skills" },
  { href: "#about", label: "About" },
] as const;

const linkClass =
  "brand-label text-foreground transition-colors hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

export function ProfileNav({ email }: { email: string }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previous;
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 flex h-[72px] items-center justify-end px-4 md:px-10">
        <nav className="hidden items-center gap-8 md:flex" aria-label="Page">
          {LINKS.map((link) => (
            <a key={link.href} href={link.href} className={linkClass}>
              {link.label}
            </a>
          ))}
          <div className="flex items-center gap-1">
            <ModeToggle />
            <UiSettingsPickerLazy side="bottom" />
          </div>
          <a
            href={`mailto:${email}`}
            className="brand-label rounded-full bg-primary px-4 py-2.5 text-primary-foreground transition-transform hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-foreground active:scale-[0.98]"
          >
            Contact
          </a>
        </nav>
        <div className="flex items-center gap-3 md:hidden">
          <a
            href={`mailto:${email}`}
            className="brand-label rounded-full bg-primary px-4 py-2.5 text-primary-foreground active:scale-[0.98]"
          >
            Contact
          </a>
          <button
            type="button"
            className="flex size-11 items-center justify-center text-foreground"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            onClick={() => setOpen((value) => !value)}
          >
            {open ? (
              <X className="size-6" strokeWidth={1.5} />
            ) : (
              <Menu className="size-6" strokeWidth={1.5} />
            )}
          </button>
        </div>
      </header>
      {open ? (
        <div className="fixed inset-0 z-40 flex flex-col justify-center bg-background px-8 md:hidden">
          <nav className="flex flex-col gap-6" aria-label="Mobile">
            {LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={close}
                className="font-display text-5xl font-semibold tracking-[-0.02em] text-foreground"
              >
                {link.label}
              </a>
            ))}
            <div className="mt-4 flex flex-col gap-1 border-t border-border pt-6 text-foreground [&_button]:size-12 [&_button]:text-foreground [&_svg]:size-7">
              <div className="flex items-center gap-3">
                <ModeToggle />
                <span className="font-display text-3xl font-semibold tracking-[-0.02em]">
                  Theme
                </span>
              </div>
              <div className="flex items-center gap-3">
                <UiSettingsPickerLazy side="bottom" align="start" />
                <span className="font-display text-3xl font-semibold tracking-[-0.02em]">
                  Style
                </span>
              </div>
            </div>
          </nav>
        </div>
      ) : null}
    </>
  );
}
