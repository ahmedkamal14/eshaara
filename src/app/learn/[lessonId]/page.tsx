import { lessons } from "@/lib/data";
import { LessonView } from "@/components/LessonView";

export function generateStaticParams() {
  return lessons.map((lesson) => ({ lessonId: lesson.id }));
}

export default function LessonPage({ params }: { params: { lessonId: string } }) {
  return <LessonView lessonId={params.lessonId} />;
}
