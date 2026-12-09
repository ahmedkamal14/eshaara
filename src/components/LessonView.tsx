"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { Badge, Button, Card, LinkButton, Progress, SkeletonPage } from "@/components/ui";
import { DynamicIcon } from "@/components/icons";
import { SignMedia } from "@/components/SignMedia";
import { QuizRunner } from "@/components/QuizRunner";
import { findEntryByWord, lessonById, lessonIndexLabel, levelById, nextLessonAfter, prevLessonBefore } from "@/lib/data";
import { resolveMedia } from "@/lib/media";
import { cn } from "@/lib/utils";

export function LessonView({ lessonId }: { lessonId: string }) {
  const { state, ready, actions } = useStore();
  const lesson = lessonById.get(lessonId);
  const [seconds, setSeconds] = useState(0);
  const [noteDraft, setNoteDraft] = useState("");
  const [noteSaved, setNoteSaved] = useState(false);
  const [openRevision, setOpenRevision] = useState<number | null>(null);
  const noteInit = useRef(false);

  useEffect(() => {
    if (!ready) return;
    actions.openLesson(lessonId);
    setSeconds(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lessonId, ready]);

  useEffect(() => {
    const t = window.setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => window.clearInterval(t);
  }, [lessonId]);

  useEffect(() => {
    if (!ready || noteInit.current) return;
    setNoteDraft(state.notes[lessonId] ?? "");
    noteInit.current = true;
  }, [ready, state.notes, lessonId]);

  useEffect(() => {
    if (!ready || !noteInit.current) return;
    const t = window.setTimeout(() => {
      if ((state.notes[lessonId] ?? "") !== noteDraft) {
        actions.saveNote(lessonId, noteDraft);
        setNoteSaved(true);
        window.setTimeout(() => setNoteSaved(false), 1600);
      }
    }, 700);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [noteDraft, ready]);

  // لو المتعلم كتب ملاحظة ومشي بسرعة قبل الـ debounce، بنحفظها عند الخروج.
  const draftRef = useRef({ lessonId, noteDraft, saved: state.notes[lessonId] ?? "" });
  draftRef.current = { lessonId, noteDraft, saved: state.notes[lessonId] ?? "" };
  useEffect(() => {
    return () => {
      const { lessonId: id, noteDraft: draft, saved } = draftRef.current;
      if (noteInit.current && draft !== saved) actions.saveNote(id, draft);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const progress = state.lessons[lessonId];
  const completed = progress?.status === "completed";
  const quiz = state.quizzes[lessonId];
  const next = useMemo(() => (lesson ? nextLessonAfter(lesson.id) : undefined), [lesson]);
  const prev = useMemo(() => (lesson ? prevLessonBefore(lesson.id) : undefined), [lesson]);

  if (!ready) return <SkeletonPage />;
  if (!lesson) {
    return (
      <Card className="text-center">
        <p className="text-lg font-extrabold">الدرس ده مش موجود</p>
        <p className="mt-2 text-sm text-muted">ممكن الرابط قديم أو فيه غلطة.</p>
        <div className="mt-4 flex justify-center">
          <LinkButton href="/learn" icon="book">
            ارجع للمنهج
          </LinkButton>
        </div>
      </Card>
    );
  }

  const level = levelById.get(lesson.levelId);
  const anyVerified = lesson.vocab.some((v) => {
    const entry = findEntryByWord(v.word);
    return entry ? resolveMedia(entry.id).verified : false;
  });
  const practiceDone = progress?.practiceDone ?? [];

  return (
    <div className="space-y-5">
      <Link href="/learn" className="inline-flex items-center gap-1 text-xs font-bold text-muted hover:text-brand-700">
        <DynamicIcon name="chevron-right" className="h-4 w-4" />
        المنهج
      </Link>

      <Card className="relative overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">{level?.title}</Badge>
              <span className="text-xs text-muted">{lessonIndexLabel(lesson)}</span>
            </div>
            <h1 className="mt-2 text-2xl font-extrabold leading-9">{lesson.title}</h1>
            <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">{lesson.intro}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px] text-muted">
              <span className="chip">
                <DynamicIcon name="clock" className="h-3.5 w-3.5" /> {lesson.minutes} دقيقة
              </span>
              <span className="chip">
                <DynamicIcon name="book" className="h-3.5 w-3.5" /> {lesson.objectives.length} أهداف
              </span>
              <span className="chip">
                <DynamicIcon name="target" className="h-3.5 w-3.5" /> {lesson.quiz.length} أسئلة
              </span>
              {completed ? <Badge tone="leaf">خلصته</Badge> : null}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <LinkButton href={`/practice?word=${lesson.vocab[0] ? findEntryByWord(lesson.vocab[0].word)?.id ?? "" : ""}`} variant="ghost" icon="dumbbell">
              اتدرب
            </LinkButton>
            <Button
              variant="ghost"
              onClick={() => actions.toggleFavorite(`lesson:${lesson.id}`)}
              aria-pressed={state.favorites.includes(`lesson:${lesson.id}`)}
              icon="bookmark"
            >
              {state.favorites.includes(`lesson:${lesson.id}`) ? "في المفضلة" : "حفظ"}
            </Button>
          </div>
        </div>
      </Card>

      {!anyVerified ? (
        <div className="flex items-start gap-3 rounded-2xl border border-sun-300 bg-sun-100/60 p-4">
          <DynamicIcon name="info" className="mt-0.5 h-5 w-5 shrink-0 text-ink/70" />
          <div className="text-xs leading-6 text-ink/80">
            <p className="font-extrabold">الصور الموثّقة للإشارات لسه مش متاحة</p>
            <p className="mt-0.5">
              الدرس ده بيعلمك الكلمة ومعناها واستخدامها والأخطاء الشائعة. الصورة أو الفيديو الموثّق لكل إشارة بيتضاف من ملف إعدادات واحد
              لما يتصوّر ويتأكد منه مختص، والتطبيق مش بيخترع حركة ولا بيستخدم إشارة من لغة تانية.
            </p>
          </div>
        </div>
      ) : null}

      <Card>
        <h2 className="text-lg font-extrabold">أهداف الدرس</h2>
        <ul className="mt-3 space-y-2">
          {lesson.objectives.map((o) => (
            <li key={o} className="flex gap-2 text-sm leading-7">
              <DynamicIcon name="check-circle" className="mt-1 h-4 w-4 shrink-0 text-mint-500" />
              <span>{o}</span>
            </li>
          ))}
        </ul>
      </Card>

      <section>
        <div className="mb-3 flex items-end justify-between gap-2">
          <h2 className="text-lg font-extrabold">كلمات الدرس</h2>
          <span className="text-[11px] text-muted">{lesson.vocab.length} كلمات</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lesson.vocab.map((v) => {
            const entry = findEntryByWord(v.word);
            const wordId = entry?.id ?? `word:${v.word}`;
            const learned = Boolean(state.words[wordId]);
            return (
              <div key={v.word} className="card p-3">
                {entry ? <SignMedia id={entry.id} word={v.word} size="sm" /> : (
                  <div className="flex h-28 flex-col items-center justify-center rounded-2xl border-2 border-dashed border-brand-200 bg-brand-50/60 p-2 text-center">
                    <p className="text-sm font-extrabold">{v.word}</p>
                    <p className="mt-1 text-[10px] text-muted">مش في القاموس لسه، بس معناها هنا</p>
                  </div>
                )}
                <p className="mt-2 text-sm font-extrabold">{v.word}</p>
                <p className="mt-1 text-[11px] leading-6 text-muted">{v.note}</p>
                <div className="mt-2 flex items-center justify-between gap-2">
                  <Badge tone={learned ? "leaf" : "neutral"}>{learned ? "اتعلمتها" : "لسه"}</Badge>
                  {entry ? (
                    <button
                      type="button"
                      onClick={() => actions.learnWord(entry.id, `lesson:${lesson.id}`)}
                      className={cn("text-[11px] font-bold", learned ? "text-muted" : "text-brand-700 underline")}
                    >
                      {learned ? "مراجعة" : "علّمها كمتعلَّمة"}
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <Card>
        <h2 className="text-lg font-extrabold">خطوات الدرس</h2>
        <div className="mt-4 space-y-4">
          {lesson.steps.map((s, i) => (
            <div key={s.title} className="flex gap-3">
              <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-brand-600 text-xs font-extrabold text-white">
                {i + 1}
              </span>
              <div>
                <p className="text-sm font-extrabold">{s.title}</p>
                <p className="mt-1 text-sm leading-7 text-ink/80">{s.body}</p>
              </div>
            </div>
          ))}
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <h3 className="flex items-center gap-2 text-base font-extrabold">
            <DynamicIcon name="eye" className="h-4 w-4 text-mint-600" /> تعبيرات الوجه ولغة الجسم
          </h3>
          <ul className="mt-3 space-y-2">
            {lesson.faceNotes.map((n) => (
              <li key={n} className="text-sm leading-7 text-ink/80">• {n}</li>
            ))}
          </ul>
        </Card>
        <Card>
          <h3 className="flex items-center gap-2 text-base font-extrabold">
            <DynamicIcon name="x-circle" className="h-4 w-4 text-rose-500" /> أخطاء شائعة
          </h3>
          <ul className="mt-3 space-y-2">
            {lesson.mistakes.map((n) => (
              <li key={n} className="text-sm leading-7 text-ink/80">• {n}</li>
            ))}
          </ul>
        </Card>
      </div>

      <Card>
        <h3 className="text-base font-extrabold">أمثلة عملية</h3>
        <div className="mt-3 space-y-2">
          {lesson.examples.map((e) => (
            <p key={e} className="rounded-2xl bg-surface p-3 text-sm leading-7 text-ink/90">
              {e}
            </p>
          ))}
        </div>
        <div className="mt-4">
          <p className="text-xs font-bold text-muted">كلمات مرتبطة</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {lesson.related.map((r) => (
              <Link key={r} href={`/dictionary?q=${encodeURIComponent(r)}`} className="chip hover:border-brand-300 hover:text-brand-700">
                {r}
              </Link>
            ))}
          </div>
        </div>
      </Card>

      <Card>
        <h3 className="text-base font-extrabold">تدريب سريع</h3>
        <p className="mt-1 text-xs text-muted">علّم على اللي خلصته. بيتحفظ معاك.</p>
        <ul className="mt-3 space-y-2">
          {lesson.practice.map((p, i) => {
            const done = practiceDone.includes(i);
            return (
              <li key={p.task}>
                <label className={cn("flex cursor-pointer items-start gap-3 rounded-2xl border p-3", done ? "border-leaf-400 bg-leaf-100/40" : "border-line bg-white")}>
                  <input
                    type="checkbox"
                    className="mt-1 h-4 w-4 accent-brand-600"
                    checked={done}
                    onChange={(e) => actions.setPracticeDone(lesson.id, i, e.target.checked)}
                  />
                  <span>
                    <span className="block text-sm font-semibold">{p.task}</span>
                    <span className="mt-0.5 block text-[11px] text-muted">{p.hint}</span>
                  </span>
                </label>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card>
        <h3 className="text-base font-extrabold">أسئلة مراجعة</h3>
        <div className="mt-3 space-y-2">
          {lesson.revision.map((r, i) => (
            <div key={r.q} className="rounded-2xl border border-line p-3">
              <button
                type="button"
                className="flex w-full items-center justify-between gap-2 text-right text-sm font-bold"
                onClick={() => setOpenRevision(openRevision === i ? null : i)}
                aria-expanded={openRevision === i}
              >
                {r.q}
                <DynamicIcon name={openRevision === i ? "chevron-left" : "chevron-right"} className="h-4 w-4 shrink-0 text-muted" />
              </button>
              {openRevision === i ? <p className="mt-2 text-sm leading-7 text-muted">{r.a}</p> : null}
            </div>
          ))}
        </div>
      </Card>

      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-extrabold">اختبار الدرس</h3>
          {quiz ? <Badge tone="brand">أحسن نتيجة {quiz.bestScore}%</Badge> : <Badge>لسه مامتحنتش</Badge>}
        </div>
        <QuizRunner
          questions={lesson.quiz}
          onFinish={(correct, total) => actions.recordQuiz(lesson.id, correct, total, 2)}
          finishLabel="النتيجة اتحفظت"
        />
      </Card>

      <Card>
        <h3 className="text-base font-extrabold">ملاحظاتك على الدرس</h3>
        <p className="mt-1 text-xs text-muted">أي حاجة مش فاهمها أو عايز تسأل عنها بعدين.</p>
        <textarea
          className="input mt-3 min-h-[110px] resize-y"
          placeholder="اكتب ملاحظاتك هنا…"
          value={noteDraft}
          onChange={(e) => setNoteDraft(e.target.value)}
          onBlur={() => {
            actions.saveNote(lesson.id, noteDraft);
            setNoteSaved(true);
            window.setTimeout(() => setNoteSaved(false), 1600);
          }}
        />
        <div className="mt-2 flex items-center justify-between">
          <span className="text-[11px] text-muted">{noteSaved ? "اتحفظت ✓" : "بيتحفظ تلقائي"}</span>
          <button type="button" className="text-[11px] font-bold text-brand-700" onClick={() => setNoteDraft("")}>
            امسح
          </button>
        </div>
      </Card>

      <div className="sticky bottom-20 z-20 lg:bottom-4">
        <div className="card flex flex-wrap items-center justify-between gap-3 p-3">
          <div className="flex items-center gap-2 text-[11px] text-muted">
            <DynamicIcon name="clock" className="h-4 w-4" />
            الوقت في الدرس: {Math.floor(seconds / 60)}:{(seconds % 60).toString().padStart(2, "0")}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {prev ? (
              <LinkButton href={`/learn/${prev.id}`} variant="ghost" icon="chevron-right">
                السابق
              </LinkButton>
            ) : null}
            {completed ? (
              <Badge tone="leaf">
                <DynamicIcon name="check" className="h-3.5 w-3.5" /> الدرس مكتمل
              </Badge>
            ) : (
              <Button
                icon="check"
                onClick={() => {
                  actions.completeLesson(lesson.id, Math.max(1, seconds / 60));
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                علّم الدرس كمكتمل
              </Button>
            )}
            {next ? (
              <LinkButton href={`/learn/${next.id}`} variant={completed ? "primary" : "ghost"} icon="arrow-left">
                الدرس اللي بعده
              </LinkButton>
            ) : null}
          </div>
        </div>
      </div>

      {completed ? (
        <Card className="border-leaf-400/40 bg-leaf-100/40 text-center">
          <p className="text-base font-extrabold">تمام! خلصت «{lesson.title}» 🎉</p>
          <p className="mt-1 text-sm text-muted">الدرس ده محفوظ في تقدمك. لو رجعت بعدين هتلاقيه مكتمل زي ما هو.</p>
        </Card>
      ) : null}
    </div>
  );
}
