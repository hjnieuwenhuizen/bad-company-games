let contractChoice: number | null = null;
function fineGuide(): GuideStep[] {
  const roles = rosterFor(["Sam", "Jo", "Ari"], 1);
  const scores = settle(
    roles,
    { Sam: 1, Jo: 2, Ari: 1 },
    { Sam: 1, Jo: 1, Ari: 2 },
  );
  return [
    {
      title: "Two sellers. Everyone else buys.",
      picture: `<div class="fpPair"><div>A · Sam<strong>Fly</strong>“Beat traffic.”</div><div>B · Jo<strong>Read minds</strong>“Win at poker.”</div></div>`,
      caption:
        "Sam pitches A aloud, then Jo pitches B. You’re Ari. Tap A or B, then Lock favourite before seeing the catches. You can change your mind later. Each person sells twice. Most points wins.",
      example: {
        prompt: "Which power would you take first?",
        options: [
          [
            "A · Fly",
            "Tap A, then Lock favourite. Sam has your interest. You’ll see the catch before you commit.",
          ],
          [
            "B · Read minds",
            "Tap B, then Lock favourite. Jo has your interest. The next vote is the one that counts.",
          ],
        ],
      },
    },
    {
      title: "Sellers sabotage each other",
      picture: `<div class="fpPaper"><b>Jo’s private choice</b><strong>Put a catch on Sam’s flight</strong>Sam can’t see your options.</div>`,
      caption:
        "Each seller sees two secret side effects. Choose one for the OTHER power, then tap Lock catch. Buyers pick their favourite at the same time. Everyone has 40 seconds.",
      example: {
        prompt: "You’re Jo. Which catch ruins flying?",
        options: [
          [
            "Only indoors",
            "Sam could still sell it to a warehouse worker. Think about who’s buying.",
          ],
          [
            "Loud takeoff",
            "Sam might argue the noise only lasts a second. Ask where they plan to land.",
          ],
        ],
      },
    },
    {
      title: "Read the catch. Rescue the deal.",
      picture: `<div class="fpPair"><div>A · Fly<strong>Only indoors</strong></div><div>B · Read minds<strong>You bark out loud</strong></div></div>`,
      caption:
        "Suppose Ari picked A and Jo chose Only indoors. Jo reads Sam’s catch aloud. Sam reads Jo’s. Both get the same twist. Today the first use is free. Jo says “One poker game. One big win. No barking.” After both pitches, tap Start final vote.",
    },
    {
      title: "Now it counts",
      picture: `<div class="fpPaper"><b>Ari switches from A to B</b><strong>Jo +${scores[1].points} · Sam +${scores[0].points}</strong>1 per sale · +1 for any switches to you · +1 for an exact guess</div>`,
      caption:
        "Tap A or B, then Lock purchase. Sellers tap a number and Lock prediction for their own sales. Both guessed 1. Jo sold to Ari, changed a mind and guessed right. Sam sold none. Only sellers score. Even a prediction of zero can earn 1 if someone bought the other deal.",
      example: {
        prompt: "What if Ari stays with A?",
        options: [
          [
            "Sam gets 2",
            "Yes. Sam gets 1 for selling and 1 for predicting it. Ari never switched.",
          ],
          [
            "Sam gets 3",
            "No switch bonus. Even if several buyers change to you, that bonus is only 1.",
          ],
        ],
      },
    },
    {
      title: "Rotate until everyone sells twice",
      picture: `<div class="heistDemo"><strong>Three friends · Three duels</strong><span>Sam vs Jo · Ari buys</span><span>Jo vs Ari · Sam buys</span><span>Ari vs Sam · Jo buys</span></div>`,
      caption:
        "Each vote ends when everyone locks or 40 seconds run out. Miss your catch and your rival’s deal has no catch. You score zero. Miss your prediction and you can still earn sales and switches. A missed first vote can’t count as a switch. No final buyers means no points. Ties share the win.",
    },
  ];
}
function fineHelp(): string {
  return `<details class="help"><summary>Rules &amp; points · Timer keeps running</summary>
 <p>A pitches, then B. One sentence each is enough. Each seller secretly picks a catch for their rival. Buyers lock a first favourite. You have 40 seconds.</p>
 <p>Read both catches out loud. Argue how to live with yours using the same exception. Then buyers pick the deal they would actually take. Sellers guess their own number of buyers. You have another 40 seconds.</p>
 <p>Sellers get 1 per final buyer, 1 extra for winning over any rival fan, and 1 for an exact guess, even zero if somebody voted. No votes means no points. A missed first pick can’t count as a switch.</p>
 <p>Fail to lock a catch and you score zero. No prediction costs only the prediction bonus. Everyone sells twice. Most points wins, ties share it.</p></details>`;
}
function fineNext(n: number, size: number): string {
  return n % 2
    ? "Start final vote"
    : n % (2 * size)
      ? "Next duel"
      : "Rematch · New powers";
}
function dealButton(value: number, label: string): string {
  return button(
    "contract-" + value,
    label,
    "fpPick",
    `aria-pressed="${contractChoice === value}" ${pending || !connected ? "disabled" : ""}`,
  );
}
function fineView(t: RoomTable, s: RoomSession, n: number): string {
  const ids = orderSeats(t),
    roles = rosterFor(ids, n),
    side = roles.sellers.indexOf(s.uid);
  const name = (id: string) => newsName(t, id);
  const seller = side >= 0,
    final = n % 2 === 0,
    end = t.ends?.[n],
    open = !!end || final;
  const first = votes.get(roles.first),
    second = votes.get(roles.first + 1);
  const pair = powerPair(t, roles.first);
  const labels = ["A", "B"];
  const my = deals.get(s.uid);
  const waiting = "<h1>Opening contracts…</h1>";
  if ((open && !first) || (final && end && !second) || (!open && seller && !my))
    return waiting;
  const secs = seconds(t.starts![n] + 40000 - s.now());
  const wait = end ? seconds(end + 5200 - s.now()) : 0;
  const locked = t.locks?.[s.uid] === n;
  const top = `<div class="dcBar"><b>Duel ${roles.duel + 1}/${t.size} · ${seller ? "Seller " + labels[side] : "Buyer"}</b>${end ? "" : `<b id="remaining">${secs}s</b>`}</div>`;
  const advance =
    n === 20 * t.size
      ? "<p>Ten matches done. Open a new room.</p>"
      : button(
          "advance",
          wait ? "Results · " + wait + "s" : fineNext(n, t.size),
          "primary",
          wait || pending || !connected ? "disabled" : "",
        );
  const heading =
    final && end
      ? "The verdict"
      : end
        ? "Read the fine print!"
        : final
          ? seller
            ? "Predict your sales"
            : "Which would you take?"
          : seller
            ? "Sell " + labels[side] + " out loud"
            : "Pick a favourite";
  const contract = (i: number) => {
    const clause = first?.[roles.sellers[1 - i]];
    const count = roles.buyers.filter((b) => first?.[b] === i + 1).length;
    return `<div class="fpDeal"><b>${labels[i]} · ${name(roles.sellers[i])}</b><strong>${powers[pair[i]]}</strong>${open ? `<span>${clause ? penalties[clause - 1] : "No catch · Rival timed out"}</span><em>${count} initially interested</em>` : ""}</div>`;
  };
  const offers = `<div class="fpPair">${contract(0)}${contract(1)}</div>`;
  const pitchLine = seller
    ? "A speaks first, then B. Give one reason to want your power."
    : "Listen to A, then B. Choose now. You can switch after the catches come out.";
  const rule =
    exceptions[(t.stock! + (roles.first - 1) / 2) % exceptions.length];
  const exception = `<p class="fpRule"><b>Both sellers get this twist</b>${rule}</p>`;
  const wrap = (body: string) =>
    `<section class="dc fp g2">${top}${body}${fineHelp()}</section>`;
  if (final && end) {
    const totals = totalsFor(t, n, votes);
    if (!totals) return waiting;
    const scores = settle(roles, first!, second!);
    const leaders = ids.filter((_, i) => totals[i] === Math.max(...totals));
    const finish = n % (t.size * 2) === 0;
    const title = finish
      ? leaders.length === 1
        ? name(leaders[0]) + " wins!"
        : "Shared victory!"
      : heading;
    const sales = scores
      .map(
        (r, i) =>
          `<div class="dcRow"><div><b>${labels[i]} · ${name(roles.sellers[i])}</b><span>${r.sales} sold · ${r.switched} switched here</span><span>${!r.eligible ? "No catch locked · 0 this duel" : `${r.guess === undefined ? "No forecast" : "Predicted " + r.guess} · ${r.exact ? "Exact +1" : "No bonus"}${r.switched ? " · Switch +1" : ""}`}</span></div><strong>+${r.points}</strong></div>`,
      )
      .join("");
    const buyers = roles.buyers
      .map(
        (id) =>
          `<span>${name(id)} · ${labels[first![id] - 1] ?? "Skipped"} → ${labels[second![id] - 1] ?? "No sale"}</span>`,
      )
      .join("");
    const board = ids
      .map((id, i) => ({ id, score: totals[i] }))
      .sort((a, b) => b.score - a.score)
      .map(
        (r) =>
          `<span>${name(r.id)}${r.id === s.uid ? " (you)" : ""} · ${r.score} pts</span>`,
      )
      .join("");
    return wrap(
      `<h1>${title}</h1>${sales}<div class="fpList"><b>Buyers · First → Final</b>${buyers}</div>${advance}<div class="fpList"><b>${finish ? "Final" : "Running"} totals</b>${board}</div>`,
    );
  }
  if (end)
    return wrap(
      `<h1>${heading}</h1>${offers}${exception}<p>Each seller reads the rival’s catch aloud. Now rescue your own deal in one sentence. Tap below when both have spoken.</p>${advance}`,
    );
  const before = first?.[s.uid];
  const instruction = !final
    ? pitchLine
    : seller
      ? "How many of the " +
        roles.buyers.length +
        " buyers will take " +
        labels[side] +
        "? An exact prediction earns 1 extra."
      : (before ? "You liked " + labels[before - 1] + ". " : "") +
        "You can switch. Each final buyer gives their seller 1 point.";
  const status = `<p class="hint">${locks(t)}/${t.size} locked · ${locked ? "Your choice is final." : "Lock before time runs out."}</p>`;
  if (locked || pending || !secs)
    return wrap(
      `<h1>${locked ? "Sealed!" : pending ? "Sending…" : "Time’s up"}</h1>${offers}${status}<p>${final ? "Wait for the verdict." : seller ? pitchLine : "Ask both sellers how their power would help you."}</p>`,
    );
  const chosen = contractChoice;
  const select = seller
    ? final
      ? `<div class="fpCounts">${Array.from({ length: roles.buyers.length + 1 }, (_, v) => dealButton(v, String(v))).join("")}</div>`
      : `<p class="fpSecret">${icon("lock")} Secretly ruin ${labels[1 - side]}’s power. Pick one catch.</p>${handKeys(
          roles.series,
          side,
        )
          .map((k) => dealButton(my![k], penalties[my![k] - 1]))
          .join("")}`
    : `<div class="fpCounts">${labels.map((l, i) => dealButton(i + 1, l)).join("")}</div>`;
  const label = seller
    ? final
      ? "Lock prediction"
      : "Lock catch"
    : final
      ? "Lock purchase"
      : "Lock favourite";
  return wrap(`<h1>${heading}</h1>${offers}<p>${instruction}</p>${select}
 <div class="dcLock">${button("sign", icon("lock") + label, "primary", !connected || chosen === null ? "disabled" : "")}</div>
 ${status}${final ? exception : ""}`);
}
