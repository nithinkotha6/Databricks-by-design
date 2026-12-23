"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import { RotateCcw, SkipForward } from "lucide-react";
import { routes } from "@/lib/routes";
import { DURATION, FPS, STILL_T, filmFrame, type FilmFacts } from "@/lib/film";
import { useCompletion } from "@/lib/completion/useCompletion";
import { useCompletionUi } from "@/stores/completion";

const STAGE_W = 1920;
const STAGE_H = 1080;
const IDLE_MS = 2800;

const reducedQuery = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (cb: () => void) => {
  const mq = window.matchMedia(reducedQuery);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** The full-screen completion film. Mounted once; renders only while the learner has it open. */
export function CompletionFilm() {
  return useCompletionUi((s) => s.filmOpen) ? <FilmStage /> : null;
}

function FilmStage() {
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const skip = useRef<HTMLButtonElement>(null);
  const paused = useRef(false);
  const [ended, setEnded] = useState(false);
  const [idle, setIdle] = useState(false);
  const [run, setRun] = useState(0);
  const [fit, setFit] = useState({ k: 1, x: 0, y: 0 });
  const reduced = useSyncExternalStore(subscribeReduced, () => window.matchMedia(reducedQuery).matches, () => false);
  const finished = ended || reduced;
  const { record, completion } = useCompletion();
  const router = useRouter();
  const pathname = usePathname();

  const facts = useMemo<FilmFacts>(
    () => ({ tracks: record?.tracksTotal ?? completion.tracksTotal, lessons: record?.lessonsTotal ?? completion.lessonsTotal, steps: record?.stepsTotal ?? completion.stepsTotal }),
    [record, completion],
  );
  const factsRef = useRef(facts);
  useEffect(() => {
    factsRef.current = facts;
  }, [facts]);

  const close = useCallback(() => {
    useCompletionUi.getState().closeFilm();
    if (pathname !== routes.completion()) router.push(routes.completion());
  }, [pathname, router]);
  const closeRef = useRef(close);
  useEffect(() => {
    closeRef.current = close;
  }, [close]);

  // Full screen where the browser allows it; always a fixed overlay.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let entered = false;
    const onFullscreen = () => {
      if (document.fullscreenElement) entered = true;
      else if (entered) closeRef.current();
    };
    document.addEventListener("fullscreenchange", onFullscreen);
    el.requestFullscreen?.().catch(() => undefined);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    skip.current?.focus();
    return () => {
      document.removeEventListener("fullscreenchange", onFullscreen);
      document.body.style.overflow = overflow;
      if (document.fullscreenElement) void document.exitFullscreen().catch(() => undefined);
    };
  }, []);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const measure = () => {
      const { width, height } = el.getBoundingClientRect();
      const k = Math.min(width / STAGE_W, height / STAGE_H);
      setFit({ k, x: (width - STAGE_W * k) / 2, y: (height - STAGE_H * k) / 2 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // The film clock: 24 frames a second, the speed it was cut at. Under reduced motion it is the hero still.
  useEffect(() => {
    const el = frame.current;
    if (!el) return;
    const draw = (t: number) => {
      el.innerHTML = filmFrame(t, factsRef.current);
    };
    if (reduced) {
      draw(STILL_T);
      return;
    }
    let raf = 0;
    let t = 0;
    let last = performance.now();
    let drawn = -1;
    const tick = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      if (!paused.current && !document.hidden) t = Math.min(DURATION, t + dt);
      const index = Math.floor(t * FPS);
      if (index !== drawn) {
        drawn = index;
        draw(index / FPS);
      }
      if (t >= DURATION) return setEnded(true);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced, run]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const wake = () => {
      setIdle(false);
      clearTimeout(timer);
      timer = setTimeout(() => setIdle(true), IDLE_MS);
    };
    wake();
    window.addEventListener("pointermove", wake);
    window.addEventListener("keydown", wake);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("keydown", wake);
    };
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeRef.current();
      } else if (e.key === " " && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        paused.current = !paused.current;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const quiet = idle && !finished;
  const pill = "inline-flex h-9 items-center gap-2 rounded-2 border border-white/30 bg-black/45 px-4 type-label text-white transition-opacity duration-160 hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white";
  const replay = () => {
    setEnded(false);
    setRun((n) => n + 1);
  };

  return (
    <div
      ref={root}
      role="dialog"
      aria-modal="true"
      aria-label="Completion film"
      className="fixed inset-0 z-[200] overflow-hidden bg-black text-white"
      style={{ cursor: quiet ? "none" : undefined }}
    >
      <div aria-hidden="true" style={{ position: "absolute", left: fit.x, top: fit.y, width: STAGE_W, height: STAGE_H, transform: `scale(${fit.k})`, transformOrigin: "0 0", contain: "strict", overflow: "hidden" }}>
        <div ref={frame} style={{ position: "relative", width: STAGE_W, height: STAGE_H }} />
      </div>
      <p className="sr-only">
        The campus lights up, building by building, as the answer reaches the business. Press Escape to skip to your record.
      </p>

      <div className="absolute top-4 right-4 transition-opacity duration-300" style={{ opacity: quiet ? 0 : 1 }}>
        <button ref={skip} type="button" className={pill} onClick={close}>
          {finished ? "View your record" : "Skip"}
          <SkipForward size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
        </button>
      </div>
      {ended && !reduced && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2">
          <button type="button" className={pill} onClick={replay}>
            <RotateCcw size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
            Replay
          </button>
        </div>
      )}
    </div>
  );
}
