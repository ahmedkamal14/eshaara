"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui";
import { DynamicIcon } from "@/components/icons";

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>;
  userChoice?: Promise<{ outcome: "accepted" | "dismissed" }>;
};

/**
 * زر التثبيت: بيظهر بس لما المتصفح يعلن إن التطبيق قابل للتثبيت
 * (beforeinstallprompt — على أندرويد Chrome مثلاً)، وبعد كده بينده الـ prompt
 * الأصلي بتاع المتصفح. لو المتصفح مش بيدعم التثبيت، الزر مش بيظهر خالص.
 */
export function useInstallPrompt() {
  const [deferred, setDeferred] = useState<InstallPromptEvent | null>(null);
  const [installed, setInstalled] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) setInstalled(true);

    const onBeforeInstall = (event: Event) => {
      event.preventDefault();
      setDeferred(event as InstallPromptEvent);
    };
    const onInstalled = () => {
      setInstalled(true);
      setDeferred(null);
    };
    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!deferred) return false;
    await deferred.prompt();
    const choice = await deferred.userChoice?.catch(() => null);
    setDeferred(null);
    return choice?.outcome === "accepted";
  }

  return { canInstall: Boolean(deferred) && !installed, installed, install };
}

export function InstallButton() {
  const { canInstall, install } = useInstallPrompt();
  if (!canInstall) return null;
  return (
    <button
      type="button"
      onClick={() => void install()}
      aria-label="ثبّت إشارة على شاشتك"
      title="ثبّت إشارة على شاشتك"
      data-testid="install-button"
      className="grid h-10 w-10 place-items-center rounded-full border border-brand-300 bg-brand-50 text-brand-700 hover:bg-brand-100"
    >
      <DynamicIcon name="install" className="h-5 w-5" />
    </button>
  );
}

export function InstallCard() {
  const { canInstall, installed, install } = useInstallPrompt();

  return (
    <div className="rounded-3xl border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-sm font-extrabold">
            <DynamicIcon name="smartphone" className="h-4 w-4 text-brand-700" />
            إشارة على شاشتك
          </p>
          <p className="mt-1 text-xs leading-6 text-muted">
            ثبّت التطبيق على شاشة الموبايل، ويفتح زي أي تطبيق من غير شريط المتصفح.
          </p>
        </div>
        {installed ? (
          <span className="chip shrink-0 bg-leaf-100 text-leaf-600">مثبّت</span>
        ) : canInstall ? (
          <Button icon="install" onClick={() => void install()}>
            ثبّت
          </Button>
        ) : null}
      </div>
      {!canInstall && !installed ? (
        <p className="mt-2 text-[11px] leading-6 text-muted">
          زر التثبيت بيظهر لوحده لما تفتح الموقع من Chrome على أندرويد. لو مش ظاهر، استخدم قائمة المتصفح ⋮ ← «تثبيت التطبيق».
        </p>
      ) : null}
    </div>
  );
}
