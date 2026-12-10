"use client";

import { useEffect, useState } from "react";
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
import { hintDepthLabel, hintUsageLine } from "./hint";
import {
  answerStreak,
  type EndReason,
  type RecordedAnswer,
} from "./play-state";
import { quizShareUrl, QUIZ_PAGE_URL, type QuizSettings } from "./settings";

type SliceKey = "right" | "hinted" | "wrong" | "skipped" | "remaining";

const SLICE_COLOR: Record<SliceKey, string> = {
  right: "var(--success)",
  hinted: "oklch(from var(--primary) l c calc(h + 70))",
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
  if (key === "hinted") return "With a hint";
  if (key === "wrong") return "Wrong";
  if (key === "skipped") return "Skipped";
  return free ? "Not named" : "Not reached";
}

const GRID_WIDTH = 8;

const SQUARE = {
  correct: "🟩",
  hinted: "🟨",
  wrong: "🟥",
  skipped: "⬜",
} as const;

type SquareKey = keyof typeof SQUARE;

function squareKey(answer: RecordedAnswer): SquareKey {
  if (answer.outcome === "correct" && answer.hints > 0) return "hinted";
  return answer.outcome;
}

function formatDuration(ms: number): string {
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `${seconds}s`;
  return `${minutes}m ${seconds}s`;
}

export function shareText(
  recorded: readonly RecordedAnswer[],
  total: number,
  free: boolean,
  bestStreak = 0,
  settings?: QuizSettings,
  startedAt?: number | null,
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
  }

  // Regions line
  if (settings && settings.continents.length > 0) {
    lines.push(`Regions: ${settings.continents.join(", ")}`);
  }

  // Completion time
  if (startedAt != null) {
    const elapsed = Date.now() - startedAt;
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
        ["correct", free ? "named" : "right"],
        ["hinted", "with a hint"],
        ["wrong", "wrong"],
        ["skipped", "skipped"],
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
  onAgain,
  onSettings,
}: {
  order: Country[];
  recorded: RecordedAnswer[];
  endReason: EndReason;
  free: boolean;
  settings: QuizSettings;
  startedAt: number | null;
  onAgain: () => void;
  onSettings: () => void;
}) {
  const lastByIso = new Map<string, RecordedAnswer>();
  const depthByIso = new Map<string, number>();
  for (const answer of recorded) {
    lastByIso.set(answer.iso2, answer);
    depthByIso.set(
      answer.iso2,
      Math.max(depthByIso.get(answer.iso2) ?? 0, answer.hints),
    );
  }
  const seen = new Set<string>();
  const uniqueOrder = order.filter((country) => {
    if (seen.has(country.iso2)) return false;
    seen.add(country.iso2);
    return true;
  });
  const rows = uniqueOrder
    .map((country) => {
      const known = countryByIso(country.iso2) ?? country;
      const outcome = lastByIso.get(country.iso2)?.outcome;
      const hintDepth = depthByIso.get(country.iso2) ?? 0;
      const bucket: SliceKey =
        outcome === "correct" && hintDepth > 0
          ? "hinted"
          : outcome === "correct"
            ? "right"
            : outcome === "skipped"
              ? "skipped"
              : outcome === "wrong"
                ? "wrong"
                : "remaining";
      return { country: known, bucket, hintDepth };
    })
    .sort((a, b) => byName(a.country, b.country));

  const counts: Record<SliceKey, number> = {
    right: 0,
    hinted: 0,
    wrong: 0,
    skipped: 0,
    remaining: 0,
  };
  for (const row of rows) counts[row.bucket] += 1;

  const slices = (["right", "hinted", "wrong", "skipped", "remaining"] as const)
    .filter((key) => counts[key] > 0)
    .map((key) => ({
      key,
      label: sliceLabel(key, free),
      value: counts[key],
      fill: SLICE_COLOR[key],
    }));

  const chartConfig = {
    right: { label: sliceLabel("right", free), color: SLICE_COLOR.right },
    hinted: { label: "With a hint", color: SLICE_COLOR.hinted },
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

  const total = uniqueOrder.length;
  const solved = counts.right + counts.hinted;
  const percent = total === 0 ? 0 : Math.round((solved / total) * 100);
  const hintLine = free ? "" : hintUsageLine(recorded);
  const streak = free ? null : answerStreak(recorded);
  const text = shareText(
    recorded,
    total,
    free,
    streak?.best ?? 0,
    settings,
    startedAt,
  );

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-4">
        <p className="text-sm text-foreground/75">{headline(endReason)}</p>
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
        <ShareActions text={text} onAgain={onAgain} onSettings={onSettings} />
      </div>
    </div>
  );
}

function canUseShareSheet() {
  return (
    typeof navigator.share === "function" &&
    window.matchMedia("(hover: none) and (pointer: coarse)").matches
  );
}

function ShareActions({
  text,
  onAgain,
  onSettings,
}: {
  text: string;
  onAgain: () => void;
  onSettings: () => void;
}) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );

  useEffect(() => {
    if (copyState === "idle") return;
    const id = window.setTimeout(() => setCopyState("idle"), 2000);
    return () => window.clearTimeout(id);
  }, [copyState]);

  async function share() {
    if (canUseShareSheet()) {
      try {
        await navigator.share({ text });
        return;
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
      }
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  const copyMessage =
    copyState === "copied"
      ? "Copied to clipboard"
      : copyState === "failed"
        ? "Couldn't copy"
        : "";

  return (
    <>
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
        Settings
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
  rows: { country: Country; bucket: SliceKey; hintDepth: number }[];
  free: boolean;
}) {
  const summary = (
    ["right", "hinted", "wrong", "skipped", "remaining"] as const
  )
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
          {(["right", "hinted", "wrong", "skipped", "remaining"] as const).map(
            (key) => {
              const items = rows.filter((row) => row.bucket === key);
              if (items.length === 0) return null;
              return (
                <section key={key}>
                  <h3 className="text-sm font-semibold">
                    {sliceLabel(key, free)} ({items.length})
                  </h3>
                  <ul className="mt-1 flex flex-col gap-1">
                    {items.map(({ country, hintDepth }) => (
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
                        {hintDepth > 0 ? (
                          <span className="shrink-0 text-sm text-foreground/75">
                            {hintDepthLabel(hintDepth)}
                          </span>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </section>
              );
            },
          )}
        </div>
      </CollapsibleContent>
    </Collapsible>
  );
}
