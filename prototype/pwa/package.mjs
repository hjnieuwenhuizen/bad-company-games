import { createHash } from "node:crypto";
import { copyFileSync, readFileSync, writeFileSync } from "node:fs";
import { stripTypeScriptTypes } from "node:module";

const source = (file) => new URL(file, import.meta.url);
const script = (file) =>
  stripTypeScriptTypes(readFileSync(source(file), "utf8"));
const files = [
  "manifest.webmanifest",
  "icon-180.png",
  "icon-192.png",
  "icon-512.png",
];
export const pwaFiles = [...files, "install.js", "sw.js"];

export function writePwa(output, html, assets) {
  for (const file of files) copyFileSync(source(file), output + "/" + file);
  writeFileSync(output + "/install.js", script("install.ts"));
  writeFileSync(
    output + "/index.html",
    html
      .replace(
        "<title>",
        `<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" sizes="180x180" href="/icon-180.png">
<link rel="icon" type="image/png" sizes="192x192" href="/icon-192.png">
<meta name="theme-color" content="#14131b">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Bad Company">
<script defer src="/install.js"></script>
<title>`,
      )
      .replace(
        "</body>",
        `<details id="install-help">
<summary>Add to Home Screen</summary>
<button class="join" hidden>Install Bad Company Games</button>
<p><b>iPhone or iPad</b> · In Safari, tap Share → Add to Home Screen. Enable Open as Web App if shown, then tap Add.</p>
<p><b>Android</b> · In Chrome, open ⋮ and choose Install or Add to Home screen.</p>
<p>Install before joining a room. To keep your seat, return in the same app or browser.</p>
</details>
</body>`,
      ),
  );

  // Precache only the public shelf and shared-phone games. Never store room traffic.
  const shell = [
    "/",
    "/app.css",
    "/app.js",
    "/install.js",
    ...files.map((file) => "/" + file),
    ...assets.map((file) => "/assets/" + file),
  ];
  const hash = createHash("sha256");
  for (const path of shell) {
    hash
      .update(path)
      .update(readFileSync(output + (path === "/" ? "/index.html" : path)));
  }
  writeFileSync(
    output + "/sw.js",
    `const cacheName = "bad-company-shell-${hash.digest("hex")}";\n` +
      `const shell = ${JSON.stringify(shell)};\n` +
      script("service-worker.ts"),
  );
}
