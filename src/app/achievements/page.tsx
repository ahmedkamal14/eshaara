"use client";

import { useMemo } from "react";
import { useStore } from "@/lib/store";
import { Badge, Card, Progress, SkeletonPage } from "@/components/ui";
import { PageHeader } from "@/components/PageHeader";
import { DynamicIcon } from "@/components/icons";
import { achievements } from "@/lib/data";
import { achievementProgress } from "@/lib/achievements";
import { cn, timeAgoAr } from "@/lib/utils";

const TIER_STYLES: Record<string, string> = {
  bronze: "from-amber-100 to-orange-50 border-amber-200 text-amber-700",
  silver: "from-slate-100 to-white border-slate-200 text-slate-600",
  gold: "from-sun-100 to-white border-sun-300 text-amber-700",
  platinum: "from-brand-100 to-mint-50 border-brand-200 text-brand-700",
};

const TIER_LABEL: Record<string, string> = {
  bronze: "برونزي",
  silver: "فضي",
  gold: "ذهبي",
  platinum: "بلاتيني",
};

export default function AchievementsPage() {
  const { state, ready } = useStore();
  const unlockedCount = useMemo(() => achievements.filter((a) => state.achievements[a.id]).length, [state.achievements]);

  if (!ready) return <SkeletonPage />;

  return (
    <div>
      <PageHeader
        eyebrow="الإنجازات"
        title="إنجازاتك"
        description={`${unlockedCount} من ${achievements.length} إنجاز مفتوح. كل إنجاز بياخد XP وبيظهر في الإشعارات أول ما يتحقق.`}
      />

      <Card className="mb-5">
        <div className="flex items-center justify-between">
          <p className="text-sm font-extrabold">التقدم في الإنجازات</p>
          <Badge tone="brand">
            {unlockedCount}/{achievements.length}
          </Badge>
        </div>
        <Progress className="mt-3" value={(unlockedCount / achievements.length) * 100} tone="sun" />
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {achievements.map((a) => {
          const unlockedAt = state.achievements[a.id];
          const progress = achievementProgress(a, state);
          return (
            <Card
              key={a.id}
              className={cn(
                "relative overflow-hidden",
                unlockedAt ? `border bg-gradient-to-br ${TIER_STYLES[a.tier]}` : "opacity-95",
              )}
            >
              <div className="flex items-start justify-between gap-3">
                <span
                  className={cn(
                    "grid h-12 w-12 place-items-center rounded-2xl",
                    unlockedAt ? "bg-white/80" : "bg-surface text-muted",
                  )}
                >
                  <DynamicIcon name={a.icon} className="h-6 w-6" />
                </span>
                <div className="flex flex-col items-end gap-1">
                  <Badge tone={unlockedAt ? "leaf" : "neutral"}>{TIER_LABEL[a.tier]}</Badge>
                  <span className="text-[10px] font-bold text-muted">+{a.xp} XP</span>
                </div>
              </div>
              <p className="mt-3 text-sm font-extrabold">{a.title}</p>
              <p className="mt-1 text-[11px] leading-6 text-muted">{a.description}</p>
              {unlockedAt ? (
                <p className="mt-3 flex items-center gap-1 text-[11px] font-bold text-leaf-600">
                  <DynamicIcon name="check-circle" className="h-3.5 w-3.5" />
                  مفتوح {timeAgoAr(unlockedAt)}
                </p>
              ) : (
                <div className="mt-3">
                  <Progress value={progress.percent} />
                  <p className="mt-1 text-[10px] text-muted">
                    {progress.current} من {progress.target}
                  </p>
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <p className="mt-6 text-center text-[11px] leading-6 text-muted">
        الإنجازات بتتحقق من نشاطك الحقيقي: دروس، كلمات، اختبارات، سلاسل أيام. مش محتاج تفتحها بإيدك.
      </p>
    </div>
  );
}
