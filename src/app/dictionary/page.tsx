"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useStore } from "@/lib/store";
import { Badge, Button, Card, EmptyState, LinkButton, Modal, SkeletonPage } from "@/components/ui";
import { DynamicIcon } from "@/components/icons";
import { PageHeader } from "@/components/PageHeader";
import { SignMedia } from "@/components/SignMedia";
import { categories, dictionary, entryById, searchDictionary } from "@/lib/data";
import { normalizeArabic, pct } from "@/lib/utils";
import { resolveMedia } from "@/lib/media";

export default function DictionaryPage() {
  const { state, ready, actions } = useStore();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const [letter, setLetter] = useState("all");
  const [favoritesOnly, setFavoritesOnly] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [initialized, setInitialized] = useState(false);
  const searchLogged = useRef("");

  useEffect(() => {
    if (typeof window === "undefined" || initialized) return;
    const params = new URLSearchParams(window.location.search);
    const q = params.get("q") ?? "";
    const word = params.get("word") ?? "";
    const cat = params.get("cat") ?? "all";
    if (q) setQuery(q);
    if (cat) setCategory(cat);
    if (word && entryById.has(word)) setSelected(word);
    setInitialized(true);
  }, [initialized]);

  useEffect(() => {
    if (!ready || !initialized) return;
    const trimmed = query.trim();
    if (trimmed.length < 2 || searchLogged.current === trimmed) return;
    const t = window.setTimeout(() => {
      actions.recordSearch();
      searchLogged.current = trimmed;
    }, 800);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, ready, initialized]);

  const letters = useMemo(() => {
    const set = new Set<string>();
    for (const entry of dictionary) {
      const first = normalizeArabic(entry.word).charAt(0);
      if (first) set.add(first);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b, "ar"));
  }, []);

  const results = useMemo(() => {
    let list = searchDictionary(query, category);
    if (letter !== "all") list = list.filter((e) => normalizeArabic(e.word).startsWith(letter));
    if (favoritesOnly) list = list.filter((e) => state.favorites.includes(e.id));
    return list;
  }, [query, category, letter, favoritesOnly, state.favorites]);

  const current = selected ? entryById.get(selected) : undefined;
  const learned = current ? Boolean(state.words[current.id]) : false;
  const recent = state.recentWords.map((id) => entryById.get(id)).filter(Boolean).slice(0, 8);

  if (!ready) return <SkeletonPage />;

  const media = current ? resolveMedia(current.id) : null;

  return (
    <div>
      <PageHeader
        eyebrow="القاموس"
        title="قاموس الإشارات"
        description={`${dictionary.length} كلمة في ${categories.length} أقسام، بمعنى كل كلمة وطريقة استخدامها. الصور الموثّقة بتتضاف من ملف إعدادات واحد لما تتأكد من مختص.`}
        action={
          <Button
            variant="secondary"
            icon="sparkles"
            onClick={() => {
              const random = dictionary[Math.floor(Math.random() * dictionary.length)];
              setSelected(random.id);
            }}
          >
            اتعلم إشارة عشوائية 🎲
          </Button>
        }
      />

      <Card className="mb-4">
        <div className="flex flex-col gap-3">
          <label className="relative block">
            <span className="sr-only">ابحث عن كلمة</span>
            <input
              className="input"
              style={{ paddingInlineStart: "2.75rem" }}
              placeholder="ابحث بالعربي: مياه، شكرًا، مستشفى…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              type="search"
            />
            <DynamicIcon name="search" className="absolute right-3 top-3.5 h-5 w-5 text-muted" />
          </label>

          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setCategory("all")}
              aria-pressed={category === "all"}
              className={`chip ${category === "all" ? "border-brand-300 bg-brand-600 text-white" : ""}`}
            >
              الكل
            </button>
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                aria-pressed={category === c.id}
                className={`chip ${category === c.id ? "border-brand-300 bg-brand-600 text-white" : ""}`}
              >
                {c.title}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setFavoritesOnly((v) => !v)}
              aria-pressed={favoritesOnly}
              className={`chip ${favoritesOnly ? "border-rose-400 bg-rose-100 text-rose-600" : ""}`}
            >
              <DynamicIcon name="heart" className="h-3 w-3" />
              المفضلة ({state.favorites.filter((f) => !f.startsWith("lesson:")).length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1">
            <span className="text-[11px] font-bold text-muted">تصفح بالأبجدية:</span>
            <button
              type="button"
              onClick={() => setLetter("all")}
              className={`rounded-lg px-2 py-1 text-xs font-bold ${letter === "all" ? "bg-brand-100 text-brand-700" : "text-muted"}`}
            >
              الكل
            </button>
            {letters.map((l) => (
              <button
                key={l}
                type="button"
                onClick={() => setLetter(letter === l ? "all" : l)}
                className={`rounded-lg px-2 py-1 text-xs font-bold ${letter === l ? "bg-brand-100 text-brand-700" : "text-muted"}`}
              >
                {l}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {recent.length ? (
        <div className="mb-4">
          <p className="mb-2 text-xs font-bold text-muted">شوفت قريب</p>
          <div className="flex flex-wrap gap-2">
            {recent.map((entry) =>
              entry ? (
                <button key={entry.id} type="button" onClick={() => setSelected(entry.id)} className="chip hover:border-brand-300">
                  {entry.word}
                </button>
              ) : null,
            )}
          </div>
        </div>
      ) : null}

      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs font-bold text-muted">{results.length} نتيجة</p>
        {query ? (
          <button type="button" onClick={() => setQuery("")} className="text-xs font-bold text-brand-700">
            مسح البحث
          </button>
        ) : null}
      </div>

      {results.length === 0 ? (
        <EmptyState
          icon="search"
          title="مفيش نتايج"
          body="جرّب كلمة تانية أو شيل فلتر القسم. البحث بيفهم «ال» و«ة/ه» والتشكيل."
          action={
            <Button
              variant="ghost"
              onClick={() => {
                setQuery("");
                setCategory("all");
                setLetter("all");
                setFavoritesOnly(false);
              }}
            >
              صفّر الفلاتر
            </Button>
          }
        />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((entry) => {
            const isLearned = Boolean(state.words[entry.id]);
            const isFav = state.favorites.includes(entry.id);
            return (
              <button
                key={entry.id}
                type="button"
                onClick={() => setSelected(entry.id)}
                className="card p-3 text-right transition hover:-translate-y-0.5 hover:shadow-lift"
              >
                <SignMedia id={entry.id} word={entry.word} size="sm" />
                <div className="mt-2 flex items-center justify-between gap-2">
                  <span className="text-sm font-extrabold">{entry.word}</span>
                  <span className="flex items-center gap-1">
                    {isFav ? <DynamicIcon name="heart" className="h-3.5 w-3.5 text-rose-500" /> : null}
                    {isLearned ? <Badge tone="leaf">متعلمة</Badge> : null}
                  </span>
                </div>
                <p className="mt-1 line-clamp-2 text-[11px] leading-6 text-muted">{entry.meaning}</p>
              </button>
            );
          })}
        </div>
      )}

      <Modal open={Boolean(current)} onClose={() => setSelected(null)} title={current?.word ?? ""}>
        {current && media ? (
          <div className="space-y-3">
            <SignMedia id={current.id} word={current.word} size="lg" />
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="brand">{categories.find((c) => c.id === current.category)?.title}</Badge>
              {learned ? <Badge tone="leaf">اتعلمتها</Badge> : null}
              {media.verified ? <Badge tone="leaf">صورة موثّقة</Badge> : <Badge tone="sun">محتاج توثيق</Badge>}
            </div>
            <p className="text-sm leading-7 text-ink/90">{current.meaning}</p>
            <div className="rounded-2xl bg-surface p-3 text-sm leading-7">
              <span className="font-bold">في جملة: </span>
              {current.usage}
            </div>
            {current.aliases.length ? <p className="text-xs text-muted">بتتقال كمان: {current.aliases.join("، ")}</p> : null}
            <div>
              <p className="text-xs font-bold text-muted">كلمات مرتبطة</p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                {current.related.map((r) => (
                  <button key={r} type="button" onClick={() => setSelected(r)} className="chip hover:border-brand-300 hover:text-brand-700">
                    {entryById.get(r)?.word ?? r}
                  </button>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button icon="check" onClick={() => actions.learnWord(current.id, "dictionary")} disabled={learned}>
                {learned ? "متعلمة بالفعل" : "علّمها كمتعلَّمة"}
              </Button>
              <Button variant="ghost" icon="heart" onClick={() => actions.toggleFavorite(current.id)}>
                {state.favorites.includes(current.id) ? "شيل من المفضلة" : "ضيف للمفضلة"}
              </Button>
              <LinkButton href={`/practice?word=${current.id}`} variant="secondary" icon="dumbbell">
                اتدرب عليها
              </LinkButton>
            </div>
            {!media.verified ? (
              <p className="rounded-2xl border border-dashed border-brand-200 bg-brand-50/60 p-3 text-[11px] leading-6 text-muted">
                الصورة الموثّقة للإشارة دي لسه مش متاحة. الكلمة ومعناها واستخدامها متاحين، والتطبيق مش بيعرض حركة مش متأكد منها.
              </p>
            ) : null}
          </div>
        ) : null}
      </Modal>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-line bg-white p-4">
        <p className="text-xs leading-6 text-muted">
          عندك {state.favorites.filter((f) => !f.startsWith("lesson:")).length} كلمة في المفضلة، و{Object.keys(state.words).length} كلمة متعلَّمة.
        </p>
        <div className="flex items-center gap-2">
          <Badge tone="brand">{pct(Object.keys(state.words).length, dictionary.length)}% من القاموس</Badge>
          <Link href="/practice" className="text-xs font-bold text-brand-700">
            روح للتدريب
          </Link>
        </div>
      </div>
    </div>
  );
}
