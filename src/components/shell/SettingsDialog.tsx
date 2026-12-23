"use client";

import { useRef, useState } from "react";
import { Download, Trash, Upload } from "lucide-react";
import { getLessonMeta } from "@/content/catalog";
import { campusCompletion } from "@/lib/progress";
import { usePreferencesStore, type HomeView, type ViewMode } from "@/stores/preferences";
import { useProgressStore } from "@/stores/progress";
import { useUiStore } from "@/stores/ui";
import type { ThemePreference } from "@/lib/theme";
import { Dialog } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { SegmentedControl } from "@/components/ui/SegmentedControl";
import { Switch } from "@/components/ui/Switch";
import { CampusMeter } from "@/components/metrics/ProgressRing";
import { TrackIcon } from "@/components/icons/TrackIcon";
import { SignalBadge } from "@/components/badges/SignalBadge";
import { LearnerNameInput } from "@/components/completion/LearnerNameInput";
import { SourcePackage } from "./SourcePackage";

const icon = { size: 16, strokeWidth: 1.5, absoluteStrokeWidth: true, "aria-hidden": true } as const;

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 py-3">
      <div className="min-w-0">
        <p className="type-label text-text-primary">{label}</p>
        {hint && <p className="type-body-s text-text-secondary">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

/** The name printed on the completion record: self-declared, kept in this browser, never verified. */
function LearnerNameField() {
  return (
    <section aria-labelledby="settings-record" className="mt-6">
      <h3 id="settings-record" className="pb-2 type-overline text-text-secondary">
        Completion record
      </h3>
      <label htmlFor="settings-learner-name" className="type-label text-text-primary">
        Name on your record
      </label>
      <LearnerNameInput id="settings-learner-name" describedBy="settings-learner-name-hint" placeholder="Optional" />
      <p id="settings-learner-name-hint" className="mt-1 type-body-s text-text-secondary">
        Printed on your completion record and PDF. You enter it yourself and nobody verifies it. It is stored only in this browser. The PDF prints Latin letters, numbers and common punctuation.
      </p>
    </section>
  );
}

/**
 * Settings — Visual Bible 12.4 and 14.7: theme, view, home view, opt-in Predict accuracy, and
 * local progress with Export, Import, and Reset (reset asks first). Also the shift log (12.3), the name on the
 * completion record, and the source code download.
 */
export function SettingsDialog() {
  const open = useUiStore((s) => s.settingsOpen);
  const setOpen = useUiStore((s) => s.setSettingsOpen);
  const prefs = usePreferencesStore();
  const lessons = useProgressStore((s) => s.lessons);
  const shiftLog = useProgressStore((s) => s.shiftLog);
  const inspectionLog = useProgressStore((s) => s.inspectionLog);
  const file = useRef<HTMLInputElement>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [message, setMessage] = useState<{ signal: "success" | "danger"; text: string } | null>(null);
  const campus = campusCompletion(lessons);

  const close = () => {
    setOpen(false);
    setConfirmReset(false);
    setMessage(null);
  };

  const exportProgress = () => {
    const blob = new Blob([useProgressStore.getState().exportProgress()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "databricks-by-design-progress.json";
    a.click();
    URL.revokeObjectURL(url);
    setMessage({ signal: "success", text: "Progress exported." });
  };

  const importProgress = async (f: File | undefined) => {
    if (!f) return;
    const result = useProgressStore.getState().importProgress(await f.text());
    setMessage(result.ok ? { signal: "success", text: "Progress imported." } : { signal: "danger", text: result.error });
    if (file.current) file.current.value = "";
  };

  const matched = inspectionLog.filter((e) => e.matched).length;

  return (
    <Dialog open={open} onClose={close} title="Settings" description="Stored on this device. No account needed." width={600}>
      <div className="px-6 pb-6">
        <section aria-labelledby="settings-appearance" className="divide-y divide-border-subtle">
          <h3 id="settings-appearance" className="pt-4 pb-1 type-overline text-text-secondary">
            Appearance
          </h3>
          <Row label="Theme" hint="Follows your system unless you choose.">
            <SegmentedControl<ThemePreference>
              label="Theme"
              value={prefs.theme}
              onChange={prefs.setTheme}
              options={[
                { value: "system", label: "System" },
                { value: "light", label: "Light" },
                { value: "dark", label: "Dark" },
              ]}
            />
          </Row>
          <Row label="Scene view" hint="Carries across steps and lessons.">
            <SegmentedControl<ViewMode>
              label="Scene view"
              value={prefs.view}
              onChange={prefs.setView}
              options={[
                { value: "factory", label: "Factory" },
                { value: "technical", label: "Technical" },
              ]}
            />
          </Row>
          <Row label="Home">
            <SegmentedControl<HomeView>
              label="Home view"
              value={prefs.homeView}
              onChange={prefs.setHomeView}
              options={[
                { value: "campus", label: "Campus map" },
                { value: "list", label: "List" },
              ]}
            />
          </Row>
        </section>

        <LearnerNameField />

        <section aria-labelledby="settings-progress" className="mt-6">
          <h3 id="settings-progress" className="pb-3 type-overline text-text-secondary">
            Progress
          </h3>
          <CampusMeter complete={campus.complete} total={campus.total} />
          <p className="mt-2 type-body-s text-text-secondary">
            Your learning progress is saved in this browser. It will remain available when you return using the same browser, but it will not automatically synchronize across devices.
          </p>
          <div className="mt-4 flex flex-wrap gap-2">
            <Button leading={<Download {...icon} />} onClick={exportProgress}>
              Export progress
            </Button>
            <Button leading={<Upload {...icon} />} onClick={() => file.current?.click()}>
              Import progress
            </Button>
            <input
              ref={file}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => void importProgress(e.target.files?.[0])}
            />
            {!confirmReset ? (
              <Button leading={<Trash {...icon} />} onClick={() => setConfirmReset(true)}>
                Reset progress
              </Button>
            ) : (
              <span className="flex flex-wrap items-center gap-2" role="group" aria-label="Confirm reset">
                <span className="type-body-s text-text-primary">Reset all progress? This can’t be undone.</span>
                <Button size="sm" onClick={() => setConfirmReset(false)}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    useProgressStore.getState().resetProgress();
                    setConfirmReset(false);
                    setMessage({ signal: "success", text: "Progress reset." });
                  }}
                >
                  Reset
                </Button>
              </span>
            )}
          </div>
          {message && (
            <p className="mt-3" role="status">
              <SignalBadge signal={message.signal}>{message.text}</SignalBadge>
            </p>
          )}
        </section>

        <section aria-labelledby="settings-logs" className="mt-6">
          <h3 id="settings-logs" className="pb-2 type-overline text-text-secondary">
            Shift log
          </h3>
          {shiftLog.length === 0 ? (
            <p className="type-body-s text-text-secondary">Completed lessons appear here.</p>
          ) : (
            <ol className="flex flex-col gap-1.5">
              {[...shiftLog]
                .reverse()
                .slice(0, 8)
                .map((entry) => {
                  const lesson = getLessonMeta(entry.slug);
                  if (!lesson) return null;
                  return (
                    <li key={`${entry.slug}-${entry.completedAt}`} className="grid grid-cols-[88px_16px_1fr_auto] items-center gap-2">
                      <span className="type-mono-s text-text-secondary">{entry.completedAt.slice(0, 10)}</span>
                      <TrackIcon trackId={lesson.trackId} size={16} className="text-text-secondary" />
                      <span className="truncate type-body-s text-text-primary">
                        {lesson.code} · {lesson.title}
                      </span>
                      <span className="type-mono-xs text-text-secondary">{entry.stepCount} steps</span>
                    </li>
                  );
                })}
            </ol>
          )}
          <div className="mt-4 border-t border-border-subtle pt-1">
            <Switch
              label="Show Predict accuracy in the inspection log"
              checked={prefs.showPredictAccuracy}
              onChange={prefs.setShowPredictAccuracy}
            />
            <p className="type-body-s text-text-secondary">
              Inspection log: {inspectionLog.length} prediction{inspectionLog.length === 1 ? "" : "s"}
              {prefs.showPredictAccuracy && inspectionLog.length > 0 ? ` · ${matched} matched the outcome` : ""}.
            </p>
          </div>
        </section>

        <SourcePackage />
      </div>
    </Dialog>
  );
}
