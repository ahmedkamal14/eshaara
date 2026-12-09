"use client";

import { useState } from "react";
import { Badge } from "@/components/ui";
import { DynamicIcon } from "@/components/icons";
import { resolveMedia } from "@/lib/media";
import { cn } from "@/lib/utils";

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
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={media.src}
          alt={media.alt}
          className={cn("w-full bg-surface object-contain", heights[size])}
          loading="lazy"
        />
        <figcaption className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1 font-bold text-leaf-600">
            <DynamicIcon name="shield" className="h-3.5 w-3.5" />
            صورة موثّقة
          </span>
          <span>{media.credit}</span>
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
