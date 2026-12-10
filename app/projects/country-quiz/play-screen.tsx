"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Flame } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { countries } from "./countries";
import { CountryMap } from "./country-map";
import { FlagImage, flagUrl } from "./flags";
import { hintDescription, hintMarks } from "./hint";
import { findMatchingCountry, matchesCountry } from "./match";
import { answerStreak, type Feedback, type PlayState } from "./play-state";

function formatRemaining(ms: number) {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function feedbackText(
  feedback: Feedback,
  attemptsLeft: number,
  free: boolean,
  streak: number,
) {
  if (feedback.kind === "named") return feedback.name;
  if (feedback.kind === "already") return "Already named.";
  if (feedback.kind === "outside") return "Not in this round.";
  if (feedback.kind === "unknown") return "Not a match.";
  if (feedback.kind === "correct") {
    return streak >= 2 ? `Correct. ${streak} in a row` : "Correct";
  }
  if (feedback.kind === "miss-done") return "Not a match.";
  if (feedback.kind === "miss") {
    return `Not a match. ${feedback.left} ${feedback.left === 1 ? "attempt" : "attempts"} left.`;
  }
  if (!free && attemptsLeft > 1) {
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
  onHint,
  onRevealNext,
  onName,
  onUnknown,
  onEnd,
}: {
  play: PlayState;
  now: number;
  onCorrect: () => void;
  onMiss: () => void;
  onSkip: () => void;
  onHint: () => void;
  onRevealNext: () => void;
  onName: (iso2: string) => void;
  onUnknown: () => void;
  onEnd: () => void;
}) {
  const country = play.order[play.index];
  const [draft, setDraft] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const draftCarries = useRef(false);
  const reclaimFocus = useRef(false);
  const { showMap, showFlag, order } = play.settings;
  const free = order === "free";
  const foundIds = play.recorded
    .filter((answer) => answer.outcome === "correct")
    .map((answer) => answer.iso2);
  const focusCountry = free
    ? (play.order.find((item) => item.iso2 === play.focusIso) ?? null)
    : country;

  useEffect(() => {
    const release = (event: PointerEvent) => {
      if (event.target !== inputRef.current) reclaimFocus.current = false;
    };
    document.addEventListener("pointerdown", release, true);
    return () => document.removeEventListener("pointerdown", release, true);
  }, []);

  useEffect(() => {
    if (free) return;
    if (!draftCarries.current) setDraft("");
    draftCarries.current = false;
    inputRef.current?.focus({ preventScroll: true });
  }, [country?.iso2, free, play.attemptsLeft]);

  useEffect(() => {
    if (play.feedback.kind === "reveal") nextRef.current?.focus();
  }, [play.feedback]);

  useEffect(() => {
    if (!showFlag || free) return;
    const upcoming = play.order[play.index + 1];
    if (!upcoming) return;
    const image = new Image();
    image.src = flagUrl(upcoming.iso2, 640);
  }, [free, play.index, play.order, showFlag]);

  if (!country) return null;

  const remaining =
    play.endsAt == null ? null : formatRemaining(play.endsAt - now);
  const lowTime = play.endsAt != null && play.endsAt - now <= 60_000;
  const streak = free ? null : answerStreak(play.recorded);
  const message = feedbackText(
    play.feedback,
    play.attemptsLeft,
    free,
    streak?.current ?? 0,
  );
  const revealing = play.feedback.kind === "reveal";
  const highlighted = free
    ? foundIds
    : foundIds.includes(country.iso2)
      ? foundIds
      : [...foundIds, country.iso2];

  function focusGuess(field: HTMLInputElement | null = inputRef.current) {
    reclaimFocus.current = true;
    field?.focus({ preventScroll: true });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const guess = draft.trim();
    if (!guess || play.locked) return;
    setDraft("");
    draftCarries.current = false;
    focusGuess();
    if (free) {
      const match = findMatchingCountry(guess, countries);
      if (!match) {
        onUnknown();
      } else {
        onName(match.iso2);
      }
      return;
    }
    if (matchesCountry(guess, country, countries)) {
      onCorrect();
      return;
    }
    onMiss();
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex shrink-0 items-start justify-between gap-2 px-4 pt-3">
        <div className="min-w-0">
          <h1 className="text-base font-semibold">
            {free ? "Name any country" : "Name this country"}
          </h1>
          <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-foreground/75 tabular-nums">
            <span>
              {free
                ? `${foundIds.length} of ${play.order.length}`
                : `${Math.min(play.index + 1, play.order.length)} of ${play.order.length}`}
            </span>
            {streak && streak.current > 0 ? (
              <span
                className={cn(
                  "inline-flex items-center gap-1",
                  streak.current >= 2 && "font-semibold text-success",
                )}
              >
                <Flame className="size-3.5" aria-hidden />
                Streak {streak.current}
              </span>
            ) : null}
            {remaining ? (
              <span className={cn(lowTime && "font-semibold text-destructive")}>
                {remaining}
              </span>
            ) : null}
          </p>
        </div>
        <div className="flex shrink-0 gap-1">
          {free ? null : (
            <Button
              type="button"
              variant="outline"
              className="h-11 shrink-0 px-3"
              disabled={play.locked || play.hintLevel >= 3}
              aria-label={
                play.hintLevel >= 3
                  ? "All hints shown"
                  : play.hintLevel === 0
                    ? "Hint: number of letters and spaces"
                    : play.hintLevel === 1
                      ? "Hint: first letter"
                      : "Hint: last letter"
              }
              onClick={() => {
                onHint();
                focusGuess();
              }}
            >
              Hint
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            className="h-11 shrink-0 px-3"
            onClick={onEnd}
          >
            End
          </Button>
        </div>
      </header>
      {!free && play.hintLevel > 0 ? (
        <p
          className="flex shrink-0 flex-wrap items-end gap-x-1 gap-y-2 px-4 pt-2 text-lg leading-none"
          aria-live="polite"
          aria-label={hintDescription(country.name, play.hintLevel)}
        >
          {hintMarks(country.name, play.hintLevel).map((mark, index) => {
            if (mark.type === "space") {
              return <span key={index} className="w-2" aria-hidden />;
            }
            if (mark.type === "symbol") {
              return (
                <span
                  key={index}
                  className="inline-flex h-7 items-end px-0.5 pb-0.5"
                  aria-hidden
                >
                  {mark.value}
                </span>
              );
            }
            if (mark.type === "letter") {
              return (
                <span
                  key={index}
                  className="inline-flex h-7 w-4 items-end justify-center font-semibold"
                  aria-hidden
                >
                  {mark.value}
                </span>
              );
            }
            return (
              <span
                key={index}
                className="inline-flex h-7 w-4 items-end justify-center"
                aria-hidden
              >
                <span className="mb-1.5 h-1 w-3 rounded-full bg-foreground" />
              </span>
            );
          })}
        </p>
      ) : null}

      <div className="relative mt-2 min-h-[140px] flex-1">
        {showMap ? (
          <CountryMap
            focus={focusCountry}
            highlighted={highlighted}
            pool={free ? play.order : [country]}
          />
        ) : null}
        {showMap && showFlag && focusCountry ? (
          <div className="pointer-events-none absolute top-3 left-3 z-10 overflow-hidden rounded-md border bg-background shadow-sm">
            <FlagImage
              key={focusCountry.iso2}
              iso2={focusCountry.iso2}
              width={320}
              alt=""
              className="h-14 w-24 object-cover sm:h-16 sm:w-28"
            />
          </div>
        ) : null}
        {!showMap && showFlag && !free ? (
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
            <p
              aria-live="polite"
              className={cn(
                "mb-2 min-h-5 text-sm",
                (play.feedback.kind === "correct" ||
                  play.feedback.kind === "named") &&
                  "font-medium text-success",
                (play.feedback.kind === "miss" ||
                  play.feedback.kind === "miss-done") &&
                  "text-destructive",
                play.feedback.kind === "idle" && "text-foreground/75",
              )}
            >
              {message}
            </p>
            <div className="flex items-center gap-2">
              <Input
                ref={inputRef}
                value={draft}
                onChange={(event) => {
                  draftCarries.current = true;
                  setDraft(event.target.value);
                }}
                onBlur={(event) => {
                  if (!reclaimFocus.current) return;
                  const field = event.currentTarget;
                  if (!field.isConnected) return;
                  field.focus({ preventScroll: true });
                }}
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
              {free ? null : (
                <Button
                  type="button"
                  variant="outline"
                  className="h-12 shrink-0 px-3"
                  disabled={play.locked}
                  onClick={() => {
                    draftCarries.current = false;
                    setDraft("");
                    onSkip();
                  }}
                >
                  Skip
                </Button>
              )}
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
