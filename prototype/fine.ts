let contractChoice: number | null = null;

function fineGuide(): GuideStep[] {
  const roles = rosterFor(["flight", "mind", "buyer"], 1);
  const first = { flight: 1, mind: 2, buyer: 1 };
  const scores = settle(roles, first, { flight: 1, mind: 1, buyer: 2 });
  const stayed = settle(roles, first, { flight: 1, mind: 1, buyer: 1 });
  return [
    {
      title: "Would you buy the power to fly?",
      picture: lessonArt(
        2,
        "A superhero trying to fly indoors hits a ceiling light.",
      ),
      caption:
        "Sounds great, until you find out it only works indoors. That’s the game. Two sellers each pitch a superpower, then reveal the catch they picked for each other. Everyone else decides which power they’d actually buy.",
      detail:
        "Imagine you’re selling mind reading. Your rival is selling flight. You want the buyer to pick your power, especially if they liked flight to begin with.",
    },
    {
      title: "Make your pitch",
      picture: () => offerLesson("favourite"),
      caption:
        "Seller A gets one sentence to sell flight. “You’ll never sit in traffic again.” You’re seller B. Try “Read minds and you’ll never lose at poker.”",
      detail:
        "The buyer taps A or B, then <b>Lock favourite</b>. That tells you which pitch worked. It’s still too early for anyone to score. Let’s say the buyer likes flight.",
    },
    {
      title: "Give your rival a catch",
      picture: () => offerLesson("catch"),
      caption:
        "While the buyer picks a favourite, your phone shows two ways to ruin your rival’s power. Tap one and then <b>Lock catch</b>. The one you choose applies to flight. Your rival is secretly choosing a catch for mind reading.",
      detail:
        "Everyone has 40 seconds. You can change your mind until you lock. The catches come out when everyone locks or time runs out.",
    },
    {
      title: "Can you still sell it?",
      picture: `<div class="fpPair">${powerDeal("A", "Fly", "Only indoors", 1)}${powerDeal("B", "Read minds", "You bark out loud")}</div>`,
      caption:
        "Each seller reads the catch they chose for the other power. You announce that flight only works indoors. Your rival reveals that every time you read a mind, you bark out loud.",
      detail:
        "Both sellers get the same twist. Today the first use is free of the catch. Each gets one sentence to save the deal. “Fly to Paris once.” Or try “One poker game. One big win. No barking.” Once both have spoken, anyone can tap <b>Start final vote</b>.",
    },
    {
      title: "The buyer can switch",
      picture: () => offerLesson("purchase"),
      caption:
        "Now the buyer has 40 seconds to choose which power they actually want. They tap A or B, then <b>Lock purchase</b>.",
      detail:
        "The buyer goes for mind reading. “I only play online poker. I’ll mute the microphone.” You’ve just won a sale and persuaded someone to switch.",
    },
    {
      title: "How many sales will you make?",
      picture: () => offerLesson("prediction"),
      caption:
        "While buyers make their final choices, each seller guesses how many people will buy their power. Tap a number, then <b>Lock prediction</b>. You won’t see the purchases until the vote closes.",
      detail:
        "There’s one buyer in this example. Both sellers predict one sale. A prediction of zero can also earn a point if you sell nothing and someone buys the other power.",
    },
    {
      title: "You made one sale. Why 3 points?",
      picture: `<div class="fpPaper"><b>The buyer switched from flight to mind reading.</b><strong>You earned ${scores[1].points} points</strong>Your rival earned ${scores[0].points}. They sold nothing and predicted one sale.</div>`,
      caption:
        "Only sellers score. You get 1 point per sale. You earn 1 extra point because the buyer switched to you and 1 more for predicting your sales correctly. Even if several buyers switch to you, the switch bonus is just 1 point.",
      example: {
        prompt: "What if the buyer had stuck with flight?",
        options: [
          [
            "Flight earns 2",
            `Right. Your rival gets ${stayed[0].points} points, 1 for selling and 1 for predicting the sale.`,
          ],
          [
            "Flight earns 3",
            "There’s no switch bonus. The buyer liked flight all along, so your rival earns 2.",
          ],
        ],
      },
    },
    {
      title: "What if someone misses a vote?",
      picture: scene(
        "Two votes, 40 seconds each",
        "First vote. Sellers choose catches and buyers pick favourites.",
        "Second vote. Sellers predict their sales and buyers make their purchases.",
      ),
      caption:
        "Miss the deadline to lock a catch and you score zero for the whole duel. Your rival gets a power with no catch. Miss only your prediction and you can still score for sales and switches.",
      detail:
        "A buyer who missed the first vote can still buy, but that purchase can’t count as a switch. A missed purchase gives neither seller a sale. No final buyers means no points, even for a prediction of zero.",
    },
    {
      title: "Take turns selling",
      picture: scene(
        "In a game with three players",
        "You pitch once as seller A and once as seller B.",
        "In the other duel you’re the buyer.",
      ),
      caption:
        "Tap <b>Next duel</b>. Your phone tells you what to do next. With four players, there are two buyers in each duel. With five players, there are three.",
      detail:
        "Everyone sells twice. After one duel per player, the highest total wins. If you tie for first, you share the win. A rematch gives you new powers and catches.",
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
function powerDeal(
  label: string,
  power: string,
  catchText?: string,
  count = 0,
): string {
  return `<div class="fpDeal"><b>${label}</b><strong>${power}</strong>${catchText ? `<span>${catchText}</span><em>${count} initially interested</em>` : ""}</div>`;
}
function dealButton(
  value: number,
  label: string,
  selected: number | null = contractChoice,
  disabled = pending || !connected,
): string {
  return button(
    "contract-" + value,
    label,
    "fpPick",
    `aria-pressed="${selected === value}" ${disabled ? "disabled" : ""}`,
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
    return powerDeal(
      labels[i] + " · " + name(roles.sellers[i]),
      powers[pair[i]],
      open
        ? clause
          ? penalties[clause - 1]
          : "No catch · Rival timed out"
        : undefined,
      count,
    );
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
