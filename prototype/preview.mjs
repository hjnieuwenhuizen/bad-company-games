// Package the one-phone playtest. Run "node prototype/preview.mjs" with Node 24.
import { build } from "esbuild";
import { stripTypeScriptTypes } from "node:module";
import {
  readFileSync,
  mkdirSync,
  writeFileSync,
  cpSync,
  readdirSync,
} from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import { pwaFiles, writePwa } from "./pwa/package.mjs";

process.chdir(fileURLToPath(new URL(".", import.meta.url)));
const read = (file) => readFileSync(file, "utf8");

mkdirSync("dist", { recursive: true });
cpSync("assets", "dist/assets", { recursive: true });
function newsText(file) {
  const data = read(file);
  if (/[<>&]/.test(data)) throw Error("Unexpected markup in " + file);
  return JSON.stringify(data);
}
const script = stripTypeScriptTypes(
  "const lineSource = " +
    newsText("lines.txt") +
    ";\nconst setupSource = " +
    newsText("setups.txt") +
    ";\n" +
    read("lines.ts") +
    "\n" +
    "const powerSource = " +
    newsText("powers.txt") +
    ";\nconst clauseSource = " +
    newsText("clauses.txt") +
    ";\n" +
    "const scandalSource = " +
    newsText("scandals.txt") +
    ";\nconst evidenceSource = " +
    newsText("evidence.txt") +
    ";\n" +
    "const wordSource = " +
    JSON.stringify(read("words.txt")).replaceAll("<", "\\u003c") +
    ";\n" +
    read("deck.ts") +
    "\n" +
    read("forehead.ts") +
    "\n" +
    read("round.ts") +
    "\n" +
    // Keep the standalone HTML self-contained. The shared rules module has no imports.
    read("../multiplayer/heist.ts").replace(/^export /gm, "") +
    "\n" +
    read("banter.ts") +
    "\n" +
    read("heist.ts") +
    "\n" +
    read("press.ts") +
    "\n" +
    read("contracts.ts") +
    "\n" +
    read("uncalled.ts") +
    "\n" +
    read("uncalled-guide.ts") +
    "\n" +
    read("fine.ts") +
    "\n" +
    read("news.ts") +
    "\n" +
    read("online.ts") +
    "\n" +
    read("headbands.ts") +
    "\n" +
    read("practice.ts") +
    "\n" +
    read("comic.ts") +
    "\n" +
    read("rehearsal.ts") +
    "\n" +
    read("walkthrough.ts") +
    "\n" +
    read("tutorial.ts") +
    "\n" +
    read("preview.ts"),
);

const css =
  read("style.css") +
  "\n" +
  read("practice.css") +
  "\n" +
  read("online.css") +
  "\n" +
  read("news.css") +
  "\n" +
  read("fine.css") +
  "\n" +
  read("walkthrough.css") +
  "\n" +
  read("comic.css") +
  "\n" +
  read("uncalled.css");
const page = `<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>Bad Company Games · Riot Club</title>
<style>${css}</style>
<body class="A">
<div id="app"></div>

<script>${script}</script>
</body></html>`;
writeFileSync("dist/A.html", page);
const types = {
  woff2: "font/woff2",
  svg: "image/svg+xml",
  webp: "image/webp",
  png: "image/png",
  html: "text/html; charset=utf-8",
  webmanifest: "application/manifest+json",
  js: "text/javascript",
  css: "text/css",
  txt: "text/plain; charset=utf-8",
};
const portable = page.replace(
  /assets\/[\w-]+\.(webp|woff2|svg)/g,
  (path, extension) =>
    "data:" +
    types[extension] +
    ";base64," +
    readFileSync(path).toString("base64"),
);
const licenses = ["dm-sans", "bangers"]
  .map((font) => read("assets/" + font + "-LICENSE"))
  .join("\n");
writeFileSync(
  "dist/Riot-Club.html",
  portable.replace(
    "</body>",
    "<template id='font-licenses'>" +
      licenses.replaceAll("&", "&amp;").replaceAll("<", "&lt;") +
      "</template></body>",
  ),
);
// Hosting gets a strict allowlist, separate from the local study and standalone file.
const output = "dist/hosting";
const assets = [
  "bangers.woff2",
  "dm-sans.woff2",
  "bold.woff2",
  "riot.webp",
  "forehead.webp",
  "at-the-table.webp",
  "hold-the-phone.webp",
  "crew.webp",
  "cast.webp",
  "rides.webp",
  "uncalled.webp",
];
const allowed = [
  "index.html",
  "app.css",
  "app.js",
  "rooms.js",
  "licenses.txt",
  ...pwaFiles,
  ...assets.map((name) => "assets/" + name),
];
mkdirSync(output + "/assets", { recursive: true });
for (const file of readdirSync(output, { recursive: true })) {
  if (file !== "assets" && !allowed.includes(file))
    throw Error("Unexpected hosting file: " + file);
}
for (const name of assets) cpSync("assets/" + name, output + "/assets/" + name);
await build({
  absWorkingDir: process.cwd(),
  entryPoints: ["../multiplayer/client.ts"],
  outfile: output + "/rooms.js",
  bundle: true,
  format: "esm",
  platform: "browser",
  target: "es2022",
  minify: true,
  legalComments: "inline",
});
writeFileSync(
  output + "/licenses.txt",
  licenses +
    "\n" +
    read("../multiplayer/APACHE-LICENSE") +
    "\n" +
    read("../multiplayer/QR-LICENSE"),
);
writeFileSync(output + "/app.css", css + "\n" + read("pwa/install.css"));
writeFileSync(output + "/app.js", script);
writePwa(
  output,
  page
    .replace(
      "<style>" + css + "</style>",
      '<link rel="stylesheet" href="app.css">',
    )
    .replace(
      "<script>" + script + "</script>",
      '<script src="app.js"></script>',
    ),
  assets,
);
if (!process.argv.includes("--files-only")) {
  createServer((req, res) => {
    const url = new URL(req.url, "http://127.0.0.1");
    const file = url.pathname.slice(1) || "index.html";
    if (file !== "A.html" && !allowed.includes(file))
      return res.writeHead(404).end();
    const directory = file === "A.html" ? "dist" : output;
    res.writeHead(200, {
      "Cache-Control": "no-cache",
      "Content-Type": types[file.split(".").pop()],
    });
    res.end(readFileSync(directory + "/" + file));
  }).listen(4377, "127.0.0.1", () =>
    console.log("Local prototype at http://127.0.0.1:4377/"),
  );
}
