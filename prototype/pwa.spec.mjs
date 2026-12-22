import assert from "node:assert/strict";
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { JSDOM } from "jsdom";
import { writePwa } from "./pwa/package.mjs";

const origin = "https://bad-company-games.web.app";
function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), "riot-pwa-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  mkdirSync(join(root, "assets"));
  writeFileSync(join(root, "assets/riot.webp"), "cover");
  writeFileSync(join(root, "app.css"), "body{}");
  const html =
    '<!doctype html><title>Games</title><body><div id="app"><main class="catalog"></main></div><script src="app.js"></script></body>';
  function publish(version) {
    writeFileSync(join(root, "app.js"), version);
    writePwa(root, html, ["riot.webp"]);
  }
  publish("first");
  return {
    publish,
    read: (name) => readFileSync(join(root, name), "utf8"),
    bytes: (name) => readFileSync(join(root, name)),
  };
}

test("an invite installs the shelf with real home-screen icons and a one-use prompt", (t) => {
  const { read, bytes } = fixture(t);
  const { window } = new JSDOM(read("index.html"), {
    url: origin + "/#room=ABCDEFGH",
    runScripts: "outside-only",
  });
  t.after(() => window.close());
  const doc = window.document;
  const manifest = JSON.parse(
    read(new URL(doc.querySelector('link[rel="manifest"]').href).pathname),
  );
  assert.equal(manifest.name, "Bad Company Games");
  assert.equal(manifest.display, "standalone");
  for (const key of ["id", "scope", "start_url"])
    assert.equal(manifest[key], "/");
  assert.equal(
    doc.querySelector('meta[name="theme-color"]').content,
    manifest.theme_color,
  );
  const apple = doc.querySelector('link[rel="apple-touch-icon"]');
  const icons = [
    ...manifest.icons,
    { src: new URL(apple.href).pathname, sizes: apple.getAttribute("sizes") },
  ];
  for (const size of [180, 192, 512]) {
    const icon = icons.find(
      (item) => item.sizes === size + "x" + size && !item.purpose,
    );
    const png = bytes(icon.src);
    assert.equal(png.toString("hex", 0, 8), "89504e470d0a1a0a");
    assert.equal(png.readUInt32BE(16), size);
    assert.equal(png.readUInt32BE(20), size);
  }
  assert(
    manifest.icons.some(
      (icon) => icon.purpose === "maskable" && icon.sizes === "512x512",
    ),
  );

  const registrations = [];
  window.navigator.serviceWorker = {
    register: async (url) => registrations.push(url),
  };
  window.eval(read(new URL(doc.querySelector("script[defer]").src).pathname));
  assert.deepEqual(registrations, ["/sw.js"]);
  const help = doc.querySelector("#install-help");
  const button = help.querySelector("button");
  assert(button.hidden);
  assert.match(help.textContent, /Safari.*Add to Home Screen/);
  assert.match(help.textContent, /Chrome.*Install/);
  let prompts = 0;
  const offer = new window.Event("beforeinstallprompt");
  offer.prompt = async () => prompts++;
  window.dispatchEvent(offer);
  assert(!button.hidden);
  button.click();
  button.click();
  assert.equal(prompts, 1);
  assert(button.hidden);
  window.dispatchEvent(new window.Event("appinstalled"));
  assert(help.hidden);
});

test("offline fallback is limited to the versioned public files", async (t) => {
  const { read, publish } = fixture(t);
  const listeners = {};
  const stored = new Map();
  const deleted = [];
  let online = true;
  function startWorker() {
    const self = {
      location: { origin },
      addEventListener: (type, handler) => {
        listeners[type] = handler;
      },
    };
    const caches = {
      open: async (key) => ({
        addAll: (paths) => stored.set(key, new Set(paths)),
      }),
      match: async (path, { cacheName }) =>
        stored.get(cacheName).has(path) ? "cached" : undefined,
      keys: async () => [...stored.keys(), "other-app"],
      delete: async (key) => deleted.push(key),
    };
    runInNewContext(read("sw.js"), {
      self,
      caches,
      URL,
      fetch: async () => {
        if (!online) throw new TypeError("offline");
        return "live";
      },
    });
  }
  const lifetime = (type) =>
    new Promise((resolve) => listeners[type]({ waitUntil: resolve }));
  function request(path, method = "GET") {
    let response;
    listeners.fetch({
      request: new Request(new URL(path, origin), { method }),
      respondWith: (promise) => {
        response = promise;
      },
    });
    return response;
  }
  startWorker();
  await lifetime("install");
  const [first] = stored.keys();
  assert.deepEqual(
    stored.get(first),
    new Set([
      "/",
      "/app.css",
      "/app.js",
      "/install.js",
      "/manifest.webmanifest",
      "/icon-180.png",
      "/icon-192.png",
      "/icon-512.png",
      "/assets/riot.webp",
    ]),
  );
  assert.equal(await request("/app.js"), "live");
  online = false;
  for (const path of ["/", "/index.html", "/app.js", "/assets/riot.webp"])
    assert.equal(await request(path), "cached");
  for (const path of [
    "/rooms.js",
    "/__/firebase/init.json",
    "/?room=ABC",
    "https://example.org/app.js",
  ])
    assert.equal(request(path), undefined);
  assert.equal(request("/", "POST"), undefined);

  publish("second");
  startWorker();
  await lifetime("install");
  assert.equal(stored.size, 2);
  assert.deepEqual(deleted, []);
  await lifetime("activate");
  assert.deepEqual(deleted, [first]);
});
