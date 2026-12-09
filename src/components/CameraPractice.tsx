"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Modal, Toggle } from "@/components/ui";
import { DynamicIcon } from "@/components/icons";
import { useStore } from "@/lib/store";

export function CameraPractice({
  word,
  wordId,
  onClose,
}: {
  word: string;
  wordId?: string;
  onClose: () => void;
}) {
  const { state, actions } = useStore();
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [counting, setCounting] = useState<number | null>(null);
  const [rounds, setRounds] = useState(0);
  const [consent, setConsent] = useState(state.cameraConsent);

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    };
  }, []);

  async function start() {
    setError(null);
    actions.setCameraConsent(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => undefined);
      }
    } catch {
      setError("المتصفح مش قادر يفتح الكاميرا. اتأكد إنك سامح للموقع بالكاميرا، وإن مفيش تطبيق تاني شغال عليها.");
    }
  }

  function stop() {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
  }

  function startRound() {
    setCounting(3);
  }

  useEffect(() => {
    if (counting === null) return;
    if (counting === 0) {
      setCounting(null);
      setRounds((r) => r + 1);
      return;
    }
    const t = window.setTimeout(() => setCounting((c) => (c === null ? null : c - 1)), 900);
    return () => window.clearTimeout(t);
  }, [counting]);

  return (
    <Modal open onClose={() => { stop(); onClose(); }} title="تمرين قدام الكاميرا">
      <div className="space-y-3">
        <p className="text-xs leading-6 text-muted">
          التمرين ده للمران الشخصي بس. التطبيق <span className="font-bold text-ink">مش بيتعرف على الإشارة</span> ومش بيقولك لو صح أو غلط،
          لأن مفيش نموذج موثّق للتعرف على لغة الإشارة المصرية. انت اللي بتحكم على نفسك، والصح إنك تراجع مع مختص.
        </p>

        {!consent ? (
          <Toggle
            checked={consent}
            onChange={(v) => {
              setConsent(v);
              if (!v) stop();
            }}
            label="أوافق أفتح الكاميرا للتمرين"
            hint="الكاميرا بتشتغل على جهازك بس، ومفيش أي فيديو بيتبعت أو بيتخزن."
          />
        ) : null}

        <div className="relative overflow-hidden rounded-2xl border border-line bg-ink/90">
          <video
            ref={videoRef}
            muted
            playsInline
            className="h-56 w-full scale-x-[-1] object-cover"
            aria-label="معاينة الكاميرا"
          />
          {counting !== null ? (
            <div className="absolute inset-0 grid place-items-center bg-ink/40 text-5xl font-extrabold text-white">{counting}</div>
          ) : null}
          {!streamRef.current && !error ? (
            <div className="absolute inset-0 grid place-items-center text-center text-xs text-white/80">
              الكاميرا مقفولة لحد ما توافق وتدوس «افتح الكاميرا»
            </div>
          ) : null}
        </div>

        {error ? <p className="rounded-2xl bg-red-50 p-3 text-xs leading-6 text-red-700">{error}</p> : null}

        <div className="flex flex-wrap gap-2">
          {!streamRef.current ? (
            <Button icon="camera" onClick={start} disabled={!consent}>
              افتح الكاميرا
            </Button>
          ) : (
            <>
              <Button icon="play" onClick={startRound} disabled={counting !== null}>
                ابدأ جولة ({rounds})
              </Button>
              <Button variant="ghost" onClick={stop}>
                اقفل الكاميرا
              </Button>
            </>
          )}
          <Button variant="ghost" onClick={() => actions.recordPractice(wordId ?? state.recentWords[0] ?? "practice", true)}>
            سجّل تمرين
          </Button>
        </div>

        <div className="rounded-2xl bg-surface p-3 text-xs leading-6 text-muted">
          <p className="font-bold text-ink">تمرين مقترح: «{word}»</p>
          <ol className="mt-1 list-decimal space-y-1 pr-4">
            <li>شوف الصورة الموثّقة (لو متاحة) أو افتح الدرس.</li>
            <li>قف قدام المراية أو الكاميرا وجرب ٥ مرات ببطء.</li>
            <li>لاحظ تعبير وشك، مش إيدك بس.</li>
            <li>لو عندك صاحب أصم أو مدرّس، اعرض عليه واطلب تصحيح.</li>
          </ol>
          <p className="mt-2 flex items-center gap-1">
            <DynamicIcon name="info" className="h-3.5 w-3.5" />
            الكاميرا مش بتسجل ومفيش فيديو بيطلع من الجهاز.
          </p>
        </div>
      </div>
    </Modal>
  );
}
