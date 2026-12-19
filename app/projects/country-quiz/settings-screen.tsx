"use client";

import { useState, type ReactNode } from "react";
import { Check, Minus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { CONTINENTS, type Continent } from "./countries";
import { HistoryList } from "./history-list";
import { InstallPrompt } from "./install-prompt";
import type { QuizHistoryEntry } from "./history";
import {
  TIME_CHOICES,
  type QuizSettings,
  type RevealMode,
  type RoundOrder,
  type WrongMode,
} from "./settings";

const HISTORY_PREVIEW = 3;

const choiceClass =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-md border px-3 text-sm font-medium touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring motion-safe:active:scale-[0.98]";

function Choice({
  pressed,
  onClick,
  children,
  className,
  disabled = false,
}: {
  pressed: boolean;
  onClick: () => void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        choiceClass,
        pressed
          ? "border-primary bg-primary text-primary-foreground"
          : "border-border bg-background text-foreground",
        disabled && "opacity-50",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function SettingsScreen({
  settings,
  poolCount,
  fromShare = false,
  history,
  onChange,
  onStart,
  onOpenHistory,
  onOpenEntry,
  onReplayEntry,
}: {
  settings: QuizSettings;
  poolCount: number;
  fromShare?: boolean;
  history: readonly QuizHistoryEntry[];
  onChange: (settings: QuizSettings) => void;
  onStart: () => void;
  onOpenHistory: () => void;
  onOpenEntry: (entry: QuizHistoryEntry) => void;
  onReplayEntry: (entry: QuizHistoryEntry) => void;
}) {
  const [clueHint, setClueHint] = useState(false);
  const free = settings.order === "free";
  const canStart =
    poolCount > 0 && (free || settings.showMap || settings.showFlag);

  function toggleContinent(continent: Continent) {
    const selected = settings.continents.includes(continent);
    const continents = CONTINENTS.filter((item) =>
      selected
        ? settings.continents.includes(item) && item !== continent
        : settings.continents.includes(item) || item === continent,
    );
    onChange({ ...settings, continents });
  }

  function setShowMap(next: boolean) {
    if (free && !next) {
      setClueHint(true);
      return;
    }
    if (!next && !settings.showFlag) {
      setClueHint(true);
      return;
    }
    setClueHint(false);
    onChange({ ...settings, showMap: next });
  }

  function setShowFlag(next: boolean) {
    if (free) return;
    if (!next && !settings.showMap) {
      setClueHint(true);
      return;
    }
    setClueHint(false);
    onChange({ ...settings, showFlag: next });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-4">
        <h1 className="text-3xl font-semibold tracking-tight">Country quiz</h1>
        <p className="mt-1 max-w-[40ch] text-base text-foreground/75">
          {fromShare
            ? "Opened from a shared link, with the same settings. They stay on this device."
            : "Settings stay on this device."}
        </p>
        <InstallPrompt />

        {history.length > 0 ? (
          <section className="mt-6">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-base font-semibold">History</h2>
              <button
                type="button"
                className="min-h-11 px-3 text-sm font-medium text-primary touch-manipulation"
                onClick={onOpenHistory}
              >
                {history.length > HISTORY_PREVIEW
                  ? `See all (${history.length})`
                  : "See all"}
              </button>
            </div>
            <HistoryList
              entries={history.slice(0, HISTORY_PREVIEW)}
              onOpen={onOpenEntry}
              onReplay={onReplayEntry}
            />
          </section>
        ) : null}

        <section className="mt-6">
          <h2 className="text-base font-semibold">Round</h2>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {(
              [
                ["prompted", "One by one"],
                ["free", "Any order"],
              ] as const
            ).map(([value, label]) => (
              <Choice
                key={value}
                pressed={settings.order === value}
                onClick={() =>
                  onChange({
                    ...settings,
                    order: value satisfies RoundOrder,
                    showMap: value === "free" ? true : settings.showMap,
                    showFlag: value === "free" ? false : settings.showFlag,
                  })
                }
              >
                {label}
              </Choice>
            ))}
          </div>
          <p className="mt-2 text-sm text-foreground/75">
            {free
              ? "Type any country in the set. Each one you name stays marked on the map."
              : "Each country is shown for you to name. Hints show the length, then the first letter, then the last."}
          </p>
        </section>

        <fieldset className="mt-6">
          <div className="flex items-center justify-between gap-3">
            <legend className="text-base font-semibold">Continents</legend>
            <div className="flex">
              <button
                type="button"
                className="min-h-11 px-3 text-sm font-medium text-primary touch-manipulation"
                onClick={() =>
                  onChange({ ...settings, continents: [...CONTINENTS] })
                }
              >
                All
              </button>
              <button
                type="button"
                className="min-h-11 px-3 text-sm font-medium text-primary touch-manipulation"
                onClick={() => onChange({ ...settings, continents: [] })}
              >
                Clear
              </button>
            </div>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {CONTINENTS.map((continent) => {
              const pressed = settings.continents.includes(continent);
              return (
                <Choice
                  key={continent}
                  pressed={pressed}
                  onClick={() => toggleContinent(continent)}
                >
                  {pressed ? <Check className="size-4" aria-hidden /> : null}
                  {continent}
                </Choice>
              );
            })}
          </div>
        </fieldset>

        <section className="mt-6">
          <h2 className="text-base font-semibold">Clues</h2>
          <div className="mt-2 flex min-h-12 items-center justify-between gap-3">
            <Label htmlFor="quiz-map" className="flex-1 py-2 text-base">
              Map
            </Label>
            <Switch
              id="quiz-map"
              checked={settings.showMap}
              onCheckedChange={setShowMap}
              aria-label="Show the map"
            />
          </div>
          <p className="text-sm text-foreground/75">
            {free
              ? "The map stays on. Named countries stay marked."
              : "Country outlines, zoomed to the country."}
          </p>
          <div className="mt-3 flex min-h-12 items-center justify-between gap-3">
            <Label htmlFor="quiz-flag" className="flex-1 py-2 text-base">
              Flag
            </Label>
            <Switch
              id="quiz-flag"
              checked={free ? false : settings.showFlag}
              disabled={free}
              onCheckedChange={setShowFlag}
              aria-label="Show the flag"
            />
          </div>
          {free ? (
            <p className="text-sm text-foreground/75">
              Flags stay off in an any-order round.
            </p>
          ) : null}
          {clueHint ? (
            <p className="text-sm text-foreground" role="status">
              {free
                ? "The map stays on in an any-order round."
                : "Leave the map, the flag, or both turned on."}
            </p>
          ) : null}
        </section>

        <section className="mt-6">
          <div className="flex min-h-12 items-center justify-between gap-3">
            <Label htmlFor="quiz-timer" className="text-base font-semibold">
              Time limit
            </Label>
            <Switch
              id="quiz-timer"
              checked={settings.timeLimitEnabled}
              onCheckedChange={(timeLimitEnabled) =>
                onChange({ ...settings, timeLimitEnabled })
              }
              aria-label="Use a time limit"
            />
          </div>
          {settings.timeLimitEnabled ? (
            <>
              <p className="mt-1 text-sm text-foreground/75">Minutes</p>
              <div className="mt-2 grid grid-cols-5 gap-2">
                {TIME_CHOICES.map((minutes) => (
                  <Choice
                    key={minutes}
                    pressed={settings.timeLimitMinutes === minutes}
                    onClick={() =>
                      onChange({ ...settings, timeLimitMinutes: minutes })
                    }
                    className="px-0 tabular-nums"
                  >
                    {minutes}
                  </Choice>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-foreground/75">
              {free
                ? "The round ends when every country has been named."
                : settings.learning
                  ? "The quiz ends when you have named every country."
                  : "The quiz ends when every country has been played."}
            </p>
          )}
        </section>

        {free ? null : (
          <>
            <section className="mt-6">
              <div className="flex min-h-12 items-center justify-between gap-3">
                <Label
                  htmlFor="quiz-learning"
                  className="text-base font-semibold"
                >
                  Learning
                </Label>
                <Switch
                  id="quiz-learning"
                  checked={settings.learning}
                  onCheckedChange={(learning) =>
                    onChange({ ...settings, learning })
                  }
                  aria-label="Learning mode"
                />
              </div>
              <p className="text-sm text-foreground/75">
                Missed countries come back until you name them. A skip counts as
                a miss.
              </p>
            </section>

            <section className="mt-6">
              <h2 className="text-base font-semibold">Show the answer</h2>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(
                  [
                    ["end", "At the end"],
                    ["wrong", "When wrong"],
                  ] as const
                ).map(([value, label]) => (
                  <Choice
                    key={value}
                    pressed={
                      (settings.learning ? "wrong" : settings.reveal) === value
                    }
                    disabled={settings.learning}
                    onClick={() =>
                      onChange({
                        ...settings,
                        reveal: value satisfies RevealMode,
                      })
                    }
                  >
                    {label}
                  </Choice>
                ))}
              </div>
              {settings.learning ? (
                <p className="mt-2 text-sm text-foreground/75">
                  The answer is shown after a miss, then that country comes
                  back.
                </p>
              ) : null}
            </section>

            <section className="mt-6">
              <h2 className="text-base font-semibold">Wrong guess</h2>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(
                  [
                    ["advance", "Next country"],
                    ["retry", "Extra tries"],
                  ] as const
                ).map(([value, label]) => (
                  <Choice
                    key={value}
                    pressed={settings.onWrong === value}
                    onClick={() =>
                      onChange({
                        ...settings,
                        onWrong: value satisfies WrongMode,
                      })
                    }
                  >
                    {label}
                  </Choice>
                ))}
              </div>
              {settings.onWrong === "retry" ? (
                <div className="mt-3 flex min-h-12 items-center justify-between gap-3">
                  <span className="text-base" id="quiz-attempts-label">
                    Attempts
                  </span>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      className="size-11"
                      aria-label="Fewer attempts"
                      disabled={settings.maxAttempts <= 2}
                      onClick={() =>
                        onChange({
                          ...settings,
                          maxAttempts: Math.max(2, settings.maxAttempts - 1),
                        })
                      }
                    >
                      <Minus />
                    </Button>
                    <span
                      className="w-6 text-center text-base tabular-nums"
                      aria-labelledby="quiz-attempts-label"
                    >
                      {settings.maxAttempts}
                    </span>
                    <Button
                      type="button"
                      variant="outline"
                      className="size-11"
                      aria-label="More attempts"
                      disabled={settings.maxAttempts >= 5}
                      onClick={() =>
                        onChange({
                          ...settings,
                          maxAttempts: Math.min(5, settings.maxAttempts + 1),
                        })
                      }
                    >
                      <Plus />
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="mt-2 text-sm text-foreground/75">
                  One wrong guess moves on. You can still skip.
                </p>
              )}
            </section>
          </>
        )}
      </div>

      <div className="shrink-0 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <p className="mb-2 text-center text-sm text-foreground/80">
          {poolCount === 0
            ? "Select at least one continent."
            : `${poolCount} ${poolCount === 1 ? "country" : "countries"}`}
        </p>
        <Button
          type="button"
          className="h-12 w-full text-base motion-safe:active:scale-[0.98]"
          disabled={!canStart}
          onClick={onStart}
        >
          Start
        </Button>
      </div>
    </div>
  );
}
