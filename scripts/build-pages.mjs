import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const root = process.cwd();
const apiDir = path.join(root, "src", "app", "api");
const apiBackupDir = path.join(root, ".api-static-export-backup");
const outDir = path.join(root, "out");
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "/embryolens-qc";

let movedApi = false;

try {
  if (fs.existsSync(apiDir)) {
    if (fs.existsSync(apiBackupDir)) {
      fs.rmSync(apiBackupDir, { recursive: true, force: true });
    }
    fs.renameSync(apiDir, apiBackupDir);
    movedApi = true;
  }

  const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
  const result = spawnSync(process.execPath, [nextBin, "build"], {
    cwd: root,
    stdio: "inherit",
    env: {
      ...process.env,
      NEXT_PUBLIC_STATIC_EXPORT: "true",
      NEXT_PUBLIC_BASE_PATH: basePath,
    },
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }

  // Required for GitHub Pages so _next/ assets are not ignored by Jekyll
  fs.writeFileSync(path.join(outDir, ".nojekyll"), "", "utf8");
  console.log(`Static PWA export complete in ${outDir} (basePath=${basePath})`);
} finally {
  if (movedApi && fs.existsSync(apiBackupDir)) {
    fs.renameSync(apiBackupDir, apiDir);
  }
}
