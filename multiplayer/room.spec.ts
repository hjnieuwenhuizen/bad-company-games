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
  broadcast,
  publish,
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
const join = (i: number, seat = i, name = "Player " + i) =>
  update(ref(clients[i]), admission(code, "user" + i, name, seat));
const deny = async (task: Promise<unknown>) =>
  assert.rejects(task, /permission.denied/i);
try {
  await deny(join(0, 1));
  const malformed = admission(code, "user1", "Tester", 1);
  const slips = malformed[path + "/deals/user1"] as Record<string, number>;
  slips["5"] = -1;
  await deny(update(ref(clients[1]), malformed));
  delete slips["5"];
  await deny(update(ref(clients[1]), malformed));
  const skip = admission(code, "user1", "Skip", 1);
  skip[path + "/table/ready/user1"] = true;
  await deny(update(ref(clients[1]), skip));
  await join(1);
  await deny(set(at(1, "/table/issue"), 5));
  await deny(
    update(ref(clients[2]), admission(code, "user2", "Wrong Game", 2, 17)),
  );
  await deny(get(ref(clients[1], "rooms")));
  await deny(get(at(2, "/table")));
  await deny(join(2, 2, "<script>"));
  await deny(join(2, 7));
  await deny(join(1, 2));
  await deny(update(at(1), begin(1)));
  for (let i = 2; i <= 8; i++) await join(i);
  await deny(join(9, 9));
  await deny(get(at(1, "/deals/user2")));
  await deny(get(at(1, "/deals/user2/5")));
  await deny(set(at(1, "/deals/user1/5"), 1234));
  await deny(get(at(8, "/deals/user1/3")));
  assert.equal(
    Object.keys((await get(at(2, "/deals/user2"))).val()).length,
    30,
  );
  await deny(set(at(1, "/table/scores/user1"), 999));
  await deny(set(at(2, "/table/created"), Date.now() + 1_000_000));
  await deny(set(at(2, "/table/size"), 4));
  await deny(remove(at(2)));
  await deny(get(ref(clients[1], "admissions")));
  await deny(get(at(9, "/table/players/user1")));
  await deny(set(at(2, "/table/players/user1"), "Hijack"));
  await deny(update(at(2), begin(1)));
  await deny(update(at(1), begin(2)));
  await deny(update(at(1), begin(1)));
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
  const ready = (i: number) => at(i, "/table/ready/user" + i);
  await deny(set(ready(9), true));
  await deny(set(at(1, "/table/ready/user2"), true));
  await deny(set(ready(2), 1));
  await deny(remove(ready(2)));
  for (let i = 1; i <= 8; i++) await set(ready(i), true);
  await set(ready(8), false);
  await deny(update(at(1), begin(1)));
  await setTime("created", Date.now() - 95000);
  await deny(update(at(2), begin(1)));
  await setTime("created", Date.now() - 1000);
  await set(ready(8), true);
  await deny(update(at(1), { ...begin(1), "table/ready/user1": false }));
  await deny(update(at(2), begin(1)));
  await update(at(1), begin(1));
  await deny(update(at(1), broadcast(1, false, false)));
  await deny(update(at(2), publish(1, "user2", 1, true)));
  await deny(set(ready(8), false));
  await deny(remove(at(1)));
  await deny(update(at(2), reveal(2)));
  await deny(update(at(1), ballot(2, "user1", 4)));
  await deny(update(at(9), ballot(1, "user9", 1)));
  await deny(remove(at(2, "/table/seats/1")));
  await deny(update(at(1), { "table/locks/user1": 1 }));
  await deny(update(at(1), { "picks/1/user1": 1 }));
  await deny(update(at(1), ballot(1, "user2", 3)));
  await deny(update(at(1), ballot(1, "user1", 9 as 1)));
  await deny(update(at(1), ballot(1, "user1", 6)));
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
  await setTime("ends/1", Date.now() - 10000);
  await update(at(3), begin(2));
  await deny(update(at(1), ballot(1, "user1", 3)));
  await deny(update(at(1), reveal(2)));
  await setTime("starts/2", Date.now() - 61000);
  await deny(update(at(1), ballot(2, "user1", 3)));
  await update(at(5), reveal(2));
  assert.equal((await get(at(2, "/picks/2"))).val(), null);
  // Rematch with concurrent locks. Force each possible event combination.
  for (let n = 3; n <= 20; n++) {
    const r = ((n - 1) % 5) + 1;
    const game = Math.floor((n - 1) / 5);
    const created = Math.floor((Date.now() - 150000) / 6) * 6 + game;
    await setTime("created", created);
    await setTime("ends/" + (n - 1), Date.now() - 7000);
    await update(at(3), begin(n));
    const free = (created + n) % 2 === 1;
    if (r === 3 && (created + n) % 3 === 1)
      await deny(update(at(5), ballot(n, "user5", 1)));
    if (r === 1 || (r === 3 && n > 3) || (r === 4 && !free) || r === 5)
      await deny(update(at(1), ballot(n, "user1", 7)));
    if (r === 4 && free) await deny(get(at(3, "/deals/user1/" + n)));
    const reused = r === 5 && (created + n) % 2 === 1;
    if (reused) await deny(update(at(2), ballot(n, "user2", 6)));
    await Promise.all(
      Array.from({ length: 8 }, (_, k) => {
        const i = k + 1;
        const use =
          (i === 1 && (r === 2 || n === 3 || (r === 4 && free))) ||
          (i === 2 && (r === 4 || (r === 5 && !reused)));
        return update(at(i), ballot(n, "user" + i, use ? 6 : 4));
      }),
    );
    await deny(get(at(8, "/picks/" + n)));
    await update(at(2), reveal(n));
    if (r >= 3) assert.ok((await get(at(6, "/deals/user3/" + n))).exists());
    await deny(get(at(6, "/deals/user3/" + (Math.ceil(n / 5) * 5 + 5))));
    await deny(get(at(9, "/deals/user3/" + n)));
  }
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
