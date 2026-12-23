import { initializeApp, getApps, getApp } from "firebase/app";
import {
  initializeAuth,
  browserLocalPersistence,
  signInAnonymously,
  getAuth,
} from "firebase/auth";
import {
  forceWebSockets,
  getDatabase,
  get,
  onValue,
  ref,
  remove,
  update,
  goOnline,
  goOffline,
  type Database,
} from "firebase/database";
import qr from "qrcode-generator";
import {
  admission,
  broadcast,
  publish,
  verdict,
  submitLine,
  awardLine,
  begin,
  ballot,
  reveal,
  randomCode,
  type Catalogue,
  type Route,
  type Votes,
  type Draws,
  type Table,
} from "./protocol.ts";

export interface Listeners {
  table: (table: Table | null) => void;
  connection: (connected: boolean) => void;
  error: () => void;
}

let identity: Promise<{ db: Database; uid: string }> | undefined;
async function signIn(): Promise<{ db: Database; uid: string }> {
  const response = await fetch("/__/firebase/init.json");
  if (!response.ok) throw Error("Firebase unavailable");
  const config = await response.json();
  if (config.projectId !== "bad-company-games" || !config.apiKey)
    throw Error("Incorrect Firebase site");
  const existing = getApps().length > 0;
  const app = existing
    ? getApp()
    : initializeApp({
        ...config,
        databaseURL:
          "https://bad-company-games-default-rtdb.europe-west1.firebasedatabase.app",
      });
  const auth = existing
    ? getAuth(app)
    : initializeAuth(app, { persistence: browserLocalPersistence });
  await auth.authStateReady();
  const user = auth.currentUser ?? (await signInAnonymously(auth)).user;
  forceWebSockets();
  return { db: getDatabase(app), uid: user.uid };
}

export class Session {
  readonly code: string;
  readonly uid: string;
  private db: Database;
  private stop: (() => void)[] = [];
  private offset = 0;
  constructor(db: Database, uid: string, code: string) {
    this.db = db;
    this.uid = uid;
    this.code = code;
  }
  private path(suffix = "") {
    return ref(this.db, "rooms/" + this.code + suffix);
  }
  async enter(
    name: string,
    create: boolean,
    issue?: number | Catalogue,
  ): Promise<void> {
    const { db, code, uid } = this;
    if (create) return update(ref(db), admission(code, uid, name, 1, issue));
    // Restore a locked seat before checking whether new admissions are allowed.
    if ((await get(this.path("/table/players/" + uid))).exists()) return;
    if (!name) throw Error("No saved seat");
    const edition = (await get(this.path("/table/edition"))).val();
    for (let attempt = 0; attempt < 8; attempt++) {
      const size: number = (await get(this.path("/table/size"))).val();
      if (!size || size >= 8) throw Error("Unavailable");
      try {
        return await update(
          ref(db),
          admission(
            code,
            uid,
            name,
            size + 1,
            edition === 8
              ? { stock: 0, uncalled: true }
              : edition === 7
                ? { stock: 0 }
                : edition === 6
                  ? 0
                  : undefined,
          ),
        );
      } catch (error) {
        // Concurrent requests may have both targeted the last empty seat.
        if ((await get(this.path("/table/size"))).val() === size) throw error;
      }
    }
    throw Error("Room filled");
  }
  listen(events: Listeners): void {
    this.stop = [
      onValue(ref(this.db, ".info/serverTimeOffset"), (snap) => {
        this.offset = snap.val() ?? 0;
      }),
      onValue(ref(this.db, ".info/connected"), (snap) =>
        events.connection(!!snap.val()),
      ),
      onValue(
        this.path("/table"),
        (snap) => events.table(snap.val()),
        events.error,
      ),
    ];
  }
  now(): number {
    return Date.now() + this.offset;
  }
  setReady(value: boolean): Promise<void> {
    return update(this.path(""), { ["table/ready/" + this.uid]: value });
  }
  start(turn: number): Promise<void> {
    return update(this.path(), begin(turn));
  }
  lock(turn: number, route: Route): Promise<void> {
    return update(this.path(), ballot(turn, this.uid, route));
  }
  broadcast(turn: number, alternate: boolean, lawyer: boolean): Promise<void> {
    return update(this.path(), broadcast(turn, alternate, lawyer));
  }
  publish(turn: number, card: number, bet: boolean): Promise<void> {
    return update(this.path(), publish(turn, this.uid, card, bet));
  }
  verdict(turn: number, seat: number): Promise<void> {
    return update(this.path(), verdict(turn, this.uid, seat));
  }
  async hand(turn: number, cards: number[]): Promise<number[]> {
    const path = this.path("/hands/" + turn + "/" + this.uid);
    const existing = await get(path);
    if (existing.exists()) return existing.val();
    await update(this.path(), { ["hands/" + turn + "/" + this.uid]: cards });
    return cards;
  }
  submitLine(turn: number, card: number): Promise<void> {
    return update(this.path(), submitLine(turn, this.uid, card));
  }
  async lines(turn: number): Promise<number[]> {
    const snap = await get(this.path("/entries/" + turn));
    return Object.keys(snap.val() ?? {}).map(Number);
  }
  award(turn: number, card: number): Promise<void> {
    return update(this.path(), awardLine(turn, card));
  }
  finish(turn: number): Promise<void> {
    return update(this.path(), reveal(turn));
  }
  async read(turn: number): Promise<Votes> {
    return (await get(this.path("/picks/" + turn))).val() ?? {};
  }
  async ownDraws(): Promise<Draws> {
    return (await get(this.path("/deals/" + this.uid))).val();
  }
  async revealedDraw(uid: string, turn: number): Promise<number> {
    const value = (await get(this.path("/deals/" + uid + "/" + turn))).val();
    if (!Number.isInteger(value)) throw Error("Missing deal");
    return value;
  }
  close(): Promise<void> {
    return remove(this.path());
  }
  disconnect(): void {
    this.stop.forEach((stop) => stop());
    this.stop = [];
    goOffline(this.db);
  }
}

export async function connect(
  name: string,
  joinCode: string,
  create: boolean,
  issue?: number | Catalogue,
): Promise<Session> {
  const { db, uid } = await (identity ??= signIn().catch((error) => {
    identity = undefined;
    throw error;
  }));
  goOnline(db);
  const session = new Session(db, uid, create ? randomCode() : joinCode);
  try {
    await session.enter(name, create, issue);
    return session;
  } catch (error) {
    session.disconnect();
    throw error;
  }
}

export function qrCode(url: string): string {
  const code = qr(0, "M");
  code.addData(url);
  code.make();
  // Draw locally. Only the room locator belongs in the invitation.
  const size = code.getModuleCount();
  const dots: string[] = [];
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++)
      if (code.isDark(y, x)) dots.push("M" + x + " " + y + "h1v1h-1z");
  return (
    '<svg role="img" aria-label="Scan to join the room" viewBox="-4 -4 ' +
    (size + 8) +
    " " +
    (size + 8) +
    '" shape-rendering="crispEdges"><path fill="black" d="' +
    dots.join("") +
    '"/></svg>'
  );
}
