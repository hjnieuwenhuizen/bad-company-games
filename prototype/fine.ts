let contractChoice: number | null = null;

function fineGuide(): GuideStep[] {
  const d = rehearsal.duel;
  const { favourite, purchase, clause, forecast, rival, you } = practiceDuel(d);
  const indoor = clause === "Only indoors";
  const liked = favourite === 1 ? "flight" : "mind reading";
  const bought = purchase === 1 ? "flight" : "mind reading";
  const switchText =
    favourite === purchase
      ? "stuck with " + bought
      : "switched from " + liked + " to " + bought;
  return [
    {
      title: "Would you buy the power to fly?",
      picture: lessonArt(
        2,
        "A superhero trying to fly indoors hits a ceiling light.",
      ),
      caption:
        "Sounds great, until you find out it only works indoors. Two sellers each pitch a superpower, then reveal a catch they secretly chose for each other. Everyone else decides which power they’d actually buy.",
      detail:
        "You sell mind reading. Your rival sells flight. You want the buyer to choose you, especially if they liked flight at first. You’ll try both sides of the vote here. In the game you only see your own phone.",
    },
    {
      title: "Make your pitch",
      picture: () => offerLesson("favourite"),
      caption:
        "Seller A gets one sentence to sell flight. “You’ll never sit in traffic again.” You’re seller B. Try “Read minds and you’ll never lose at poker.”",
      detail:
        "The buyer taps A or B, then <b>Lock favourite</b>. This first vote tells you which pitch worked. It’s still too early for anyone to score.",
      note:
        d.favourite.pick !== null
          ? undefined
          : "You can play along or just read. If you skip a choice we’ll show an example. Here the buyer would pick flight.",
    },
    {
      title: "Give your rival a catch",
      picture: () => offerLesson("catch"),
      caption:
        "While the buyer picks a favourite, your phone shows two ways to ruin your rival’s power. Choose one and tap <b>Lock catch</b>. It applies to flight. Your rival is secretly choosing a catch for mind reading.",
      detail:
        "Everyone has 40 seconds. You can change your mind until you lock. The catches come out when everyone locks or time runs out." +
        (d.catch.pick === null
          ? " If you skip this example, flight only works indoors."
          : ""),
    },
    {
      title: "Can you still sell it?",
      picture: `<div class="fpPair">${powerDeal("A", "Fly", clause, Number(favourite === 1))}${powerDeal("B", "Read minds", "You bark out loud", Number(favourite === 2))}</div>`,
      caption: `The buyer liked ${liked}. Each seller reads the catch they chose for the other power. You announce that ${indoor ? "flight only works indoors" : "every takeoff is deafening"}. Your rival reveals that every time you read a mind, you bark out loud.`,
      detail: `Both sellers get the same twist. Today the first use is free of the catch. Each gets one sentence to save the deal. Your rival says, “${indoor ? "Fly to Paris once." : "Sneak out quietly the first time. After that, make an entrance."}” You reply, “One poker game. One big win. No barking.” Once both have spoken, anyone can tap <b>Start final vote</b>.`,
    },
    {
      title: "How many sales will you make?",
      picture: () => offerLesson("prediction"),
      caption:
        "As the buyer decides, predict how many people will buy your power. Tap a number, then <b>Lock prediction</b>. Both sides have 40 seconds. You won’t see the purchases until the vote closes.",
      detail:
        "You earn a point for predicting correctly. A prediction of zero earns it if you sell nothing and someone buys the other power. Your rival predicts one sale." +
        (d.prediction.pick === null
          ? " We’ll use one for you too if you skip."
          : ""),
    },
    {
      title: "The buyer can switch",
      picture: () => offerLesson("purchase"),
      caption: `The buyer liked ${liked} before hearing the catches. Now they choose A or B and tap <b>Lock purchase</b>. They won’t see either prediction.`,
      detail:
        d.purchase.pick === null
          ? "Imagine the buyer saying, “I play poker online. I can mute the barking.” Or maybe they’d rather fly. If you skip, they’ll buy mind reading."
          : d.purchase.pick === 2
            ? "“I play poker online. I can mute the barking.”"
            : indoor
              ? "“I work in a warehouse. Have you seen how high those shelves are?”"
              : "“I’m already the loudest person on my street.”",
    },
    {
      title: "How did the deal turn out?",
      picture: scene(
        "The buyer " + switchText + ".",
        `You earned ${you.points} ${you.points === 1 ? "point" : "points"}`,
        `Sales +${you.sales} · Switch +${Number(you.switched > 0)} · Prediction +${Number(you.exact)}`,
        `Your rival earned ${rival.points}. Sales +${rival.sales} · Switch +${Number(rival.switched > 0)} · Prediction +${Number(rival.exact)}`,
      ),
      caption: `You predicted ${forecast === 1 ? "one sale" : "zero sales"} and sold ${you.sales === 1 ? "one power" : "nothing"}. You ${you.exact ? "got the prediction right" : "missed the prediction bonus"}. Your rival predicted one sale. ${favourite === purchase ? "The buyer stayed loyal, so nobody got a switch bonus." : "The buyer switched, so " + (you.switched ? "you earned" : "your rival earned") + " an extra point."}`,
      detail:
        "Only sellers score. You get 1 point per sale, 1 for an exact prediction and 1 if anyone switches to you. Even if several buyers switch to you, the switch bonus is just 1 point.",
    },
    {
      title: "What if someone misses a vote?",
      picture: scene(
        "Two votes, 40 seconds each",
        "First vote. Sellers choose catches and buyers pick favourites.",
        "Second vote. Sellers predict their sales and buyers make their purchases.",
      ),
      caption:
        "Miss the deadline to lock a catch and you score zero for the whole duel. Your rival gets a power without a catch. Miss only your prediction and you can still score for sales and switches.",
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
        "Tap <b>Next duel</b>. Your phone tells you what to do next. With four players there are two buyers in each duel. With five, there are three.",
      detail:
        "Everyone sells twice. After one duel per player, the highest total wins. If you tie for first, you share the win. A rematch gives you new powers and catches.",
      example: {
        prompt:
          "Next duel. Two buyers switch to you. You predicted two sales. How many points do you get?",
        options: [
          [
            "3 points",
            "You also predicted correctly. Two sales, one switch bonus and one correct prediction make 4.",
          ],
          [
            "4 points",
            "Right. Two sales, one switch bonus and one correct prediction.",
          ],
          [
            "5 points",
            "The switch bonus only counts once. Two sales plus both bonuses make 4.",
          ],
        ],
      },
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
