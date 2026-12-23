// Keep the offline file self-contained. Local previews hand room setup to the HTTPS site.
const portableGame = location.protocol === "file:";
function roomLink(host: boolean, label: string, cls: string): string {
  if (onlineAvailable)
    return button(host ? "onlineHost" : "onlineJoin", label, cls);
  return `<a class="${cls}" href="https://bad-company-games.web.app/#${host ? (featured === 9 ? "uncalled" : featured === 2 ? "fine" : featured === 1 ? "press" : "host") : "join"}">${label}</a>`;
}
type RoomClient = typeof import("../multiplayer/client.ts");
type RoomSession = import("../multiplayer/client.ts").Session;
type RoomTable = import("../multiplayer/protocol.ts").Table;
type Revealed = import("../multiplayer/protocol.ts").Votes;
const onlineAvailable =
  location.protocol === "https:" &&
  ["bad-company-games.web.app", "bad-company-games.firebaseapp.com"].includes(
    location.hostname,
  );
const codeFormat = /^[A-HJ-NP-Z2-9]{8}$/;
const nickname = /^[A-Za-z0-9][A-Za-z0-9 _-]{0,15}$/;
let room: RoomSession | undefined;
let closing: RoomSession | undefined;
let table: RoomTable | undefined;
let invitation = "",
  roomError = "",
  inviteQr = "";
let isCreator = false,
  joining = false,
  connected = false,
  pending = false;
let onlineChoice: Route | null = null;
let viewerGeneration = 0,
  requestAfter = 0;
let votes = new Map<number, Revealed>();
const loadingVotes = new Set<number>();
function rememberedCode(): string {
  try {
    const value = localStorage.getItem("getaway-code") || "";
    return codeFormat.test(value) ? value : "";
  } catch {
    return "";
  }
}
function remember(value: string): void {
  try {
    localStorage.setItem("getaway-code", value);
  } catch {
    /* The URL still works. */
  }
}
function showForm(host: boolean, code = ""): void {
  isCreator = host;
  invitation = code;
  roomError = "";
  joining = false;
  go("room");
}
function inviteUrl(code: string): string {
  return (
    location.origin +
    "/#room=" +
    code +
    (featured === 9
      ? "&uncalled=1"
      : featured === 2
        ? "&fine=1"
        : featured === 1
          ? "&press=1"
          : "")
  );
}
function roomForm(): string {
  const game = games[featured].name;
  return `<small>${isCreator || invitation ? game + " · " : ""}Online multiplayer</small><h1>${isCreator ? "Host " + game : "Join room"}</h1>
 <p>${isCreator ? "Choose a nickname to get your QR code. Have " + (games[featured].min === 3 ? "2–7" : "3–7") + " friends scan it on their phones." : "Enter your nickname to join. Keep this phone with you for your secret choices."}</p>
 <form id="room-form">${isCreator ? "" : `<label>Room code<input id="room-key" placeholder="8 characters" maxlength="9" autocapitalize="characters" autocomplete="off" value="${invitation}" required></label>`}
 <label>Your nickname<input id="alias" placeholder="e.g. Pickles" maxlength="16" autocomplete="off" required></label>
 <p class="hint">Use a nickname, not personal details. Room access expires after two hours.</p>
 <button class="primary" ${joining ? "disabled" : ""}>${joining ? "Connecting…" : isCreator ? "Create room &amp; show QR" : "Join room"}</button></form>
 <p id="notice" role="alert">${roomError}</p>${!isCreator && rememberedCode() && !joining ? button("resume", "Resume " + rememberedCode(), "link") : ""}`;
}
function exitRoom(forget = false, preserveHash = false): void {
  viewerGeneration++;
  room?.disconnect();
  room = undefined;
  table = undefined;
  connected = false;
  pending = false;
  joining = false;
  currentLine = newLineRound();
  clearHeist();
  resetNews();
  requestAfter = 0;
  if (forget) remember("");
  if (!preserveHash && onlineAvailable && location.hash.startsWith("#room="))
    history.replaceState(null, "", location.pathname);
}
function stopRoom(message: string): void {
  exitRoom(true);
  showForm(false);
  notifyRoom(message);
}
function notifyRoom(message: string): void {
  roomError = message;
  const notice = document.getElementById("notice");
  if (notice) notice.textContent = message;
}
async function enterRoom(
  name: string,
  code: string,
  create: boolean,
): Promise<void> {
  if (joining || !onlineAvailable) return;
  if (!create && !codeFormat.test(code))
    return notifyRoom(
      "Enter all eight letters or numbers from the host’s screen.",
    );
  if ((create || name) && !nickname.test(name))
    return notifyRoom(
      "Start with a letter or number. Use letters, numbers, spaces, dashes or underscores.",
    );
  const generation = ++viewerGeneration;
  joining = true;
  invitation = code;
  notifyRoom("");
  const submit = document.querySelector<HTMLButtonElement>("#room-form button");
  if (submit) {
    submit.disabled = true;
    submit.textContent = "Connecting…";
  }
  const reminder = setTimeout(() => {
    if (generation === viewerGeneration)
      notifyRoom(
        "Waiting for Firebase. Check your connection and reload to retry.",
      );
  }, 12000);
  try {
    const moduleUrl = "./rooms.js";
    const api: RoomClient = await import(moduleUrl);
    const session = await api.connect(
      name,
      code,
      create,
      create && featured === 9
        ? { stock: lineStock(), uncalled: true }
        : create && featured === 2
          ? { stock: fineStock() }
          : create && featured === 1
            ? nextIssue()
            : undefined,
    );
    if (generation !== viewerGeneration) {
      if (!room) session.disconnect();
      return;
    }
    room = session;
    inviteQr = api.qrCode(inviteUrl(session.code));
    history.replaceState(null, "", inviteUrl(session.code));
    remember(session.code);
    notifyRoom("");
    session.listen({
      connection(value) {
        if (room !== session) return;
        connected = value;
        if (table) render(false);
      },
      table(value) {
        if (room !== session) return;
        if (!value && closing === session) return;
        if (!value || !value.players[session.uid])
          return stopRoom("Room closed. Start a new room.");
        const news = value.edition === 6;
        featured = roomGame(value);
        if (value.edition === 8 && !table) {
          inviteQr = api.qrCode(inviteUrl(session.code));
          history.replaceState(null, "", inviteUrl(session.code));
        }
        const awarded =
          !!value.turn &&
          !!value.awards?.[value.turn] &&
          !table?.awards?.[value.turn];
        const liveNow =
          news &&
          value.turn &&
          value.press?.[value.turn]?.air &&
          !table?.press?.[value.turn]?.air;
        const moved = table?.turn !== value.turn;
        const revealed =
          !!value.turn &&
          !!value.ends?.[value.turn] &&
          !table?.ends?.[value.turn];
        if (moved || revealed || awarded) {
          currentLine = newLineRound();
          if (
            moved &&
            value.edition === 8 &&
            value.turn &&
            value.seats[1] === session.uid
          )
            keepLines(value, value.turn);
          contractChoice = null;
          if (
            value.edition === 7 &&
            value.turn &&
            value.seats[1] === session.uid
          )
            keepStock(value, value.turn);
          resetNews();
          if (news && value.turn && value.seats[1] === session.uid)
            rememberIssue(value, value.turn);
          onlineChoice = null;
          betray = false;
          roomError = "";
          requestAfter = 0;
        }
        table = value;
        render(moved || revealed || awarded || !!liveNow);
        syncRoom();
      },
      error() {
        // Deleting the room can revoke its listener before the write resolves.
        // Let eraseRoom await the acknowledgement before disconnecting.
        if (room === session && closing !== session)
          stopRoom("This room has closed or expired.");
      },
    });
  } catch {
    if (generation !== viewerGeneration) return;
    notifyRoom(
      !navigator.onLine
        ? "You’re offline. Reconnect to join a room."
        : create
          ? "Couldn’t create a room. Check your connection and wait a few seconds before retrying."
          : !name
            ? "Couldn’t restore this seat. Use the same browser you first joined with."
            : "Check the code and connection. Ask your host to refresh and create a new room if this one is old, full or already started.",
    );
    if (submit) {
      submit.disabled = false;
      submit.textContent = "Try again";
    }
  } finally {
    clearTimeout(reminder);
    if (generation === viewerGeneration) joining = false;
  }
}
function orderSeats(t: RoomTable): string[] {
  return Array.from({ length: t.size }, (_, i) => t.seats[i + 1]);
}
function roundNumber(turn: number): number {
  return ((turn - 1) % 5) + 1;
}
function locks(t: RoomTable): number {
  return orderSeats(t).filter((uid) => t.locks?.[uid] === t.turn).length;
}
function seconds(ms: number): number {
  return Math.max(0, Math.ceil(ms / 1000));
}
function onlineTwist(t: RoomTable, turn: number): number {
  const index = Math.floor((turn - 1) / 5);
  return heistOrder(index, t.created)[roundNumber(turn) - 1];
}

function lobbyReady(t: RoomTable): boolean {
  return (
    (t.edition ?? 0) < 5 || orderSeats(t).every((id) => t.ready?.[id] === true)
  );
}
function liveLobby(s: RoomSession, t: RoomTable): string {
  const host = t.seats[1] === s.uid;
  const canStart = host || s.now() >= t.created + 90000;
  const news = t.edition === 6,
    game = roomGame(t),
    min = games[game].min;
  const needsReady = (t.edition ?? 0) >= 5;
  const ready = t.ready?.[s.uid] === true;
  const seats = orderSeats(t);
  const total = seats.filter((id) => t.ready?.[id]).length;
  const invite = `<p>Friends scan this QR code or enter the code under <b>Join room</b>.</p>
  <div class="invite">${inviteQr}<strong>${s.code.slice(0, 4)} ${s.code.slice(4)}</strong>${button("copy", "Copy invite link", "link")}</div>`;
  const roll = seats
    .map(
      (id, i) =>
        `<span>${t.players[id]}${id === s.uid ? " (you)" : ""}${i === 0 ? " · Host" : ""}${needsReady ? `<small class="${t.ready?.[id] ? "ok" : ""}">${t.ready?.[id] ? "✓ Ready" : "Not ready"}</small>` : ""}</span>`,
    )
    .join("");
  const toggle = needsReady
    ? button(
        "lobbyReady",
        ready ? "✓ Ready · Undo" : "I’m ready",
        ready ? "link" : "primary",
        `aria-pressed="${ready}" ${pending || !connected ? "disabled" : ""}`,
      )
    : "";
  const enough = t.size >= min;
  const label = !enough
    ? "Need " + (min - t.size) + " more"
    : !lobbyReady(t)
      ? "Waiting for " + (t.size - total)
      : canStart
        ? "Start " + games[game].name
        : "Waiting for the host";
  const launch =
    !needsReady || ready
      ? button(
          "launch",
          label,
          "primary",
          !enough || !lobbyReady(t) || !canStart || pending || !connected
            ? "disabled"
            : "",
        )
      : "";
  const help = needsReady ? "All players must be ready. " : "";
  return `<h1>${host ? (game === 9 ? "Court is in session" : game === 2 ? "Open for business" : news ? "Call the press" : "Assemble the crew") : "You’re in!"}</h1>
  ${game === 9 ? "<p>Uncalled For · Adult humour · 18+</p>" : ""}${host ? invite : ""}
  ${tutorial(game)}
  ${toggle}
  <div class="roll"><b>${needsReady ? total + " / " + t.size + " ready · " + min + "–8 players" : t.size + " / 8 seats"}</b>${roll}</div>
  ${launch}
  <p class="hint">${help}${host ? "Start once the whole crew is here. Missing someone? They can rejoin on the same phone or you can create a new room." : "The host starts the game. After 90 seconds anyone can start it."}</p>
  ${host ? "" : `<details class="help"><summary>Invite more friends</summary>${invite}</details>`}`;
}
function liveRound(s: RoomSession, t: RoomTable, n: number): string {
  const r = roundNumber(n),
    twist = onlineTwist(t, n),
    speaker = t.players[t.seats[1 + ((n - 1 + t.created) % t.size)]],
    locked = t.locks?.[s.uid] === n,
    remaining = seconds(t.starts![n] + 60000 - s.now());
  const options = offers(twist)
    .map((ride, i) =>
      button(
        "ride-" + (i + 1),
        `<span class="symbol">${icon(i + 1)}</span><span><b>${ride.name}</b><span>${ride.seats ? "Exactly " + ride.seats : "Any number"}</span></span><strong>+${ride.points}${r === 5 && i === 3 ? " / 3" : ""}</strong>`,
        "route",
        `aria-pressed="${onlineChoice === i + 1}"`,
      ),
    )
    .join("");
  return `<div class="pulse"><b>Round ${r} / 5</b><strong id="remaining">${remaining}s</strong><span>${locks(t)}/${t.size} locked</span></div>
 ${
   locked || pending || !remaining
     ? `<div class="sealed">${art(7)}<h1>${pending ? "Confirming…" : locked ? "Lips sealed." : "Time’s up!"}</h1><p>${pending ? "Waiting for server confirmation." : locked ? "Phone down. You can’t change your ride." : "Unsubmitted choices score zero."}</p></div>`
     : `<h1>${twists[twist - 1][0]}</h1><p>${twists[twist - 1][1]}</p>
 <p class="dare">${icebreaker(twist, speaker)}</p>
 <p class="private">${icon("lock")} ${t.players[s.uid]} · Private choice</p>
 <div class="routes">${options}</div>
 <p class="hint">Negotiate out loud. Lock in secret. Wrong headcount scores zero.</p>
 ${button("commit", icon("lock") + " Lock " + (onlineChoice ? offers(twist)[onlineChoice - 1].name : "choice"), "primary", !onlineChoice || !connected ? "disabled" : "")}`
 }${rulesHelp()}`;
}
function liveResult(s: RoomSession, t: RoomTable, n: number): string {
  const ids = orderSeats(t),
    r = roundNumber(n),
    end = t.ends![n];
  const total = ids.map(() => 0);
  let delta: number[] = [];
  for (let i = n - r + 1; i <= n; i++) {
    const record = votes.get(i);
    if (!record)
      return `<h1>Opening the envelopes…</h1><p>Waiting for the server’s reveal.</p>`;
    delta = score(
      onlineTwist(t, i),
      ids.map((id) => (record[id] as Route | undefined) ?? null),
    );
    delta.forEach((d, k) => (total[k] += d));
  }
  const leaders = ids.filter((_, i) => total[i] === Math.max(...total));
  const title =
    r === 5
      ? leaders.length > 1
        ? "Shared glory!"
        : t.players[leaders[0]] + " wins!"
      : "Who got away?";
  const current = votes.get(n)!;
  const rows = ids
    .map((id, i) => ({ id, i }))
    .sort((a, b) => total[b.i] - total[a.i])
    .map(({ id, i }) => {
      const choice = current[id];
      const route = choice ? offers(onlineTwist(t, n))[choice - 1] : null;
      const riders = ids.filter((p) => current[p] === choice).length;
      return `<div class="outcome">${choice ? icon(choice) : "–"}<div><b>${i + 1}. ${t.players[id]}${id === s.uid ? " (you)" : ""}</b><br>${route ? route.name + (route.seats ? " · " + riders + "/" + route.seats : "") : "Timed out"}${route ? `<span class="reason">${classicReason(route, riders, delta[i])}</span>` : ""}</div><strong>+${delta[i]}</strong><b>${total[i]} pts</b></div>`;
    })
    .join("");
  const wait = seconds(end + 5200 - s.now());
  const missed = ids.filter((id, i) => current[id] && !delta[i]);
  const story = missed.length
    ? missed.map((id) => t.players[id]).join(", ") +
      " · Caught. Who changed the plan?"
    : ids.every((id) => current[id])
      ? "Everyone got away. Who accidentally told the truth?"
      : "A moment of silence for the crew who missed the deadline.";
  return `<div class="revealTitle">${art(8)}<div><small>Round ${r} / 5</small><h1>${title}</h1></div></div>
 <p class="dare">${story}</p>
 <div class="results">${rows}</div>
 <p class="hint">${r === 5 ? "Rematch with this crew for new twists. Start a new room to change players." : "Wrong headcount pays zero. Any player can start the next round."}</p>
 ${n < 50 ? button("advance", wait ? "Results · " + wait + "s" : r === 5 ? "Rematch · New twists" : "Start round " + (r + 1), "primary", wait || !connected || pending ? "disabled" : "") : "<p>Room limit reached. Create a new room.</p>"}`;
}
function onlineRoom(): string {
  if (!room || !table) return room ? "<h1>Finding the crew…</h1>" : roomForm();
  const n = table.turn;
  const news = table.edition === 6,
    fine = table.edition === 7;
  const body = !n
    ? liveLobby(room, table)
    : table.edition === 8
      ? lineView(table, room, n)
      : fine
        ? fineView(table, room, n)
        : news
          ? pressRoom(table, room, n)
          : (table.edition ?? 0) >= 4
            ? heistView(table, room.uid, room.now())
            : table.ends?.[n]
              ? liveResult(room, table, n)
              : liveRound(room, table, n);
  const canClose =
    room.uid === table.seats[1] &&
    (!n ||
      (n %
        (fine
          ? 2 * table.size
          : news || table.edition === 8
            ? table.size
            : 5) ===
        0 &&
        (table.edition === 8 ? table.awards?.[n] : table.ends?.[n])));
  return `<small>${games[roomGame(table)].name} · ${room.code} · ${connected ? "Connected" : "Reconnecting…"}</small>
 ${body}<p id="notice" role="alert">${roomError}</p>${canClose ? button("close", "Close room for everyone", "link") : ""}`;
}
async function roomCommand(
  command: () => Promise<void>,
  failure: string,
): Promise<void> {
  if (pending || !room || !connected) return;
  const session = room;
  pending = true;
  roomError = "";
  render(false);
  try {
    await command();
  } catch {
    if (room === session) roomError = failure;
  } finally {
    if (room === session) {
      pending = false;
      render(false);
      syncRoom();
    }
  }
}

async function eraseRoom(s: RoomSession): Promise<void> {
  // Local remove events are optimistic. Keep the socket until the server replies.
  closing = s;
  try {
    await s.close();
    if (room === s) stopRoom("Room closed. Start a new room.");
  } finally {
    if (closing === s) closing = undefined;
  }
}
function syncRoom(): void {
  const s = room,
    t = table;
  if (!s || !t || stage !== "room") return;
  const now = s.now(),
    n = t.turn;
  if (now >= t.created + 7200000) {
    if (closing !== s)
      void eraseRoom(s).catch(() => {
        if (room === s) stopRoom("Room expired after two hours.");
      });
    return;
  }
  if (!connected) return;
  if (!n) {
    const launch =
      document.querySelector<HTMLButtonElement>('[data-do="launch"]');
    if (
      !pending &&
      launch?.disabled &&
      t.size >= games[roomGame(t)].min &&
      lobbyReady(t) &&
      now >= t.created + 90000
    )
      render(false);
    return;
  }
  const news = t.edition === 6;
  const fine = t.edition === 7;
  const clock = news ? newsClock(t, n, now) : null;
  if (clock) {
    if (
      document.querySelector<HTMLElement>(".dc")?.dataset.phase !== clock.phase
    )
      render(true);
    const drop = document.querySelector<HTMLButtonElement>(
      '[data-do="dc-drop"]',
    );
    if (drop && !pending && deals.has(s.uid)) {
      const wait = micWait(t, n, now);
      drop.disabled = wait > 0;
      if (drop.textContent !== dropLabel(wait))
        drop.textContent = dropLabel(wait);
    }
    const timer = document.querySelector("#newsLeft");
    if (timer) timer.textContent = clock.left ? clock.left + "s" : "";
  }
  const end = t.ends?.[n];
  if (now >= requestAfter) {
    if ((t.edition ?? 0) >= 4) fetchDeals(s, t, n);
    for (
      let turn =
        t.edition === 8
          ? n - ((n - 1) % t.size)
          : fine
            ? n - ((n - 1) % (2 * t.size))
            : news
              ? n - speakerIndex(n, t.size)
              : n - roundNumber(n) + 1;
      turn <= n;
      turn++
    ) {
      if (
        (t.edition === 8 && !t.awards?.[turn]) ||
        !t.ends?.[turn] ||
        votes.has(turn) ||
        loadingVotes.has(turn)
      )
        continue;
      loadingVotes.add(turn);
      void s
        .read(turn)
        .then((result) => {
          if (room !== s) return;
          votes.set(turn, result);
          roomError = "";
          render(false);
        })
        .catch(() => {
          if (room === s) {
            requestAfter = s.now() + 1500;
            notifyRoom("Waiting for confirmed results…");
          }
        })
        .finally(() => {
          if (room === s) loadingVotes.delete(turn);
        });
    }
  }
  if (t.edition === 8) return syncLines(t, s, n);
  if (end) {
    const advance = document.querySelector<HTMLButtonElement>(
      '[data-do="advance"]',
    );
    if (advance && !pending) {
      const wait = seconds(end + 5200 - now);
      if (wait) advance.textContent = "Results · " + wait + "s";
      else if (advance.disabled) {
        advance.disabled = false;
        advance.textContent = fine
          ? fineNext(n, t.size)
          : news
            ? n % t.size === 0
              ? "Rematch · Fresh scandals"
              : "Next case"
            : roundNumber(n) === 5
              ? "Rematch"
              : "Start round " + (roundNumber(n) + 1);
      }
    }
    return;
  }
  if (clock && clock.phase !== "vote" && clock.phase !== "closed") return;
  const left = clock
    ? clock.left * 1000
    : t.starts![n] + (fine ? 40000 : 60000) - now;
  const timer = document.getElementById("remaining");
  if (timer) timer.textContent = seconds(left) + "s";
  if (
    left <= 0 &&
    document.querySelector('[data-do="commit"],[data-do="sign"]')
  )
    render(false);
  // Stagger automatic requests. Any connected seat can complete a stalled reveal.
  const all = locks(t) === t.size;
  if ((left <= 0 || all) && !pending && now >= requestAfter) {
    const rank = orderSeats(t).indexOf(s.uid);
    // Leave time for the first client's server acknowledgement to reach peers.
    const delay = rank * (news || fine ? 550 : 135) + 80;
    requestAfter = now + Math.max(2200, delay + 1000);
    setTimeout(() => {
      if (
        room !== s ||
        !connected ||
        table?.turn !== n ||
        table?.ends?.[n] ||
        pending
      )
        return;
      void roomCommand(() => s.finish(n), "Confirming the reveal…");
    }, delay);
  }
}
setInterval(syncRoom, 400);
function onlineAction(action: string): void {
  const s = room,
    t = table;
  if (!s || !t) return;
  const n = t.turn;
  switch (action) {
    case "copy":
      if (!navigator.clipboard) {
        notifyRoom("Share the eight-character code instead.");
        break;
      }
      navigator.clipboard.writeText(inviteUrl(s.code)).then(
        () => notifyRoom("Invite copied."),
        () => notifyRoom("Share the eight-character code instead."),
      );
      break;
    case "lobbyReady":
      if (!n && (t.edition ?? 0) >= 5)
        void roomCommand(
          () => s.setReady(!t.ready?.[s.uid]),
          "Couldn’t update your ready status. Try again.",
        );
      break;
    case "launch":
      if (n || t.size < games[roomGame(t)].min || !lobbyReady(t)) return;
      void roomCommand(
        () => s.start(1),
        "Check everyone is ready and try again.",
      );
      break;
    case "advance":
      if (n && t.ends?.[n])
        void roomCommand(
          () => s.start(n + 1),
          "Couldn’t start. Check whether the round already changed.",
        );
      break;
    case "close":
      if (confirm("Close this room for everyone and erase its scores?"))
        void roomCommand(() => eraseRoom(s), "Room could not be closed.");
      break;
    case "sign": {
      const value = contractChoice;
      if (t.edition === 7 && n && !t.ends?.[n] && value !== null)
        void roomCommand(
          () => s.verdict(n, value),
          "Choice not accepted. Check the timer and connection.",
        );
      break;
    }
    case "commit": {
      const pick = onlineChoice && lockedMove(onlineChoice);
      if (n && pick && !t.ends?.[n])
        void roomCommand(
          () => s.lock(n, pick),
          "Choice not accepted. Check the timer and connection.",
        );
      break;
    }
  }
}
function bootRoom(): void {
  if (!onlineAvailable) return;
  const params = new URLSearchParams(location.hash.slice(1));
  featured = params.has("uncalled")
    ? 9
    : params.has("fine")
      ? 2
      : params.has("press")
        ? 1
        : 0;
  if (
    location.hash === "#fine" ||
    location.hash === "#press" ||
    location.hash === "#uncalled" ||
    location.hash === "#host" ||
    location.hash === "#join"
  ) {
    const host = location.hash !== "#join";
    history.replaceState(null, "", location.pathname);
    return showForm(host);
  }
  const code = new URLSearchParams(location.hash.slice(1))
    .get("room")
    ?.toUpperCase();
  if (!code || !codeFormat.test(code)) return;
  showForm(false, code);
  if (rememberedCode() === code) void enterRoom("", code, false);
}
window.addEventListener("hashchange", () => {
  if (!onlineAvailable) return;
  if (room || joining) exitRoom(false, true);
  if (
    location.hash.startsWith("#room=") ||
    location.hash === "#fine" ||
    location.hash === "#press" ||
    location.hash === "#uncalled" ||
    location.hash === "#host" ||
    location.hash === "#join"
  )
    bootRoom();
  else go("shelf");
});
document.addEventListener("submit", (event) => {
  if ((event.target as HTMLElement).id !== "room-form") return;
  event.preventDefault();
  const name = document.querySelector<HTMLInputElement>("#alias")!.value.trim();
  const code =
    document
      .querySelector<HTMLInputElement>("#room-key")
      ?.value.toUpperCase()
      .replace(/\s/g, "") || "";
  if (!name) return notifyRoom("Choose a nickname first.");
  void enterRoom(name, code, isCreator);
});
