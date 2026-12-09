"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { Badge, Button, Card, EmptyState, LinkButton, Progress, SkeletonPage } from "@/components/ui";
import { DynamicIcon } from "@/components/icons";
import { PageHeader } from "@/components/PageHeader";
import { QuizRunner, type RunnerQuestion } from "@/components/QuizRunner";
import { SignMedia } from "@/components/SignMedia";
import { CameraPractice } from "@/components/CameraPractice";
import { dictionary, entryById, lessonById } from "@/lib/data";
import { dueWordIds, nextDueDate } from "@/lib/srs";
import { pick, shuffle } from "@/lib/utils";

type ModeId = "choose-word" | "choose-meaning" | "recall" | "match" | "test" | "mistakes" | "smart";

const MODES: Array<{ id: ModeId; title: string; desc: string; icon: string; tone: string }> = [
  { id: "choose-word", title: "اختار الكلمة الصح", desc: "بنشوف معنى، وانت تختار الكلمة المناسبة.", icon: "target", tone: "bg-brand-50 text-brand-700" },
  { id: "choose-meaning", title: "إيه معنى الكلمة دي؟", desc: "بنعرض الكلمة، وانت تختار المعنى الصح.", icon: "book", tone: "bg-mint-50 text-mint-700" },
  { id: "recall", title: "افتكر الإشارة", desc: "كارت بكارت: شوف الكلمة، افتكر، وبعدين قيّم نفسك.", icon: "brain", tone: "bg-sun-100 text-ink" },
  { id: "match", title: "وصل الكلمة بالمعنى", desc: "٤ كلمات و٤ معاني، وصّلهم ببعض.", icon: "repeat", tone: "bg-rose-100 text-rose-600" },
  { id: "test", title: "اختبر نفسك", desc: "اختبار مختلط من الكلمات والدروس اللي خلصتها.", icon: "award", tone: "bg-leaf-100 text-leaf-600" },
  { id: "mistakes", title: "مراجعة الأخطاء", desc: "الكلمات اللي غلطت فيها بترجعلك تاني.", icon: "x-circle", tone: "bg-red-50 text-red-700" },
  { id: "smart", title: "المراجعة الذكية", desc: "مراجعة على حسب جدول التكرار المتباعد.", icon: "sparkles", tone: "bg-brand-100 text-brand-800" },
];

export default function PracticePage() {
  const { state, ready, actions } = useStore();
  const [mode, setMode] = useState<ModeId | null>(null);
  const [sessionKey, setSessionKey] = useState(0);
  const [camera, setCamera] = useState<{ word: string; wordId: string } | null>(null);
  const [initialized, setInitialized] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || initialized) return;
    const params = new URLSearchParams(window.location.search);
    const m = params.get("mode");
    const word = params.get("word");
    if (m && MODES.some((x) => x.id === m)) setMode(m as ModeId);
    else if (word) setMode("recall");
    setInitialized(true);
  }, [initialized]);

  const learnedIds = useMemo(() => Object.keys(state.words).filter((id) => entryById.has(id)), [state.words]);
  const dueIds = useMemo(() => dueWordIds(state).filter((id) => entryById.has(id)), [state]);
  const mistakeIds = useMemo(() => Object.keys(state.mistakes).filter((id) => entryById.has(id)), [state.mistakes]);

  const pool = useMemo(() => {
    if (mode === "smart") return dueIds;
    if (mode === "mistakes") return mistakeIds;
    if (learnedIds.length >= 4) return learnedIds;
    return dictionary.slice(0, 24).map((e) => e.id);
  }, [mode, dueIds, mistakeIds, learnedIds]);

  const entries = useMemo(() => pool.map((id) => entryById.get(id)!).filter(Boolean), [pool]);

  const questions = useMemo<RunnerQuestion[]>(() => {
    if (!mode) return [];
    const chosen = shuffle(entries).slice(0, mode === "test" ? 8 : 6);
    const build = (entry: (typeof dictionary)[number]): RunnerQuestion => {
      const others = pick(dictionary.filter((d) => d.id !== entry.id), 3);
      if (mode === "choose-meaning" || (mode === "test" && Math.random() > 0.5)) {
        const options = shuffle([entry.meaning, ...others.map((o) => o.meaning)]);
        return {
          id: `qm-${entry.id}-${sessionKey}`,
          context: "إيه معنى الكلمة دي؟",
          question: `إيه معنى «${entry.word}»؟`,
          options,
          answer: options.indexOf(entry.meaning),
          explanation: `«${entry.word}»: ${entry.meaning}`,
        };
      }
      const options = shuffle([entry.word, ...others.map((o) => o.word)]);
      return {
        id: `qw-${entry.id}-${sessionKey}`,
        context: "اختار الكلمة الصح",
        question: `إيه الكلمة اللي معناها: «${entry.meaning}»؟`,
        options,
        answer: options.indexOf(entry.word),
        explanation: `«${entry.word}»: ${entry.meaning}`,
      };
    };
    const base = chosen.map(build);
    if (mode === "test") {
      const completed = Object.keys(state.lessons).filter((id) => state.lessons[id].status === "completed");
      const lessonQuestions = completed.flatMap((id) => lessonById.get(id)?.quiz ?? []);
      const extra = shuffle(lessonQuestions).slice(0, 2).map((q) => ({
        id: q.id,
        context: "من دروسك",
        question: q.question,
        options: q.options,
        answer: q.answer,
        explanation: q.explanation,
      }));
      return shuffle([...base, ...extra]);
    }
    return base;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, entries, sessionKey]);

  if (!ready) return <SkeletonPage />;

  if (camera) {
    return (
      <CameraPractice
        word={entryById.get(camera.wordId)?.word ?? camera.word}
        wordId={camera.wordId}
        onClose={() => setCamera(null)}
      />
    );
  }

  if (!mode) {
    return (
      <div>
        <PageHeader
          eyebrow="مركز التدريب"
          title="اتدرب على اللي اتعلمته"
          description="٧ أوضاع تدريب مختلفة. كل إجابة بتتحفظ، والمراجعة الذكية بتحدد إمتى ترجع للكلمة تاني."
        />

        <div className="mb-4 grid gap-3 sm:grid-cols-3">
          <Card className="p-4">
            <p className="text-xs font-bold text-muted">كلمات متعلَّمة</p>
            <p className="tabular mt-1 text-lg font-extrabold">{learnedIds.length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-bold text-muted">محتاجة مراجعة</p>
            <p className="tabular mt-1 text-lg font-extrabold">{dueIds.length}</p>
          </Card>
          <Card className="p-4">
            <p className="text-xs font-bold text-muted">أخطاء مسجلة</p>
            <p className="tabular mt-1 text-lg font-extrabold">{mistakeIds.length}</p>
          </Card>
        </div>

        {learnedIds.length < 4 ? (
          <div className="mb-4 rounded-2xl border border-sun-300 bg-sun-100/60 p-4 text-xs leading-6 text-ink/80">
            <p className="font-extrabold">لسه ماخلصتش درس كامل</p>
            <p className="mt-1">
              التدريب بيبقى أقوى لما تكون اتعلمت كلمات من الدروس. لحد كده، التدريب شغال على مجموعة كلمات من القاموس عشان تجرب.
            </p>
            <LinkButton href="/learn/l1-1-1" className="mt-3" icon="arrow-left">
              ابدأ أول درس
            </LinkButton>
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setMode(m.id);
                setSessionKey((k) => k + 1);
              }}
              className="card flex items-start gap-3 p-4 text-right transition hover:-translate-y-0.5 hover:shadow-lift"
            >
              <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-2xl ${m.tone}`}>
                <DynamicIcon name={m.icon} className="h-5 w-5" />
              </span>
              <span>
                <span className="block text-sm font-extrabold">{m.title}</span>
                <span className="mt-1 block text-[11px] leading-6 text-muted">{m.desc}</span>
              </span>
            </button>
          ))}
          <button
            type="button"
            onClick={() => setCamera({ word: "تمرين حر", wordId: learnedIds[0] ?? "sign-hello" })}
            className="card flex items-start gap-3 p-4 text-right transition hover:-translate-y-0.5 hover:shadow-lift"
          >
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-100 text-brand-800">
              <DynamicIcon name="camera" className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-sm font-extrabold">تمرين قدام الكاميرا</span>
              <span className="mt-1 block text-[11px] leading-6 text-muted">
                مراية وعدّاد وكاميرا اختيارية. مش بيتعرف على الإشارة، انت اللي بتحكم.
              </span>
            </span>
          </button>
        </div>

        <div className="mt-6 rounded-3xl border border-dashed border-line p-4 text-xs leading-6 text-muted">
          <p className="font-bold text-ink">إزاي بنحسب المراجعة الذكية؟</p>
          <p className="mt-1">
            كل كلمة بتتعلمها بتدخل جدول تكرار: يوم، ٣ أيام، ٧ أيام، وبعدها فترات أطول. لو غلطت، بترجع لبكرة. الجدول بيتبني على إجاباتك انت،
            مش على تخمين.
          </p>
        </div>
      </div>
    );
  }

  const modeInfo = MODES.find((m) => m.id === mode)!;
  const noContent = entries.length === 0;

  return (
    <div>
      <button type="button" onClick={() => setMode(null)} className="mb-3 inline-flex items-center gap-1 text-xs font-bold text-muted hover:text-brand-700">
        <DynamicIcon name="chevron-right" className="h-4 w-4" /> كل أوضاع التدريب
      </button>
      <PageHeader
        eyebrow="مركز التدريب"
        title={modeInfo.title}
        description={modeInfo.desc}
        action={
          <div className="flex gap-2">
            <Button variant="ghost" icon="reset" onClick={() => setSessionKey((k) => k + 1)}>
              جلسة جديدة
            </Button>
          </div>
        }
      />

      {noContent ? (
        <EmptyState
          icon={mode === "smart" ? "sparkles" : "x-circle"}
          title={mode === "smart" ? "مفيش مراجعة مستحقة النهارده" : "مفيش كلمات في القائمة دي"}
          body={
            mode === "smart"
              ? `كل كلماتك متراجعة. أقرب مراجعة جاية ${nextDueDate(state) ? new Date(nextDueDate(state)!).toLocaleDateString("ar-EG", { day: "numeric", month: "long" }) : "قريب"}.`
              : "خلّص درس أو اتدرب على كلمات من القاموس الأول، وبعدها القائمة دي هتتملي لوحدها."
          }
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <LinkButton href="/learn" icon="book">
                روح للمنهج
              </LinkButton>
              <Button
                variant="ghost"
                onClick={() => {
                  setMode("choose-word");
                  setSessionKey((k) => k + 1);
                }}
              >
                تدرب على كلمات القاموس
              </Button>
            </div>
          }
        />
      ) : mode === "match" ? (
        <MatchGame
          key={sessionKey}
          entries={entries.slice(0, 4)}
          onResult={(wordId, correct) => actions.recordPractice(wordId, correct)}
          onFinish={(correct, total) => actions.recordQuiz(`practice-match-${Date.now()}`, correct, total, 2)}
        />
      ) : mode === "recall" ? (
        <RecallCards
          key={sessionKey}
          entries={entries.slice(0, 6)}
          onResult={(wordId, correct) => actions.recordPractice(wordId, correct)}
          onFinish={() => actions.recordReviewSession(entries.length)}
        />
      ) : (
        <QuizRunner
          key={sessionKey}
          questions={questions}
          onFinish={(correct, total) => {
            actions.recordQuiz(`practice-${mode}-${new Date().toISOString().slice(0, 10)}`, correct, total, 3);
            if (mode === "smart") actions.recordReviewSession(total);
          }}
          finishLabel="النتيجة اتحفظت في تقدمك"
        />
      )}
    </div>
  );
}

function MatchGame({
  entries,
  onResult,
  onFinish,
}: {
  entries: Array<(typeof dictionary)[number]>;
  onResult: (wordId: string, correct: boolean) => void;
  onFinish: (correct: number, total: number) => void;
}) {
  const meanings = useMemo(() => shuffle(entries.map((e) => ({ id: e.id, text: e.meaning }))), [entries]);
  const [pickedWord, setPickedWord] = useState<string | null>(null);
  const [matched, setMatched] = useState<string[]>([]);
  const [wrong, setWrong] = useState<string | null>(null);
  const [mistakes, setMistakes] = useState(0);

  useEffect(() => {
    if (matched.length === entries.length && entries.length > 0) {
      onFinish(entries.length - Math.min(mistakes, entries.length), entries.length);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matched.length]);

  function chooseMeaning(meaningId: string) {
    if (!pickedWord || matched.includes(meaningId)) return;
    if (pickedWord === meaningId) {
      setMatched((m) => [...m, meaningId]);
      onResult(pickedWord, true);
      setPickedWord(null);
      setWrong(null);
    } else {
      setWrong(meaningId);
      setMistakes((n) => n + 1);
      onResult(pickedWord, false);
      window.setTimeout(() => setWrong(null), 700);
      setPickedWord(null);
    }
  }

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-extrabold">وصّل الكلمة بمعناها</p>
        <Badge tone="brand">
          {matched.length}/{entries.length}
        </Badge>
      </div>
      <Progress value={(matched.length / entries.length) * 100} className="mb-4" />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          <p className="text-[11px] font-bold text-muted">الكلمات</p>
          {entries.map((e) => (
            <button
              key={e.id}
              type="button"
              disabled={matched.includes(e.id)}
              onClick={() => setPickedWord(e.id)}
              className={`w-full rounded-2xl border px-3 py-3 text-right text-sm font-bold transition ${
                matched.includes(e.id)
                  ? "border-leaf-400 bg-leaf-100 text-leaf-600"
                  : pickedWord === e.id
                    ? "border-brand-500 bg-brand-50"
                    : "border-line bg-white hover:border-brand-300"
              }`}
            >
              {e.word}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          <p className="text-[11px] font-bold text-muted">المعاني</p>
          {meanings.map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={matched.includes(m.id)}
              onClick={() => chooseMeaning(m.id)}
              className={`w-full rounded-2xl border px-3 py-3 text-right text-xs leading-6 transition ${
                matched.includes(m.id)
                  ? "border-leaf-400 bg-leaf-100 text-leaf-600"
                  : wrong === m.id
                    ? "border-rose-400 bg-rose-100"
                    : "border-line bg-white hover:border-brand-300"
              }`}
            >
              {m.text}
            </button>
          ))}
        </div>
      </div>
      {matched.length === entries.length ? (
        <div className="mt-4 rounded-2xl bg-leaf-100 p-3 text-center text-sm font-bold text-leaf-600">
          تمام! وصلت الكل. غلطاتك: {mistakes}
        </div>
      ) : null}
    </Card>
  );
}

function RecallCards({
  entries,
  onResult,
  onFinish,
}: {
  entries: Array<(typeof dictionary)[number]>;
  onResult: (wordId: string, correct: boolean) => void;
  onFinish: () => void;
}) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [done, setDone] = useState(0);
  const entry = entries[index];

  function rate(correct: boolean) {
    onResult(entry.id, correct);
    setRevealed(false);
    if (index + 1 >= entries.length) {
      setDone(done + 1);
      onFinish();
      return;
    }
    setIndex(index + 1);
  }

  if (index >= entries.length) {
    return (
      <Card className="text-center">
        <p className="text-lg font-extrabold">خلصت الجلسة 👏</p>
        <p className="mt-1 text-sm text-muted">قيّمت {entries.length} كلمة. الكلمات اللي مش متأكد منها رجعت لجدول المراجعة.</p>
      </Card>
    );
  }

  return (
    <Card>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm font-extrabold">افتكر الإشارة</p>
        <Badge tone="brand">
          {index + 1}/{entries.length}
        </Badge>
      </div>
      <Progress value={(index / entries.length) * 100} className="mb-4" />
      <div className="rounded-3xl border border-line bg-surface p-5 text-center">
        <p className="text-2xl font-extrabold">{entry.word}</p>
        <p className="mt-1 text-xs text-muted">افتكر الإشارة قبل ما تشوف المعنى</p>
        <div className="mt-4">
          {revealed ? (
            <div className="space-y-3">
              <SignMedia id={entry.id} word={entry.word} size="md" />
              <p className="text-sm leading-7 text-ink/90">{entry.meaning}</p>
            </div>
          ) : (
            <Button variant="ghost" onClick={() => setRevealed(true)} icon="eye">
              شوف الإشارة والمعنى
            </Button>
          )}
        </div>
      </div>
      {revealed ? (
        <div className="mt-4 flex flex-wrap justify-center gap-2">
          <Button icon="check" onClick={() => rate(true)}>
            افتكرتها
          </Button>
          <Button variant="ghost" icon="x-circle" onClick={() => rate(false)}>
            نسيتها
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
