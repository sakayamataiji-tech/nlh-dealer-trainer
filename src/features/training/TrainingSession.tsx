"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, Flame } from "lucide-react";
import { gradeAnswer, rateSpeed, scoreAnswer, SLOW_FACTOR, type UserAnswer } from "@/engine/grading";
import type { Scenario } from "@/engine/scenarioTypes";
import { Suit } from "@/components/Suit";
import { LightContext, type LightState } from "@/components/table/TableLight";
import { useCloth } from "@/lib/useCloth";
import { longestStreak, weakestSkill } from "@/stats/aggregate";
import type { AnswerRecord, SessionLength, SessionSummary } from "@/stats/types";
import { statsStore, useStats } from "@/lib/statsStore";
import { cn } from "@/lib/utils";
import { HandMode } from "./HandMode";
import { WinnerMode } from "./WinnerMode";
import { PotMode } from "./PotMode";
import { SidePotMode } from "./SidePotMode";
import { RakeMode } from "./RakeMode";
import { LiveTimer } from "./LiveTimer";
import { Verdict } from "./Verdict";
import { SessionResult } from "./SessionResult";
import { SetupScreen } from "./SetupScreen";
import { MODE_SUIT, suitOfMode, type SessionModeKey } from "./modeMeta";
import { useI18n } from "@/i18n";
import { pickScenario } from "./pickScenario";
import type { AnsweredState } from "./types";

type Phase = "setup" | "play" | "result";

function uid() {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function TrainingSession({ modeKey }: { modeKey: SessionModeKey }) {
  const stats = useStats();
  const { t } = useI18n();
  const [phase, setPhase] = useState<Phase>("setup");
  const [scenario, setScenario] = useState<Scenario | null>(null);
  const [answered, setAnswered] = useState<AnsweredState | null>(null);
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [records, setRecords] = useState<AnswerRecord[]>([]);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const session = useRef({ id: uid(), startedAt: Date.now(), length: 10 as SessionLength });
  const nextRef = useRef<Scenario | null>(null);

  const length = stats?.settings.sessionLength ?? 10;
  // Every training lies on its own cloth; a random mix changes cloth with the question.
  const suit = phase === "play" && scenario ? MODE_SUIT[scenario.mode] : suitOfMode(modeKey);
  useCloth(suit);

  const showScenario = useCallback((s: Scenario) => {
    // Phones: a new question must start with the table in view, not at the previous explanation.
    window.scrollTo({ top: 0 });
    setScenario(s);
    setAnswered(null);
    // Winner (and the old pot mode): the timer starts when the hand has been played back.
    setStartedAt(s.mode === "pot" || s.mode === "winner" ? null : performance.now());
  }, []);
  const startTimer = useCallback(() => setStartedAt((t) => t ?? performance.now()), []);

  const start = useCallback(() => {
    session.current = { id: uid(), startedAt: Date.now(), length };
    setRecords([]);
    setSummary(null);
    setPhase("play");
    showScenario(pickScenario(modeKey, statsStore.current));
  }, [length, modeKey, showScenario]);

  const finish = useCallback(
    (rs: AnswerRecord[]) => {
      const s: SessionSummary = {
        id: session.current.id,
        startedAt: session.current.startedAt,
        endedAt: Date.now(),
        modeKey,
        total: rs.length,
        correct: rs.filter((r) => r.correct).length,
        avgTimeMs: rs.length ? rs.reduce((a, r) => a + r.timeMs, 0) / rs.length : 0,
        bestStreak: longestStreak(rs),
        score: rs.reduce((a, r) => a + r.score, 0),
        weakestSkill: weakestSkill(rs),
      };
      if (rs.length > 0) statsStore.recordSession(s);
      setSummary(s);
      setPhase("result");
    },
    [modeKey],
  );

  const onAnswer = useCallback(
    (answer: UserAnswer) => {
      if (!scenario || answered || startedAt === null) return;
      const timeMs = performance.now() - startedAt;
      const grade = gradeAnswer(scenario, answer);
      const speed = rateSpeed(timeMs, scenario.targetSeconds);
      const before = statsStore.current.streak.current;
      const streak = grade.correct ? before + 1 : 0;
      const score = scoreAnswer(grade.correct, speed, streak, scenario.level);
      const record: AnswerRecord = {
        id: uid(),
        at: Date.now(),
        mode: scenario.mode,
        level: scenario.level,
        correct: grade.correct,
        timeMs: Math.round(timeMs),
        speed,
        score: score.total,
        skills: scenario.skills,
        sessionId: session.current.id,
        parts: grade.parts,
      };
      statsStore.recordAnswer(record);
      setRecords((rs) => [...rs, record]);
      setAnswered({ answer, grade, timeMs, speed, score, lostStreak: grade.correct ? 0 : before });
      // Pre-generate the next scenario while the user reads the explanation (tempo).
      setTimeout(() => {
        nextRef.current = pickScenario(modeKey, statsStore.current);
      }, 0);
    },
    [scenario, answered, startedAt, modeKey],
  );

  const isLast = session.current.length !== "endless" && records.length >= session.current.length;

  const next = useCallback(() => {
    if (!answered) return;
    if (isLast) return finish(records);
    const s = nextRef.current ?? pickScenario(modeKey, statsStore.current);
    nextRef.current = null;
    showScenario(s);
  }, [answered, isLast, finish, records, modeKey, showScenario]);

  // Space = next (and start on the setup screen).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== "Space" && e.key !== " ") return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "BUTTON") e.preventDefault(); // avoid a second, native click on the focused button
      if (e.repeat) return;
      if (phase === "play" && answered) {
        e.preventDefault();
        next();
      } else if (phase === "setup" && tag !== "INPUT") {
        e.preventDefault();
        start();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if ((e.code === "Space" || e.key === " ") && (e.target as HTMLElement)?.tagName === "BUTTON") e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [phase, answered, next, start]);

  const light = useMemo<LightState | null>(
    () =>
      scenario && {
        id: scenario.id,
        lap: startedAt === null ? null : scenario.targetSeconds * SLOW_FACTOR,
        verdict: answered ? (answered.grade.correct ? "good" : "bad") : null,
      },
    [scenario, startedAt, answered],
  );

  if (!stats) return <div data-cloth={suit ?? "room"} className="min-h-dvh bg-room" />;

  if (phase === "setup") return <SetupScreen modeKey={modeKey} onStart={start} />;
  if (phase === "result" && summary) return <SessionResult summary={summary} records={records} suit={suit} onStart={start} />;
  if (!scenario) return null;

  const total = session.current.length === "endless" ? null : session.current.length;
  const number = records.length + (answered ? 0 : 1);
  const streak = stats.streak.current;
  return (
    <div data-cloth={suit ?? "room"} className="mx-auto flex min-h-dvh w-full max-w-[1480px] flex-col">
      <header className="px-3 pb-2 pt-1.5 short:pb-1.5 short:pt-0.5 lg:px-6 lg:pb-4 lg:pt-3">
        <div className="flex h-10 items-center gap-1 short:h-9 lg:h-14 lg:gap-2">
          <Link href="/" className="-ml-1 flex h-10 w-9 shrink-0 items-center justify-center rounded-xl text-soft hover:text-ivory" aria-label={t.backHome}>
            <ChevronLeft className="h-6 w-6" strokeWidth={2.6} />
          </Link>
          {suit && <Suit suit={suit} className={cn("h-[18px] w-[18px] shrink-0 lg:h-6 lg:w-6", total === null && "max-sm:hidden")} />}
          <h1 className="ml-1 min-w-0 truncate font-heading text-[15px] font-extrabold font-stretch-expanded max-[374px]:text-[13px] lg:text-xl">{t.modeName[scenario.mode]}</h1>
          <span className="tabular ml-1.5 shrink-0 text-[13px] font-bold text-soft lg:text-base">{t.questionOf(number, total)}</span>
          <div className="ml-auto flex shrink-0 items-center gap-2.5 lg:gap-6">
            {total === null && (
              <button type="button" data-end className="key h-8 rounded-lg px-2.5 text-[13px] font-extrabold" onClick={() => finish(records)}>
                {t.end}
              </button>
            )}
            {streak > 1 && (
              <div className="tabular flex animate-pop items-center gap-1 text-[13px] font-extrabold leading-none lg:text-base">
                <Flame className="h-4 w-4 fill-warn text-warn lg:h-5 lg:w-5" strokeWidth={2.4} />
                <span className="max-sm:hidden">{t.streakN(streak)}</span>
                <span className="sm:hidden">{total === null ? streak : t.streakShort(streak)}</span>
              </div>
            )}
            <div className="min-w-[4.25rem] lg:min-w-24">
              <LiveTimer startedAt={startedAt} stoppedMs={answered ? answered.timeMs : null} />
            </div>
          </div>
        </div>
        <Progress results={records.map((r) => r.correct)} total={total} open={!answered} />
      </header>
      <LightContext.Provider value={light}>
        {renderMode(scenario, answered, onAnswer, startTimer, answered ? <Verdict answered={answered} onNext={next} nextLabel={isLast ? t.seeResult : t.nextQuestion} /> : null)}
      </LightContext.Provider>
    </div>
  );
}

/** One segment per question, coloured by the answer (endless sessions: the last 20). */
function Progress({ results, total, open }: { results: boolean[]; total: number | null; open: boolean }) {
  const shown = total === null ? results.slice(-19) : results;
  const n = total ?? 20;
  return (
    <div className="mt-0.5 flex gap-[3px] lg:mt-1 lg:gap-1.5" role="img" aria-label={`${results.filter(Boolean).length} / ${results.length}`}>
      {Array.from({ length: n }, (_, i) => (
        <span
          key={i}
          className={cn(
            "h-[5px] flex-1 rounded-full transition-colors duration-300",
            i < shown.length ? (shown[i] ? "bg-good" : "bg-bad") : i === shown.length && open ? "bg-ivory" : "bg-ivory/18",
          )}
        />
      ))}
    </div>
  );
}

function renderMode(s: Scenario, answered: AnsweredState | null, onAnswer: (a: UserAnswer) => void, startTimer: () => void, verdict: React.ReactNode) {
  const common = { answered, onAnswer, startTimer, verdict };
  switch (s.mode) {
    case "hand":
      return <HandMode key={s.id} scenario={s} {...common} />;
    case "winner":
      return <WinnerMode key={s.id} scenario={s} {...common} />;
    case "pot":
      return <PotMode key={s.id} scenario={s} {...common} />;
    case "sidepot":
      return <SidePotMode key={s.id} scenario={s} {...common} />;
    case "rake":
      return <RakeMode key={s.id} scenario={s} {...common} />;
  }
}
