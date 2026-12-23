"use client";

import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { buttonClasses } from "@/components/ui/Button";

/**
 * Written at build time by scripts/build-source-zip.mjs next to the ZIP itself (public/source/). Keep the shape and
 * the folder name in step with that script.
 */
interface SourceManifest {
  zip: string;
  version: string;
  courseVersion: string;
  commit: string | null;
  modified?: boolean;
  files: number;
  bytes: number;
  sha256: string;
}

const FOLDER = "/source";

const isManifest = (v: unknown): v is SourceManifest => {
  const m = v as Partial<SourceManifest> | null;
  return !!m && typeof m.zip === "string" && /^[\w.-]+\.zip$/.test(m.zip) && typeof m.version === "string" && typeof m.files === "number" && typeof m.bytes === "number" && typeof m.sha256 === "string";
};

const size = (bytes: number) => (bytes >= 1048576 ? `${(bytes / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);

/** Settings: one click downloads the complete project as a ZIP, built with this exact copy of the site. */
export function SourcePackage() {
  // undefined: still loading; null: this build has no source package.
  const [info, setInfo] = useState<SourceManifest | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    fetch(`${FOLDER}/manifest.json`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((json: unknown) => alive && setInfo(isManifest(json) ? json : null))
      .catch(() => alive && setInfo(null));
    return () => {
      alive = false;
    };
  }, []);

  return (
    <section aria-labelledby="settings-source" className="mt-6">
      <h3 id="settings-source" className="pb-2 type-overline text-text-secondary">
        Source code
      </h3>
      <p className="type-body-s text-text-secondary">
        Download the complete project as a ZIP: source, lessons, configuration, package manifests and a README. Extract it, run <code className="type-mono-s text-text-primary">npm ci</code>, and push it to a repository of your own.
      </p>
      {info === null ? (
        <p className="mt-3 type-body-s text-text-secondary">
          The source package isn’t part of this build. Run <code className="type-mono-s text-text-primary">npm run build</code> to generate it.
        </p>
      ) : (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2">
          {info ? (
            <a href={`${FOLDER}/${info.zip}`} download={info.zip} className={buttonClasses("secondary", "md")}>
              <Download size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
              Download Source Code
            </a>
          ) : (
            <span className={buttonClasses("secondary", "md", "opacity-40")} aria-disabled="true">
              <Download size={16} strokeWidth={1.5} absoluteStrokeWidth aria-hidden />
              Download Source Code
            </span>
          )}
          {info && (
            <p className="type-mono-xs text-text-secondary">
              v{info.version} · course {info.courseVersion}
              {info.commit ? ` · ${info.commit.slice(0, 7)}${info.modified ? " + local changes" : ""}` : ""} · {info.files.toLocaleString("en-US")} files · {size(info.bytes)} · SHA-256 {info.sha256.slice(0, 12)}…
            </p>
          )}
        </div>
      )}
    </section>
  );
}
