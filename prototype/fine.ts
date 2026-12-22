let contractChoice: number | null = null;

function fineGuide(): GuideStep[] {
  const roles = rosterFor(["Sam", "Jo", "Ari"], 1);
  const first = { Sam: 1, Jo: 2, Ari: 1 };
  const scores = settle(roles, first, { Sam: 1, Jo: 1, Ari: 2 });
  const stayed = settle(roles, first, { Sam: 1, Jo: 1, Ari: 1 });
  return [
    {
      title: "Two sellers compete for your vote",
      picture: `<div class="fpPair"><div>A · Sam<strong>Fly</strong>“Never sit in traffic again.”</div><div>B · Jo<strong>Read minds</strong>“Never lose at poker again.”</div></div>`,
      caption:
        "Two friends each get a superpower to sell. Everyone else is a buyer. Sam pitches A out loud, then Jo pitches B. Each has one sentence to make you want their power. There’s a catch to each deal, but nobody knows it yet.",
      detail:
        "Ari is buying. Ari taps A or B, then <b>Lock favourite</b>. That’s a first impression. Only the final purchase earns the seller a sale. Everyone sells twice, and the most points wins.",
      example: {
        prompt: "Which power sounds better so far?",
        options: [
          [
            "A · Fly",
            "Sam has your interest. But where are you allowed to fly?",
          ],
          [
            "B · Read minds",
            "Jo has your interest. Would you still take it if everyone could hear you?",
          ],
        ],
      },
    },
    {
      title: "Put a catch on the other power",
      picture: `<div class="fpPaper"><b>Jo’s private screen</b><strong>Ruin Sam’s flight</strong>Only indoors　or　A very loud takeoff</div>`,
      caption:
        "While buyers choose favourites, each seller sees two secret side effects. Jo wants to sell mind reading, so she chooses a catch for Sam’s flight. Sam chooses a catch for Jo’s mind reading.",
      detail:
        "Tap the side effect, then <b>Lock catch</b>. It goes on the OTHER power. Nobody sees your choices until everyone locks or 40 seconds run out.",
      example: {
        prompt: "Which catch would you put on Sam’s flight?",
        options: [
          [
            "Only indoors",
            "That ruins Sam’s commute. Could Sam still sell it to someone who works in a warehouse?",
          ],
          [
            "Loud takeoff",
            "Sam might say the noise only lasts a second. Ask where they plan to land.",
          ],
        ],
      },
    },
    {
      title: "Read the bad news out loud",
      picture: `<div class="fpPair"><div>A · Fly<strong>Only indoors</strong></div><div>B · Read minds<strong>You bark out loud</strong></div></div>`,
      caption:
        "In this example Ari picked flight. Jo reads the catch she chose for Sam. “You can fly, but only indoors.” Sam reads Jo’s catch. “Everyone at the poker table hears you bark.”",
      detail:
        "Both sellers get the same twist. This time the first use is free of the catch. Sam says, “Fly to Paris once. Then enjoy every airport ceiling.” Jo says, “One poker game. One big win. No barking.” Once both have spoken, anyone can tap <b>Start final vote</b>.",
    },
    {
      title: "Buyers decide. Sellers predict.",
      picture: scene(
        "The second vote",
        "Ari liked A but now wants B.",
        "Sam predicts 1 sale. Jo predicts 1 too.",
        "Everyone locks in secret.",
      ),
      caption:
        "Buyers have 40 seconds to pick the power they actually want, including its catch. Tap A or B and then <b>Lock purchase</b>. You can stick with your favourite or switch.",
      detail:
        "At the same time, each seller guesses how many people will buy their own power. Tap a number and then <b>Lock prediction</b>. Even a prediction of zero can earn a point if someone buys the other deal.",
    },
    {
      title: "Why did Jo get three points?",
      picture: `<div class="fpPaper"><b>Ari switches from A to B</b><strong>Jo +${scores[1].points} · Sam +${scores[0].points}</strong>1 sale + 1 switch bonus + 1 correct prediction</div>`,
      caption:
        "Only sellers score. Jo earns 1 point per sale, 1 extra for winning over a rival’s fan and 1 for predicting her sales exactly. Even if three buyers switch to Jo, the switch bonus is only 1.",
      detail:
        "Sam sold nothing and guessed one sale, so Sam earns zero. Ari’s vote decided the result. Ari gets to sell next.",
      example: {
        prompt: "What if Ari had stayed with Sam?",
        options: [
          [
            "Sam gets " + stayed[0].points,
            "Yes. Sam gets 1 for selling and 1 for predicting it. Ari didn’t switch.",
          ],
          [
            "Sam gets 3",
            "No switch bonus. Ari already liked Sam’s power, so Sam would only get 2.",
          ],
        ],
      },
    },
    {
      title: "What if the clock runs out?",
      picture: scene(
        "Two votes, up to 40 seconds each",
        "Miss your catch → Your rival gets a clean deal",
        "Miss your prediction → No prediction bonus",
        "Miss your purchase → Neither seller gets your vote",
      ),
      caption:
        "If you’re selling, lock the catch first. If you miss it, you score zero for the whole duel. If you miss only the prediction, you can still earn points from sales and switches.",
      detail:
        "A buyer who missed the first vote can still buy, but that purchase can’t count as a switch. No final buyers means no points, even for someone who predicted zero.",
    },
    {
      title: "Swap roles until everyone sells twice",
      picture: scene(
        "Three friends play three duels",
        "Sam vs Jo · Ari buys",
        "Jo vs Ari · Sam buys",
        "Ari vs Sam · Jo buys",
      ),
      caption:
        "Tap <b>Next duel</b>. Each phone shows the new role and two new powers. With more friends, there are more buyers. Four friends play four duels, five play five, and so on.",
      detail:
        "After each person has pitched once as A and once as B, compare total points. The highest score wins. If you tie for first, you share the win. A rematch starts with new powers and fresh catches.",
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
