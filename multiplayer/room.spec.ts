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
import { admission, begin, ballot, reveal, randomCode } from "./protocol.ts";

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
const join = (i: number, seat = i, name = "Player " + i) =>
  update(ref(clients[i]), admission(code, "user" + i, name, seat));
const deny = async (task: Promise<unknown>) =>
  assert.rejects(task, /permission.denied/i);
try {
  await deny(join(0, 1));
  await join(1);
  await deny(get(ref(clients[1], "rooms")));
  await deny(get(at(2, "/table")));
  await deny(join(2, 2, "<script>"));
  await deny(join(2, 7));
  await deny(join(1, 2));
  await deny(update(at(1), begin(1)));
  for (let i = 2; i <= 8; i++) await join(i);
  await deny(join(9, 9));
  await deny(set(at(1, "/table/scores/user1"), 999));
  await deny(set(at(2, "/table/created"), Date.now() + 1_000_000));
  await deny(set(at(2, "/table/size"), 4));
  await deny(remove(at(2)));
  await deny(get(ref(clients[1], "admissions")));
  await deny(get(at(9, "/table/players/user1")));
  await deny(set(at(2, "/table/players/user1"), "Hijack"));
  await deny(update(at(2), begin(1)));
  await deny(update(at(1), begin(2)));
  await update(at(1), begin(1));
  await deny(remove(at(1)));
  await deny(update(at(2), reveal(2)));
  await deny(update(at(1), ballot(2, "user1", 4)));
  await deny(update(at(9), ballot(1, "user9", 1)));
  await deny(remove(at(2, "/table/seats/1")));
  await deny(update(at(1), { "table/locks/user1": 1 }));
  await deny(update(at(1), { "picks/1/user1": 1 }));
  await deny(update(at(1), ballot(1, "user2", 3)));
  await deny(update(at(1), ballot(1, "user1", 9 as 1)));
  await update(at(1), ballot(1, "user1", 3));
  await deny(update(at(1), ballot(1, "user1", 1)));
  await deny(get(at(2, "/picks/1/user1")));
  await deny(get(at(1, "/picks/1")));
  await deny(update(at(1), reveal(1)));
  await deny(update(at(1), begin(2)));
  for (let i = 2; i <= 8; i++) await update(at(i), ballot(1, "user" + i, 1));
  await deny(get(at(2, "/picks/1")));
  await update(at(2), reveal(1));
  assert.equal((await get(at(7, "/picks/1/user1"))).val(), 3);
  await deny(get(at(9, "/picks/1")));
  await deny(get(at(0, "/picks/1")));
  await deny(get(at(1, "/picks")));
  await deny(update(at(2), ballot(1, "user2", 2)));
  await deny(update(at(2), begin(2)));
  // Use the emulator clock fixture to exercise expiry without making tests wait two hours.
  const setTime = async (key: string, value: number) => {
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
        body: JSON.stringify(value),
      },
    );
    assert(r.ok);
  };
  await setTime("ends/1", Date.now() - 10000);
  await update(at(3), begin(2));
  await deny(update(at(1), ballot(1, "user1", 3)));
  await deny(update(at(1), reveal(2)));
  await setTime("starts/2", Date.now() - 61000);
  await deny(update(at(1), ballot(2, "user1", 3)));
  await update(at(5), reveal(2));
  assert.equal((await get(at(2, "/picks/2"))).val(), null);
  await setTime("created", Date.now() - 7201000);
  await deny(get(at(3, "/table")));
  await deny(get(at(1, "/picks/1")));
  await deny(update(at(2), begin(3)));
  await remove(at(1));
  console.log(
    "8-player permissions, privacy, immutable locks and reveal passed",
  );
} finally {
  for (const app of apps) await deleteApp(app);
}
