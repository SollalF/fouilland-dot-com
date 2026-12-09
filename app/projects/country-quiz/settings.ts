import { CONTINENTS, type Continent } from "./countries";

export const TIME_CHOICES = [5, 10, 15, 20, 30] as const;

export type RevealMode = "end" | "wrong";
export type WrongMode = "advance" | "retry";
export type RoundOrder = "prompted" | "free";

export type QuizSettings = {
  continents: Continent[];
  showMap: boolean;
  showFlag: boolean;
  timeLimitEnabled: boolean;
  timeLimitMinutes: number;
  reveal: RevealMode;
  onWrong: WrongMode;
  maxAttempts: number;
  order: RoundOrder;
};

export const DEFAULT_SETTINGS: QuizSettings = {
  continents: [...CONTINENTS],
  showMap: true,
  showFlag: false,
  timeLimitEnabled: true,
  timeLimitMinutes: 15,
  reveal: "end",
  onWrong: "retry",
  maxAttempts: 3,
  order: "prompted",
};

const STORAGE_KEY = "country-quiz-settings";

export const QUIZ_PAGE_URL = "https://fouilland.com/projects/country-quiz";

const CONTINENT_CODE: Record<Continent, string> = {
  Africa: "AF",
  Antarctica: "AN",
  Asia: "AS",
  Europe: "EU",
  "North America": "NA",
  Oceania: "OC",
  "South America": "SA",
};

const CODE_TO_CONTINENT = Object.fromEntries(
  CONTINENTS.map((continent) => [CONTINENT_CODE[continent], continent]),
) as Record<string, Continent>;

const QUIZ_QUERY_KEYS = [
  "c",
  "map",
  "flag",
  "time",
  "reveal",
  "wrong",
  "attempts",
  "order",
] as const;

function continentFromToken(token: string): Continent | null {
  const trimmed = token.trim();
  if (!trimmed) return null;
  const byCode = CODE_TO_CONTINENT[trimmed.toUpperCase()];
  if (byCode) return byCode;
  return (
    CONTINENTS.find(
      (continent) => continent.toLowerCase() === trimmed.toLowerCase(),
    ) ?? null
  );
}

function continentsFromParam(value: string): Continent[] | undefined {
  if (value === "none") return [];
  if (value === "all" || value === "") return [...CONTINENTS];
  const matched: Continent[] = [];
  for (const token of value.split(",")) {
    const continent = continentFromToken(token);
    if (continent && !matched.includes(continent)) matched.push(continent);
  }
  return matched.length > 0 ? matched : undefined;
}

function boolParam(value: string | null): boolean | undefined {
  if (value === "1" || value === "true") return true;
  if (value === "0" || value === "false") return false;
  return undefined;
}

export function quizShareUrl(settings: QuizSettings): string {
  const safe = sanitizeSettings(settings);
  const continents =
    safe.continents.length === 0
      ? "none"
      : safe.continents.map((continent) => CONTINENT_CODE[continent]).join(",");
  const time = safe.timeLimitEnabled ? String(safe.timeLimitMinutes) : "0";
  const query = [
    `c=${continents}`,
    `map=${safe.showMap ? "1" : "0"}`,
    `flag=${safe.showFlag ? "1" : "0"}`,
    `time=${time}`,
    `reveal=${safe.reveal}`,
    `wrong=${safe.onWrong}`,
    `attempts=${safe.maxAttempts}`,
    `order=${safe.order}`,
  ].join("&");
  return `${QUIZ_PAGE_URL}?${query}`;
}

export function settingsFromSearch(search: string): QuizSettings | null {
  const params = new URLSearchParams(
    search.startsWith("?") ? search.slice(1) : search,
  );
  if (!QUIZ_QUERY_KEYS.some((key) => params.has(key))) return null;

  const partial: Partial<QuizSettings> = {};

  if (params.has("c")) {
    const continents = continentsFromParam(params.get("c") ?? "");
    if (continents) partial.continents = continents;
  }

  const showMap = boolParam(params.get("map"));
  if (showMap !== undefined) partial.showMap = showMap;

  const showFlag = boolParam(params.get("flag"));
  if (showFlag !== undefined) partial.showFlag = showFlag;

  if (params.has("time")) {
    const time = params.get("time") ?? "";
    if (time === "0" || time === "off") {
      partial.timeLimitEnabled = false;
    } else {
      partial.timeLimitEnabled = true;
      partial.timeLimitMinutes = Number(time);
    }
  }

  const reveal = params.get("reveal");
  if (reveal === "end" || reveal === "wrong") partial.reveal = reveal;

  const onWrong = params.get("wrong");
  if (onWrong === "advance" || onWrong === "retry") partial.onWrong = onWrong;

  if (params.has("attempts")) {
    partial.maxAttempts = Number(params.get("attempts"));
  }

  const order = params.get("order");
  if (order === "free" || order === "prompted") partial.order = order;

  return sanitizeSettings(partial);
}

export function stripSharedSettingsQuery() {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  let changed = false;
  for (const key of QUIZ_QUERY_KEYS) {
    if (!url.searchParams.has(key)) continue;
    url.searchParams.delete(key);
    changed = true;
  }
  if (!changed) return;
  const search = url.searchParams.toString();
  window.history.replaceState(
    null,
    "",
    `${url.pathname}${search ? `?${search}` : ""}${url.hash}`,
  );
}

function snapMinutes(value: unknown): number {
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric)) return 15;
  return TIME_CHOICES.reduce((best, choice) =>
    Math.abs(choice - numeric) < Math.abs(best - numeric) ? choice : best,
  );
}

export function sanitizeSettings(value: unknown): QuizSettings {
  const parsed =
    value && typeof value === "object" ? (value as Partial<QuizSettings>) : {};

  const continents = Array.isArray(parsed.continents)
    ? CONTINENTS.filter((continent) =>
        (parsed.continents as string[]).includes(continent),
      )
    : [...CONTINENTS];

  const order = parsed.order === "free" ? "free" : "prompted";
  let showMap = parsed.showMap !== false;
  const showFlag = parsed.showFlag === true;
  if (order === "free" || (!showMap && !showFlag)) showMap = true;

  const maxAttempts = Math.min(
    5,
    Math.max(2, Math.round(Number(parsed.maxAttempts) || 3)),
  );

  return {
    continents,
    showMap,
    showFlag,
    timeLimitEnabled: parsed.timeLimitEnabled !== false,
    timeLimitMinutes: snapMinutes(parsed.timeLimitMinutes ?? 15),
    reveal: parsed.reveal === "wrong" ? "wrong" : "end",
    onWrong: parsed.onWrong === "advance" ? "advance" : "retry",
    maxAttempts,
    order,
  };
}

export function loadSettings(): QuizSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return sanitizeSettings(JSON.parse(raw) as unknown);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: QuizSettings) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Private mode or a full disk should not block the quiz.
  }
}

export function attemptsFor(settings: QuizSettings): number {
  return settings.onWrong === "retry" ? settings.maxAttempts : 1;
}
