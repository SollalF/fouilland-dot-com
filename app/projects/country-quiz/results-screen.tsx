"use client";

import { RotateCcw, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { countryByIso, type Country } from "./countries";
import { FlagImage } from "./flags";
import type { EndReason, RecordedAnswer } from "./play-state";

function byName(a: Country, b: Country) {
  return a.name.localeCompare(b.name);
}

function headline(reason: EndReason) {
  if (reason === "complete") return "That's the full set";
  if (reason === "time") return "Time's up";
  return "Ended early";
}

export function shareText(
  correct: number,
  total: number,
  unreached: number,
  free: boolean,
) {
  const percent = total === 0 ? 0 : Math.round((correct / total) * 100);
  const base = free
    ? `I named ${correct}/${total} (${percent}%) on the country quiz.`
    : `I scored ${correct}/${total} (${percent}%) on the country quiz.`;
  if (unreached > 0) {
    return `${base} ${unreached} ${free ? "not named" : "not reached"}.`;
  }
  return base;
}

export function ResultsScreen({
  order,
  recorded,
  endReason,
  free,
  onAgain,
  onSettings,
}: {
  order: Country[];
  recorded: RecordedAnswer[];
  endReason: EndReason;
  free: boolean;
  onAgain: () => void;
  onSettings: () => void;
}) {
  const recordedIds = new Set(recorded.map((answer) => answer.iso2));
  const correct = recorded
    .filter((answer) => answer.outcome === "correct")
    .map((answer) => countryByIso(answer.iso2))
    .filter((country): country is Country => Boolean(country))
    .sort(byName);
  const missed = recorded
    .filter((answer) => answer.outcome !== "correct")
    .map((answer) => {
      const country = countryByIso(answer.iso2);
      return country ? { country, outcome: answer.outcome } : null;
    })
    .filter(
      (item): item is { country: Country; outcome: "wrong" | "skipped" } =>
        Boolean(item),
    )
    .sort((a, b) => byName(a.country, b.country));
  const unreached = order
    .filter((country) => !recordedIds.has(country.iso2))
    .sort(byName);
  const total = order.length;
  const percent = total === 0 ? 0 : Math.round((correct.length / total) * 100);
  const href = `https://wa.me/?text=${encodeURIComponent(
    shareText(correct.length, total, unreached.length, free),
  )}`;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-4">
        <p className="text-sm text-foreground/75">{headline(endReason)}</p>
        <p className="mt-1 text-6xl font-semibold tracking-tight tabular-nums">
          {percent}%
        </p>
        <p className="mt-1 text-base">
          {correct.length} of {total} {free ? "named" : "correct"}
        </p>
        {free ? null : (
          <p className="text-sm text-foreground/75">
            {recorded.length} of {total} reached
          </p>
        )}

        <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
          <CountryList title="Correct" countries={correct} empty="None" />
          <section>
            <h2 className="text-base font-semibold">
              Missed ({missed.length})
            </h2>
            {missed.length === 0 ? (
              <p className="mt-2 text-sm text-foreground/75">None</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-1">
                {missed.map(({ country, outcome }) => (
                  <li
                    key={country.iso2}
                    className="flex items-center gap-3 py-1.5"
                  >
                    <FlagImage
                      iso2={country.iso2}
                      width={80}
                      alt=""
                      className="h-7 w-10 shrink-0 border object-cover"
                    />
                    <span className="min-w-0 flex-1 text-base">
                      {country.name}
                    </span>
                    {outcome === "skipped" ? (
                      <span className="text-sm text-foreground/70">
                        Skipped
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {unreached.length > 0 ? (
          <details className="mt-6">
            <summary className="min-h-12 cursor-pointer text-base font-semibold">
              {free ? "Not named" : "Not reached"} ({unreached.length})
            </summary>
            <p className="mt-1 text-sm leading-6 text-foreground/80">
              {unreached.map((country) => country.name).join(", ")}
            </p>
          </details>
        ) : null}
      </div>

      <div className="shrink-0 border-t bg-background px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="flex gap-2">
          <Button
            type="button"
            className="h-12 flex-1 whitespace-nowrap text-sm sm:text-base"
            onClick={onAgain}
          >
            <RotateCcw />
            Try again
          </Button>
          <Button
            variant="outline"
            className="h-12 flex-1 whitespace-nowrap text-sm sm:text-base"
            asChild
          >
            <a href={href} target="_blank" rel="noopener noreferrer">
              <Share2 />
              WhatsApp
            </a>
          </Button>
        </div>
        <button
          type="button"
          className="mt-1 min-h-11 w-full text-sm font-medium text-primary touch-manipulation"
          onClick={onSettings}
        >
          Settings
        </button>
      </div>
    </div>
  );
}

function CountryList({
  title,
  countries,
  empty,
}: {
  title: string;
  countries: Country[];
  empty: string;
}) {
  return (
    <section>
      <h2 className="text-base font-semibold">
        {title} ({countries.length})
      </h2>
      {countries.length === 0 ? (
        <p className="mt-2 text-sm text-foreground/75">{empty}</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-1">
          {countries.map((country) => (
            <li key={country.iso2} className="flex items-center gap-3 py-1.5">
              <FlagImage
                iso2={country.iso2}
                width={80}
                alt=""
                className="h-7 w-10 shrink-0 border object-cover"
              />
              <span className="min-w-0 flex-1 text-base">{country.name}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
