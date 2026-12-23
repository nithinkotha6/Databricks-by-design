import { animate, motionValue, type AnimationPlaybackControls } from "framer-motion";
import { DUR, EASE, REDUCED, sec } from "@/lib/tokens/motion";
import { lerpStation, type Station } from "./iso";

/**
 * Camera — Visual Bible 5.7. One station per step; the camera holds still within a step and
 * moves only between steps (or on a learner's view control): a pan and zoom along the iso axes
 * over `dur-camera`, never a rotation. Reduced motion: a 200 ms crossfade cut.
 */
export class Camera {
  station: Station;
  /** True while the camera is between stations; screen-space plates hide while it flies. */
  moving = false;
  private from: Station;
  private to: Station;
  private k = motionValue(1);
  private controls: AnimationPlaybackControls | null = null;
  private listeners = new Set<(st: Station) => void>();
  private moveListeners = new Set<(moving: boolean) => void>();

  constructor(initial: Station) {
    this.station = initial;
    this.from = initial;
    this.to = initial;
  }

  subscribe(fn: (st: Station) => void) {
    this.listeners.add(fn);
    fn(this.station);
    return () => void this.listeners.delete(fn);
  }

  onMove(fn: (moving: boolean) => void) {
    this.moveListeners.add(fn);
    return () => void this.moveListeners.delete(fn);
  }

  private set(st: Station) {
    this.station = st;
    this.listeners.forEach((fn) => fn(st));
  }

  private setMoving(moving: boolean) {
    this.moving = moving;
    this.moveListeners.forEach((fn) => fn(moving));
  }

  /** Fly to a station; resolves when the camera has settled. */
  flyTo(target: Station, opts: { instant?: boolean; reduced?: boolean } = {}): Promise<void> {
    this.controls?.stop();
    const same = Math.abs(target.fc - this.station.fc) < 1e-3 && Math.abs(target.fr - this.station.fr) < 1e-3 && Math.abs(target.s - this.station.s) < 1e-4;
    if (opts.instant || same) {
      this.set(target);
      this.to = target;
      this.setMoving(false);
      return Promise.resolve();
    }
    this.from = this.station;
    this.to = target;
    this.setMoving(true);
    if (opts.reduced) {
      // A crossfade cut: the scene host fades; the camera jumps at the midpoint.
      return new Promise((resolve) => {
        window.setTimeout(() => {
          this.set(target);
          this.setMoving(false);
          resolve();
        }, REDUCED.cameraCrossfade / 2);
      });
    }
    this.k.jump(0);
    return new Promise((resolve) => {
      this.controls = animate(this.k, 1, {
        duration: sec(DUR.camera),
        ease: EASE.standard,
        onUpdate: (k) => this.set(lerpStation(this.from, this.to, k)),
        onComplete: () => {
          this.controls = null;
          this.set(this.to);
          this.setMoving(false);
          resolve();
        },
      });
    });
  }
}
