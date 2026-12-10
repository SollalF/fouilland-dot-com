"use client";

import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import { countriesForContinents } from "./countries";
import {
  appendHistory,
  createHistoryEntry,
  describeEntry,
  entryCountries,
  loadHistory,
  type QuizHistoryEntry,
} from "./history";
import { HistoryScreen } from "./history-screen";
import { PlayScreen } from "./play-screen";
import {
  EMPTY_PLAY,
  everyCountryMastered,
  playReducer,
  type EndReason,
  type PlayState,
} from "./play-state";
import { ResultsScreen } from "./results-screen";
import {
  attemptsFor,
  DEFAULT_SETTINGS,
  loadSettings,
  quizShareUrl,
  QUIZ_PAGE_URL,
  saveSettings,
  settingsFromSearch,
  type QuizSettings,
} from "./settings";
import { SettingsScreen } from "./settings-screen";
import { useAvailableHeight } from "./use-available-height";

type Phase = "settings" | "play" | "results" | "history";
type ResultsOrigin = "live" | "history" | "settings";

function roundFinished(state: PlayState) {
  if (state.settings.learning && state.settings.order !== "free") {
    return everyCountryMastered(state);
  }
  return state.recorded.length >= state.order.length;
}

function shuffle<T>(items: readonly T[]): T[] {
  const next = [...items];
  for (let index = next.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    const current = next[index];
    next[index] = next[swap];
    next[swap] = current;
  }
  return next;
}

export function QuizApp() {
  const router = useRouter();
  const { ref, style } = useAvailableHeight();
  const [ready, setReady] = useState(false);
  const [fromShare, setFromShare] = useState(false);
  const [settings, setSettings] = useState<QuizSettings>(DEFAULT_SETTINGS);
  const [phase, setPhase] = useState<Phase>("settings");
  const [endReason, setEndReason] = useState<EndReason>("ended");
  const [now, setNow] = useState(() => Date.now());
  const [play, dispatch] = useReducer(playReducer, EMPTY_PLAY);
  const [history, setHistory] = useState<QuizHistoryEntry[]>([]);
  const [selected, setSelected] = useState<QuizHistoryEntry | null>(null);
  const [resultsOrigin, setResultsOrigin] = useState<ResultsOrigin>("live");
  const [liveFinishedAt, setLiveFinishedAt] = useState<number | null>(null);
  const playRef = useRef(play);
  const savedRound = useRef<number | null>(null);
  playRef.current = play;

  const finish = useCallback((reason: EndReason) => {
    const current = playRef.current;
    const keep = current.recorded.length > 0 || reason !== "ended";
    if (
      keep &&
      current.startedAt != null &&
      current.order.length > 0 &&
      savedRound.current !== current.startedAt
    ) {
      savedRound.current = current.startedAt;
      const finishedAt = Date.now();
      setLiveFinishedAt(finishedAt);
      setHistory(
        appendHistory(
          createHistoryEntry({
            startedAt: current.startedAt,
            finishedAt,
            endReason: reason,
            settings: current.settings,
            order: current.order,
            recorded: current.recorded,
          }),
        ),
      );
    }
    setEndReason(reason);
    setResultsOrigin("live");
    setSelected(null);
    setPhase("results");
  }, []);

  useEffect(() => {
    const shared = settingsFromSearch(window.location.search);
    if (shared) {
      setSettings(shared);
      setFromShare(true);
    } else {
      setSettings(loadSettings());
    }
    setHistory(loadHistory());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    saveSettings(settings);
    if (!fromShare && !settingsFromSearch(window.location.search)) return;
    const query = quizShareUrl(settings).slice(QUIZ_PAGE_URL.length + 1);
    if (window.location.search === `?${query}`) return;
    router.replace(`${window.location.pathname}?${query}`, { scroll: false });
  }, [ready, settings, fromShare, router]);

  useEffect(() => {
    if (phase !== "play" || play.endsAt == null) return;
    const endsAt = play.endsAt;
    const id = window.setInterval(() => {
      const time = Date.now();
      if (time >= endsAt) {
        const current = playRef.current;
        finish(roundFinished(current) ? "complete" : "time");
        return;
      }
      setNow(time);
    }, 250);
    return () => window.clearInterval(id);
  }, [phase, play.endsAt, finish]);

  useEffect(() => {
    if (phase !== "play" || play.settings.order === "free") return;
    if (play.feedback.kind === "correct") {
      const id = window.setTimeout(() => dispatch({ type: "advance" }), 450);
      return () => window.clearTimeout(id);
    }
    if (play.feedback.kind === "miss-done") {
      const id = window.setTimeout(
        () => dispatch({ type: "resolve-wrong" }),
        450,
      );
      return () => window.clearTimeout(id);
    }
  }, [phase, play.feedback, play.settings.order]);

  useEffect(() => {
    if (phase !== "play" || play.order.length === 0) return;
    if (play.settings.order === "free") {
      const found = play.recorded.filter(
        (answer) => answer.outcome === "correct",
      ).length;
      if (found >= play.order.length) finish("complete");
      return;
    }
    if (play.index >= play.order.length) finish("complete");
  }, [
    phase,
    play.index,
    play.order.length,
    play.recorded,
    play.settings.order,
    finish,
  ]);

  const poolCount = useMemo(
    () => countriesForContinents(settings.continents).length,
    [settings.continents],
  );

  function begin(from: QuizSettings) {
    const order = shuffle(countriesForContinents(from.continents));
    if (order.length === 0) return;
    if (from.order !== "free" && !from.showMap && !from.showFlag) return;
    savedRound.current = null;
    setSelected(null);
    setResultsOrigin("live");
    setLiveFinishedAt(null);
    dispatch({
      type: "start",
      settings: from,
      order,
      attemptsLeft: attemptsFor(from),
      endsAt: from.timeLimitEnabled
        ? Date.now() + from.timeLimitMinutes * 60_000
        : null,
    });
    setNow(Date.now());
    setPhase("play");
  }

  function replay(from: QuizSettings) {
    setFromShare(false);
    setSettings(from);
    begin(from);
  }

  function openEntry(
    entry: QuizHistoryEntry,
    origin: Exclude<ResultsOrigin, "live">,
  ) {
    setSelected(entry);
    setResultsOrigin(origin);
    setPhase("results");
  }

  const saved = resultsOrigin !== "live" && selected ? selected : null;
  const described = saved ? describeEntry(saved) : null;

  return (
    <div
      ref={ref}
      style={style}
      className={
        style
          ? "flex flex-col overflow-hidden bg-background touch-manipulation"
          : "flex min-h-[calc(100dvh-4rem)] flex-col overflow-hidden bg-background touch-manipulation"
      }
    >
      {!ready ? (
        <div className="px-4 pt-4">
          <h1 className="text-3xl font-semibold tracking-tight">
            Country quiz
          </h1>
        </div>
      ) : null}
      {ready && phase === "settings" ? (
        <SettingsScreen
          settings={settings}
          poolCount={poolCount}
          fromShare={fromShare}
          history={history}
          onChange={(next) => {
            setFromShare(false);
            setSettings(next);
          }}
          onStart={() => {
            setFromShare(false);
            begin(settings);
          }}
          onOpenHistory={() => setPhase("history")}
          onOpenEntry={(entry) => openEntry(entry, "settings")}
          onReplayEntry={(entry) => replay(entry.settings)}
        />
      ) : null}
      {ready && phase === "history" ? (
        <HistoryScreen
          entries={history}
          onBack={() => setPhase("settings")}
          onOpen={(entry) => openEntry(entry, "history")}
          onReplay={(entry) => replay(entry.settings)}
        />
      ) : null}
      {ready && phase === "play" ? (
        <PlayScreen
          play={play}
          now={now}
          onCorrect={() => dispatch({ type: "correct" })}
          onMiss={() => dispatch({ type: "miss" })}
          onSkip={() => dispatch({ type: "skip" })}
          onHint={() => dispatch({ type: "hint" })}
          onRevealNext={() => dispatch({ type: "reveal-next" })}
          onName={(iso2) => dispatch({ type: "name", iso2 })}
          onUnknown={() => dispatch({ type: "unknown" })}
          onEnd={() => finish("ended")}
        />
      ) : null}
      {ready && phase === "results" ? (
        <ResultsScreen
          order={saved ? entryCountries(saved) : play.order}
          recorded={saved ? saved.recorded : play.recorded}
          endReason={saved ? saved.endReason : endReason}
          free={(saved ? saved.settings : play.settings).order === "free"}
          settings={saved ? saved.settings : play.settings}
          startedAt={saved ? saved.startedAt : play.startedAt}
          finishedAt={saved ? saved.finishedAt : liveFinishedAt}
          againLabel={saved ? "Replay" : "Try again"}
          backLabel={resultsOrigin === "history" ? "History" : "Settings"}
          playedLabel={
            described
              ? `${described.whenLabel} · ${described.durationLabel}`
              : null
          }
          onAgain={() => replay(saved ? saved.settings : play.settings)}
          onSettings={() =>
            setPhase(resultsOrigin === "history" ? "history" : "settings")
          }
        />
      ) : null}
    </div>
  );
}
