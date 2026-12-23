"use client";

import {
  createContext,
  memo,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { DUR, sec } from "@/lib/tokens/motion";
import { Camera } from "@/sim/camera";
import { Player } from "@/sim/player";
import { SimContext, ViewContext, type SimContextValue } from "@/sim/context";
import { useHoverStore } from "@/sim/hover";
import { Stage, World } from "@/sim/Stage";
import type { Station } from "@/sim/iso";
import { useLessonSessionStore, type Playback, type SessionDriver } from "@/stores/lesson-session";
import { usePreferencesStore } from "@/stores/preferences";
import { Legend, ZoneSign } from "@/components/lesson/SceneOverlays";
import { useLessonModule } from "./registry";
import type { LessonModule, StepDef } from "./types";

const HOME: Station = { fc: 22, fr: 20, s: 0.25, cx: 487, cy: 438 };

interface RuntimeValue {
  lessonModule: LessonModule | null;
  def: StepDef | null;
  n: number;
  /** The step's leave sequence is playing (e.g. the rewind). */
  leaving: boolean;
  /** The step's Predict is answered (true when it has none). */
  predictLocked: boolean;
  lockPredict: () => void;
  /** Plays the step's leave sequence before a forward move; false while one is already running. */
  beforeNavigate: (to: number) => Promise<boolean>;
}

const RuntimeContext = createContext<RuntimeValue>({
  lessonModule: null,
  def: null,
  n: 1,
  leaving: false,
  predictLocked: true,
  lockPredict: () => {},
  beforeNavigate: async () => true,
});

export const useLessonRuntime = () => useContext(RuntimeContext);

/**
 * Lesson runtime — the bridge between the lesson frame and a lesson module. For each step it
 * loads the step's script into a fresh player, attaches that player to the session store as
 * the transport's driver, flies the camera to the step's station, and autoplays to the first
 * learner gate. It holds the shared simulation context (view, ambient, hover, camera).
 */
export function LessonRuntime({ slug, n, children }: { slug: string; n: number; children: ReactNode }) {
  const lessonModule = useLessonModule(slug);
  const def = lessonModule?.steps[n - 1] ?? null;
  const reduced = !!useReducedMotion();
  const view = usePreferencesStore((s) => s.view);
  const predictPending = useLessonSessionStore((s) => s.predictPending);
  const drawerOpen = useLessonSessionStore((s) => s.drawerOpen);

  // One player per step visit: a revisit starts fresh, and an exiting scene keeps its own playhead.
  const player = useMemo(() => new Player(`${slug}/${n}`), [slug, n]);
  const [camera] = useState(() => new Camera(HOME));
  const svgRef = useRef<SVGSVGElement | null>(null);
  const placed = useRef<Player | null>(null);
  const navigating = useRef(false);
  const [pausedBy, setPausedBy] = useState<Player | null>(null);
  const [leavingBy, setLeavingBy] = useState<Player | null>(null);
  const leaving = leavingBy === player;
  const ambient = !reduced && !predictPending && !drawerOpen && pausedBy !== player;

  const gate = def?.predictGate;
  const subscribe = useCallback((fn: () => void) => player.subscribe(() => fn()), [player]);
  const predictLocked = useSyncExternalStore(
    subscribe,
    () => !gate || player.isReleased(gate),
    () => !gate,
  );

  useEffect(() => player.setReduced(reduced), [player, reduced]);

  const driver = useMemo<SessionDriver>(
    () => ({
      togglePlay: () => {
        if (player.playing) {
          player.pause();
          setPausedBy(player);
        } else {
          setPausedBy(null);
          player.play({ releaseSoft: true });
        }
      },
      stepBeat: (delta) => player.stepBeat(delta),
      seek: (p) => player.seek(p * (player.script?.duration ?? 0)),
      reset: () => {
        setPausedBy(null);
        player.reset();
        if (!gate || player.isReleased(gate)) player.play();
      },
      setSpeed: (speed) => player.setSpeed(speed),
    }),
    [player, gate],
  );

  // Reflect the player into the session store (transport, stepper scrubber, Predict freeze).
  useEffect(() => {
    if (!lessonModule) return;
    const sync = () => {
      const playback: Playback = player.playing ? "playing" : player.ended ? "ended" : player.t.get() > 0 ? "paused" : "idle";
      useLessonSessionStore.setState({ playback, speed: player.speed, waiting: player.waiting });
      if (gate && player.waiting === gate) useLessonSessionStore.getState().setPredictPending(true);
    };
    const off = player.subscribe((e) => {
      if (e === "reset") lessonModule.resetStep(n);
      sync();
    });
    const offT = player.t.on("change", (v) => {
      const d = player.script?.duration;
      if (d) useLessonSessionStore.setState({ progress: Math.min(1, v / d) });
    });
    return () => {
      off();
      offT();
    };
  }, [player, lessonModule, n, gate]);

  // Step entry: fresh state, the script, the driver, the camera, then autoplay.
  useEffect(() => {
    if (!lessonModule || !def) return;
    let live = true;
    lessonModule.resetStep(n);
    player.load(def.script);
    const { beats, duration, speeds } = def.script;
    const session = useLessonSessionStore.getState();
    session.enterStep(
      `${slug}/${n}`,
      { beats: beats.map((b) => b.label), beatStarts: beats.map((b) => b.at / duration), speeds },
      !!gate && beats.some((b) => b.gate === gate && b.at === 0),
    );
    session.attachDriver(driver);
    // The first step shown places the camera; later steps fly there (StrictMode re-runs keep the same player).
    placed.current ??= player;
    const instant = placed.current === player;
    if (!instant && def.revisitFrom) player.seek(def.revisitFrom);
    camera.flyTo(def.station, { instant, reduced: player.reduced }).then(() => {
      if (live && def.script.autoplay !== false) player.play();
    });
    return () => {
      live = false;
      player.pause();
      useLessonSessionStore.getState().detachDriver(driver);
    };
  }, [lessonModule, def, n, slug, player, camera, driver, gate]);

  const lockPredict = useCallback(() => {
    if (!gate) return;
    useLessonSessionStore.getState().setPredictPending(false);
    player.release(gate, { sticky: true, autoplay: player.playing || player.waiting === gate });
  }, [gate, player]);

  const beforeNavigate = useCallback(
    async (to: number) => {
      if (!def?.leave || to !== n + 1) return true;
      if (navigating.current) return false;
      navigating.current = true;
      try {
        await def.leave({
          reduced: player.reduced,
          setLeaving: (on) => setLeavingBy(on ? player : null),
          release: (g) => player.release(g),
          isReleased: (g) => player.isReleased(g),
          wait: (ms) => new Promise((resolve) => window.setTimeout(resolve, player.reduced ? 0 : ms)),
          player,
          camera,
        });
      } finally {
        navigating.current = false;
      }
      return true;
    },
    [def, n, player, camera],
  );

  const sim = useMemo<SimContextValue>(
    () => ({
      player,
      camera,
      station: def?.station ?? HOME,
      reduced,
      ambient,
      svgRef,
      showHover: useHoverStore.getState().show,
      hideHover: useHoverStore.getState().hide,
    }),
    [player, camera, def, reduced, ambient],
  );

  const runtime = useMemo<RuntimeValue>(
    () => ({ lessonModule, def, n, leaving, predictLocked, lockPredict, beforeNavigate }),
    [lessonModule, def, n, leaving, predictLocked, lockPredict, beforeNavigate],
  );

  return (
    <RuntimeContext.Provider value={runtime}>
      <ViewContext.Provider value={view}>
        <SimContext.Provider value={sim}>{children}</SimContext.Provider>
      </ViewContext.Provider>
    </RuntimeContext.Provider>
  );
}

/**
 * The scene: the stage with the lesson's persistent base world, and the current step's scene on
 * top. Steps cross-fade; the outgoing scene keeps its own player, so it holds its last frame.
 * Memoized: frame-level re-renders (a view flip, a panel change) must not redraw the world.
 */
export const SceneHost = memo(function SceneHost() {
  const { lessonModule, def, n } = useLessonRuntime();
  const sim = useContext(SimContext);
  if (!lessonModule || !def || !sim) return null;
  const Base = lessonModule.Base;
  const Scene = def.Scene;
  return (
    <Stage label={lessonModule.label}>
      {Base && (
        <World>
          <Base n={n} />
        </World>
      )}
      <AnimatePresence initial={false}>
        <motion.g key={n} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: sec(DUR.base) }}>
          <SimContext.Provider value={sim}>
            <Scene />
          </SimContext.Provider>
        </motion.g>
      </AnimatePresence>
    </Stage>
  );
});

/** Zone sign, legend, and the step's own overlays (clock, facts mini, controls, drawers). */
export const OverlayHost = memo(function OverlayHost({ slug, fallbackZone }: { slug: string; fallbackZone: string }) {
  const { def, n } = useLessonRuntime();
  if (!def) return <ZoneSign zone={fallbackZone} slug={slug} className="absolute top-4 left-4 z-10 max-sm:hidden" />;
  const Overlays = def.Overlays;
  const Zone = def.Zone;
  const LegendView = def.LegendView;
  return (
    <>
      {Zone ? <Zone key={`z${n}`} /> : <ZoneSign zone={def.zone} slug={slug} className="absolute top-4 left-4 z-10 max-sm:hidden" />}
      {LegendView ? (
        <LegendView key={`l${n}`} />
      ) : (
        <Legend key={n} focal={def.legend.focal} context={def.legend.context} className="absolute bottom-4 left-4 z-10 max-md:hidden" />
      )}
      <Overlays key={`o${n}`} />
    </>
  );
});

/** The step's teaching-panel content, or nothing when the lesson has no module yet. */
export function StepPanelContent() {
  const { def, n } = useLessonRuntime();
  if (!def) return null;
  const Panel = def.Panel;
  return <Panel key={n} />;
}
