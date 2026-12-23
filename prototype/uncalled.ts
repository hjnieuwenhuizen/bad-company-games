// The judge reads the anonymous pile on one phone. No sender ids are loaded
// for the current turn until the award has been committed.
type LineState = { pick: number | null; opened: number };
type LineRound = LineState & {
  hand?: number[];
  pile?: number[];
  loading: boolean;
};
function newLineRound(): LineRound {
  return { pick: null, opened: 0, loading: false };
}
let currentLine = newLineRound();
function lineStock(): number {
  try {
    const stored = localStorage.getItem("bcg.lines");
    if (stored !== null && /^\d{1,2}$/.test(stored) && Number(stored) < 80)
      return Number(stored);
  } catch {}
  return Math.floor(Math.random() * 80);
}
function keepLines(t: RoomTable, n: number): void {
  // Only save a public deck cursor, never a hand or a player.
  try {
    localStorage.setItem(
      "bcg.lines",
      String((t.stock! + Math.ceil(n / t.size) * 11) % 80),
    );
  } catch {}
}
function lineJudge(t: RoomTable, n: number): string {
  return t.seats[1 + ((n - 1) % t.size)];
}
function lineReady(t: RoomTable, n: number): boolean {
  for (let k = n - ((n - 1) % t.size); k < n; k++)
    if (!votes.has(k)) return false;
  return true;
}
function linePaper(setup: LineSetup, id?: number): string {
  const answer = id ? lineCards[id - 1] : "_______";
  return `<div class="linePaper">${setup.phrase.replace("___", `<mark>${answer}</mark>`)}</div>`;
}
function lineChoices(
  setup: LineSetup,
  cards: number[],
  pick: number | null,
  disabled = false,
): string {
  return (
    linePaper(setup, pick ?? 0) +
    `<div class="lineChoices">${cards.map((id, i) => button("line-" + id, `<span>${"ABCD"[i]}</span>${lineCards[id - 1]}`, "lineCard", `aria-pressed="${id === pick}" ${disabled ? "disabled" : ""}`)).join("")}</div>` +
    button(
      "line-lock",
      pick === 0 ? "Confirm pass" : "Lock answer",
      "primary",
      pick === null || disabled ? "disabled" : "",
    ) +
    button(
      "line-0",
      "Pass this round · 0 points",
      "link",
      `aria-pressed="${pick === 0}" ${disabled ? "disabled" : ""}`,
    )
  );
}
function linePile(
  setup: LineSetup,
  cards: number[],
  state: LineState,
  disabled = false,
): string {
  const { opened, pick } = state;
  if (opened < cards.length)
    return (
      linePaper(setup, cards[opened - 1]) +
      button(
        "line-next",
        opened
          ? `Read next · ${opened + 1} of ${cards.length}`
          : "Reveal first answer",
        "primary",
        disabled ? "disabled" : "",
      )
    );
  return (
    linePaper(setup, pick ?? cards.at(-1)) +
    `<p>That’s the last one. Which made you laugh?</p><div class="lineChoices">${cards.map((id) => button("line-" + id, lineCards[id - 1], "lineCard", `aria-pressed="${pick === id}" ${disabled ? "disabled" : ""}`)).join("")}</div>` +
    button(
      "line-award",
      "Award the point",
      "primary",
      !pick || disabled ? "disabled" : "",
    )
  );
}
function lineWin(setup: LineSetup, winner: number): string {
  return (
    linePaper(setup, winner) +
    (winner
      ? `<div class="lineTag"><b>Judge · Read this last</b>${setup.tag}</div>`
      : "")
  );
}
function lineHelp(): string {
  return `<details class="help"><summary>How to play · Clock keeps running</summary><p>The judge reads the sentence aloud. Everyone else has 45 seconds to preview four answers and lock one, or pass. A pass or timeout scores zero. The judge reads the anonymous lines aloud and has 75 seconds to award the point. Matching winners get 1 each. No verdict means no points. The judge reads the last line for fun. Everyone judges once in join order. Most points wins. Tied leaders share the win.</p></details>`;
}
function lineView(t: RoomTable, s: RoomSession, n: number): string {
  const judge = lineJudge(t, n),
    reading = s.uid === judge,
    setup = lineSetup(t.stock!, n, t.size);
  const end = t.ends?.[n],
    award = t.awards?.[n],
    r = 1 + ((n - 1) % t.size);
  const locked = t.locks?.[s.uid] === n;
  const left = seconds((end ? end + 75000 : t.starts![n] + 45000) - s.now());
  const inactive = !!pending || !connected || !left;
  const top = `<div class="lineHead"><b>Round ${r} / ${t.size} · ${reading ? "You judge" : t.players[judge] + " judges"}</b>${award ? "" : `<strong id="remaining">${left}s</strong>`}</div>`;
  function body(): string {
    if (award) {
      if (!lineReady(t, n) || !votes.has(n))
        return "<p>Opening the results…</p>";
      const ids = orderSeats(t),
        picks = votes.get(n)!;
      const winners = ids.filter((id) => linePoint(picks[id], award!.card));
      const scores = lineScores(ids, votes, t.awards!, n),
        best = scores.filter((x) => x.total === scores[0].total);
      const name = (id: string) =>
        t.players[id] + (s.uid === id ? " (you)" : "");
      const title = !award.card
        ? Object.values(picks).some(Boolean)
          ? "No verdict. No points."
          : "No answers. No points."
        : winners.length > 1
          ? "Shared brain cell! +1 each"
          : name(winners[0]) + " +1";
      const rows = scores
        .map(({ id, total }) => {
          const card = picks[id];
          const text =
            id === judge
              ? "Judge"
              : card
                ? lineCards[card - 1]
                : card === 0
                  ? "Passed"
                  : "Timed out";
          return `<div class="lineRow"><div><b>${name(id)} · +${linePoint(card, award!.card)}</b>${text}</div><strong>${total} pts</strong></div>`;
        })
        .join("");
      const final = r === t.size;
      const wait = seconds(award.at + 5200 - s.now());
      const next =
        n >= t.size * 10
          ? "<p>Ten games down. Create a fresh room.</p>"
          : button(
              "advance",
              wait
                ? "Results · " + wait + "s"
                : final
                  ? "Rematch · Fresh cards"
                  : "Next judge · " + name(lineJudge(t, n + 1)),
              "primary",
              wait || pending || !connected ? "disabled" : "",
            );
      return `<h1>${title}</h1>${lineWin(setup, award.card)}${winners.length > 1 ? "<p>" + winners.map(name).join(" and ") + " picked the same answer.</p>" : ""}${final ? "<h2>" + best.map((x) => name(x.id)).join(" &amp; ") + (best.length === 1 ? " wins!" : " share the win!") + "</h2>" : ""}${rows}${next}`;
    }
    if (end) {
      if (!left) return "<h1>Time’s up</h1><p>Confirming the verdict…</p>";
      if (!reading)
        return (
          coverArt(9) +
          `<h1>Keep a straight face.</h1><p>${t.players[judge]} is reading the answers. Don’t give yours away.</p>` +
          linePaper(setup)
        );
      const pile = currentLine.pile;
      if (!pile?.length) return "<p>Checking the answer pile…</p>";
      return (
        `<p>Read each line aloud. Pick your favourite before time runs out.</p>` +
        linePile(setup, pile, currentLine, inactive)
      );
    }
    if (!left) return "<h1>Time’s up</h1><p>Opening the pile…</p>";
    const waiting = `<p>${locks(t)} of ${t.size - 1} replies in</p>`;
    if (reading)
      return (
        coverArt(9) +
        "<h1>Read this aloud</h1><p>Say “blank” at the gap. Your friends will finish it.</p>" +
        linePaper(setup) +
        waiting
      );
    if (locked || pending)
      return (
        "<h1>" +
        (pending ? "Sending…" : "Sealed!") +
        "</h1>" +
        linePaper(setup) +
        "<p>Phone down. Let the judge do the talking.</p>" +
        waiting
      );
    return currentLine.hand
      ? "<p>Pick a card to preview your line. Only you can see it.</p>" +
          lineChoices(setup, currentLine.hand, currentLine.pick, inactive)
      : "<p>Dealing your private hand…</p>";
  }
  return `<section class="uncalled">${top}${body()}${lineHelp()}</section>`;
}

function lineAction(key: string): void {
  const s = room,
    t = table,
    n = t?.turn,
    state = currentLine;
  if (
    !t ||
    !s ||
    !n ||
    t.edition !== 8 ||
    pending ||
    !connected ||
    t.awards?.[n]
  )
    return;
  const end = t.ends?.[n],
    judge = lineJudge(t, n) === s.uid;
  if (judge !== !!end || t.locks?.[s.uid] === n) return;
  const cards = judge ? state.pile : state.hand;
  if (!cards || s.now() >= (end ? end + 75000 : t.starts![n] + 45000)) return;
  const pick = state.pick;
  if (judge && key === "next" && state.opened < cards.length) {
    state.opened++;
    render(false);
    return;
  }
  if (judge && state.opened < cards.length) return;
  if (key === "award" && judge && pick && cards.includes(pick)) {
    void roomCommand(
      () => s.award(n, pick),
      "Couldn’t confirm the winner. Check the clock and connection.",
    );
    return;
  }
  if (
    key === "lock" &&
    !judge &&
    pick !== null &&
    (!pick || cards.includes(pick))
  ) {
    void roomCommand(
      () => s.submitLine(n, pick),
      "Couldn’t lock your answer. Check the clock and connection.",
    );
    return;
  }
  const id = Number(key);
  if (cards.includes(id) || (!judge && id === 0)) {
    state.pick = id;
    render(false);
    app
      .querySelector<HTMLElement>(`[data-do="line-${id}"]`)
      ?.focus({ preventScroll: true });
    app.querySelector(".linePaper")?.scrollIntoView?.({ block: "nearest" });
  }
}
function syncLines(t: RoomTable, s: RoomSession, n: number): void {
  const state = currentLine,
    judge = lineJudge(t, n) === s.uid,
    end = t.ends?.[n],
    award = t.awards?.[n];
  const now = s.now(),
    left = seconds((end ? end + 75000 : t.starts![n] + 45000) - now);
  if (award) {
    const next = app.querySelector<HTMLButtonElement>('[data-do="advance"]');
    if (next && next.disabled && !pending) {
      const wait = seconds(award.at + 5200 - now);
      if (!wait) render(false);
      else next.textContent = "Results · " + wait + "s";
    }
    return;
  }
  const timer = app.querySelector("#remaining");
  if (timer) timer.textContent = left + "s";
  if (!left && app.querySelector('[data-do^="line-"]')) render(false);
  if (now < requestAfter || pending || state.loading) return;
  const finish = !end && (!left || locks(t) === t.size - 1);
  const skip = end && (!left || (judge && state.pile?.length === 0));
  if (finish || skip) {
    const delay = 80 + orderSeats(t).indexOf(s.uid) * 450;
    requestAfter = now + delay + 2200;
    setTimeout(() => {
      if (
        room !== s ||
        state !== currentLine ||
        !connected ||
        pending ||
        table?.awards?.[n] ||
        (!end && table?.ends?.[n])
      )
        return;
      void roomCommand(
        () => (finish ? s.finish(n) : s.award(n, 0)),
        "Waiting for the other phones…",
      );
    }, delay);
    return;
  }
  let task: Promise<number[]>;
  if (end && judge && !state.pile) task = s.lines(n);
  else if (
    !end &&
    !judge &&
    !state.hand &&
    t.locks?.[s.uid] !== n &&
    deals.has(s.uid) &&
    lineReady(t, n)
  ) {
    const cards = lineHand(
      t.stock!,
      n,
      t.size,
      orderSeats(t).indexOf(s.uid),
      deals.get(s.uid)![3],
      votes,
    );
    task = s.hand(n, cards);
  } else return;
  state.loading = true;
  void task
    .then((cards) => {
      if (room !== s || currentLine !== state) return;
      if (end) state.pile = lineOrder(cards, t.created + n);
      else state.hand = cards;
      roomError = "";
      render(false);
    })
    .catch(() => {
      if (room !== s || currentLine !== state) return;
      requestAfter = s.now() + 1500;
      notifyRoom("Waiting for the cards. Check your connection.");
    })
    .finally(() => {
      state.loading = false;
    });
}
