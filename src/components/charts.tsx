"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { dateKey } from "@/lib/utils";

function useMounted() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  return mounted;
}

export function WeeklyBars({ data }: { data: Array<{ label: string; minutes: number }> }) {
  const mounted = useMounted();
  if (!mounted) return <div className="skeleton h-48 w-full" />;
  return (
    <div className="h-48 w-full" role="img" aria-label="رسم بياني لدقايق التعلم في آخر ٧ أيام">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#EDE7F7" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6B6480" }} axisLine={false} tickLine={false} reversed />
          <YAxis tick={{ fontSize: 11, fill: "#6B6480" }} axisLine={false} tickLine={false} width={28} orientation="right" allowDecimals={false} />
          <Tooltip
            formatter={(value: number) => [`${value} دقيقة`, "وقت التعلم"]}
            contentStyle={{ borderRadius: 16, border: "1px solid #E9E3F2", fontFamily: "inherit", fontSize: 12 }}
          />
          <Bar dataKey="minutes" fill="#7A55E2" radius={[10, 10, 10, 10]} maxBarSize={34} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AccuracyLine({ data }: { data: Array<{ label: string; accuracy: number }> }) {
  const mounted = useMounted();
  if (!mounted) return <div className="skeleton h-44 w-full" />;
  if (data.length < 2) {
    return (
      <div className="grid h-44 place-items-center rounded-2xl border border-dashed border-line text-center text-xs text-muted">
        محتاج امتحانين على الأقل عشان تشوف منحنى الدقة
      </div>
    );
  }
  return (
    <div className="h-44 w-full" role="img" aria-label="رسم بياني لدقة الإجابات">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="#EDE7F7" />
          <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#6B6480" }} axisLine={false} tickLine={false} reversed />
          <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#6B6480" }} axisLine={false} tickLine={false} width={30} orientation="right" />
          <Tooltip
            formatter={(value: number) => [`${value}%`, "الدقة"]}
            contentStyle={{ borderRadius: 16, border: "1px solid #E9E3F2", fontFamily: "inherit", fontSize: 12 }}
          />
          <Line type="monotone" dataKey="accuracy" stroke="#26A396" strokeWidth={3} dot={{ r: 3, fill: "#26A396" }} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export function Heatmap({ data }: { data: Array<{ date: string; minutes: number; lessons: number }> }) {
  const level = (minutes: number) => {
    if (minutes <= 0) return "bg-line/60";
    if (minutes < 5) return "bg-mint-200";
    if (minutes < 10) return "bg-mint-300";
    if (minutes < 20) return "bg-mint-400";
    return "bg-mint-600";
  };
  const weeks: Array<Array<{ date: string; minutes: number; lessons: number }>> = [];
  for (let i = 0; i < data.length; i += 7) weeks.push(data.slice(i, i + 7));

  return (
    <div className="overflow-x-auto pb-1">
      <div className="flex min-w-max flex-row-reverse gap-1" aria-label="خريطة نشاط التعلم">
        {weeks.map((week, wi) => (
          <div key={wi} className="flex flex-col gap-1">
            {week.map((day) => (
              <div
                key={day.date}
                title={`${day.date}: ${day.minutes} دقيقة`}
                aria-label={`${day.date}: ${day.minutes} دقيقة تعلم`}
                className={`h-3.5 w-3.5 rounded-[4px] ${level(day.minutes)} ${day.date === dateKey() ? "ring-2 ring-brand-500 ring-offset-1" : ""}`}
              />
            ))}
          </div>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-2 text-[11px] text-muted">
        <span>أقل</span>
        {["bg-line/60", "bg-mint-200", "bg-mint-300", "bg-mint-400", "bg-mint-600"].map((c) => (
          <span key={c} className={`h-3 w-3 rounded-[3px] ${c}`} />
        ))}
        <span>أكتر</span>
      </div>
    </div>
  );
}
