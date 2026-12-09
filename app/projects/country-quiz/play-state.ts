import type { Country } from "./countries";
import { attemptsFor, type QuizSettings } from "./settings";

export type Outcome = "correct" | "wrong" | "skipped";
export type EndReason = "complete" | "time" | "ended";

export type Feedback =
  | { kind: "idle" }
  | { kind: "miss"; left: number }
  | { kind: "correct"; token: number }
  | { kind: "miss-done"; token: number }
  | { kind: "reveal" };

export type RecordedAnswer = {
  iso2: string;
  outcome: Outcome;
};

export type PlayState = {
  order: Country[];
  index: number;
  attemptsLeft: number;
  recorded: RecordedAnswer[];
  feedback: Feedback;
  locked: boolean;
  settings: QuizSettings;
  endsAt: number | null;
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
  | { type: "reveal-next" }
  | { type: "advance" }
  | { type: "resolve-wrong" };

export const EMPTY_PLAY: PlayState = {
  order: [],
  index: 0,
  attemptsLeft: 3,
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
  },
  endsAt: null,
};

function step(state: PlayState, outcome: Outcome | null): PlayState {
  const country = state.order[state.index];
  const recorded =
    outcome && country
      ? [...state.recorded, { iso2: country.iso2, outcome }]
      : state.recorded;

  return {
    ...state,
    recorded,
    index: state.index + 1,
    attemptsLeft: attemptsFor(state.settings),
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
      recorded: [],
      feedback: { kind: "idle" },
      locked: false,
      settings: action.settings,
      endsAt: action.endsAt,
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
        recorded: [
          ...state.recorded,
          { iso2: country.iso2, outcome: "correct" },
        ],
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
      const recorded = [
        ...state.recorded,
        { iso2: country.iso2, outcome: "wrong" as const },
      ];
      if (state.settings.reveal === "wrong") {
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
      return step(state, null);
    }
    case "skip": {
      if (state.locked) return state;
      if (state.settings.reveal === "wrong") {
        return {
          ...state,
          locked: true,
          attemptsLeft: 0,
          recorded: [
            ...state.recorded,
            { iso2: country.iso2, outcome: "skipped" },
          ],
          feedback: { kind: "reveal" },
        };
      }
      return step(state, "skipped");
    }
    default:
      return state;
  }
}
