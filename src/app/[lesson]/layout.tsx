import { Suspense } from "react";
import { notFound } from "next/navigation";
import { getTrack, LESSON_INDEX } from "@/content/catalog";
import { getLesson, getUpNext } from "@/content/lessons";
import { LessonShell } from "@/components/lesson/LessonShell";
import { LessonFrameFallback } from "@/components/lesson/LessonFrameFallback";

/**
 * The lesson frame lives in the layout so it persists across steps: moving from step 3 to 4
 * re-renders the frame in place (Visual Bible 7.4) instead of remounting the scene.
 */
export function generateStaticParams() {
  return LESSON_INDEX.map((l) => ({ lesson: l.slug }));
}

async function LessonLoader({ params, children }: { params: LayoutProps<"/[lesson]">["params"]; children: React.ReactNode }) {
  const { lesson: slug } = await params;
  const lesson = getLesson(slug);
  const track = lesson && getTrack(lesson.trackId);
  if (!lesson || !track) notFound();
  return (
    <LessonShell lesson={lesson} track={track} upNext={getUpNext(slug)}>
      {children}
    </LessonShell>
  );
}

export default function LessonLayout({ children, params }: LayoutProps<"/[lesson]">) {
  return (
    <Suspense fallback={<LessonFrameFallback />}>
      <LessonLoader params={params}>{children}</LessonLoader>
    </Suspense>
  );
}
