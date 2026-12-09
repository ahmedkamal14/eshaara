import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <p className="text-5xl font-extrabold text-brand-600">٤٠٤</p>
      <h1 className="mt-3 text-xl font-extrabold">الصفحة دي مش موجودة</h1>
      <p className="mt-2 text-sm leading-7 text-muted">
        ممكن الرابط قديم أو فيه غلطة. تقدر ترجع للرئيسية أو تبدأ من المنهج على طول.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link href="/" className="btn-primary">
          الرئيسية
        </Link>
        <Link href="/learn" className="btn-ghost">
          المنهج
        </Link>
      </div>
    </div>
  );
}
