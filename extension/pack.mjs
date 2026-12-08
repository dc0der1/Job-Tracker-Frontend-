// Packs the extension for the Chrome Web Store: node extension/pack.mjs
// Writes extension/dist/trackr-extension-<version>.zip without the
// localhost/127.0.0.1 addresses that are only there for local testing.
import { cpSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = dirname(fileURLToPath(import.meta.url));
const dist = join(root, "dist");
const out = join(dist, "trackr");
rmSync(dist, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
for (const item of ["background.js", "content", "icons", "popup"]) cpSync(join(root, item), join(out, item), { recursive: true });

const local = (pattern) => /\/\/(localhost|127\.0\.0\.1)\//.test(pattern);
const manifest = JSON.parse(readFileSync(join(root, "manifest.json"), "utf8"));
manifest.host_permissions = manifest.host_permissions.filter((p) => !local(p));
for (const script of manifest.content_scripts) script.matches = script.matches.filter((p) => !local(p));
writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest, null, 2));

const zip = join(dist, `trackr-extension-${manifest.version}.zip`);
if (process.platform === "win32") {
  // Windows' own tar (bsdtar) can write zip files; Git Bash's GNU tar can't.
  execFileSync(join(process.env.SystemRoot ?? "C:\Windows", "System32", "tar.exe"), ["-a", "-c", "-f", zip, "."], { cwd: out });
} else {
  execFileSync("zip", ["-r", "-q", zip, "."], { cwd: out });
}
console.log(`Wrote ${zip}`);
