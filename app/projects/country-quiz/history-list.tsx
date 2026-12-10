"use client";

import { Check, ChevronRight, Flame, RotateCcw, Share2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { describeEntry, type QuizHistoryEntry } from "./history";
import { shareText } from "./results-screen";
import { useShareAction } from "./use-share-action";

export function HistoryList({
  entries,
  onOpen,
  onReplay,
}: {
  entries: readonly QuizHistoryEntry[];
  onOpen: (entry: QuizHistoryEntry) => void;
  onReplay: (entry: QuizHistoryEntry) => void;
}) {
  if (entries.length === 0) return null;
  return (
    <ul className="mt-2">
      {entries.map((entry) => (
        <HistoryRow
          key={entry.id}
          entry={entry}
          onOpen={onOpen}
          onReplay={onReplay}
        />
      ))}
    </ul>
  );
}

function HistoryRow({
  entry,
  onOpen,
  onReplay,
}: {
  entry: QuizHistoryEntry;
  onOpen: (entry: QuizHistoryEntry) => void;
  onReplay: (entry: QuizHistoryEntry) => void;
}) {
  const summary = describeEntry(entry);
  const text = shareText(
    entry.recorded,
    summary.total,
    summary.free,
    summary.bestStreak,
    entry.settings,
    entry.startedAt,
    entry.finishedAt,
  );
  const { copyState, share, copyMessage } = useShareAction(text);

  return (
    <li className="border-b border-border py-3">
      <button
        type="button"
        className="flex w-full items-center gap-3 rounded-md text-left touch-manipulation focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-label={`Results, ${summary.percent}%, ${summary.scoreLabel}, ${summary.whenLabel}`}
        onClick={() => onOpen(entry)}
      >
        <span className="w-16 shrink-0 text-2xl font-semibold tracking-tight tabular-nums">
          {summary.percent}%
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-base">
            <span>{summary.scoreLabel}</span>
            {summary.bestStreak > 0 ? (
              <span className="inline-flex items-center gap-1 text-sm text-foreground/75">
                <Flame className="size-3.5 text-success" aria-hidden />
                Streak {summary.bestStreak}
              </span>
            ) : null}
          </span>
          <span className="mt-0.5 block text-sm text-foreground/75">
            {summary.whenLabel} · {summary.durationLabel}
          </span>
          <span className="mt-0.5 block text-sm text-foreground/75">
            {summary.modeLabel} · {summary.regionLabel} · {summary.reasonLabel}
          </span>
        </span>
        <ChevronRight
          className="size-4 shrink-0 text-foreground/60"
          aria-hidden
        />
      </button>
      <div className="mt-2 flex gap-2">
        <Button
          type="button"
          variant="outline"
          className={cn(
            "h-11 flex-1 text-sm",
            copyState === "copied" && "border-success text-success",
            copyState === "failed" && "border-destructive text-destructive",
          )}
          aria-label={
            copyState === "copied"
              ? `Copied results from ${summary.whenLabel}`
              : `Share results from ${summary.whenLabel}`
          }
          onClick={() => void share()}
        >
          {copyState === "copied" ? <Check /> : <Share2 />}
          {copyState === "copied" ? "Copied" : "Share"}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="h-11 flex-1 text-sm"
          aria-label={`Replay these settings, ${summary.whenLabel}`}
          onClick={() => onReplay(entry)}
        >
          <RotateCcw />
          Replay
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
    </li>
  );
}
