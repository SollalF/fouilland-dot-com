"use client";

import {
  Check,
  ChevronDown,
  Flame,
  Lightbulb,
  RotateCcw,
  Share2,
} from "lucide-react";
import { Pie, PieChart } from "recharts";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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
  badGuessCount,
  formatDuration,
  tallyRound,
  type SliceKey,
} from "./history";
import { hintDepthLabel, hintUsageLine } from "./hint";
import {
  answerStreak,
  type EndReason,
  type RecordedAnswer,
} from "./play-state";
import { quizShareUrl, QUIZ_PAGE_URL, type QuizSettings } from "./settings";
import { useShareAction } from "./use-share-action";

const SLICE_ORDER = ["right", "hinted", "wrong", "remaining"] as const;

const SLICE_COLOR: Record<SliceKey, string> = {
  right: "var(--success)",
  hinted: "oklch(from var(--primary) l c calc(h + 70))",
  wrong: "var(--destructive)",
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
  if (key === "right") return free ? "Named" : "First try";
  if (key === "hinted") return "Hint or extra try";
  if (key === "wrong") return "Wrong";
  return free ? "Not named" : "Not reached";
}

function badGuessSummary(count: number): string {
  if (count === 0) return "No bad guesses";
  return `${count} ${count === 1 ? "bad guess" : "bad guesses"}`;
}

const GRID_WIDTH = 8;

const SQUARE = {
  correct: "🟩",
  hinted: "🟨",
  wrong: "🟥",
} as const;

type SquareKey = keyof typeof SQUARE;

function squareKey(answer: RecordedAnswer): SquareKey {
  if (answer.outcome !== "correct") return "wrong";
  if (answer.hints > 0 || (answer.misses ?? 0) > 0) return "hinted";
  return "correct";
}

export function shareText(
  recorded: readonly RecordedAnswer[],
  total: number,
  free: boolean,
  bestStreak = 0,
  settings?: QuizSettings,
  startedAt?: number | null,
  finishedAt?: number | null,
) {
  const correct = recorded.filter(
    (answer) => answer.outcome === "correct",
  ).length;
  const title = free
    ? `Country quiz ${correct}/${total} named`
    : `Country quiz ${correct}/${total}`;
  const lines = [
    !free && bestStreak >= 2 ? `${title} · streak ${bestStreak}` : title,
  ];

  // Mode line
  const modeParts: string[] = [];
  const learning = Boolean(settings?.learning) && !free;
  if (free) {
    modeParts.push("free mode");
  } else if (learning) {
    modeParts.push("learning mode");
  } else {
    modeParts.push("prompted mode");
  }
  if (settings) {
    if (settings.reveal === "wrong" && !learning) {
      modeParts.push("reveal on miss");
    }
    if (settings.onWrong === "advance") modeParts.push("advance on miss");
  }
  lines.push(`Mode: ${modeParts.join(", ")}`);

  if (!free) {
    const usage = hintUsageLine(recorded);
    lines.push(usage ? `Hints: ${usage}` : "Hints: 0");
    const guesses = badGuessCount(recorded);
    if (guesses !== null) lines.push(`Bad guesses: ${guesses}`);
  }

  // Regions line
  if (settings && settings.continents.length > 0) {
    lines.push(`Regions: ${settings.continents.join(", ")}`);
  }

  if (startedAt != null) {
    const elapsed = Math.max(0, (finishedAt ?? Date.now()) - startedAt);
    lines.push(`Time: ${formatDuration(elapsed)}`);
  }

  if (recorded.length > 0) {
    lines.push("");
    for (let index = 0; index < recorded.length; index += GRID_WIDTH) {
      lines.push(
        recorded
          .slice(index, index + GRID_WIDTH)
          .map((answer) => SQUARE[squareKey(answer)])
          .join(""),
      );
    }

    const used = new Set(recorded.map((answer) => squareKey(answer)));
    const key = (
      [
        ["correct", free ? "named" : "first try"],
        ["hinted", "hint or extra try"],
        ["wrong", "wrong"],
      ] as const
    )
      .filter(([outcome]) => used.has(outcome))
      .map(([outcome, label]) => `${SQUARE[outcome]} ${label}`);
    if (key.length > 1) {
      lines.push("", key.join("  "));
    }
  }

  lines.push(
    "",
    ...(settings ? ["Same quiz:", quizShareUrl(settings)] : [QUIZ_PAGE_URL]),
  );
  return lines.join("\n");
}

export function ResultsScreen({
  order,
  recorded,
  endReason,
  free,
  settings,
  startedAt,
  finishedAt = null,
  againLabel = "Try again",
  backLabel = "Settings",
  playedLabel = null,
  onAgain,
  onSettings,
}: {
  order: Country[];
  recorded: RecordedAnswer[];
  endReason: EndReason;
  free: boolean;
  settings: QuizSettings;
  startedAt: number | null;
  finishedAt?: number | null;
  againLabel?: string;
  backLabel?: string;
  playedLabel?: string | null;
  onAgain: () => void;
  onSettings: () => void;
}) {
  const tally = tallyRound(
    order.map((country) => country.iso2),
    recorded,
  );
  const rows = tally.uniqueIso
    .flatMap((iso2) => {
      const country =
        countryByIso(iso2) ?? order.find((item) => item.iso2 === iso2);
      const detail = tally.bucketByIso.get(iso2);
      if (!country || !detail) return [];
      return [
        {
          country,
          bucket: detail.bucket,
          hintDepth: detail.hintDepth,
          misses: detail.misses,
        },
      ];
    })
    .sort((a, b) => byName(a.country, b.country));

  const counts = tally.counts;

  const slices = SLICE_ORDER.filter((key) => counts[key] > 0).map((key) => ({
    key,
    label: sliceLabel(key, free),
    value: counts[key],
    fill: SLICE_COLOR[key],
  }));

  const chartConfig = {
    right: { label: sliceLabel("right", free), color: SLICE_COLOR.right },
    hinted: { label: sliceLabel("hinted", free), color: SLICE_COLOR.hinted },
    wrong: { label: sliceLabel("wrong", free), color: SLICE_COLOR.wrong },
    remaining: {
      label: sliceLabel("remaining", free),
      color: SLICE_COLOR.remaining,
    },
  } satisfies ChartConfig;

  const continents = CONTINENTS.map((continent) => ({
    continent,
    rows: rows.filter((row) => row.country.continents.includes(continent)),
  })).filter((group) => group.rows.length > 0);

  const total = tally.total;
  const solved = tally.solved;
  const percent = tally.percent;
  const hintLine = free ? "" : hintUsageLine(recorded);
  const guesses = free ? null : badGuessCount(recorded);
  const streak = free ? null : answerStreak(recorded);
  const text = shareText(
    recorded,
    total,
    free,
    streak?.best ?? 0,
    settings,
    startedAt,
    finishedAt,
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-4">
        {playedLabel ? (
          <p className="text-sm text-foreground/75">{playedLabel}</p>
        ) : null}
        <p className={cn("text-sm text-foreground/75", playedLabel && "mt-1")}>
          {headline(endReason)}
        </p>
        <p className="mt-1 text-6xl font-semibold tracking-tight tabular-nums">
          {percent}%
        </p>
        <p className="mt-1 text-base">
          {solved} of {total} {free ? "named" : "right"}
        </p>
        {streak && streak.best > 0 ? (
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-foreground/75">
            <Flame className="size-3.5 text-success" aria-hidden />
            Best streak <span className="tabular-nums">{streak.best}</span>
          </p>
        ) : null}
        {free ? null : (
          <p className="mt-1 flex items-start gap-1.5 text-sm text-foreground/75">
            <Lightbulb className="mt-0.5 size-3.5 shrink-0" aria-hidden />
            <span>{hintLine || "No hints"}</span>
          </p>
        )}
        {guesses === null ? null : (
          <p className="mt-1 flex items-center gap-1.5 text-sm text-foreground/75">
            <span
              className="size-3.5 shrink-0 rounded-sm"
              style={{ background: SLICE_COLOR.hinted }}
              aria-hidden
            />
            <span>{badGuessSummary(guesses)}</span>
          </p>
        )}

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
        <ShareActions
          text={text}
          againLabel={againLabel}
          backLabel={backLabel}
          onAgain={onAgain}
          onSettings={onSettings}
        />
      </div>
    </div>
  );
}

function ShareActions({
  text,
  againLabel,
  backLabel,
  onAgain,
  onSettings,
}: {
  text: string;
  againLabel: string;
  backLabel: string;
  onAgain: () => void;
  onSettings: () => void;
}) {
  const { copyState, share, copyMessage } = useShareAction(text);

  return (
    <>
      <div className="flex gap-2">
        <Button
          type="button"
          className="h-12 flex-1 whitespace-nowrap text-sm sm:text-base"
          onClick={onAgain}
        >
          <RotateCcw />
          {againLabel}
        </Button>
        <Button
          type="button"
          variant="outline"
          className={cn(
            "h-12 flex-1 whitespace-nowrap text-sm sm:text-base",
            copyState === "copied" && "border-success text-success",
            copyState === "failed" && "border-destructive text-destructive",
          )}
          onClick={share}
        >
          {copyState === "copied" ? <Check /> : <Share2 />}
          {copyState === "copied" ? "Copied" : "Share"}
        </Button>
      </div>
      <p
        aria-live="polite"
        className={cn(
          "text-center text-sm",
          copyMessage ? "mt-2 min-h-5" : "sr-only",
        )}
      >
        <span
          className={cn(
            copyState === "copied" && "text-success",
            copyState === "failed" && "text-destructive",
          )}
        >
          {copyMessage}
        </span>
      </p>
      <button
        type="button"
        className="mt-1 min-h-11 w-full text-sm font-medium text-primary touch-manipulation"
        onClick={onSettings}
      >
        {backLabel}
      </button>
    </>
  );
}

function ContinentSection({
  continent,
  rows,
  free,
}: {
  continent: Continent;
  rows: {
    country: Country;
    bucket: SliceKey;
    hintDepth: number;
    misses: number;
  }[];
  free: boolean;
}) {
  const summary = SLICE_ORDER.filter((key) =>
    rows.some((row) => row.bucket === key),
  )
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
          {SLICE_ORDER.map((key) => {
            const items = rows.filter((row) => row.bucket === key);
            if (items.length === 0) return null;
            return (
              <section key={key}>
                <h3 className="text-sm font-semibold">
                  {sliceLabel(key, free)} ({items.length})
                </h3>
                <ul className="mt-1 flex flex-col gap-1">
                  {items.map(({ country, hintDepth, misses }) => {
                    const notes = [
                      hintDepth > 0 ? hintDepthLabel(hintDepth) : "",
                      misses > 0 ? badGuessSummary(misses) : "",
                    ].filter(Boolean);
                    return (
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
                        {notes.length > 0 ? (
                          <span className="shrink-0 text-right text-sm text-foreground/75">
                            {notes.join(" · ")}
                          </span>
                        ) : null}
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
