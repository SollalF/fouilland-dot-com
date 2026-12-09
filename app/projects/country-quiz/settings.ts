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
