import { animate, motionValue, type AnimationPlaybackControls, type MotionValue } from "framer-motion";
import type { Speed } from "@/lib/tokens/motion";

/**
 * Step playback — Visual Bible 7.5. Every step is a deterministic, scrubbable timeline in
 * milliseconds. Scenes are pure functions of the playhead `t` (a Framer Motion MotionValue),
 * so replay, reset, beat stepping, and scrubbing all come for free.
 *
 * A beat may carry a `gate`: the learner's action (e.g. "seal"). Playback holds at the gate's
 * start until the action releases it (Visual Bible 9.2 row 18).
 */
export interface BeatDef {
  id: string;
  label: string;
  /** Start time in ms at 1×. */
  at: number;
  /** Learner action this beat waits for before it plays. */
  gate?: string;
  /** ▶ may release this gate too (the action is the transport's as well as the learner's). */
  soft?: boolean;
}

export interface StepScript {
  duration: number;
  beats: BeatDef[];
  speeds: Speed[];
  /** Start playing when the step opens (after the camera settles). Default true. */
  autoplay?: boolean;
}

export type PlayerEvent = "state" | "reset";

export class Player {
  readonly t: MotionValue<number> = motionValue(0);
  script: StepScript | null = null;
  playing = false;
  ended = false;
  speed: Speed = 1;
  waiting: string | null = null;
  reduced = false;
  private released = new Set<string>();
  /** Released gates that survive Reset (a locked-in Predict stays answered). */
  private sticky = new Set<string>();
  private controls: AnimationPlaybackControls | null = null;
  private listeners = new Set<(e: PlayerEvent) => void>();

  constructor(readonly id = "") {}

  setReduced(reduced: boolean) {
    this.reduced = reduced;
  }

  subscribe(fn: (e: PlayerEvent) => void) {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  }

  private emit(e: PlayerEvent) {
    this.listeners.forEach((fn) => fn(e));
  }

  load(script: StepScript | null) {
    this.stop();
    this.script = script;
    this.released.clear();
    this.sticky.clear();
    this.waiting = null;
    this.ended = false;
    this.t.jump(0);
    this.emit("state");
  }

  isReleased(gate: string) {
    return this.released.has(gate);
  }

  /** The next time playback must stop at: an unreleased gate after `from`, or the end. */
  holdAfter(from: number) {
    const s = this.script;
    if (!s) return 0;
    const gate = s.beats.find((b) => b.gate && !this.released.has(b.gate) && b.at >= from - 0.5);
    return gate ? gate.at : s.duration;
  }

  private gateAt(time: number) {
    return this.script?.beats.find((b) => b.gate && !this.released.has(b.gate) && Math.abs(b.at - time) < 1) ?? null;
  }

  /** Play to the next unreleased gate. `releaseSoft`: the learner pressed ▶, which also releases a soft gate. */
  play(opts: { releaseSoft?: boolean } = {}) {
    const s = this.script;
    if (!s || this.playing) return;
    if (this.waiting && opts.releaseSoft) {
      const beat = s.beats.find((b) => b.gate === this.waiting);
      if (beat?.soft) this.released.add(beat.gate!);
    }
    let from = this.t.get();
    if (from >= s.duration - 1) {
      from = 0;
      this.t.jump(0);
    }
    const to = this.holdAfter(from);
    if (to <= from + 0.5) {
      this.settleAt(to);
      return;
    }
    this.playing = true;
    this.ended = false;
    this.waiting = null;
    this.emit("state");
    if (this.reduced) {
      this.t.jump(to);
      this.playing = false;
      this.settleAt(to);
      return;
    }
    this.controls = animate(this.t, to, {
      duration: (to - from) / 1000 / this.speed,
      ease: "linear",
      onComplete: () => {
        this.controls = null;
        this.playing = false;
        this.settleAt(to);
      },
    });
  }

  private settleAt(time: number) {
    const s = this.script;
    if (!s) return;
    const gate = this.gateAt(time);
    this.waiting = gate?.gate ?? null;
    this.ended = !gate && time >= s.duration - 1;
    this.emit("state");
  }

  pause() {
    if (!this.playing) return;
    this.stop();
    this.emit("state");
  }

  private stop() {
    this.controls?.stop();
    this.controls = null;
    this.playing = false;
  }

  toggle() {
    if (this.playing) this.pause();
    else this.play();
  }

  /** Jump to a time, clamped at the first unreleased gate; playback pauses. */
  seek(time: number) {
    if (!this.script) return;
    this.stop();
    const clamped = Math.max(0, Math.min(time, this.firstGateTime()));
    this.t.jump(clamped);
    this.settleAt(clamped);
  }

  private firstGateTime() {
    const s = this.script!;
    const gate = s.beats.find((b) => b.gate && !this.released.has(b.gate));
    return gate ? gate.at : s.duration;
  }

  beatIndexAt(time: number) {
    const beats = this.script?.beats ?? [];
    let i = -1;
    beats.forEach((b, k) => {
      if (b.at <= time + 0.5) i = k;
    });
    return i;
  }

  stepBeat(delta: 1 | -1) {
    const s = this.script;
    if (!s || !s.beats.length) return;
    const now = this.t.get();
    const i = this.beatIndexAt(now);
    if (delta > 0) {
      const next = s.beats[i + 1];
      this.seek(next ? next.at : s.duration);
    } else {
      const start = i >= 0 ? s.beats[i].at : 0;
      const target = now - start > 30 ? start : i > 0 ? s.beats[i - 1].at : 0;
      this.seek(target);
    }
  }

  setSpeed(speed: Speed) {
    this.speed = speed;
    if (this.playing) {
      this.stop();
      this.play();
    } else this.emit("state");
  }

  /** The learner did the gated action: mark it done and continue. */
  release(gate: string, opts: { autoplay?: boolean; sticky?: boolean } = {}) {
    const { autoplay = true, sticky = false } = opts;
    this.released.add(gate);
    if (sticky) this.sticky.add(gate);
    if (this.waiting === gate) this.waiting = null;
    if (autoplay) {
      this.stop();
      this.play();
    } else this.emit("state");
  }

  /** Back to the step's start state (Visual Bible 11.6: R). */
  reset() {
    this.stop();
    this.released = new Set(this.sticky);
    this.waiting = null;
    this.ended = false;
    this.t.jump(0);
    this.emit("reset");
    this.emit("state");
  }

  /** Reset and play from the start (Replay). */
  replay() {
    this.reset();
    this.play();
  }
}
