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
  ballot,
  publish,
  verdict,
  broadcast,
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
const join = (i: number, issue = 91) =>
  update(ref(clients[i]), admission(code, "user" + i, "Guest " + i, i, issue));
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
try {
  await deny(join(1, 160));
  await join(1);
  assert.equal((await get(at(2, "/table/edition"))).val(), 6);
  await deny(get(at(2, "/table")));
  await join(2);
  await deny(update(at(1), begin(1)));
  await join(3);
  const play = (i: number, cmd: Record<string, unknown>) => update(at(i), cmd);
  for (const i of [1, 2]) await set(at(i, "/table/ready/user" + i), true);
  await deny(play(1, begin(1)));
  await set(at(3, "/table/ready/user3"), true);
  await deny(play(2, begin(1)));
  await play(1, begin(1));
  await deny(join(4));
  await deny(set(at(1, "/table/issue"), 1));
  await deny(play(1, ballot(1, "user1", 1)));
  await deny(play(2, publish(1, "user2", 1, false)));
  await deny(play(2, broadcast(1, false, true)));
  await deny(play(1, broadcast(2, false, false)));
  await play(1, broadcast(1, true, true));
  await deny(play(1, broadcast(1, false, false)));
  await deny(play(2, publish(1, "user2", 1, false)));
  await backdate("press/1/air/at", 6000);
  await deny(play(1, publish(1, "user1", 0, false)));
  await deny(play(2, publish(1, "user3", 2, false)));
  await deny(play(2, publish(1, "user2", 2, false)));
  await deny(play(2, publish(1, "user2", 561, false)));
  await deny(
    play(2, { ...publish(1, "user2", 1, true), "table/bets/user2": null }),
  );
  await deny(play(2, { "table/bets/user2": 1 }));
  await play(2, publish(1, "user2", 1, true));
  await deny(play(2, publish(1, "user2", 9, false)));
  await deny(play(3, publish(1, "user3", 2, false)));
  await backdate("press/1/mic", 5000);
  await deny(play(3, { "table/press/1/mic": { ".sv": "timestamp" } }));
  await deny(play(3, verdict(1, "user3", 1)));
  await deny(play(2, reveal(1)));
  await backdate("press/1/air/at", 52000);
  await deny(play(3, publish(1, "user3", 2, false)));
  await deny(play(1, verdict(1, "user1", 1)));
  await deny(play(1, verdict(1, "user1", 3)));
  await play(1, verdict(1, "user1", 2));
  await deny(get(at(2, "/picks/1/user1")));
  await deny(play(1, verdict(1, "user1", 0)));
  await play(2, verdict(1, "user2", 1));
  await deny(play(1, reveal(1)));
  await play(3, verdict(1, "user3", 0));
  await play(3, reveal(1));
  assert.equal((await get(at(2, "/picks/1/user1"))).val(), 2);
  await deny(get(at(8, "/picks/1")));
  await deny(remove(at(1)));
  await deny(play(2, begin(2)));
  for (const n of [2, 3, 4]) {
    await backdate("ends/" + (n - 1), 6000);
    await play(2, begin(n));
    await backdate("starts/" + n, 36000);
    await play(3, broadcast(n, false, true));
    await backdate("press/" + n + "/air/at", 6000);
    if (n === 3) await deny(play(2, publish(3, "user2", 9, true)));
    if (n === 4) await play(2, publish(4, "user2", 9, true));
    await backdate("press/" + n + "/air/at", 77000);
    await deny(play(1, verdict(n, "user1", 0)));
    await play(3, reveal(n));
  }
  await deny(get(at(2, "/deals/user1/3")));
  await backdate("created", 7200100);
  await deny(get(at(2, "/table")));
  await remove(at(1));
  console.log(
    "Press room readiness, role, wager, deadline, private ballot, rematch and expiry checks passed",
  );
} finally {
  for (const app of apps) await deleteApp(app);
}
