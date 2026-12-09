"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { Badge, Card, LinkButton, Progress, SkeletonPage } from "@/components/ui";
import { DynamicIcon } from "@/components/icons";
import { PageHeader } from "@/components/PageHeader";
import { lessons, lessonsOfModule, modulesOfLevel, levels } from "@/lib/data";
import { levelStats, nextIncompleteLesson, overallProgress, totals } from "@/lib/selectors";
import { cn } from "@/lib/utils";

export default function LearnPage() {
  const { state, ready } = useStore();
  const [openLevel, setOpenLevel] = useState<string | null>(null);
  const [openModule, setOpenModule] = useState<string | null>(null);

  const next = nextIncompleteLesson(state);
  const currentLevelId = next?.levelId ?? levels[0].id;
  const activeLevel = openLevel ?? currentLevelId;
  const totalsData = useMemo(() => totals(state), [state]);
  const activeModule = openModule ?? next?.moduleId ?? null;

  if (!ready) return <SkeletonPage />;

  return (
    <div>
      <PageHeader
        eyebrow="المنهج الكامل"
        title="اتعلم لغة الإشارة خطوة بخطوة"
        description="٦ مستويات و٥٧ درس جاهزين. كل درس فيه أهداف، كلمات، خطوات، أخطاء شائعة، تدريب واختبار. مش محتاج تحمل ولا تسجل."
        action={next ? <LinkButton href={`/learn/${next.id}`} icon="play">كمّل من {next.title}</LinkButton> : null}
      />

      <Card className="mb-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-muted">تقدمك في المنهج</p>
            <p className="tabular text-lg font-extrabold">
              {totalsData.lessonsDone} من {lessons.length} درس
            </p>
          </div>
          <Badge tone="brand">{overallProgress(state)}%</Badge>
        </div>
        <Progress className="mt-3" value={overallProgress(state)} />
      </Card>

      <div className="space-y-4">
        {levels.map((level) => {
          const stats = levelStats(state, level.id);
          const mods = modulesOfLevel(level.id);
          const isOpen = activeLevel === level.id;
          return (
            <section key={level.id} className={cn("card overflow-hidden p-0", isOpen && "ring-1 ring-brand-200")}>
              <button
                type="button"
                onClick={() => setOpenLevel(isOpen ? "" : level.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center gap-4 p-5 text-right"
              >
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                  <DynamicIcon name={level.icon} className="h-6 w-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-bold text-muted">المستوى {level.order}</span>
                    {stats.percent === 100 ? <Badge tone="leaf">خلصته</Badge> : null}
                  </span>
                  <span className="mt-0.5 block text-base font-extrabold">{level.title}</span>
                  <span className="mt-1 block text-xs leading-6 text-muted">{level.description}</span>
                  <span className="mt-2 flex items-center gap-2">
                    <Progress value={stats.percent} className="max-w-[220px]" tone={stats.percent === 100 ? "leaf" : "brand"} />
                    <span className="tabular text-[11px] font-bold text-muted">
                      {stats.done}/{stats.total}
                    </span>
                  </span>
                </span>
                <DynamicIcon name={isOpen ? "chevron-left" : "chevron-right"} className="h-5 w-5 shrink-0 text-muted" />
              </button>

              {isOpen ? (
                <div className="border-t border-line bg-surface/60 p-4">
                  <div className="space-y-3">
                    {mods.map((mod) => {
                      const modLessons = lessonsOfModule(mod.id);
                      const modDone = modLessons.filter((l) => state.lessons[l.id]?.status === "completed").length;
                      const modOpen = activeModule === mod.id || mods.length <= 3;
                      return (
                        <div key={mod.id} className="rounded-2xl border border-line bg-white">
                          <button
                            type="button"
                            onClick={() => setOpenModule(activeModule === mod.id ? "" : mod.id)}
                            aria-expanded={modOpen}
                            className="flex w-full items-center justify-between gap-3 p-4 text-right"
                          >
                            <div>
                              <p className="text-sm font-extrabold">{mod.title}</p>
                              <p className="mt-0.5 text-[11px] text-muted">{mod.description}</p>
                            </div>
                            <span className="chip shrink-0">
                              {modDone}/{modLessons.length}
                            </span>
                          </button>
                          {modOpen ? (
                            <ul className="space-y-1 px-2 pb-2">
                              {modLessons.map((lesson) => {
                                const progress = state.lessons[lesson.id];
                                const quiz = state.quizzes[lesson.id];
                                const done = progress?.status === "completed";
                                return (
                                  <li key={lesson.id}>
                                    <Link href={`/learn/${lesson.id}`} className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-brand-50">
                                      <span
                                        className={cn(
                                          "grid h-8 w-8 shrink-0 place-items-center rounded-full border text-[11px] font-extrabold",
                                          done
                                            ? "border-leaf-400 bg-leaf-100 text-leaf-600"
                                            : progress
                                              ? "border-sun-300 bg-sun-100 text-ink"
                                              : "border-line bg-white text-muted",
                                        )}
                                      >
                                        {done ? <DynamicIcon name="check" className="h-4 w-4" /> : lesson.order}
                                      </span>
                                      <span className="min-w-0 flex-1">
                                        <span className="block truncate text-sm font-bold">{lesson.title}</span>
                                        <span className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-muted">
                                          <span>{lesson.minutes} دقيقة</span>
                                          <span>·</span>
                                          <span>{lesson.vocab.length} كلمات</span>
                                          {quiz ? (
                                            <>
                                              <span>·</span>
                                              <span>أحسن نتيجة {quiz.bestScore}%</span>
                                            </>
                                          ) : null}
                                        </span>
                                      </span>
                                      <DynamicIcon name="chevron-left" className="h-4 w-4 shrink-0 text-muted" />
                                    </Link>
                                  </li>
                                );
                              })}
                            </ul>
                          ) : null}
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : null}
            </section>
          );
        })}
      </div>

      <div className="mt-6 rounded-3xl border border-dashed border-brand-200 bg-brand-50/50 p-5 text-sm leading-7 text-ink/80">
        <p className="font-extrabold">ملاحظة عن المحتوى المرئي</p>
        <p className="mt-1 text-muted">
          الدروس مبنية على الكلمات والمعاني والاستخدام والأخطاء الشائعة. صور الإشارات نفسها لسه محتاجة توثيق من مختص لغة إشارة مصرية،
          والتطبيق بيقولك ده بصراحة في كل مكان بدل ما يخترع حركة. تفاصيل خطة التوثيق موجودة في صفحة{" "}
          <Link href="/settings" className="font-bold text-brand-700 underline">
            الإعدادات
          </Link>
          .
        </p>
      </div>
    </div>
  );
}
