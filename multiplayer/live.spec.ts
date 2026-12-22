// Opt-in verification only. Synthetic guests in a new test room, never a supplied room.
import { initializeApp, deleteApp } from "firebase/app";
import {
  initializeAuth,
  inMemoryPersistence,
  signInAnonymously,
  deleteUser,
} from "firebase/auth";
import { getDatabase, ref, get, goOffline, goOnline } from "firebase/database";
import {
  assignment,
  escapePlan,
  patrol,
  payout,
  resolveEscape,
  type Outcome,
} from "./heist.ts";
import { Session } from "./client.ts";
import { randomCode, type Table, type Route } from "./protocol.ts";
import assert from "node:assert/strict";
import { setTimeout as delay } from "node:timers/promises";

assert.equal(process.env.CHECK_NEW_FIREBASE_ROOM, "yes");
const config = await (
  await fetch("https://bad-company-games.web.app/__/firebase/init.json")
).json();
assert.equal(config.projectId, "bad-company-games");
const code = randomCode();
const tables: Table[] = [];
const devices: Array<{
  session: Session;
  dispose: () => Promise<void>;
  db: ReturnType<typeof getDatabase>;
}> = [];
async function until(check: () => boolean, timeout = 15000) {
  const end = Date.now() + timeout;
  while (!check()) {
    if (Date.now() > end) throw Error("Timed out waiting for shared state");
    await delay(100);
  }
}
try {
  for (let i = 0; i < 4; i++) {
    const app = initializeApp(
      {
        ...config,
        databaseURL:
          "https://bad-company-games-default-rtdb.europe-west1.firebasedatabase.app",
      },
      "playtest" + i,
    );
    const auth = initializeAuth(app, { persistence: inMemoryPersistence });
    const user = (await signInAnonymously(auth)).user;
    const db = getDatabase(app);
    const session = new Session(db, user.uid, code);
    devices.push({
      session,
      db,
      dispose: async () => {
        session.disconnect();
        await deleteUser(user);
        await deleteApp(app);
      },
    });
    await session.enter("Seat " + (i + 1), i === 0);
    session.listen({
      table(t) {
        if (t) tables[i] = t;
      },
      error() {},
      connection() {},
    });
  }
  await until(() => tables.filter((t) => t.size === 4).length === 4);
  console.log("Four unique anonymous clients see the same roster");
  const [host, other] = devices;
  for (const d of devices.slice(0, 3)) await d.session.setReady(true);
  await assert.rejects(host.session.start(1), /permission.denied/i);
  await devices[3].session.setReady(true);
  await until(() =>
    tables.every((t) =>
      devices.every((d) => t.ready?.[d.session.uid] === true),
    ),
  );
  console.log(
    "All clients see the ready gate and the host cannot skip a reader",
  );
  const results: Outcome[][] = devices.map(() => []);
  const own = await Promise.all(devices.map((d) => d.session.ownDraws()));
  assert(own.every((d) => Object.keys(d).length === 30));
  await assert.rejects(
    host.session.revealedDraw(other.session.uid, 5),
    /permission.denied/i,
  );
  const picks: Route[][] = [
    [3, 3, 3, 1],
    [6, 2, 3, 3],
    [4, 6, 2, 2],
    [3, 3, 7, 1],
    [2, 2, 4, 4],
  ];
  for (let n = 1; n <= 5; n++) {
    if (n > 1) await delay(5300);
    if (n === 1) await host.session.start(n);
    else await other.session.start(n);
    await until(() => tables.every((t) => t.turn === n));
    if (n === 3)
      await assert.rejects(host.session.lock(3, 6), /permission.denied/i);
    for (const [i, d] of devices.entries()) {
      if (n === 3 && i === 3) break;
      await d.session.lock(n, picks[n - 1][i]);
      if (n === 1 && i === 0) {
        await assert.rejects(
          get(ref(other.db, "rooms/" + code + "/picks/1/" + host.session.uid)),
          /permission.denied/i,
        );
        await assert.rejects(host.session.lock(1, 1), /permission.denied/i);
      }
    }
    if (n === 2) {
      goOffline(host.db);
      await delay(300);
      goOnline(host.db);
      await host.session.enter("", false);
      assert(
        (
          await get(
            ref(host.db, "rooms/" + code + "/table/locks/" + host.session.uid),
          )
        ).val() === n,
      );
      console.log("Restored host lock after disconnect");
    }
    if (n === 3) {
      await assert.rejects(other.session.finish(n), /permission.denied/i);
      await delay(
        Math.max(0, tables[1].starts![n] + 60500 - other.session.now()),
      );
    }
    await other.session.finish(n);
    await until(() => tables.every((t) => !!t.ends?.[n]));
    for (const [i, d] of devices.entries()) {
      const record = await d.session.read(n);
      assert.deepEqual(
        devices.map((p) => record[p.session.uid] ?? null),
        n === 3 ? [4, 6, 2, null] : picks[n - 1],
      );
      const plan = escapePlan(tables[i].created, n, 4);
      const start = tables[i].starts![n];
      const draw =
        n < 3
          ? 0
          : await d.session.revealedDraw(
              devices[plan.informant].session.uid,
              n,
            );
      const outcomes = results[i];
      outcomes.push(
        resolveEscape(
          plan,
          devices.map((p) => record[p.session.uid] ?? null),
          outcomes.at(-1),
          patrol(plan, draw, start),
          start,
          draw,
        ),
      );
      assert.deepEqual(outcomes, results[0]);
      if (n === 5) {
        for (const [seat, p] of devices.entries()) {
          const draw = await d.session.revealedDraw(p.session.uid, 5);
          assert.equal(draw, own[seat][5]);
          const job = assignment(draw, tables[i].starts![1], seat, 4);
          assert.deepEqual(
            payout(outcomes, seat, job),
            payout(
              results[0],
              seat,
              assignment(own[seat][5], tables[0].starts![1], seat, 4),
            ),
          );
        }
      }
    }
    console.log("All seats agree on round", n);
  }
  await host.session.close();
  console.log("Closed synthetic room");
} finally {
  for (const d of devices) await d.dispose();
}
