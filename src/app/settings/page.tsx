"use client";

import { useRef, useState } from "react";
import { useStore } from "@/lib/store";
import { Badge, Button, Card, Modal, SectionTitle, Segmented, SkeletonPage, Toggle } from "@/components/ui";
import { PageHeader } from "@/components/PageHeader";
import { DynamicIcon } from "@/components/icons";
import { InstallCard } from "@/components/InstallApp";
import { mediaConfig } from "@/lib/data";
import { verifiedCount } from "@/lib/media";
import { formatMinutes } from "@/lib/utils";
import type { LearnerLevel } from "@/types";

export default function SettingsPage() {
  const { state, ready, actions, storageLabel, savedAt } = useStore();
  const [confirmReset, setConfirmReset] = useState(false);
  const [importMsg, setImportMsg] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  if (!ready) return <SkeletonPage />;

  function exportData() {
    const blob = new Blob([actions.exportState()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `eshaara-progress-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  async function importData(file: File) {
    const text = await file.text();
    const ok = actions.importState(text);
    setImportMsg(ok ? "تم استيراد البيانات بنجاح." : "الملف مش صالح. اتأكد إنه ملف تصدير من إشارة.");
  }

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="الإعدادات"
        title="إعداداتك"
        description="اسمك، هدفك، سهولة الوصول، والتخزين. كل حاجة هنا بتتحفظ على جهازك فورًا."
      />

      <Card>
        <SectionTitle title="بياناتك" subtitle="بتظهر في الترحيب وفي تقدمك" />
        <div className="grid gap-3 md:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-xs font-bold text-muted">الاسم</span>
            <input
              className="input"
              value={state.profile.name}
              maxLength={30}
              placeholder="اسمك"
              onChange={(e) => actions.updateProfile({ name: e.target.value })}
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
            <Segmented<LearnerLevel>
              label="المستوى"
              value={state.profile.level}
              onChange={(v) => actions.updateProfile({ level: v })}
              options={[
                { value: "beginner", label: "مبتدئ تمامًا" },
                { value: "some", label: "عندي فكرة بسيطة" },
                { value: "experienced", label: "عندي خبرة سابقة" },
              ]}
            />
          </div>
        </div>
      </Card>

      <InstallCard />

      <Card>
        <SectionTitle title="سهولة الوصول" subtitle="التطبيق بيتكيف مع احتياجك" />
        <div className="space-y-3">
          <div>
            <span className="mb-1 block text-xs font-bold text-muted">حجم الخط</span>
            <Segmented
              label="حجم الخط"
              value={state.settings.fontScale}
              onChange={(v) => actions.updateSettings({ fontScale: v })}
              options={[
                { value: 1, label: "عادي" },
                { value: 1.125, label: "كبير" },
                { value: 1.25, label: "أكبر" },
                { value: 1.4, label: "أقصى" },
              ]}
            />
          </div>
          <Toggle
            checked={state.settings.highContrast}
            onChange={(v) => actions.updateSettings({ highContrast: v })}
            label="وضع التباين العالي"
            hint="خلفية بيضا ونصوص أوضح، وحدود قوية على الكروت."
          />
          <Toggle
            checked={state.settings.reducedMotion}
            onChange={(v) => actions.updateSettings({ reducedMotion: v })}
            label="تقليل الحركة"
            hint="بيوقف الأنيميشن والانتقالات للمستخدمين اللي بيتعبوا منها."
          />
        </div>
      </Card>

      <Card>
        <SectionTitle title="الإشعارات" subtitle="إشعارات جوه التطبيق بس" />
        <div className="space-y-3">
          <Toggle
            checked={state.settings.notifyReview}
            onChange={(v) => actions.updateSettings({ notifyReview: v })}
            label="تنبيه المراجعة اليومية"
            hint="إشعار جوه التطبيق لما يبقى عندك كلمات مستحقة للمراجعة."
          />
          <Toggle
            checked={state.settings.notifyAchievements}
            onChange={(v) => actions.updateSettings({ notifyAchievements: v })}
            label="إشعارات الإنجازات"
            hint="لما تفتح إنجاز جديد، هيظهر في جرس الإشعارات."
          />
          <Toggle
            checked={state.settings.notifyDaily}
            onChange={(v) => actions.updateSettings({ notifyDaily: v })}
            label="تذكير التعلم اليومي"
            hint="ملاحظة داخل التطبيق تشجعك تكمل هدفك. مفيش رسائل برّه التطبيق."
          />
        </div>
      </Card>

      <Card>
        <SectionTitle title="البيانات والتخزين" subtitle="تقدمك على المتصفح ده بس" />
        <div className="space-y-3 text-sm">
          <div className="rounded-2xl bg-surface p-3 text-xs leading-6 text-muted">
            <p>
              <span className="font-bold text-ink">مكان التخزين:</span> {storageLabel}
            </p>
            <p>
              <span className="font-bold text-ink">آخر حفظ:</span>{" "}
              {savedAt ? new Date(savedAt).toLocaleString("ar-EG") : "لسه"}
            </p>
            <p>
              <span className="font-bold text-ink">إجمالي وقت التعلم المحفوظ:</span>{" "}
              {formatMinutes(Object.values(state.activity).reduce((s, d) => s + d.minutes, 0))}
            </p>
          </div>
          <div className="rounded-2xl border border-sun-300 bg-sun-100/50 p-3 text-xs leading-6 text-ink/80">
            <p className="font-bold">اعرف حدود التخزين</p>
            <ul className="mt-1 list-disc space-y-1 pr-4">
              <li>تقدمك مربوط بالمتصفح ده وبالرابط ده بالظبط.</li>
              <li>مش بيتنقل تلقائيًا لجهاز تاني ولا لمتصفح تاني ولا لرابط تاني.</li>
              <li>لو مسحت بيانات الموقع، أو استخدمت تصفح خاص، التقدم بيضيع.</li>
              <li>تقدر تصدّر نسخة احتياطية من هنا في أي وقت.</li>
            </ul>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" icon="download" onClick={exportData}>
              صدّر نسخة احتياطية
            </Button>
            <Button variant="ghost" icon="upload" onClick={() => fileRef.current?.click()}>
              استورد نسخة
            </Button>
            <input
              ref={fileRef}
              type="file"
              accept="application/json"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void importData(file);
                e.target.value = "";
              }}
            />
            <Button variant="ghost" icon="trash" className="text-red-700" onClick={() => setConfirmReset(true)}>
              ابدأ من الأول
            </Button>
          </div>
          {importMsg ? <p className="text-xs font-bold text-brand-700">{importMsg}</p> : null}
        </div>
      </Card>

      <Card id="media">
        <SectionTitle title="المحتوى المرئي والتوثيق" subtitle="مبدأ التطبيق: مفيش اختراع إشارات" />
        <div className="space-y-3 text-sm leading-7 text-ink/85">
          <p>{mediaConfig.policy}</p>
          <div className="flex flex-wrap gap-2">
            <Badge tone={verifiedCount() > 0 ? "leaf" : "sun"}>
              صور موثّقة: {verifiedCount()}
            </Badge>
            <Badge tone="neutral">لغة الإشارة: {mediaConfig.signLanguage}</Badge>
          </div>
          <div className="rounded-2xl bg-surface p-3">
            <p className="text-xs font-bold">مصادر الصور</p>
            <ul className="mt-2 space-y-2">
              {(mediaConfig.sources || []).map((source) => {
                const count = Object.values(mediaConfig.verified).filter((v) => v.source === source.key).length;
                const unit =
                  count >= 3 && count <= 10
                    ? source.unitPlural || source.unit || "صورة"
                    : source.unit || "صورة";
                return (
                  <li key={source.key} className="text-xs leading-6 text-muted">
                    <a
                      href={source.url}
                      target="_blank"
                      rel="noreferrer"
                      className="font-bold text-brand-700 underline underline-offset-4"
                    >
                      {source.name}
                    </a>
                    <span className="mr-1 text-ink/70"> — {count} {unit}</span>
                    <span className="block">{source.note}</span>
                    <span className="block text-[11px]">الترخيص: {source.license}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="rounded-2xl bg-surface p-3">
            <p className="text-xs font-bold">خطوات إضافة صورة موثّقة (بدون تعديل كود)</p>
            <ol className="mt-2 list-decimal space-y-1 pr-4 text-xs leading-6 text-muted">
              {mediaConfig.verificationSteps.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ol>
          </div>
          <p className="text-xs text-muted">
            الملف المسؤول: <code className="rounded bg-white px-1">data/media-config.json</code>، والصورة بتتحط في{" "}
            <code className="rounded bg-white px-1">public/media/signs/</code> بنفس اسم المعرّف.
          </p>
        </div>
      </Card>

      <Card>
        <SectionTitle title="عن التطبيق" />
        <div className="space-y-2 text-xs leading-6 text-muted">
          <p>إشارة — منصة تعلم لغة الإشارة المصرية. النسخة ١.٠.</p>
          <p>
            التطبيق بيشتغل من غير إنترنت بعد أول زيارة، ومن غير حساب. لو عايز تعرف إزاي تضيف مزامنة بين الأجهزة، فيه ملف README فيه
            المسار الكامل.
          </p>
          <p className="flex items-center gap-1">
            <DynamicIcon name="shield" className="h-4 w-4 text-mint-600" />
            مفيش تتبع ولا تحليلات ولا إرسال بيانات لأي سيرفر.
          </p>
        </div>
      </Card>

      <Modal open={confirmReset} onClose={() => setConfirmReset(false)} title="تبدأ من الأول؟">
        <p className="text-sm leading-7 text-muted">
          ده هيمسح كل تقدمك على المتصفح ده: الدروس، الكلمات، الاختبارات، الإنجازات، والملاحظات. مفيش رجوع بعد كده إلا لو عندك نسخة
          احتياطية.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            variant="ghost"
            className="text-red-700"
            icon="trash"
            onClick={() => {
              actions.reset();
              setConfirmReset(false);
            }}
          >
            أيوه امسح كل حاجة
          </Button>
          <Button variant="ghost" onClick={() => setConfirmReset(false)}>
            لأ، رجعني
          </Button>
        </div>
      </Modal>
    </div>
  );
}
