"use client";

import { useRouter } from "next/navigation";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { Badge, Button, Card, EmptyState, LinkButton, Progress, SectionTitle, Segmented, SkeletonPage, Stat } from "@/components/ui";
import { DynamicIcon } from "@/components/icons";
import { SignMedia } from "@/components/SignMedia";
import { WeeklyBars } from "@/components/charts";
import { challenges, dictionary, entryById, lessonIndexLabel, lessons, levelById } from "@/lib/data";
import { continueLesson, nextIncompleteLesson, overallProgress, reviewDue, todayStats, totals, weekly, xpLevel } from "@/lib/selectors";
import { dateKey, formatMinutes, pct } from "@/lib/utils";
import type { LearnerLevel } from "@/types";

const LEVEL_OPTIONS: Array<{ value: LearnerLevel; label: string }> = [
  { value: "beginner", label: "مبتدئ تمامًا" },
  { value: "some", label: "عندي فكرة بسيطة" },
  { value: "experienced", label: "عندي خبرة سابقة" },
];

export default function DashboardPage() {
  const router = useRouter();
  const { state, ready, actions } = useStore();
  const [nameDraft, setNameDraft] = useState("");

  const today = todayStats(state);
  const totalsData = totals(state);
  const level = xpLevel(state.xp);
  const next = nextIncompleteLesson(state);
  const current = continueLesson(state);
  const due = reviewDue(state);
  const week = useMemo(() => weekly(state), [state]);

  const todayChallenge = useMemo(() => {
    const start = new Date(new Date().getFullYear(), 0, 0);
    const dayOfYear = Math.floor((Date.now() - start.getTime()) / 86400000);
    return challenges[dayOfYear % challenges.length];
  }, []);

  const wordOfDay = useMemo(() => {
    const start = new Date(new Date().getFullYear(), 0, 0);
    const dayOfYear = Math.floor((Date.now() - start.getTime()) / 86400000);
    return dictionary[dayOfYear % dictionary.length];
  }, []);

  const todayKey = dateKey();
  const dayActivity = state.activity[todayKey] ?? { minutes: 0, lessons: 0, words: 0, quizCorrect: 0, quizTotal: 0, practice: 0 };
  const challengeAutoDone = useMemo(() => {
    switch (todayChallenge.type) {
      case "lesson":
        return dayActivity.lessons >= 1;
      case "learn_word":
        return dayActivity.words >= 1;
      case "learn_words":
        return dayActivity.words >= Number(todayChallenge.target);
      case "quiz":
        return dayActivity.quizTotal > 0 && pct(dayActivity.quizCorrect, dayActivity.quizTotal) >= Number(todayChallenge.target);
      case "review":
        return state.counters.reviews > 0;
      case "favorites":
        return state.favorites.length >= Number(todayChallenge.target);
      case "practice":
        return dayActivity.practice >= Number(todayChallenge.target);
      case "mistakes":
        return dayActivity.practice >= Number(todayChallenge.target);
      default:
        return false;
    }
  }, [todayChallenge, dayActivity, state.counters.reviews, state.favorites.length]);

  const challengeDone = state.challenge.date === todayKey && state.challenge.done.includes(todayChallenge.id);

  useEffect(() => {
    if (ready && challengeAutoDone && !challengeDone) actions.completeChallenge(todayChallenge.id);
  }, [ready, challengeAutoDone, challengeDone, actions, todayChallenge.id]);

  if (!ready) return <SkeletonPage />;

  const displayName = state.profile.name?.trim();

  return (
    <div className="space-y-6">
      {!state.profile.onboarded ? (
        <Card className="animate-fade-up border-brand-200 bg-gradient-to-br from-brand-50 via-white to-mint-50">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <Badge tone="brand">أول خطوة</Badge>
              <h2 className="mt-2 text-xl font-extrabold">أهلاً بيك في إشارة 👋</h2>
              <p className="mt-1 max-w-xl text-sm leading-7 text-muted">
                قولّنا اسمك وإيه مستواك، وإحنا نجهزلك خطة مناسبة. كل حاجة بتتحفظ على جهازك، ومن غير حساب ولا إيميل.
              </p>
            </div>
            <Button
              variant="ghost"
              onClick={() => actions.updateProfile({ onboarded: true })}
            >
              بعدين
            </Button>
          </div>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-bold text-muted">اسمك</span>
              <input
                className="input"
                placeholder="مثال: أحمد"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                maxLength={30}
              />
            </label>
            <div>
              <span className="mb-1 block text-xs font-bold text-muted">هدفك اليومي</span>
              <Segmented
                label="الهدف اليومي"
                value={state.profile.dailyGoalMinutes}
                onChange={(v) => actions.updateProfile({ dailyGoalMinutes: v })}
                options={[5, 10, 15, 20].map((m) => ({ value: m, label: `${m} دقيقة` }))}
              />
            </div>
            <div className="md:col-span-2">
              <span className="mb-1 block text-xs font-bold text-muted">مستواك</span>
              <Segmented
                label="المستوى"
                value={state.profile.level}
                onChange={(v) => actions.updateProfile({ level: v })}
                options={LEVEL_OPTIONS}
              />
            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button
              icon="arrow-left"
              onClick={() => {
                actions.updateProfile({ name: nameDraft.trim(), onboarded: true });
                // client-side: عشان الكتابة في التخزين تخلص قبل الانتقال
                router.push("/learn/l1-1-1");
              }}
            >
              يلا نبدأ أول درس
            </Button>
            <LinkButton href="/learn" variant="ghost" icon="book">
              شوف المنهج كله
            </LinkButton>
          </div>
        </Card>
      ) : null}

      <section className="card relative overflow-hidden p-6">
        <div className="absolute -left-10 -top-10 h-40 w-40 rounded-full bg-brand-100/70 blur-2xl" />
        <div className="relative flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-sm font-bold text-brand-600">{new Date().toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long" })}</p>
            <h1 className="mt-1 text-2xl font-extrabold leading-9 sm:text-3xl">
              أهلاً بيك يا {displayName || "صديقنا"} 👋
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-7 text-muted">
              {totalsData.lessonsDone === 0
                ? "جاهز تتعلم أول إشارة النهارده؟ ١٠ دقايق كفاية تبدأ بيها."
                : today.minutes >= today.goal
                  ? "خلصت هدفك النهارده. عاش! لو لسه عندك طاقة، المراجعة الذكية مستنياك."
                  : `فاضلك ${Math.max(0, today.goal - today.minutes)} دقيقة عشان تخلص هدف النهارده.`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Badge tone="brand">
              <DynamicIcon name="flame" className="h-3.5 w-3.5" /> {state.streak.current} يوم متواصل
            </Badge>
            <Badge tone="mint">
              <DynamicIcon name="zap" className="h-3.5 w-3.5" /> {state.xp} XP
            </Badge>
            <Badge tone="sun">المستوى {level.level}</Badge>
          </div>
        </div>

        <div className="relative mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-line bg-white/80 p-4">
            <p className="text-xs font-semibold text-muted">هدف النهارده</p>
            <p className="tabular mt-1 text-lg font-extrabold">
              {today.minutes} / {today.goal} دقيقة
            </p>
            <Progress className="mt-2" value={today.percent} tone={today.percent >= 100 ? "leaf" : "brand"} />
          </div>
          <div className="rounded-2xl border border-line bg-white/80 p-4">
            <p className="text-xs font-semibold text-muted">دروس خلصتها</p>
            <p className="tabular mt-1 text-lg font-extrabold">
              {totalsData.lessonsDone} من {totalsData.lessonsTotal}
            </p>
            <Progress className="mt-2" value={overallProgress(state)} tone="mint" />
          </div>
          <div className="rounded-2xl border border-line bg-white/80 p-4">
            <p className="text-xs font-semibold text-muted">كلمات اتعلمتها</p>
            <p className="tabular mt-1 text-lg font-extrabold">
              {totalsData.words} من {totalsData.wordsTotal}
            </p>
            <Progress className="mt-2" value={pct(totalsData.words, totalsData.wordsTotal)} tone="sun" />
          </div>
          <div className="rounded-2xl border border-line bg-white/80 p-4">
            <p className="text-xs font-semibold text-muted">وقت التعلم</p>
            <p className="tabular mt-1 text-lg font-extrabold">{formatMinutes(totalsData.minutes)}</p>
            <p className="mt-1 text-[11px] text-muted">متوسط الدقة {totalsData.accuracy}%</p>
          </div>
        </div>
      </section>

      {due > 0 ? (
        <Card className="flex flex-wrap items-center justify-between gap-3 border-mint-200 bg-mint-50">
          <div className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-white text-mint-600">
              <DynamicIcon name="repeat" className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold">مستنيك {due} إشارة محتاجة مراجعة النهارده!</p>
              <p className="text-xs text-muted">مراجعة قصيرة بتحافظ على اللي اتعلمته.</p>
            </div>
          </div>
          <LinkButton href="/practice?mode=smart" icon="arrow-left">
            ابدأ المراجعة
          </LinkButton>
        </Card>
      ) : null}

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <Badge tone="brand">{levelById.get(current.levelId)?.title ?? ""}</Badge>
              <h2 className="mt-2 text-lg font-extrabold">{current.title}</h2>
              <p className="mt-1 text-xs text-muted">{lessonIndexLabel(current)}</p>
            </div>
            <span className="chip">
              <DynamicIcon name="clock" className="h-3.5 w-3.5" /> {current.minutes} دقيقة
            </span>
          </div>
          <p className="mt-3 text-sm leading-7 text-muted">{current.intro}</p>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <LinkButton href={`/learn/${current.id}`} icon="play">
              {state.lessons[current.id]?.status === "completed" ? "راجع الدرس" : state.lessons[current.id] ? "كمّل الدرس" : "ابدأ الدرس"}
            </LinkButton>
            <span className="text-xs text-muted">
              {state.lessons[current.id]?.status === "completed" ? "خلصته قبل كده" : "أول خطوة في المستوى"}
            </span>
          </div>
        </Card>

        <Card>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold">تحدي النهارده</h3>
            <Badge tone={challengeDone ? "leaf" : "sun"}>+{todayChallenge.reward} XP</Badge>
          </div>
          <p className="mt-2 text-base font-extrabold">{todayChallenge.title}</p>
          <p className="mt-1 text-sm leading-7 text-muted">{todayChallenge.description}</p>
          <div className="mt-4">
            {challengeDone ? (
              <Badge tone="leaf">
                <DynamicIcon name="check" className="h-3.5 w-3.5" /> خلصته النهارده
              </Badge>
            ) : (
              <LinkButton href={next ? `/learn/${next.id}` : "/learn"} variant="secondary" icon="arrow-left">
                روح للتحدي
              </LinkButton>
            )}
          </div>
        </Card>
      </section>

      <section>
        <SectionTitle title="وصول سريع" subtitle="اختار اللي يناسب وقتك دلوقتي" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {[
            { href: "/learn", label: "ابدأ التعلم", icon: "book", tone: "bg-brand-50 text-brand-700" },
            { href: "/practice", label: "اتدرب", icon: "dumbbell", tone: "bg-mint-50 text-mint-700" },
            { href: "/dictionary", label: "القاموس", icon: "search", tone: "bg-sun-100 text-ink" },
            { href: "/practice?mode=test", label: "الاختبارات", icon: "target", tone: "bg-rose-100 text-rose-600" },
            { href: "/achievements", label: "إنجازاتي", icon: "award", tone: "bg-leaf-100 text-leaf-600" },
          ].map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="card flex flex-col items-center gap-2 p-4 text-center transition hover:-translate-y-0.5 hover:shadow-lift"
            >
              <span className={`grid h-11 w-11 place-items-center rounded-2xl ${item.tone}`}>
                <DynamicIcon name={item.icon} className="h-5 w-5" />
              </span>
              <span className="text-sm font-bold">{item.label}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <SectionTitle title="نشاطك الأسبوع ده" subtitle="دقايق التعلم كل يوم" action={<Link href="/progress" className="text-xs font-bold text-brand-700">التفاصيل</Link>} />
          <WeeklyBars data={week} />
        </Card>

        <Card>
          <SectionTitle title="إشارة النهارده" subtitle="كلمة جديدة كل يوم" />
          <SignMedia id={wordOfDay.id} word={wordOfDay.word} size="md" />
          <p className="mt-3 text-sm leading-7 text-muted">{wordOfDay.meaning}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <LinkButton href={`/dictionary?word=${wordOfDay.id}`} variant="ghost" icon="search">
              افتح في القاموس
            </LinkButton>
          </div>
        </Card>
      </section>

      {totalsData.lessonsDone === 0 ? (
        <EmptyState
          icon="sprout"
          title="المنهج جاهز ومستنيك"
          body="٦ مستويات و٥٧ درس جاهزين من أول درس. مش محتاج تسجل ولا تحمل حاجة، ابدأ على طول."
          action={<LinkButton href="/learn/l1-1-1" icon="arrow-left">ابدأ من المستوى الأول</LinkButton>}
        />
      ) : null}

      <p className="px-2 pb-2 text-center text-[11px] leading-6 text-muted">
        تقدمك محفوظ على المتصفح ده لوحده. مش بيتنقل لجهاز تاني، وبيتمسح لو مسحت بيانات الموقع.
        <Link href="/settings" className="mx-1 font-bold text-brand-700 underline">
          التفاصيل في الإعدادات
        </Link>
      </p>
    </div>
  );
}
