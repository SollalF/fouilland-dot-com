import type { Country } from "./countries";
import { attemptsFor, type QuizSettings } from "./settings";

export type Outcome = "correct" | "wrong";
export type EndReason = "complete" | "time" | "ended";

export type Feedback =
  | { kind: "idle" }
  | { kind: "miss"; left: number }
  | { kind: "correct"; token: number }
  | { kind: "miss-done"; token: number }
  | { kind: "reveal" }
  | { kind: "named"; name: string }
  | { kind: "already"; name: string }
  | { kind: "outside" }
  | { kind: "unknown" };

export type RecordedAnswer = {
  iso2: string;
  outcome: Outcome;
  /** 0-3. 1 is the letter count, 2 adds the first letter, 3 adds the last. */
  hints: number;
  /**
   * Wrong submissions before this outcome. Missing on rounds saved
   * before bad guesses were tracked.
   */
  misses?: number;
};

export type PlayState = {
  order: Country[];
  index: number;
  attemptsLeft: number;
  /** Hints taken on the country currently on screen. Cleared when it changes. */
  hintLevel: number;
  recorded: RecordedAnswer[];
  feedback: Feedback;
  locked: boolean;
  settings: QuizSettings;
  endsAt: number | null;
  startedAt: number | null;
  focusIso: string | null;
};

export type PlayAction =
  | {
      type: "start";
      settings: QuizSettings;
      order: Country[];
      endsAt: number | null;
      attemptsLeft: number;
    }
  | { type: "correct" }
  | { type: "miss" }
  | { type: "skip" }
  | { type: "hint" }
  | { type: "name"; iso2: string }
  | { type: "unknown" }
  | { type: "reveal-next" }
  | { type: "advance" }
  | { type: "resolve-wrong" };

export function answerStreak(recorded: readonly RecordedAnswer[]) {
  let current = 0;
  let best = 0;
  for (const answer of recorded) {
    if (answer.outcome === "correct") {
      current += 1;
      if (current > best) best = current;
    } else {
      current = 0;
    }
  }
  return { current, best };
}

export const EMPTY_PLAY: PlayState = {
  order: [],
  index: 0,
  attemptsLeft: 3,
  hintLevel: 0,
  recorded: [],
  feedback: { kind: "idle" },
  locked: false,
  settings: {
    continents: [],
    showMap: true,
    showFlag: false,
    timeLimitEnabled: true,
    timeLimitMinutes: 15,
    reveal: "end",
    onWrong: "retry",
    maxAttempts: 3,
    order: "prompted",
    learning: false,
  },
  endsAt: null,
  startedAt: null,
  focusIso: null,
};

function answerIsShown(settings: QuizSettings) {
  return settings.learning || settings.reveal === "wrong";
}

export function everyCountryMastered(state: PlayState) {
  const mastered = new Set(
    state.recorded
      .filter((answer) => answer.outcome === "correct")
      .map((answer) => answer.iso2),
  );
  const pool = new Set<string>();
  for (const country of state.order) {
    pool.add(country.iso2);
    if (!mastered.has(country.iso2)) return false;
  }
  return pool.size > 0;
}

function missesOnRecord(state: PlayState, countCurrent: boolean): number {
  const spent = attemptsFor(state.settings) - state.attemptsLeft;
  return Math.max(0, spent) + (countCurrent ? 1 : 0);
}

function withOutcome(
  state: PlayState,
  outcome: Outcome,
  countCurrent = false,
): RecordedAnswer[] {
  const country = state.order[state.index];
  if (!country) return state.recorded;
  return [
    ...state.recorded,
    {
      iso2: country.iso2,
      outcome,
      hints: state.hintLevel,
      misses: missesOnRecord(state, countCurrent),
    },
  ];
}

function step(state: PlayState, outcome: Outcome | null): PlayState {
  return {
    ...state,
    recorded: outcome ? withOutcome(state, outcome) : state.recorded,
    index: state.index + 1,
    attemptsLeft: attemptsFor(state.settings),
    hintLevel: 0,
    locked: false,
    feedback: { kind: "idle" },
  };
}

export function playReducer(state: PlayState, action: PlayAction): PlayState {
  if (action.type === "start") {
    return {
      order: action.order,
      index: 0,
      attemptsLeft: action.attemptsLeft,
      hintLevel: 0,
      recorded: [],
      feedback: { kind: "idle" },
      locked: false,
      settings: action.settings,
      endsAt: action.endsAt,
      startedAt: Date.now(),
      focusIso: null,
    };
  }

  const country = state.order[state.index];
  if (
    !country ||
    (state.locked &&
      action.type !== "advance" &&
      action.type !== "resolve-wrong" &&
      action.type !== "reveal-next")
  ) {
    return state;
  }

  switch (action.type) {
    case "correct": {
      if (state.locked) return state;
      return {
        ...state,
        locked: true,
        recorded: withOutcome(state, "correct"),
        feedback: { kind: "correct", token: state.index },
      };
    }
    case "advance": {
      if (state.feedback.kind !== "correct") return state;
      return step(state, null);
    }
    case "miss": {
      if (state.locked) return state;
      const left = state.attemptsLeft - 1;
      if (left > 0) {
        return {
          ...state,
          attemptsLeft: left,
          feedback: { kind: "miss", left },
        };
      }
      const recorded = withOutcome(state, "wrong", true);
      if (answerIsShown(state.settings)) {
        return {
          ...state,
          locked: true,
          attemptsLeft: 0,
          recorded,
          feedback: { kind: "reveal" },
        };
      }
      return {
        ...state,
        locked: true,
        attemptsLeft: 0,
        recorded,
        feedback: { kind: "miss-done", token: state.index },
      };
    }
    case "resolve-wrong": {
      if (state.feedback.kind !== "miss-done") return state;
      return step(state, null);
    }
    case "reveal-next": {
      if (state.feedback.kind !== "reveal") return state;
      const next = step(state, null);
      if (!state.settings.learning) return next;
      const missed = state.order[state.index];
      if (!missed) return next;
      return { ...next, order: [...state.order, missed] };
    }
    case "name": {
      if (state.settings.order !== "free" || state.locked) return state;
      const match = state.order.find((item) => item.iso2 === action.iso2);
      if (!match) {
        return { ...state, feedback: { kind: "outside" } };
      }
      if (state.recorded.some((answer) => answer.iso2 === match.iso2)) {
        return {
          ...state,
          focusIso: match.iso2,
          feedback: { kind: "already", name: match.name },
        };
      }
      return {
        ...state,
        focusIso: match.iso2,
        recorded: [
          ...state.recorded,
          { iso2: match.iso2, outcome: "correct", hints: 0, misses: 0 },
        ],
        feedback: { kind: "named", name: match.name },
      };
    }
    case "unknown": {
      if (state.settings.order !== "free" || state.locked) return state;
      return { ...state, feedback: { kind: "unknown" } };
    }
    case "skip": {
      if (state.locked) return state;
      if (answerIsShown(state.settings)) {
        return {
          ...state,
          locked: true,
          attemptsLeft: 0,
          recorded: withOutcome(state, "wrong"),
          feedback: { kind: "reveal" },
        };
      }
      return step(state, "wrong");
    }
    case "hint": {
      if (state.locked || state.settings.order === "free") return state;
      if (state.hintLevel >= 3) return state;
      return { ...state, hintLevel: state.hintLevel + 1 };
    }
    default:
      return state;
  }
}
