// Opt-in. Runs the packaged UI against a fresh, isolated production room.
// Three in-memory Auth identities replace browser persistence in this test.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { setTimeout as sleep } from "node:timers/promises";
import { JSDOM } from "jsdom";
import { initializeApp, deleteApp } from "firebase/app";
import {
  initializeAuth,
  signInAnonymously,
  deleteUser,
  inMemoryPersistence,
} from "firebase/auth";
import { getDatabase, goOffline, goOnline, ref, get } from "firebase/database";
import { Session, qrCode } from "../multiplayer/client.ts";
import { randomCode } from "../multiplayer/protocol.ts";

assert.equal(process.env.CHECK_NEW_FIREBASE_ROOM, "yes");
const fine = process.argv.includes("--fine");
const game = fine ? "fine" : "press";
const site = "https://bad-company-games.web.app/";
const cfg = await (await fetch(site + "__/firebase/init.json")).json();
assert.equal(cfg.projectId, "bad-company-games");
const script = readFileSync(
  new URL("dist/hosting/app.js", import.meta.url),
  "utf8",
);
const entry = script.replace("await import(moduleUrl)", "window.testApi");
assert.notEqual(entry, script);
const code = randomCode(),
  devices = [];
async function until(fn, description, ms = 18000) {
  const stop = Date.now() + ms;
  while (!fn()) {
    if (Date.now() > stop)
      throw Error(
        "Timed out: " +
          description +
          " " +
          devices.map((d) => d.find("#notice")?.textContent).join(" "),
      );
    await sleep(140);
  }
}
async function join(i) {
  const app = initializeApp(
    {
      ...cfg,
      databaseURL:
        "https://bad-company-games-default-rtdb.europe-west1.firebasedatabase.app",
    },
    game + i,
  );
  const auth = initializeAuth(app, { persistence: inMemoryPersistence });
  const user = (await signInAnonymously(auth)).user;
  const db = getDatabase(app),
    session = new Session(db, user.uid, code);
  const dom = new JSDOM('<div id="app"></div><script>' + entry + "</script>", {
    url: site + (i ? "#room=" + code + "&" + game + "=1" : "#" + game),
    runScripts: "dangerously",
    beforeParse(w) {
      w.scrollTo = () => {};
      w.testApi = {
        qrCode,
        connect: async (name, key, create, issue) => {
          assert.equal(create, i === 0);
          if (i) assert.equal(key, code);
          await session.enter(name, create, issue);
          return session;
        },
      };
    },
  });
  const w = dom.window,
    find = (q) => w.document.querySelector(q),
    btn = (a) => find('[data-do="' + a + '"]');
  const click = async (a) => {
    await until(() => btn(a) && !btn(a).disabled, a);
    btn(a).click();
  };
  devices.push({
    session,
    db,
    w,
    find,
    btn,
    click,
    dispose: async () => {
      w.close();
      session.disconnect();
      await deleteUser(user);
      await deleteApp(app);
    },
  });
  find("#alias").value = "Test " + (i + 1);
  find("#room-form button").click();
  await until(() => btn("lobbyReady"), "admission");
  if (!i) assert.ok(find(".invite svg"));
  await click("guide-open");
  await click("guide-next");
  await click("guide-close");
  await click("lobbyReady");
}
async function playFine() {
  for (let i = 0; i < 3; i++) await join(i);
  const [host, guest] = devices;
  await host.click("launch");
  for (let n = 1; n <= 6; n++) {
    if (n > 1) await host.click("advance");
    await until(
      () =>
        devices.every(
          (d) =>
            d.w.eval("table.turn") === n &&
            d.btn("sign") &&
            d.w.eval("connected&&!pending"),
        ),
      "private choices " + n,
    );
    const side = Math.floor((n - 1) / 2);
    const a = devices[side],
      b = devices[(side + 1) % 3],
      buyer = devices[(side + 2) % 3];
    if (n === 1) {
      await assert.rejects(
        get(
          ref(guest.db, "rooms/" + code + "/deals/" + host.session.uid + "/1"),
        ),
        /permission.denied/i,
      );
      goOffline(buyer.db);
      await sleep(700);
      goOnline(buyer.db);
      await buyer.session.enter("", false);
      await until(() => buyer.w.eval("connected"), "resumed buyer");
    }
    const odd = !!(n % 2);
    const catchButton = (d) => d.find(".fpPick").dataset.do;
    const catches = [a, b].map((d) => d.find(".fpPick").textContent);
    if (odd)
      for (const text of catches)
        assert.ok(!buyer.find("#app").textContent.includes(text));
    await a.click(odd ? catchButton(a) : "contract-0");
    await a.click("sign");
    await b.click(odd ? catchButton(b) : "contract-1");
    await b.click("sign");
    await buyer.click(odd ? "contract-1" : "contract-2");
    await buyer.click("sign");
    await until(
      () =>
        devices.every(
          (d) =>
            d.btn("advance") &&
            d.w.eval("!pending") &&
            d.w.eval("table.turn") === n,
        ),
      "reveal " + n,
    );
    for (const d of devices) {
      if (odd)
        for (const text of catches)
          assert.ok(d.find(".fpPair").textContent.includes(text));
      else
        assert.deepEqual(
          Array.from(
            d.w.document.querySelectorAll(".dcRow strong"),
            (e) => e.textContent,
          ),
          ["+1", "+3"],
        );
    }
    console.log(
      "Verified ballot",
      n,
      odd
        ? "private catches and shared reveal"
        : "conversion and exact predictions",
    );
  }
  for (const d of devices) {
    assert.equal(d.find("h1").textContent, "Shared victory!");
    assert.equal(d.find("#app").textContent.match(/4 pts/g)?.length, 3);
  }
}
async function play() {
  if (process.argv.includes("--lobby-only")) {
    await join(0);
    await join(1);
    await until(
      () => devices.every((d) => d.w.eval("!pending && table.size===2")),
      "ready before closing",
    );
    return;
  }
  for (let i = 0; i < 3; i++) await join(i);
  const [host, guest] = devices;
  await host.click("launch");
  await until(() => devices.every((d) => d.find(".dc")), "all seats in prep");
  await assert.rejects(
    get(ref(guest.db, "rooms/" + code + "/deals/" + host.session.uid + "/3")),
    /permission.denied/i,
  );
  console.log("QR lobby, readiness and private deals passed");
  for (let r = 0; r < 3; r++) {
    const speaker = devices[r],
      reporter = devices[(r + 1) % 3],
      other = devices[(r + 2) % 3];
    if (r) await host.click("advance");
    await speaker.click("dc-swap");
    await speaker.click("dc-lawyer");
    await speaker.click("dc-air");
    await until(
      () => devices.every((d) => d.find('[data-phase="opening"]')),
      "live",
    );
    const card = reporter.find(".dcPrivate strong").textContent;
    assert.ok(!speaker.find("#app").textContent.includes(card));
    if (!r) {
      goOffline(other.db);
      await sleep(700);
      goOnline(other.db);
      await other.session.enter("", false);
    }
    await reporter.click("dc-bet");
    await reporter.click("dc-drop");
    await until(
      () => devices.every((d) => d.find("#app").textContent.includes(card)),
      "first drop",
    );
    await other.click("dc-drop");
    await until(() => devices.every((d) => d.find(".dcBreak")), "twist", 32000);
    assert.equal(
      new Set(devices.map((d) => d.find(".dcBreak").textContent)).size,
      1,
    );
    console.log(
      "Case",
      r + 1,
      "published both cards, all seats see the same twist",
    );
    await until(
      () => devices.every((d) => d.find('[data-phase="vote"]')),
      "voting",
      35000,
    );
    for (const [voter, pick] of [
      [speaker, (r + 1) % 3],
      [reporter, r],
      [other, r],
    ]) {
      await voter.click("dc-pick" + (pick + 1));
      await voter.click("dc-seal");
    }
    await until(() => devices.every((d) => d.find(".dcTable")), "scoreboard");
    assert.equal(
      new Set(
        devices.map((d) =>
          d.find(".dcTable").textContent.replace(" (you)", ""),
        ),
      ).size,
      1,
    );
    assert.ok(speaker.find(".dcTable").textContent.includes("Front page +2"));
    console.log("Case", r + 1, "all clients agree on scores");
  }
  assert.ok(
    devices.every(
      (d) =>
        d.find("h1").textContent === "Shared victory!" &&
        d.find(".dcTable").textContent.includes("5 pts"),
    ),
  );
  console.log("Verified a three-way tie at five points");
}
try {
  if (fine) await playFine();
  else await play();
} finally {
  try {
    const host = devices[0];
    if (host) {
      const t = host.w.eval("table");
      if (
        t &&
        (!t.turn || (t.turn % (fine ? 6 : 3) === 0 && t.ends?.[t.turn]))
      ) {
        let timer;
        try {
          await Promise.race([
            host.w.eval("eraseRoom(room)"),
            new Promise((_, reject) => {
              timer = setTimeout(
                () => reject(Error("Room close timed out")),
                12000,
              );
            }),
          ]);
          await until(
            () => devices.every((d) => !d.w.eval("room")),
            "all seats returned to join",
          );
        } finally {
          clearTimeout(timer);
        }
        console.log("Closed synthetic room");
      }
    }
  } finally {
    const cleanup = await Promise.allSettled(devices.map((d) => d.dispose()));
    assert.ok(
      cleanup.every((r) => r.status === "fulfilled"),
      "Failed to remove a test identity",
    );
    console.log("Disposed of", cleanup.length, "test identities");
  }
}
