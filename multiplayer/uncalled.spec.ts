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
import {
  admission,
  begin,
  submitLine,
  awardLine,
  reveal,
  randomCode,
} from "./protocol.ts";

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
const join = (i: number, stock = 30) =>
  update(
    ref(clients[i]),
    admission(code, "user" + i, "Guest " + i, i, { stock, uncalled: true }),
  );
const give = (i: number, n: number, cards: number[]) =>
  set(at(i, "/hands/" + n + "/user" + i), cards);
const send = (i: number, n: number, id: number) =>
  update(at(i), submitLine(n, "user" + i, id));
const win = (i: number, n: number, id: number) =>
  update(at(i), awardLine(n, id));
try {
  await deny(join(1, 80));
  for (let i = 1; i <= 8; i++) {
    await join(i);
    if (i === 1)
      await deny(
        update(
          ref(clients[2]),
          admission(code, "user2", "Bad", 2, { stock: 2 }),
        ),
      );
    if (i === 8) await deny(update(at(1), begin(1)));
    await set(at(i, "/table/ready/user" + i), true);
    if (i === 3) await deny(update(at(1), begin(1)));
  }
  await deny(join(9));
  await deny(get(at(9, "/table")));
  await deny(get(at(1, "/deals/user2")));
  for (let n = 1; n <= 9; n++) {
    const judge = ((n - 1) % 8) + 1,
      base = n === 9 ? 64 : 0;
    console.log("round", n);
    if (n > 1) {
      await backdate("ends/" + (n - 1), 8000);
      await backdate("awards/" + (n - 1) + "/at", 6000);
    }
    await update(at(1), begin(n));
    if (n === 1) {
      await deny(give(1, 1, [1, 2, 3, 4]));
      await deny(give(2, 1, [0, 1, 2, 3]));
      await deny(give(2, 1, [1, 2, 3, 3]));
      await deny(set(at(2, "/entries/1/null"), true));
      await deny(give(2, 1, [65, 1, 2, 3]));
      await deny(give(2, 1, [1, 2, 3]));
      await deny(send(1, 1, 0));
      await deny(update(at(3), reveal(1)));
      await deny(win(1, 1, 0));
      await deny(send(2, 1, 3));
    }
    for (let i = 1; i <= 8; i++) {
      if (i === judge) continue;
      if (n === 3) continue;
      const card = base + n;
      await give(i, n, [card, card + 12, card + 24, n === 1 ? 33 : 1 + base]);
      if (n === 1 && i === 2) {
        await deny(get(at(1, "/hands/1/user2")));
        await deny(give(2, 1, [1, 2, 3, 4]));
        await deny(send(2, 1, 15));
        await deny(update(at(2), submitLine(1, "user3", 1)));
        await deny(set(at(2, "/entries/1/1"), true));
        await deny(
          update(at(2), { "picks/1/user2": 1, "table/locks/user2": 1 }),
        );
      }
      if (n === 2 && i === 1) await deny(send(i, n, 1));
      await send(i, n, n === 4 || i === 8 ? 0 : i === 7 ? card + 12 : card);
      if (n === 1 && i === 2) {
        await deny(get(at(1, "/entries/1")));
        await deny(get(at(1, "/picks/1")));
        await deny(send(2, 1, 13));
        await deny(set(at(2, "/entries/1/13"), true));
      }
    }
    if (n === 3) {
      await backdate("starts/3", 46000);
      await deny(send(1, 3, 0));
    }
    await update(at(4), reveal(n));
    if (n === 1) {
      await deny(get(at(3, "/entries/1")));
      await deny(get(at(1, "/picks/1")));
      await deny(get(at(3, "/picks/1/user2")));
      assert.deepEqual(Object.keys((await get(at(1, "/entries/1"))).val()), [
        "1",
        "13",
      ]);
      await deny(win(1, n, 42));
      await deny(win(1, n, 0));
      await deny(win(3, n, 1));
      await deny(update(at(1), begin(2)));
    }
    if (n === 2) {
      await backdate("ends/2", 76000);
      await deny(win(2, 2, 2));
    }
    if (n === 8) await deny(remove(at(1)));
    await win(n >= 2 && n <= 4 ? 6 : judge, n, n >= 2 && n <= 4 ? 0 : base + n);
    const picks = (await get(at(4, "/picks/" + n))).val() ?? {};
    if (n === 1) {
      assert.equal(Object.values(picks).filter((v) => v === 1).length, 5);
      await deny(win(1, 1, 13));
      await deny(update(at(3), begin(2)));
    }
    if (n === 8) await deny(remove(at(2)));
  }
  console.log(
    "Uncalled For: hidden hands, anonymous duplicate lines, awards, timeouts, judge rotation and rematch verified",
  );
} finally {
  for (const app of apps) await deleteApp(app);
}
