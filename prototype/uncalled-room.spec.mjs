// Exercise the packaged interface with separate Firebase clients. Local emulator only.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";
import { JSDOM } from "jsdom";
import { initializeApp, deleteApp } from "firebase/app";
import {
  getDatabase,
  connectDatabaseEmulator,
  goOffline,
  goOnline,
} from "firebase/database";
import { Session, qrCode } from "../multiplayer/client.ts";
import { randomCode } from "../multiplayer/protocol.ts";

const endpoint = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
assert.ok(
  /^127\.0\.0\.1:\d+$/.test(endpoint),
  "Use the local database emulator",
);
const projectId = "demo-bad-company-games",
  code = randomCode(),
  site = "https://bad-company-games.web.app/";
const js = readFileSync(
  new URL("./dist/hosting/app.js", import.meta.url),
  "utf8",
).replace("await import(moduleUrl)", "window.testApi");
const devices = [];
async function wait(check, label) {
  const limit = Date.now() + 12000;
  while (!check()) {
    if (Date.now() > limit)
      throw Error(
        "Timed out waiting for " +
          label +
          " " +
          devices
            .map((d) => d.find("main")?.textContent.slice(0, 155))
            .join(" / "),
      );
    await delay(90);
  }
}
async function phone(i) {
  const uid = "player" + i;
  const app = initializeApp(
    {
      projectId,
      databaseURL: "https://" + projectId + "-default-rtdb.firebaseio.com",
    },
    uid,
  );
  const db = getDatabase(app);
  connectDatabaseEmulator(db, "127.0.0.1", Number(endpoint.split(":")[1]), {
    mockUserToken: {
      sub: uid,
      firebase: { sign_in_provider: "anonymous", identities: {} },
    },
  });
  const dom = new JSDOM('<div id="app"></div><script>' + js + "</script>", {
    url: site + (i ? "#room=" + code + "&uncalled=1" : "#uncalled"),
    runScripts: "dangerously",
    beforeParse(w) {
      w.scrollTo = () => {};
      w.confirm = () => true;
      w.testApi = {
        qrCode,
        connect: async (name, key, create, options) => {
          if (!create) assert.equal(key, code);
          const session = new Session(db, uid, code);
          goOnline(db);
          await session.enter(name, create, options);
          return session;
        },
      };
    },
  });
  const w = dom.window,
    find = (q) => w.document.querySelector(q),
    btn = (a) => find('[data-do="' + a + '"]');
  const click = async (a) => {
    await wait(() => btn(a) && !btn(a).disabled, a);
    btn(a).click();
  };
  const cards = () =>
    Array.from(w.document.querySelectorAll(".lineCard"), (e) => e.dataset.do);
  const d = { app, db, w, find, btn, click, cards };
  devices.push(d);
  find("#alias").value = "Guest " + i;
  find("#room-form button").click();
  await click("guide-open");
  await click("guide-next");
  await click("guide-close");
  assert.match(w.location.hash, /uncalled/);
  if (!i) assert.ok(find(".invite svg"));
  await click("lobbyReady");
}
try {
  for (let i = 0; i < 4; i++) await phone(i);
  const host = devices[0];
  await host.click("launch");
  for (let round = 0; round < 4; round++) {
    const judge = devices[round];
    const writers = devices.filter((d) => d !== judge);
    await wait(
      () => writers.every((d) => d.cards().length === 4),
      "private hands",
    );
    assert.equal(judge.cards().length, 0);
    if (round === 0) {
      const writer = writers[0],
        hand = writer.cards();
      await writer.click("shelf");
      await writer.click("resume");
      await wait(() => writer.cards().length === 4, "restore");
      assert.deepEqual(writer.cards(), hand);
    }
    const sent = new Set();
    for (const [i, d] of writers.entries()) {
      await d.click(d.cards()[1]);
      const choice = round === 1 || i === 2 ? "line-0" : d.cards()[0];
      if (choice !== "line-0") sent.add(choice);
      await d.click(choice);
      await d.click("line-lock");
    }
    if (sent.size) {
      await wait(() => judge.btn("line-next"), "judge pile");
      assert.ok(
        writers.every((d) => !d.btn("line-next") && !d.find(".lineRow")),
      );
      for (const _ of sent) await judge.click("line-next");
      assert.deepEqual(new Set(judge.cards()), sent);
      await judge.click([...sent][0]);
      await judge.click("line-award");
    }
    await wait(() => devices.every((d) => d.find(".lineRow")), "verdict");
    const totals = devices.map((d) =>
      Array.from(
        d.w.document.querySelectorAll(".lineRow strong"),
        (e) => e.textContent,
      ),
    );
    assert.ok(
      totals.every((t) => JSON.stringify(t) === JSON.stringify(totals[0])),
    );
    for (const d of devices) assert.equal(!!d.find(".lineTag"), !!sent.size);
    if (round === 2) {
      goOffline(writers[1].db);
      await wait(
        () => writers[1].find("main").textContent.includes("Reconnecting"),
        "disconnection",
      );
      goOnline(writers[1].db);
    }
    if (round < 3) await host.click("advance");
  }
  await wait(
    () => host.btn("advance")?.textContent.includes("Rematch"),
    "rematch enabled",
  );
  await host.click("close");
  await wait(() => devices.every((d) => d.find("#room-form")), "room disposal");
  console.log(
    "Packaged 4-phone match with private hands, all-pass turn, resume, reconnect, rematch button and close passed",
  );
} finally {
  for (const d of devices) {
    d.w.close();
    await deleteApp(d.app);
  }
}
