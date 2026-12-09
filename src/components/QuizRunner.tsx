"use client";

import { useMemo, useState } from "react";
import { Button, Progress } from "@/components/ui";
import { DynamicIcon } from "@/components/icons";
import { cn, pct } from "@/lib/utils";

export type RunnerQuestion = {
  id: string;
  question: string;
  options: string[];
  answer: number;
  explanation?: string;
  context?: string;
};

export function QuizRunner({
  questions,
  onFinish,
  finishLabel = "خلصت",
  emptyLabel = "مفيش أسئلة هنا لسه",
}: {
  questions: RunnerQuestion[];
  onFinish?: (correct: number, total: number) => void;
  finishLabel?: string;
  emptyLabel?: string;
}) {
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [results, setResults] = useState<boolean[]>([]);
  const [done, setDone] = useState(false);
  const [round, setRound] = useState(0);

  const total = questions.length;
  const current = questions[index];
  const correctCount = useMemo(() => results.filter(Boolean).length, [results]);

  if (!total) {
    return (
      <div className="rounded-2xl border border-dashed border-line p-6 text-center text-sm text-muted">{emptyLabel}</div>
    );
  }

  function choose(optionIndex: number) {
    if (chosen !== null) return;
    setChosen(optionIndex);
    setResults((prev) => {
      const next = [...prev];
      next[index] = optionIndex === current.answer;
      return next;
    });
  }

  function next() {
    if (index + 1 < total) {
      setIndex(index + 1);
      setChosen(null);
      return;
    }
    setDone(true);
    const finalCorrect = results.filter(Boolean).length;
    onFinish?.(finalCorrect, total);
  }

  function restart() {
    setIndex(0);
    setChosen(null);
    setResults([]);
    setDone(false);
    setRound((r) => r + 1);
  }

  if (done) {
    const score = pct(correctCount, total);
    const message =
      score >= 90 ? "عاش! دقة عالية جدًا 🔥" : score >= 70 ? "تمام كده، كمّل كده 👏" : score >= 50 ? "ماشي، محتاج مراجعة بسيطة" : "متزعلش، راجع الدرس وحاول تاني";
    return (
      <div className="space-y-4" key={round}>
        <div className="rounded-3xl border border-line bg-gradient-to-br from-brand-50 to-mint-50 p-6 text-center">
          <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-white text-2xl font-extrabold text-brand-700 shadow-soft">
            {score}%
          </div>
          <p className="mt-3 text-lg font-extrabold">{message}</p>
          <p className="mt-1 text-sm text-muted">
            جاوبت {correctCount} صح من {total}
          </p>
        </div>
        {results.some((r) => !r) ? (
          <div className="space-y-2">
            <h4 className="text-sm font-extrabold text-ink">الأسئلة اللي محتاجة مراجعة</h4>
            {questions.map((q, i) =>
              results[i] === false ? (
                <div key={q.id} className="rounded-2xl border border-rose-400/40 bg-rose-100/40 p-3 text-sm">
                  <p className="font-bold">{q.question}</p>
                  <p className="mt-1 text-xs text-muted">الإجابة الصح: {q.options[q.answer]}</p>
                  {q.explanation ? <p className="mt-1 text-xs leading-6 text-ink/80">{q.explanation}</p> : null}
                </div>
              ) : null,
            )}
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <Button variant="ghost" icon="reset" onClick={restart}>
            حاول تاني
          </Button>
          <span className="chip">{finishLabel}</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <span className="chip">
          سؤال {index + 1} من {total}
        </span>
        <span className="chip">
          <DynamicIcon name="check-circle" className="h-3.5 w-3.5 text-leaf-600" />
          {correctCount} صح
        </span>
      </div>
      <Progress value={pct(index, total)} />

      <div className="rounded-3xl border border-line bg-white p-5">
        {current.context ? <p className="mb-2 text-xs font-semibold text-muted">{current.context}</p> : null}
        <h3 className="text-lg font-extrabold leading-8">{current.question}</h3>
        <div className="mt-4 grid gap-2">
          {current.options.map((opt, i) => {
            const isChosen = chosen === i;
            const isAnswer = current.answer === i;
            const state =
              chosen === null ? "idle" : isAnswer ? "correct" : isChosen ? "wrong" : "dim";
            return (
              <button
                key={opt}
                type="button"
                onClick={() => choose(i)}
                disabled={chosen !== null}
                aria-pressed={isChosen}
                className={cn(
                  "flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 text-right text-sm font-semibold transition",
                  state === "idle" && "border-line bg-white hover:border-brand-300 hover:bg-brand-50",
                  state === "correct" && "border-leaf-400 bg-leaf-100 text-leaf-600",
                  state === "wrong" && "border-rose-400 bg-rose-100 text-rose-600",
                  state === "dim" && "border-line bg-white text-muted/70",
                )}
              >
                <span>{opt}</span>
                {state === "correct" ? <DynamicIcon name="check-circle" className="h-4 w-4" /> : null}
                {state === "wrong" ? <DynamicIcon name="x-circle" className="h-4 w-4" /> : null}
              </button>
            );
          })}
        </div>
        {chosen !== null ? (
          <div className="mt-4 rounded-2xl bg-brand-50 p-3 text-sm leading-7 text-ink/90">
            <span className="font-extrabold">{chosen === current.answer ? "صح! " : "مش صح. "}</span>
            {current.explanation}
          </div>
        ) : null}
      </div>

      <div className="flex justify-end">
        <Button onClick={next} disabled={chosen === null} icon="arrow-left">
          {index + 1 < total ? "السؤال اللي بعده" : "شوف النتيجة"}
        </Button>
      </div>
    </div>
  );
}
