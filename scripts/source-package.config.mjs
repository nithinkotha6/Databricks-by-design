// What goes into the downloadable source package (public/source/*.zip). One list, read by the builder
// (build-source-zip.mjs) and by the export check (verify-export.mjs).

export const PACKAGE_NAME = "databricks-by-design";

/** The package is written to public/<SOURCE_DIR>/ so the built site serves it at /<SOURCE_DIR>/. The Settings dialog reads the same path. */
export const SOURCE_DIR = "source";

/** Never packaged, at any depth: dependencies, caches, version control. */
export const EXCLUDED_DIRS_ANYWHERE = [/^\.git$/, /^node_modules$/, /^__pycache__$/, /^\.venv$/, /^venv$/, /^spark-warehouse$/, /^metastore_db$/, /^\.pytest_cache$/, /^\.pw/];

/** Never packaged, at the project root: build output and the package itself. */
export const EXCLUDED_ROOT_DIRS = [".next", "out", "coverage", "build", ".vercel", `public/${SOURCE_DIR}`];

/** Never packaged: secrets, credentials, machine files and generated leftovers. */
export const EXCLUDED_FILES = [
  /^\.env(\..*)?$/,
  /\.(pem|key|pfx|p12|crt|cer)$/i,
  /^id_(rsa|dsa|ecdsa|ed25519)/,
  /\.log$/,
  /\.tsbuildinfo$/,
  /^next-env\.d\.ts$/,
  /^\.DS_Store$/,
  /^Thumbs\.db$/,
  /\.pyc$/,
];

/** Files the package must always contain. */
export const REQUIRED_FILES = ["package.json", "package-lock.json", "README.md", "next.config.ts", "tsconfig.json", "vercel.json", "src/app/layout.tsx", "docs/learning-map.md", "scripts/build-source-zip.mjs"];
