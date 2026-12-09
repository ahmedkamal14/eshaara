"use client";

import React from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { DynamicIcon } from "@/components/icons";

export function Card({ className, children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("card p-5", className)} {...rest}>
      {children}
    </div>
  );
}

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost";
  icon?: string;
};

export function Button({ variant = "primary", icon, className, children, ...rest }: ButtonProps) {
  return (
    <button
      className={cn(
        variant === "primary" && "btn-primary",
        variant === "secondary" && "btn-secondary",
        variant === "ghost" && "btn-ghost",
        className,
      )}
      {...rest}
    >
      {icon ? <DynamicIcon name={icon} className="h-4 w-4" /> : null}
      {children}
    </button>
  );
}

export function LinkButton({
  href,
  variant = "primary",
  icon,
  className,
  children,
  ariaLabel,
}: {
  href: string;
  variant?: "primary" | "secondary" | "ghost";
  icon?: string;
  className?: string;
  children: React.ReactNode;
  ariaLabel?: string;
}) {
  return (
    <Link
      href={href}
      aria-label={ariaLabel}
      className={cn(
        variant === "primary" && "btn-primary",
        variant === "secondary" && "btn-secondary",
        variant === "ghost" && "btn-ghost",
        className,
      )}
    >
      {icon ? <DynamicIcon name={icon} className="h-4 w-4" /> : null}
      {children}
    </Link>
  );
}

export function Badge({
  children,
  tone = "neutral",
  className,
}: {
  children: React.ReactNode;
  tone?: "neutral" | "brand" | "mint" | "sun" | "leaf" | "rose" | "danger";
  className?: string;
}) {
  const tones: Record<string, string> = {
    neutral: "bg-white text-muted border-line",
    brand: "bg-brand-50 text-brand-700 border-brand-200",
    mint: "bg-mint-50 text-mint-700 border-mint-200",
    sun: "bg-sun-100 text-ink border-sun-300",
    leaf: "bg-leaf-100 text-leaf-600 border-leaf-400",
    rose: "bg-rose-100 text-rose-600 border-rose-400",
    danger: "bg-red-50 text-red-700 border-red-200",
  };
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold", tones[tone], className)}>
      {children}
    </span>
  );
}

export function Progress({ value, className, tone = "brand" }: { value: number; className?: string; tone?: "brand" | "mint" | "leaf" | "sun" }) {
  const tones: Record<string, string> = {
    brand: "bg-brand-500",
    mint: "bg-mint-400",
    leaf: "bg-leaf-400",
    sun: "bg-sun-500",
  };
  return (
    <div
      className={cn("h-2.5 w-full overflow-hidden rounded-full bg-line", className)}
      role="progressbar"
      aria-valuenow={Math.round(value)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={cn("h-full rounded-full transition-all duration-500", tones[tone])} style={{ width: `${Math.min(100, Math.max(0, value))}%` }} />
    </div>
  );
}

export function Stat({ label, value, icon, hint }: { label: string; value: React.ReactNode; icon?: string; hint?: string }) {
  return (
    <div className="card flex items-center gap-3 p-4">
      {icon ? (
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-50 text-brand-600">
          <DynamicIcon name={icon} className="h-5 w-5" />
        </span>
      ) : null}
      <div className="min-w-0">
        <div className="text-xs font-semibold text-muted">{label}</div>
        <div className="tabular text-lg font-extrabold text-ink">{value}</div>
        {hint ? <div className="text-[11px] text-muted">{hint}</div> : null}
      </div>
    </div>
  );
}

export function SectionTitle({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-3">
      <div>
        <h2 className="text-xl font-extrabold text-ink">{title}</h2>
        {subtitle ? <p className="mt-1 text-sm text-muted">{subtitle}</p> : null}
      </div>
      {action}
    </div>
  );
}

export function EmptyState({ title, body, icon = "sparkles", action }: { title: string; body: string; icon?: string; action?: React.ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 p-8 text-center">
      <span className="grid h-14 w-14 place-items-center rounded-3xl bg-brand-50 text-brand-500">
        <DynamicIcon name={icon} className="h-7 w-7" />
      </span>
      <h3 className="text-base font-extrabold">{title}</h3>
      <p className="max-w-md text-sm leading-7 text-muted">{body}</p>
      {action}
    </div>
  );
}

export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-2xl border border-line bg-white p-4">
      <span>
        <span className="block text-sm font-bold text-ink">{label}</span>
        {hint ? <span className="mt-1 block text-xs leading-6 text-muted">{hint}</span> : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-1 h-7 w-12 shrink-0 rounded-full border transition",
          checked ? "border-brand-600 bg-brand-600" : "border-line bg-line",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all",
            checked ? "right-0.5" : "right-[1.4rem]",
          )}
        />
      </button>
    </label>
  );
}

export function Segmented<T extends string | number>({
  options,
  value,
  onChange,
  label,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
  label?: string;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex flex-wrap gap-1 rounded-2xl border border-line bg-white p-1">
      {options.map((opt) => (
        <button
          key={String(opt.value)}
          type="button"
          aria-pressed={value === opt.value}
          onClick={() => onChange(opt.value)}
          className={cn(
            "rounded-xl px-3 py-2 text-xs font-bold transition",
            value === opt.value ? "bg-brand-600 text-white" : "text-muted hover:bg-brand-50",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 p-0 sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={title}>
      <button className="absolute inset-0 cursor-default" aria-label="إغلاق" onClick={onClose} tabIndex={-1} />
      <div className="relative z-10 max-h-[90vh] w-full overflow-y-auto rounded-t-3xl border border-line bg-white p-6 shadow-lift sm:max-w-lg sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between gap-4">
          <h3 className="text-lg font-extrabold">{title}</h3>
          <button onClick={onClose} aria-label="إغلاق" className="grid h-9 w-9 place-items-center rounded-full border border-line text-muted hover:bg-brand-50">
            <DynamicIcon name="close" className="h-4 w-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function SkeletonPage() {
  return (
    <div className="space-y-4" aria-busy="true" aria-live="polite">
      <div className="skeleton h-24 w-full" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-20 w-full" />
        ))}
      </div>
      <div className="skeleton h-64 w-full" />
    </div>
  );
}
