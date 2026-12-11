"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Badge } from "@/components/ui";
import { DynamicIcon } from "@/components/icons";
import { resolveMedia } from "@/lib/media";
import { cn } from "@/lib/utils";

/**
 * حلقة الإشارة.
 * - بتظهر في الشاشة الأول (lazy) لكن مش بتشتغل لوحدها: الفيديو بيبدأ بس لما المستخدم يدوس،
 *   عشان الصفحات اللي فيها كروت كتير ما تبقاش تقيلة.
 * - في نفس الوقت فيديو واحد بس بيشتغل؛ دوسة على فيديو توقّف أي فيديو تاني شغال.
 * - لو التشغيل فشل (زي Low Power Mode على iOS) بنعرض زرار تشغيل،
 *   ودوسة على الصورة بتشغّل الحلقة من غير ما تفتح الكارت.
 * - البوستر هو الصورة الثابتة، فالكارت مش بيبقى فاضي أبدًا.
 */

/* الفيديو الشغال حاليًا على الصفحة، عشان نضمن إن واحد بس بيشتغل في نفس الوقت. */
let activeVideo: HTMLVideoElement | null = null;

function SignLoop({
  src,
  poster,
  alt,
  className,
}: {
  src: string;
  poster: string;
  alt: string;
  className?: string;
}) {
  const holder = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [visible, setVisible] = useState(false);
  const [failed, setFailed] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const [affordance, setAffordance] = useState(false);

  useEffect(() => {
    const el = holder.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          io.disconnect();
        }
      },
      { rootMargin: "240px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* بنتابع حالة الفيديو نفسها عشان زرار التشغيل يظهر ويختفي صح.
     مفيش تشغيل تلقائي هنا: الفيديو بيبدأ بس من دوسة المستخدم. */
  useEffect(() => {
    if (!visible) return;
    const v = videoRef.current;
    if (!v) return;
    const sync = () => {
      const isPlaying = !v.paused && !v.ended;
      setPlaying(isPlaying);
      if (!isPlaying && activeVideo === v) activeVideo = null;
    };
    v.addEventListener("play", sync);
    v.addEventListener("playing", sync);
    v.addEventListener("pause", sync);
    v.addEventListener("ended", sync);
    v.addEventListener("emptied", sync);
    sync();
    return () => {
      v.removeEventListener("play", sync);
      v.removeEventListener("playing", sync);
      v.removeEventListener("pause", sync);
      v.removeEventListener("ended", sync);
      v.removeEventListener("emptied", sync);
      if (activeVideo === v) activeVideo = null;
      try {
        v.pause();
      } catch {
        /* متجاهلين: العنصر ممكن يكون اتشال من الصفحة */
      }
    };
  }, [visible]);

  /* الزرار بيظهر بعد لحظة سكون قصيرة، عشان مايومضش في الكروت اللي بتشتغل عادي. */
  useEffect(() => {
    if (playing) {
      setAffordance(false);
      return;
    }
    const t = window.setTimeout(() => setAffordance(true), 400);
    return () => window.clearTimeout(t);
  }, [playing]);

  const playNow = useCallback(
    (event?: { preventDefault: () => void; stopPropagation: () => void }) => {
      event?.preventDefault();
      event?.stopPropagation();
      const v = videoRef.current;
      if (!v) {
        // لو الفيديو لسه ما اتحمّلش في الشاشة، نظهره عشان الدوسة الجاية تشغّله.
        setVisible(true);
        return;
      }
      if (activeVideo && activeVideo !== v) activeVideo.pause();
      activeVideo = v;
      const p = v.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          if (activeVideo === v) activeVideo = null;
          setPlaying(false);
          setNeedsTap(true);
        });
      }
    },
    [],
  );

  if (failed) {
    return (
      <div ref={holder} className={cn("relative w-full bg-surface", className)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={poster} alt={alt} className="h-full w-full object-contain" loading="lazy" />
      </div>
    );
  }

  return (
    <div
      ref={holder}
      className={cn("sign-loop relative w-full cursor-pointer bg-surface", className)}
      onClick={playNow}
      role="presentation"
    >
      {visible ? (
        <video
          ref={videoRef}
          className="h-full w-full object-contain"
          src={src}
          poster={poster}
          muted
          loop
          playsInline
          preload="none"
          disablePictureInPicture
          aria-label={alt}
          onError={() => setFailed(true)}
        />
      ) : (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img src={poster} alt={alt} className="h-full w-full object-contain" loading="lazy" />
      )}

      {affordance ? (
        <span
          role="button"
          tabIndex={0}
          aria-label="شغّل الإشارة"
          onClick={(e) => playNow(e)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") playNow(e);
          }}
          className="absolute inset-0 flex items-center justify-center"
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-brand-700 shadow-lift ring-1 ring-brand-200">
            <svg viewBox="0 0 24 24" className="h-5 w-5 translate-x-[1px] fill-current" aria-hidden="true">
              <path d="M8 5.14v13.72a1 1 0 0 0 1.5.87l11-6.86a1 1 0 0 0 0-1.74l-11-6.86A1 1 0 0 0 8 5.14Z" />
            </svg>
          </span>
        </span>
      ) : null}

      {affordance && needsTap ? (
        <span className="pointer-events-none absolute inset-x-2 bottom-2 rounded-lg bg-white/90 px-2 py-1 text-center text-[10px] font-bold text-ink shadow-sm">
          دوس على الصورة عشان تشوف الحركة
        </span>
      ) : null}
    </div>
  );
}

export function SignMedia({
  id,
  word,
  className,
  size = "md",
}: {
  id: string;
  word: string;
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  const media = resolveMedia(id);
  const [open, setOpen] = useState(false);
  const heights = { sm: "aspect-[4/3]", md: "aspect-[4/3]", lg: "aspect-[4/3]" };

  if (media.verified) {
    return (
      <figure className={cn("overflow-hidden rounded-2xl border border-leaf-400/40 bg-white", className)}>
        {media.videoSrc ? (
          <SignLoop src={media.videoSrc} poster={media.src} alt={media.alt} className={heights[size]} />
        ) : (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            src={media.src}
            alt={media.alt}
            className={cn("w-full bg-surface object-contain", heights[size])}
            loading="lazy"
          />
        )}
        <figcaption className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1 font-bold text-leaf-600">
            <DynamicIcon name="shield" className="h-3.5 w-3.5" />
            {media.videoSrc ? "إشارة متحركة موثّقة" : "صورة موثّقة"}
          </span>
          {media.creditUrl ? (
            <a
              href={media.creditUrl}
              target="_blank"
              rel="noreferrer"
              className="underline underline-offset-4 hover:text-brand-700"
            >
              {media.credit}
            </a>
          ) : (
            <span>{media.credit}</span>
          )}
        </figcaption>
      </figure>
    );
  }

  return (
    <div
      className={cn(
        "relative flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-brand-200 bg-gradient-to-br from-brand-50 via-white to-mint-50 px-4 py-5 text-center",
        heights[size],
        className,
      )}
    >
      <span className="absolute left-2 top-2">
        <Badge tone="sun">
          <DynamicIcon name="info" className="h-3 w-3" />
          محتاج توثيق
        </Badge>
      </span>
      <DynamicIcon name="image-off" className="h-8 w-8 text-brand-300" />
      <p className="text-base font-extrabold text-ink">{word}</p>
      <p className="text-[11px] font-semibold text-muted">{media.label}</p>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="text-[11px] font-bold text-brand-700 underline underline-offset-4"
      >
        إزاي نتأكد من الإشارة؟
      </button>
      {open ? (
        <div className="absolute inset-x-2 bottom-2 z-10 max-h-[85%] overflow-y-auto rounded-xl border border-line bg-white p-3 text-right shadow-lift">
          <p className="text-[11px] leading-6 text-ink/90">{media.hint}</p>
          <ol className="mt-2 list-decimal space-y-1 pr-4 text-[11px] leading-6 text-muted">
            {media.steps.slice(0, 3).map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </div>
      ) : null}
    </div>
  );
}
