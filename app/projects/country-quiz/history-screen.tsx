"use client";

import { Button } from "@/components/ui/button";
import { HistoryList } from "./history-list";
import type { QuizHistoryEntry } from "./history";

export function HistoryScreen({
  entries,
  onBack,
  onOpen,
  onReplay,
}: {
  entries: readonly QuizHistoryEntry[];
  onBack: () => void;
  onOpen: (entry: QuizHistoryEntry) => void;
  onReplay: (entry: QuizHistoryEntry) => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <div className="flex items-start justify-between gap-3">
          <h1 className="text-3xl font-semibold tracking-tight">History</h1>
          <Button
            type="button"
            variant="ghost"
            className="h-11 shrink-0 px-3"
            onClick={onBack}
          >
            Settings
          </Button>
        </div>
        <p className="mt-1 max-w-[40ch] text-base text-foreground/75">
          Finished rounds stay on this device.
        </p>
        {entries.length === 0 ? (
          <p className="mt-6 text-base text-foreground/75">
            No finished rounds yet.
          </p>
        ) : (
          <HistoryList entries={entries} onOpen={onOpen} onReplay={onReplay} />
        )}
      </div>
    </div>
  );
}
