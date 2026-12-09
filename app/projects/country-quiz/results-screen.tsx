"use client";

import { ChevronDown, Flame, RotateCcw, Share2 } from "lucide-react";
import { Pie, PieChart } from "recharts";
import { Button } from "@/components/ui/button";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  CONTINENTS,
  countryByIso,
  type Continent,
  type Country,
} from "./countries";
import { FlagImage } from "./flags";
import {
  answerStreak,
  type EndReason,
  type RecordedAnswer,
} from "./play-state";

type SliceKey = "right" | "wrong" | "skipped" | "remaining";

const SLICE_COLOR: Record<SliceKey, string> = {
  right: "var(--success)",
  wrong: "var(--destructive)",
  skipped: "var(--muted-foreground)",
  remaining: "color-mix(in oklch, var(--foreground) 18%, var(--background))",
};

function byName(a: Country, b: Country) {
  return a.name.localeCompare(b.name);
}

function headline(reason: EndReason) {
  if (reason === "complete") return "That's the full set";
  if (reason === "time") return "Time's up";
  return "Ended early";
}

function sliceLabel(key: SliceKey, free: boolean) {
  if (key === "right") return free ? "Named" : "Right";
  if (key === "wrong") return "Wrong";
  if (key === "skipped") return "Skipped";
  return free ? "Not named" : "Not reached";
}

export function shareText(
  correct: number,
  total: number,
  unreached: number,
  free: boolean,
  bestStreak = 0,
) {
  const percent = total === 0 ? 0 : Math.round((correct / total) * 100);
  const parts = [
    free
      ? `I named ${correct}/${total} (${percent}%) on the country quiz.`
      : `I scored ${correct}/${total} (${percent}%) on the country quiz.`,
  ];
  if (!free && bestStreak >= 2) {
    parts.push(`Best streak ${bestStreak}.`);
  }
  if (unreached > 0) {
    parts.push(`${unreached} ${free ? "not named" : "not reached"}.`);
  }
  return parts.join(" ");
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
  const outcomeByIso = new Map(
    recorded.map((answer) => [answer.iso2, answer.outcome]),
  );
  const rows = order
    .map((country) => {
      const known = countryByIso(country.iso2) ?? country;
      const outcome = outcomeByIso.get(country.iso2);
      const bucket: SliceKey =
        outcome === "correct"
          ? "right"
          : outcome === "skipped"
            ? "skipped"
            : outcome === "wrong"
              ? "wrong"
              : "remaining";
      return { country: known, bucket };
    })
    .sort((a, b) => byName(a.country, b.country));

  const counts: Record<SliceKey, number> = {
    right: 0,
    wrong: 0,
    skipped: 0,
    remaining: 0,
  };
  for (const row of rows) counts[row.bucket] += 1;

  const slices = (["right", "wrong", "skipped", "remaining"] as const)
    .filter((key) => counts[key] > 0)
    .map((key) => ({
      key,
      label: sliceLabel(key, free),
      value: counts[key],
      fill: SLICE_COLOR[key],
    }));

  const chartConfig = {
    right: { label: sliceLabel("right", free), color: SLICE_COLOR.right },
    wrong: { label: "Wrong", color: SLICE_COLOR.wrong },
    skipped: { label: "Skipped", color: SLICE_COLOR.skipped },
    remaining: {
      label: sliceLabel("remaining", free),
      color: SLICE_COLOR.remaining,
    },
  } satisfies ChartConfig;

  const continents = CONTINENTS.map((continent) => ({
    continent,
    rows: rows.filter((row) => row.country.continents.includes(continent)),
  })).filter((group) => group.rows.length > 0);

  const total = order.length;
  const percent = total === 0 ? 0 : Math.round((counts.right / total) * 100);
  const streak = free ? null : answerStreak(recorded);
  const href = `https://wa.me/?text=${encodeURIComponent(
    shareText(counts.right, total, counts.remaining, free, streak?.best ?? 0),
  )}`;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-4">
        <p className="text-sm text-foreground/75">{headline(endReason)}</p>
        <p className="mt-1 text-6xl font-semibold tracking-tight tabular-nums">
          {percent}%
        </p>
        <p className="mt-1 text-base">
          {counts.right} of {total} {free ? "named" : "right"}
        </p>
        {streak && streak.best > 0 ? (
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-foreground/75">
            <Flame className="size-3.5 text-success" aria-hidden />
            Best streak <span className="tabular-nums">{streak.best}</span>
          </p>
        ) : null}

        {slices.length > 0 ? (
          <div className="mt-4">
            <ChartContainer
              config={chartConfig}
              initialDimension={{ width: 220, height: 220 }}
              className="mx-auto aspect-square h-[220px] w-full max-w-[260px]"
            >
              <PieChart>
                <ChartTooltip
                  content={<ChartTooltipContent nameKey="label" hideLabel />}
                />
                <Pie
                  data={slices}
                  dataKey="value"
                  nameKey="label"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={2}
                  stroke="var(--background)"
                  strokeWidth={2}
                  isAnimationActive={false}
                />
              </PieChart>
            </ChartContainer>
            <ul className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-2">
              {slices.map((slice) => (
                <li
                  key={slice.key}
                  className="flex items-center gap-2 text-sm text-foreground"
                >
                  <span
                    className="size-3 shrink-0 rounded-sm"
                    style={{ background: slice.fill }}
                    aria-hidden
                  />
                  <span>
                    {slice.label}{" "}
                    <span className="tabular-nums">{slice.value}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <div className="mt-6 flex flex-col">
          {continents.map((group) => (
            <ContinentSection
              key={group.continent}
              continent={group.continent}
              rows={group.rows}
              free={free}
            />
          ))}
        </div>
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

function ContinentSection({
  continent,
  rows,
  free,
}: {
  continent: Continent;
  rows: { country: Country; bucket: SliceKey }[];
  free: boolean;
}) {
  const summary = (["right", "wrong", "skipped", "remaining"] as const)
    .filter((key) => rows.some((row) => row.bucket === key))
    .map(
      (key) =>
        `${rows.filter((row) => row.bucket === key).length} ${sliceLabel(key, free).toLowerCase()}`,
    )
    .join(", ");

  return (
    <Collapsible className="border-b border-border">
      <CollapsibleTrigger className="flex min-h-12 w-full items-center gap-3 py-2 text-left touch-manipulation data-[state=open]:[&_svg]:rotate-180">
        <span className="min-w-0 flex-1">
          <span className="block text-base font-semibold">{continent}</span>
          <span className="block text-sm text-foreground/75">{summary}</span>
        </span>
        <ChevronDown className="size-4 shrink-0 transition-transform" />
      </CollapsibleTrigger>
      <CollapsibleContent className="pb-3">
        <div className="flex flex-col gap-4">
          {(["right", "wrong", "skipped", "remaining"] as const).map((key) => {
            const items = rows.filter((row) => row.bucket === key);
            if (items.length === 0) return null;
            return (
              <section key={key}>
                <h3 className="text-sm font-semibold">
                  {sliceLabel(key, free)} ({items.length})
                </h3>
                <ul className="mt-1 flex flex-col gap-1">
                  {items.map(({ country }) => (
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
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
