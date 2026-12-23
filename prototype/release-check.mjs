// Only the static package and its security boundary. No cloud credentials required.
import databaseRules from "../multiplayer/rules.ts";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
const read = (file) =>
  readFileSync(new URL("../" + file, import.meta.url), "utf8");
const config = JSON.parse(read("firebase.json"));
const root = "prototype/dist/hosting";
assert.equal(config.hosting.public, root);
assert.equal(read(config.database.rules), databaseRules);
assert.deepEqual(config.auth.providers, { anonymous: true });
for (const [kind, service, scope] of [
  ["firestore", "cloud.firestore", "/databases/{database}/documents"],
  ["storage", "firebase.storage", "/b/{bucket}/o"],
]) {
  const rule = read(config[kind].rules).replace(/\s+/g, "");
  const path = kind === "firestore" ? "document" : "path";
  assert.equal(
    rule,
    `rules_version='2';service${service}{match${scope}{match/{${path}=**}{allowread,write:iffalse;}}}`,
  );
}
const headers = config.hosting.headers.find((h) => h.source === "**").headers;
const policy = headers.find((h) => h.key === "Content-Security-Policy").value;
for (const name of ["default-src", "base-uri", "frame-ancestors"])
  assert(policy.includes(name + " 'none'"));
assert(!policy.includes("unsafe-"));
for (const name of ["manifest-src", "worker-src"])
  assert(policy.includes(name + " 'self';"));
assert(
  policy.includes(
    "connect-src 'self' https://identitytoolkit.googleapis.com https://securetoken.googleapis.com wss://*.europe-west1.firebasedatabase.app;",
  ),
);
const files = readdirSync(new URL("../" + root, import.meta.url), {
  recursive: true,
});
assert.deepEqual(
  files.sort(),
  [
    "app.css",
    "app.js",
    "rooms.js",
    "index.html",
    "manifest.webmanifest",
    "install.js",
    "sw.js",
    "icon-180.png",
    "icon-192.png",
    "icon-512.png",
    "licenses.txt",
    "assets",
    "assets/riot.webp",
    "assets/forehead.webp",
    "assets/at-the-table.webp",
    "assets/hold-the-phone.webp",
    "assets/crew.webp",
    "assets/cast.webp",
    "assets/rides.webp",
    "assets/uncalled.webp",
    "assets/bangers.woff2",
    "assets/bold.woff2",
    "assets/dm-sans.woff2",
  ].sort(),
);
const html = read(root + "/index.html");
assert(
  html.includes('<link rel="manifest" href="/manifest.webmanifest">') &&
    html.includes('src="/install.js"') &&
    html.includes('<script src="app.js"></script>') &&
    html.includes('href="app.css"'),
);
assert.doesNotMatch(
  html + read(root + "/app.js"),
  /<style>|<script>|\sstyle=|\son\w+=/i,
);
console.log("Hosting boundary and rule source checks passed.");
