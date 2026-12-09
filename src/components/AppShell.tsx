"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { NAV } from "@/lib/nav";
import { useStore } from "@/lib/store";
import { cn, timeAgoAr } from "@/lib/utils";
import { DynamicIcon } from "@/components/icons";
import { InstallButton } from "@/components/InstallApp";
import { Badge, Button } from "@/components/ui";
import { xpLevel } from "@/lib/selectors";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { state, ready, actions, storageLabel } = useStore();
  const pathname = usePathname();
  const [notifOpen, setNotifOpen] = useState(false);
  const unread = state.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty("--font-scale", String(state.settings.fontScale));
    root.dataset.contrast = state.settings.highContrast ? "high" : "normal";
    root.dataset.motion = state.settings.reducedMotion ? "reduced" : "normal";
  }, [state.settings.fontScale, state.settings.highContrast, state.settings.reducedMotion]);

  useEffect(() => {
    setNotifOpen(false);
  }, [pathname]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  const level = xpLevel(state.xp);

  return (
    <div className="min-h-screen lg:flex">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:right-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-brand-700 focus:px-4 focus:py-2 focus:text-white"
      >
        تخطَّ إلى المحتوى
      </a>

      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-l border-line bg-white/85 p-4 backdrop-blur lg:flex">
        <Link href="/" className="flex items-center gap-3 rounded-2xl p-2">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-brand-600 text-lg font-extrabold text-white">إ</span>
          <span>
            <span className="block text-lg font-extrabold leading-5">إشارة</span>
            <span className="block text-[11px] text-muted">لغة الإشارة المصرية</span>
          </span>
        </Link>

        <nav aria-label="التنقل الرئيسي" className="mt-6 flex-1 space-y-1">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-bold transition",
                isActive(item.href) ? "bg-brand-600 text-white shadow-soft" : "text-ink/80 hover:bg-brand-50",
              )}
            >
              <DynamicIcon name={item.icon} className="h-[18px] w-[18px]" />
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="rounded-2xl border border-line bg-gradient-to-br from-brand-50 to-mint-50 p-3">
          <div className="flex items-center justify-between text-xs font-bold">
            <span>المستوى {level.level}</span>
            <span className="tabular text-brand-700">{state.xp} XP</span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-white">
            <div className="h-full rounded-full bg-brand-500" style={{ width: `${level.percent}%` }} />
          </div>
          <p className="mt-2 text-[10px] leading-4 text-muted">{storageLabel}</p>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-30 border-b border-line bg-surface/85 backdrop-blur">
          <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-2 px-4 py-3">
            <div className="flex items-center gap-2">
              <Link href="/" className="flex items-center gap-2 lg:hidden">
                <span className="grid h-9 w-9 place-items-center rounded-xl bg-brand-600 text-sm font-extrabold text-white">إ</span>
                <span className="text-sm font-extrabold">إشارة</span>
              </Link>
              <div className="hidden items-center gap-2 sm:flex">
                <Badge tone="sun">
                  <DynamicIcon name="flame" className="h-3.5 w-3.5" />
                  {state.streak.current} يوم
                </Badge>
                <Badge tone="brand">
                  <DynamicIcon name="zap" className="h-3.5 w-3.5" />
                  {state.xp} XP
                </Badge>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <InstallButton />
              <Link
                href="/achievements"
                aria-label="الإنجازات"
                className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-muted hover:text-brand-700 lg:hidden"
              >
                <DynamicIcon name="award" className="h-5 w-5" />
              </Link>
              <Link
                href="/settings"
                aria-label="الإعدادات"
                className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-muted hover:text-brand-700 lg:hidden"
              >
                <DynamicIcon name="settings" className="h-5 w-5" />
              </Link>
              <button
                type="button"
                onClick={() => setNotifOpen((v) => !v)}
                aria-label={`الإشعارات${unread ? ` (${unread} غير مقروء)` : ""}`}
                aria-expanded={notifOpen}
                className="relative grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-muted hover:text-brand-700"
              >
                <DynamicIcon name="bell" className="h-5 w-5" />
                {unread ? (
                  <span className="absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-rose-400 px-1 text-[10px] font-extrabold text-white">
                    {unread}
                  </span>
                ) : null}
              </button>
            </div>
          </div>
        </header>

        <main id="main" className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 lg:pb-10">
          {children}
        </main>
      </div>

      <nav
        aria-label="التنقل السفلي"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5">
          {NAV.filter((n) => n.mobile).map((item) => (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive(item.href) ? "page" : undefined}
              className={cn(
                "flex flex-col items-center gap-1 py-2.5 text-[10px] font-bold",
                isActive(item.href) ? "text-brand-700" : "text-muted",
              )}
            >
              <DynamicIcon name={item.icon} className="h-5 w-5" />
              {item.label}
            </Link>
          ))}
        </div>
      </nav>

      {notifOpen ? (
        <div className="fixed inset-0 z-50 bg-ink/30" role="dialog" aria-modal="true" aria-label="الإشعارات">
          <button className="absolute inset-0 cursor-default" aria-label="إغلاق" onClick={() => setNotifOpen(false)} tabIndex={-1} />
          <div className="absolute inset-y-0 left-0 flex w-full max-w-sm flex-col border-l border-line bg-white shadow-lift">
            <div className="flex items-center justify-between border-b border-line p-4">
              <h2 className="text-base font-extrabold">الإشعارات</h2>
              <div className="flex items-center gap-2">
                <button onClick={() => actions.markNotificationsRead()} className="text-xs font-bold text-brand-700">
                  علّم الكل كمقروء
                </button>
                <button onClick={() => setNotifOpen(false)} aria-label="إغلاق" className="grid h-8 w-8 place-items-center rounded-full border border-line">
                  <DynamicIcon name="close" className="h-4 w-4" />
                </button>
              </div>
            </div>
            <div className="flex-1 space-y-2 overflow-y-auto p-3">
              {state.notifications.length === 0 ? (
                <p className="p-6 text-center text-sm text-muted">مفيش إشعارات لسه. كمّل درس وهتلاقي أخبار حلوة هنا.</p>
              ) : (
                state.notifications.map((n) => (
                  <div key={n.id} className={cn("rounded-2xl border p-3", n.read ? "border-line bg-white" : "border-brand-200 bg-brand-50")}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-extrabold">{n.title}</p>
                      <span className="shrink-0 text-[10px] text-muted">{timeAgoAr(n.at)}</span>
                    </div>
                    <p className="mt-1 text-xs leading-6 text-muted">{n.body}</p>
                  </div>
                ))
              )}
            </div>
            {!ready ? <p className="p-3 text-center text-xs text-muted">بنجهز بياناتك…</p> : null}
          </div>
        </div>
      ) : null}

      {state.notifications.length > 0 && state.notifications.some((n) => !n.read) && pathname === "/" ? (
        <button
          type="button"
          onClick={() => setNotifOpen(true)}
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
        >
          افتح الإشعارات
        </button>
      ) : null}
    </div>
  );
}
