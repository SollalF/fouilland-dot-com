import { CONTINENTS, countryByIso, type Country } from "./countries";
import {
  answerStreak,
  type EndReason,
  type Outcome,
  type RecordedAnswer,
} from "./play-state";
import { sanitizeSettings, type QuizSettings } from "./settings";

const STORAGE_KEY = "country-quiz-history";
const MAX_ENTRIES = 50;

export type SliceKey = "right" | "hinted" | "wrong" | "remaining";

export type QuizHistoryEntry = {
  id: string;
  startedAt: number;
  finishedAt: number;
  endReason: EndReason;
  settings: QuizSettings;
  /** Country codes in first-seen order. Repeats from learning mode are dropped. */
  order: string[];
  recorded: RecordedAnswer[];
};

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.round(ms / 1000));
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  if (minutes === 0) return `${seconds}s`;
  return `${minutes}m ${seconds}s`;
}

export function formatWhen(timestamp: number, now = Date.now()): string {
  const date = new Date(timestamp);
  const time = date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const today = startOfToday.getTime();
  if (timestamp >= today) return `Today, ${time}`;
  if (timestamp >= today - 86_400_000) return `Yesterday, ${time}`;
  const sameYear = date.getFullYear() === new Date(now).getFullYear();
  const day = date.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: sameYear ? undefined : "numeric",
  });
  return `${day}, ${time}`;
}

function bucketFor(
  outcome: Outcome | undefined,
  hintDepth: number,
  misses: number,
  takes: number,
): SliceKey {
  const firstTry =
    outcome === "correct" && hintDepth === 0 && misses === 0 && takes === 1;
  if (firstTry) return "right";
  if (outcome === "correct") return "hinted";
  if (outcome === "wrong") return "wrong";
  return "remaining";
}

export function badGuessCount(
  recorded: readonly { misses?: number }[],
): number | null {
  if (recorded.some((answer) => typeof answer.misses !== "number")) return null;
  let total = 0;
  for (const answer of recorded) total += answer.misses ?? 0;
  return total;
}

export function tallyRound(
  orderIso: readonly string[],
  recorded: readonly RecordedAnswer[],
) {
  const lastByIso = new Map<string, RecordedAnswer>();
  const depthByIso = new Map<string, number>();
  const missesByIso = new Map<string, number>();
  const takesByIso = new Map<string, number>();
  for (const answer of recorded) {
    lastByIso.set(answer.iso2, answer);
    depthByIso.set(
      answer.iso2,
      Math.max(depthByIso.get(answer.iso2) ?? 0, answer.hints),
    );
    missesByIso.set(
      answer.iso2,
      (missesByIso.get(answer.iso2) ?? 0) + (answer.misses ?? 0),
    );
    takesByIso.set(answer.iso2, (takesByIso.get(answer.iso2) ?? 0) + 1);
  }

  const seen = new Set<string>();
  const uniqueIso: string[] = [];
  for (const iso2 of orderIso) {
    if (seen.has(iso2)) continue;
    seen.add(iso2);
    uniqueIso.push(iso2);
  }

  const counts: Record<SliceKey, number> = {
    right: 0,
    hinted: 0,
    wrong: 0,
    remaining: 0,
  };
  const bucketByIso = new Map<
    string,
    { bucket: SliceKey; hintDepth: number; misses: number }
  >();
  for (const iso2 of uniqueIso) {
    const hintDepth = depthByIso.get(iso2) ?? 0;
    const misses = missesByIso.get(iso2) ?? 0;
    const bucket = bucketFor(
      lastByIso.get(iso2)?.outcome,
      hintDepth,
      misses,
      takesByIso.get(iso2) ?? 0,
    );
    counts[bucket] += 1;
    bucketByIso.set(iso2, { bucket, hintDepth, misses });
  }

  const solved = counts.right + counts.hinted;
  const total = uniqueIso.length;
  const percent = total === 0 ? 0 : Math.round((solved / total) * 100);
  return { uniqueIso, counts, solved, total, percent, bucketByIso };
}

function modeLabel(settings: QuizSettings): string {
  const mode =
    settings.order === "free"
      ? "Any order"
      : settings.learning
        ? "Learning"
        : "One by one";
  if (!settings.timeLimitEnabled) return mode;
  return `${mode} · ${settings.timeLimitMinutes} min`;
}

function regionLabel(settings: QuizSettings): string {
  const { continents } = settings;
  if (continents.length === 0) return "No continents";
  if (continents.length === CONTINENTS.length) return "All continents";
  if (continents.length <= 2) return continents.join(", ");
  return `${continents.length} continents`;
}

function reasonLabel(reason: EndReason): string {
  if (reason === "complete") return "Full set";
  if (reason === "time") return "Time's up";
  return "Ended early";
}

export function entryCountries(entry: QuizHistoryEntry): Country[] {
  const countries: Country[] = [];
  for (const iso2 of entry.order) {
    const country = countryByIso(iso2);
    if (country) countries.push(country);
  }
  return countries;
}

export function describeEntry(entry: QuizHistoryEntry, now = Date.now()) {
  const countries = entryCountries(entry);
  const tally = tallyRound(
    countries.map((country) => country.iso2),
    entry.recorded,
  );
  const free = entry.settings.order === "free";
  const elapsedMs = Math.max(0, entry.finishedAt - entry.startedAt);
  return {
    ...tally,
    free,
    bestStreak: free ? 0 : answerStreak(entry.recorded).best,
    elapsedMs,
    whenLabel: formatWhen(entry.finishedAt, now),
    durationLabel: formatDuration(elapsedMs),
    modeLabel: modeLabel(entry.settings),
    regionLabel: regionLabel(entry.settings),
    reasonLabel: reasonLabel(entry.endReason),
    scoreLabel: `${tally.solved} of ${tally.total} ${free ? "named" : "right"}`,
  };
}

export function createHistoryEntry(input: {
  startedAt: number;
  finishedAt: number;
  endReason: EndReason;
  settings: QuizSettings;
  order: readonly Country[];
  recorded: readonly RecordedAnswer[];
}): QuizHistoryEntry {
  const seen = new Set<string>();
  const order: string[] = [];
  for (const country of input.order) {
    if (seen.has(country.iso2)) continue;
    seen.add(country.iso2);
    order.push(country.iso2);
  }
  return {
    id: String(input.startedAt),
    startedAt: input.startedAt,
    finishedAt: input.finishedAt,
    endReason: input.endReason,
    settings: sanitizeSettings(input.settings),
    order,
    recorded: input.recorded.map((answer) => ({
      iso2: answer.iso2,
      outcome: answer.outcome,
      hints: Math.min(3, Math.max(0, Math.round(answer.hints))),
      misses: Math.min(999, Math.max(0, Math.round(answer.misses ?? 0))),
    })),
  };
}

function isEndReason(value: unknown): value is EndReason {
  return value === "complete" || value === "time" || value === "ended";
}

function isStoredOutcome(value: unknown): value is Outcome | "skipped" {
  return value === "correct" || value === "wrong" || value === "skipped";
}

function parseRecorded(value: unknown): RecordedAnswer[] | null {
  if (!Array.isArray(value) || value.length > 5000) return null;
  const recorded: RecordedAnswer[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") return null;
    const row = item as {
      iso2?: unknown;
      outcome?: unknown;
      hints?: unknown;
      misses?: unknown;
    };
    if (typeof row.iso2 !== "string" || !isStoredOutcome(row.outcome)) {
      return null;
    }
    const answer: RecordedAnswer = {
      iso2: row.iso2,
      outcome: row.outcome === "skipped" ? "wrong" : row.outcome,
      hints: Math.min(3, Math.max(0, Math.round(Number(row.hints) || 0))),
    };
    if (typeof row.misses === "number" && Number.isFinite(row.misses)) {
      answer.misses = Math.min(999, Math.max(0, Math.round(row.misses)));
    }
    recorded.push(answer);
  }
  return recorded;
}

function parseOrder(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.length === 0 || value.length > 1000) {
    return null;
  }
  const order: string[] = [];
  const seen = new Set<string>();
  for (const item of value) {
    if (typeof item !== "string" || !/^[A-Za-z]{2,3}$/.test(item)) return null;
    const iso2 = item.toUpperCase();
    if (seen.has(iso2)) continue;
    seen.add(iso2);
    order.push(iso2);
  }
  return order.length > 0 ? order : null;
}

function parseEntry(value: unknown): QuizHistoryEntry | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Partial<QuizHistoryEntry>;
  if (typeof row.startedAt !== "number" || !Number.isFinite(row.startedAt)) {
    return null;
  }
  if (typeof row.finishedAt !== "number" || !Number.isFinite(row.finishedAt)) {
    return null;
  }
  if (!isEndReason(row.endReason)) return null;
  const order = parseOrder(row.order);
  const recorded = parseRecorded(row.recorded);
  if (!order || !recorded) return null;
  return {
    id:
      typeof row.id === "string" && row.id.length > 0
        ? row.id
        : String(row.startedAt),
    startedAt: row.startedAt,
    finishedAt: row.finishedAt,
    endReason: row.endReason,
    settings: sanitizeSettings(row.settings),
    order,
    recorded,
  };
}

export function loadHistory(): QuizHistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const byStart = new Map<number, QuizHistoryEntry>();
    for (const item of parsed) {
      const entry = parseEntry(item);
      if (!entry) continue;
      const current = byStart.get(entry.startedAt);
      if (!current || entry.finishedAt >= current.finishedAt) {
        byStart.set(entry.startedAt, entry);
      }
    }
    return [...byStart.values()]
      .sort((a, b) => b.finishedAt - a.finishedAt)
      .slice(0, MAX_ENTRIES);
  } catch {
    return [];
  }
}

function writeHistory(entries: readonly QuizHistoryEntry[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    // Private mode or a full disk should not block the quiz.
  }
}

export function appendHistory(entry: QuizHistoryEntry): QuizHistoryEntry[] {
  const next = [
    entry,
    ...loadHistory().filter((item) => item.startedAt !== entry.startedAt),
  ].slice(0, MAX_ENTRIES);
  writeHistory(next);
  return next;
}
