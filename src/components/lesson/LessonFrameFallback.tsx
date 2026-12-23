import { SceneGround } from "./SceneGround";

/**
 * Lesson frame while a lesson loads (the App Shell for lesson routes): the scene card shows the
 * zone floor's outline and never a spinner (Visual Bible 9.2 row 16); the panel keeps its frame.
 */
export function LessonFrameFallback() {
  return (
    <div className="mx-auto grid w-full max-w-[1600px] gap-3 px-4 py-4 sm:gap-4 sm:px-6 md:h-[calc(100dvh-56px)] md:min-h-[640px] md:grid-cols-12 md:py-6 lg:gap-6 lg:px-8">
      <div className="flex min-h-0 flex-col overflow-hidden rounded-4 border border-border-default md:col-span-7 lg:col-span-8">
        <div className="relative aspect-[16/10] shrink-0 md:aspect-auto md:min-h-0 md:flex-1">
          <SceneGround />
        </div>
        <div className="h-20 shrink-0 border-t border-border-default bg-surface-panel" />
      </div>
      <div className="flex min-h-[320px] flex-col gap-3 rounded-4 border border-border-default bg-surface-panel p-6 md:col-span-5 lg:col-span-4">
        <span className="h-4 w-40 rounded-1 bg-surface-sunk" />
        <span className="h-8 w-72 max-w-full rounded-1 bg-surface-sunk" />
        <span className="h-5 w-24 rounded-1 bg-surface-sunk" />
      </div>
    </div>
  );
}
