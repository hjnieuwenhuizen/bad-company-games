import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { initializeApp, deleteApp } from "firebase/app";
import {
  getDatabase,
  connectDatabaseEmulator,
  ref,
  update,
  get,
  set,
  remove,
} from "firebase/database";
import rules from "./rules.ts";
import { admission, begin, verdict, reveal, randomCode } from "./protocol.ts";

assert.equal(readFileSync("database.rules.json", "utf8"), rules);
const endpoint = process.env.FIREBASE_DATABASE_EMULATOR_HOST;
assert(
  endpoint?.startsWith("127.0.0.1:") || endpoint?.startsWith("localhost:"),
  "Use the RTDB emulator only",
);
const projectId = "demo-bad-company-games";
const databaseURL = "https://" + projectId + "-default-rtdb.firebaseio.com";
const code = randomCode(),
  path = "rooms/" + code;
const apps = Array.from({ length: 11 }, (_, i) =>
  initializeApp({ projectId, databaseURL }, "device" + i),
);
const clients = apps.map((app, i) => {
  const db = getDatabase(app);
  connectDatabaseEmulator(
    db,
    "127.0.0.1",
    Number(endpoint.split(":")[1]),
    i
      ? {
          mockUserToken: {
            sub: "user" + i,
            firebase: { sign_in_provider: "anonymous", identities: {} },
          },
        }
      : {},
  );
  return db;
});
const at = (i: number, suffix = "") => ref(clients[i], path + suffix);
const join = (i: number, stock = 91) =>
  update(
    ref(clients[i]),
    admission(code, "user" + i, "Guest " + i, i, { stock }),
  );
const deny = async (task: Promise<unknown>) =>
  assert.rejects(task, /permission.denied/i);
async function backdate(key: string, ms: number) {
  const r = await fetch(
    "http://" +
      endpoint +
      "/" +
      path +
      "/table/" +
      key +
      ".json?ns=" +
      projectId +
      "-default-rtdb",
    {
      method: "PUT",
      headers: {
        Authorization: "Bearer owner",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(Date.now() - ms),
    },
  );
  assert.ok(r.ok);
}
const play = (i: number, n: number, value: number) =>
  update(at(i), verdict(n, "user" + i, value));
try {
  await deny(join(1, 120));
  const bad = admission(code, "user1", "Bad", 1, { stock: 1 });
  const data = bad[path + "/deals/user1"] as Record<number, number>;
  data[1] = 2;
  await deny(update(ref(clients[1]), bad));
  delete data[1];
  await deny(update(ref(clients[1]), bad));
  console.log("Checking Fine Print admission");
  await join(1);
  await deny(update(ref(clients[2]), admission(code, "user2", "Wrong", 2)));
  for (let i = 2; i <= 8; i++) await join(i);
  await deny(get(at(9, "/table")));
  await deny(get(at(2, "/deals/user1")));
  await deny(set(at(1, "/table/stock"), 2));
  await deny(update(at(1), begin(1)));
  const hands: Record<number, number>[] = [{}];
  for (let i = 1; i <= 8; i++) {
    const hand = (await get(at(i, "/deals/user" + i))).val();
    assert.equal(new Set(Object.values(hand)).size, 40);
    hands.push(hand);
    await set(at(i, "/table/ready/user" + i), true);
  }
  await deny(update(at(2), begin(1)));
  for (let n = 1; n <= 18; n++) {
    const round = Math.floor((n - 1) / 2),
      match = Math.floor(round / 8);
    const a = (round % 8) + 1,
      b = ((round + 1 + match) % 8) + 1;
    if (n > 1) await backdate("ends/" + (n - 1), 6000);
    await update(at(1), begin(n));
    if (n === 1) {
      await deny(play(1, 1, hands[1][3]));
      await deny(play(2, 1, hands[1][1]));
      await deny(play(3, 1, 0));
      await deny(play(3, 1, 3));
      await deny(update(at(1), reveal(n)));
      await deny(update(at(2), verdict(1, "user1", hands[1][1])));
      await deny(set(at(1, "/deals/user1/1"), 2));
      await deny(
        update(at(1), {
          "table/press/1/air": {
            at: { ".sv": "timestamp" },
            alternate: true,
            lawyer: false,
          },
        }),
      );
    }
    if (n === 2) {
      await deny(play(1, n, 7));
      await deny(play(2, n, -1));
      await deny(play(3, n, 1.5));
    }
    for (let i = 1; i <= 8; i++) {
      if (n === 4 && i === 8) break;
      const move =
        i === a
          ? n % 2
            ? hands[i][1 + 4 * match]
            : 0
          : i === b
            ? n % 2
              ? hands[i][4 + 4 * match]
              : 6
            : (i % 2) + 1;
      await play(i, n, move);
      if (i === 1) {
        await deny(get(at(2, "/picks/" + n + "/user1")));
        await deny(play(i, n, move));
      }
    }
    if (n === 4) {
      await deny(update(at(1), reveal(n)));
      await backdate("starts/4", 41000);
      await deny(play(8, n, 1));
    }
    await update(at(2), reveal(n));
    assert.ok((await get(at(1, "/picks/" + n))).exists());
    await deny(get(at(1, "/deals/user2/" + n)));
    if (n === 5 || n === 8) await deny(remove(at(1)));
  }
  await backdate("created", 7201000);
  await deny(get(at(1, "/table")));
  await remove(at(1));
  console.log(
    "Fine Print 8-seat deal privacy, 18 role-gated ballots, timeout, rotation, expiry and rematch passed",
  );
} finally {
  for (const app of apps) await deleteApp(app);
}
