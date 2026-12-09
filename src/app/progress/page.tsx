"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useStore } from "@/lib/store";
import { Badge, Card, LinkButton, Progress, SectionTitle, SkeletonPage, Stat } from "@/components/ui";
import { AccuracyLine, Heatmap, WeeklyBars } from "@/components/charts";
import { PageHeader } from "@/components/PageHeader";
import { DynamicIcon } from "@/components/icons";
import { achievements, levels } from "@/lib/data";
import {
  accuracy,
  accuracySeries,
  categoryStrength,
  heatmap,
  levelStats,
  monthly,
  overallProgress,
  strongestCategory,
  totals,
  weakestCategory,
  weekly,
  xpLevel,
} from "@/lib/selectors";
import { formatMinutes, pct } from "@/lib/utils";

export default function ProgressPage() {
  const { state, ready } = useStore();
  const t = totals(state);
  const level = xpLevel(state.xp);
  const week = useMemo(() => weekly(state), [state]);
  const month = useMemo(() => monthly(state), [state]);
  const acc = useMemo(() => accuracySeries(state), [state]);
  const heat = useMemo(() => heatmap(state, 17), [state]);
  const cats = useMemo(() => categoryStrength(state), [state]);
  const strong = strongestCategory(state);
  const weak = weakestCategory(state);
  const unlocked = achievements.filter((a) => state.achievements[a.id]);

  if (!ready) return <SkeletonPage />;

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="تقدمي"
        title="إنت ماشي إزاي؟"
        description="كل رقم هنا محسوب من نشاطك الحقيقي المحفوظ على الجهاز، مش تقديرات."
        action={<LinkButton href="/practice?mode=smart" variant="secondary" icon="repeat">مراجعة سريعة</LinkButton>}
      />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="دروس خلصتها" value={`${t.lessonsDone} / ${t.lessonsTotal}`} icon="book" />
        <Stat label="كلمات اتعلمتها" value={`${t.words} / ${t.wordsTotal}`} icon="library" />
        <Stat label="وقت التعلم" value={formatMinutes(t.minutes)} icon="clock" />
        <Stat label="أطول سلسلة" value={`${t.longest} يوم`} icon="flame" hint={`الحالية ${t.streak} يوم`} />
      </div>

      <Card>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-muted">التقدم الكلي في المنهج</p>
            <p className="text-2xl font-extrabold">{overallProgress(state)}%</p>
          </div>
          <div className="text-left">
            <p className="text-xs font-bold text-muted">المستوى {level.level}</p>
            <p className="tabular text-sm font-extrabold">{state.xp} XP</p>
          </div>
        </div>
        <Progress className="mt-3" value={overallProgress(state)} />
        <div className="mt-4 space-y-3">
          {levels.map((lv) => {
            const s = levelStats(state, lv.id);
            return (
              <div key={lv.id}>
                <div className="mb-1 flex items-center justify-between text-xs">
                  <span className="font-bold">{lv.title}</span>
                  <span className="tabular text-muted">
                    {s.done}/{s.total} · {s.percent}%
                  </span>
                </div>
                <Progress value={s.percent} tone={s.percent === 100 ? "leaf" : "brand"} />
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <SectionTitle title="الأسبوع ده" subtitle="دقايق التعلم اليومية" />
          <WeeklyBars data={week} />
        </Card>
        <Card>
          <SectionTitle title="دقة الإجابات" subtitle="آخر ١٤ يوم فيه إجابات" />
          <AccuracyLine data={acc} />
        </Card>
      </div>

      <Card>
        <SectionTitle title="تقويم التعلم" subtitle="كل مربع يوم. الأغمق معناه وقت أطول." />
        <Heatmap data={heat} />
      </Card>

      <Card>
        <SectionTitle title="آخر ٣٠ يوم" subtitle="إجمالي الدقايق" />
        <div className="flex h-32 items-end gap-1">
          {month.map((d) => {
            const max = Math.max(...month.map((x) => x.minutes), 1);
            return (
              <div key={d.key} className="flex-1" title={`${d.key}: ${d.minutes} دقيقة`}>
                <div
                  className="w-full rounded-t-md bg-brand-300"
                  style={{ height: `${Math.max(3, (d.minutes / max) * 100)}%` }}
                />
              </div>
            );
          })}
        </div>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionTitle title="أقوى وأضعف الأقسام" subtitle="على حسب إجاباتك في التدريب" />
          <div className="space-y-2">
            {cats.map((c) => (
              <div key={c.id} className="flex items-center gap-3">
                <span className="w-28 shrink-0 text-xs font-bold">{c.title}</span>
                <Progress value={c.attempts ? c.accuracy : 0} className="flex-1" tone={c.accuracy >= 70 ? "leaf" : "sun"} />
                <span className="tabular w-16 text-left text-[11px] text-muted">
                  {c.attempts ? `${c.accuracy}%` : "—"}
                </span>
              </div>
            ))}
          </div>
        </Card>
        <div className="space-y-4">
          <Card>
            <p className="text-xs font-bold text-muted">أقوى قسم</p>
            <p className="mt-1 text-lg font-extrabold">{strong ? `${strong.title} · ${strong.accuracy}%` : "لسه محتاج بيانات"}</p>
          </Card>
          <Card>
            <p className="text-xs font-bold text-muted">محتاج شغل أكتر</p>
            <p className="mt-1 text-lg font-extrabold">{weak ? `${weak.title} · ${weak.accuracy}%` : "لسه محتاج بيانات"}</p>
            {weak ? (
              <LinkButton href={`/dictionary?cat=${weak.id}`} variant="ghost" icon="search" className="mt-3">
                راجع كلمات القسم
              </LinkButton>
            ) : null}
          </Card>
          <Card>
            <p className="text-xs font-bold text-muted">إنجازات مفتوحة</p>
            <p className="mt-1 text-lg font-extrabold">
              {unlocked.length} من {achievements.length}
            </p>
            <Progress className="mt-2" value={pct(unlocked.length, achievements.length)} tone="sun" />
            <Link href="/achievements" className="mt-3 inline-block text-xs font-bold text-brand-700">
              شوف الكل
            </Link>
          </Card>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-white p-4">
        <div className="flex items-center gap-2 text-xs text-muted">
          <DynamicIcon name="shield" className="h-4 w-4 text-mint-600" />
          كل الأرقام دي محفوظة على المتصفح ده. مسح بيانات الموقع بيمسحها.
        </div>
        <Badge tone="brand">الدقة العامة {accuracy(state)}%</Badge>
      </div>
    </div>
  );
}
