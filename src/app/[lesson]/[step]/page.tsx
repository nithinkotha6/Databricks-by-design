import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLessonMeta } from "@/content/catalog";
import { getLesson } from "@/content/lessons";
import { routes } from "@/lib/routes";
import { canonical } from "@/lib/site";

export function generateStaticParams({ params }: { params: { lesson: string } }) {
  const lesson = getLessonMeta(params.lesson);
  return lesson ? Array.from({ length: lesson.stepCount }, (_, i) => ({ step: String(i + 1) })) : [];
}

function parseStep(lessonSlug: string, step: string) {
  const lesson = getLesson(lessonSlug);
  const n = Number(step);
  if (!lesson || !Number.isInteger(n) || String(n) !== step || n < 1 || n > lesson.steps.length) return undefined;
  return { lesson, step: lesson.steps[n - 1] };
}

export async function generateMetadata({ params }: PageProps<"/[lesson]/[step]">): Promise<Metadata> {
  const { lesson, step } = await params;
  const found = parseStep(lesson, step);
  if (!found) return {};
  return {
    title: `${found.lesson.title} · Step ${found.step.n}/${found.lesson.steps.length}`,
    description: `${found.lesson.code} · ${found.step.label}: ${found.step.title.replace(/`/g, "")}`,
    ...canonical(routes.lesson(found.lesson.slug, found.step.n)),
  };
}

/** Validates the step; the frame itself (in the layout) renders it from the URL. */
async function StepGuard({ params }: { params: PageProps<"/[lesson]/[step]">["params"] }) {
  const { lesson, step } = await params;
  if (!parseStep(lesson, step)) notFound();
  return null;
}

export default function StepPage({ params }: PageProps<"/[lesson]/[step]">) {
  // A null fallback keeps step-to-step navigation instant: the persistent frame updates at once.
  return (
    <Suspense fallback={null}>
      <StepGuard params={params} />
    </Suspense>
  );
}
