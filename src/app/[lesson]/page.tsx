import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { routes } from "@/lib/routes";

/** The bare lesson address only forwards to step 1; the step pages are the ones to index. */
export const metadata: Metadata = { robots: { index: false, follow: true } };

/** `/delta-log` opens the lesson at step 1, Algo Lab style (`/<slug>/1`). */
export default async function LessonIndexPage({ params }: PageProps<"/[lesson]">) {
  const { lesson } = await params;
  redirect(routes.lesson(lesson, 1));
}
