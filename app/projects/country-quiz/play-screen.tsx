"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { countries } from "./countries";
import { CountryMap } from "./country-map";
import { FlagImage, flagUrl } from "./flags";
import { matchesCountry } from "./match";
import type { Feedback, PlayState } from "./play-state";

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function feedbackText(feedback: Feedback, attemptsLeft: number) {
  if (feedback.kind === "correct") return "Correct";
  if (feedback.kind === "miss-done") return "Not a match.";
  if (feedback.kind === "miss") {
    return `Not a match. ${feedback.left} ${feedback.left === 1 ? "attempt" : "attempts"} left.`;
  }
  if (attemptsLeft > 1) {
    return `${attemptsLeft} attempts left`;
  }
  return "";
}

export function PlayScreen({
  play,
  now,
  onCorrect,
  onMiss,
  onSkip,
  onRevealNext,
  onEnd,
}: {
  play: PlayState;
  now: number;
  onCorrect: () => void;
  onMiss: () => void;
  onSkip: () => void;
  onRevealNext: () => void;
  onEnd: () => void;
}) {
  const country = play.order[play.index];
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const { showMap, showFlag } = play.settings;

  useEffect(() => {
    setDraft("");
  }, [country?.iso2, play.attemptsLeft]);

  useEffect(() => {
    if (play.feedback.kind === "reveal") nextRef.current?.focus();
  }, [play.feedback]);

  useEffect(() => {
    if (!showFlag) return;
    const upcoming = play.order[play.index + 1];
    if (!upcoming) return;
    const image = new Image();
    image.src = flagUrl(upcoming.iso2, 640);
  }, [play.index, play.order, showFlag]);

  if (!country) return null;

  const remaining =
    play.endsAt == null ? null : formatRemaining(play.endsAt - now);
  const lowTime = play.endsAt != null && play.endsAt - now <= 60_000;
  const message = feedbackText(play.feedback, play.attemptsLeft);
  const revealing = play.feedback.kind === "reveal";

  function submit(event: FormEvent) {
    event.preventDefault();
    const guess = draft.trim();
    if (!guess || play.locked) return;
    if (matchesCountry(guess, country, countries)) {
      onCorrect();
      return;
    }
    const willRetry = play.attemptsLeft > 1;
    onMiss();
    if (willRetry) {
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 items-start justify-between gap-2 px-4 pt-3">
        <div className="min-w-0">
          <h1 className="text-base font-semibold">Name this country</h1>
          <p className="mt-0.5 flex gap-3 text-sm text-foreground/75 tabular-nums">
            <span>
              {Math.min(play.index + 1, play.order.length)} of{" "}
              {play.order.length}
            </span>
            {remaining ? (
              <span className={cn(lowTime && "font-semibold text-destructive")}>
                {remaining}
              </span>
            ) : null}
          </p>
        </div>
        <Button
          type="button"
          variant="ghost"
          className="h-11 shrink-0 px-3"
          onClick={onEnd}
        >
          End
        </Button>
      </header>

      <div className="relative mt-2 min-h-[140px] flex-1">
        {showMap ? <CountryMap country={country} /> : null}
        {showMap && showFlag ? (
          <div className="pointer-events-none absolute top-3 left-3 z-10 overflow-hidden rounded-md border bg-background shadow-sm">
            <FlagImage
              key={country.iso2}
              iso2={country.iso2}
              width={320}
              alt=""
              className="h-14 w-24 object-cover sm:h-16 sm:w-28"
            />
          </div>
        ) : null}
        {!showMap && showFlag ? (
          <div className="flex h-full items-center justify-center p-4">
            <FlagImage
              key={country.iso2}
              iso2={country.iso2}
              width={640}
              alt=""
              fit="contain"
              className="border"
            />
          </div>
        ) : null}
      </div>

      <div className="shrink-0 border-t bg-background px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        {revealing ? (
          <div>
            <p className="text-center text-xl font-semibold" aria-live="polite">
              It was {country.name}
            </p>
            <Button
              ref={nextRef}
              type="button"
              className="mt-3 h-12 w-full text-base"
              onClick={onRevealNext}
            >
              Next
            </Button>
          </div>
        ) : (
          <form autoComplete="off" onSubmit={submit}>
            <div className="flex items-center gap-2">
              <Input
                ref={inputRef}
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                disabled={play.locked}
                placeholder="Country name"
                aria-label="Country name"
                autoCapitalize="none"
                autoCorrect="off"
                autoComplete="off"
                spellCheck={false}
                enterKeyHint="go"
                name="quiz-guess"
                className="h-12 text-base md:text-base"
              />
              <Button
                type="submit"
                className="h-12 shrink-0 px-3"
                disabled={play.locked || draft.trim().length === 0}
              >
                Guess
              </Button>
              <Button
                type="button"
                variant="outline"
                className="h-12 shrink-0 px-3"
                disabled={play.locked}
                onClick={onSkip}
              >
                Skip
              </Button>
            </div>
            <p
              aria-live="polite"
              className={cn(
                "mt-2 min-h-5 text-sm",
                play.feedback.kind === "correct" && "font-medium text-success",
                (play.feedback.kind === "miss" ||
                  play.feedback.kind === "miss-done") &&
                  "text-destructive",
                play.feedback.kind === "idle" && "text-foreground/75",
              )}
            >
              {message}
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
