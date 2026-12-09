"use client";

import Link from "next/link";
import { DynamicIcon } from "@/components/icons";

export function PageHeader({
  eyebrow,
  title,
  description,
  backHref,
  backLabel = "رجوع",
  action,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  backHref?: string;
  backLabel?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="mb-6">
      {backHref ? (
        <Link href={backHref} className="mb-3 inline-flex items-center gap-1 text-xs font-bold text-muted hover:text-brand-700">
          <DynamicIcon name="chevron-right" className="h-4 w-4" />
          {backLabel}
        </Link>
      ) : null}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          {eyebrow ? <p className="mb-1 text-xs font-bold text-brand-600">{eyebrow}</p> : null}
          <h1 className="text-2xl font-extrabold leading-9 text-ink sm:text-3xl">{title}</h1>
          {description ? <p className="mt-2 max-w-2xl text-sm leading-7 text-muted">{description}</p> : null}
        </div>
        {action}
      </div>
    </div>
  );
}
