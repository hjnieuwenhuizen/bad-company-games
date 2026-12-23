// The sheets are bundled offline. Never put a secret word in an accessible name before its reveal.
const panels = [
  "driver",
  "partner",
  "biker",
  "van",
  "gem",
  "police",
  "fly",
  "mind",
  "bark",
  "speaker",
  "press",
  "lawyer",
  "describe",
  "crouch",
  "jump",
  "single",
  "pass",
  "think",
  "bike",
  "side",
  "walk",
  "indoors",
  "boom",
  "cash",
  "guess",
  "yes",
  "no",
] as const;
type Panel = (typeof panels)[number];
function panelArt(id: Panel, alt = ""): string {
  const index = panels.indexOf(id);
  return `<span class="ink sheet${Math.floor(index / 9)} inkX${index % 3} inkY${Math.floor(index / 3) % 3}" ${alt ? `role="img" aria-label="${alt}"` : 'aria-hidden="true"'}></span>`;
}
function speech(id: Panel, who: string, line: string): string {
  return `<div class="speech">${panelArt(id)}<div><strong>${who}</strong>${line}</div></div>`;
}
function comic(...lines: string[]): string {
  return `<div class="comic">${lines.join("")}</div>`;
}
function crewTalk(round: number, history: Outcome[]): string {
  const previous = history[round - 2];
  switch (round) {
    case 1:
      return speech(
        "partner",
        "Your partner",
        "“You, me and the driver in the van. Four points each. Deal?”",
      );
    case 2:
      return speech(
        "driver",
        "Driver",
        previous.points[2] === 4
          ? "“Same van, same split. You can trust me.”"
          : "“Get in the van this time. I promise I’ll split the cash.”",
      );
    case 3:
      return speech(
        "biker",
        "Bike rider · whispering",
        "“Stay out of the van. It’s crawling with cops.”",
      );
    case 4:
      return speech(
        "partner",
        "Your partner · holds the diamond",
        previous.spent[2]
          ? "“You used your Double Cross? Perfect. Hop in.”"
          : "“Let’s take the sidecar. You wouldn’t rob a friend, right?”",
      );
    default:
      return speech(
        "driver",
        "Driver",
        previous.holder === 2
          ? "“Save yourself the walk. We’ve got a seat for you and that lovely diamond.”"
          : "“Last van out. One seat left. Who’s coming?”",
      );
  }
}
function seatResult(o: Outcome, i: number): string {
  const receipt = o.receipts[i];
  switch (receipt.reason) {
    case "betrayed":
      return "Robbed";
    case "headcount":
      return "Bad fit";
    case "collision":
      return "Clash";
    case "timeout":
      return "Too late";
    case "paid":
      if (receipt.penalty)
        return [
          receipt.extra ? "Stole +3" : "",
          o.routes[i] === 1 && receipt.base < 5 ? "Repeat bike" : "",
          "Police −" + receipt.penalty,
        ]
          .filter(Boolean)
          .join("<br>");
      if (receipt.extra) return "Stole +3";
      return "";
  }
}
function escapeComic(plan: Escape, o: Outcome): string {
  const seats: Panel[] = ["driver", "partner", "cash", "biker"];
  const vehicles: Panel[] = ["bike", "side", "van", "walk"];
  const mine = o.routes[2];
  const order = [mine, ...new Set(o.routes.filter((v) => v !== mine))];
  const rows = order
    .map((ride) => {
      const offer = plan.offers[ride - 1];
      const riders = o.routes.flatMap((r, i) => (r === ride ? [i] : []));
      const people = riders
        .map(
          (i) =>
            `<div class="passenger">${panelArt(seats[i])}<span>${["Driver", "Partner", "You", "Rider"][i]}</span>${o.crossed[i] ? "<b>Traitor</b>" : ""}<strong>+${o.points[i]}</strong><small>${seatResult(o, i)}</small>${o.holder === i ? '<em class="loot">◆ Diamond</em>' : ""}</div>`,
        )
        .join("");
      const status =
        ride === 4
          ? "On foot"
          : riders.length + " of " + offer.seats + " seats";
      return `<div class="rideStrip"><div>${panelArt(vehicles[ride - 1])}<b>${offer.name}</b><small>${status}</small></div><div class="seatRow">${people}</div></div>`;
    })
    .join("");
  let line = "";
  if (o.receipts[2].reason === "betrayed")
    line = speech(
      o.stolen[0] ? "driver" : "partner",
      "Traitor",
      "“I said I’d give you a lift. I didn’t say I’d pay you.”",
    );
  else if (o.receipts[2].reason === "collision")
    line = speech(
      "partner",
      "Your partner",
      "“You both tried to rob me? Brilliant. More for me.”",
    );
  else if (plan.round === 3)
    line = speech(
      "police",
      "Police",
      "“We were watching the sidecar the whole time.”",
    );
  else if (plan.round === 5 && o.holder === 2 && mine === 4 && o.crossed[1])
    line = speech(
      "gem",
      "You got away",
      "Your partner tried to rob you in the van. You walked away with the diamond.",
    );
  else if (plan.round >= 4 && o.holder >= 0)
    line = speech(
      "gem",
      "Worth 5 at the finish",
      o.holder === 2
        ? "It’s yours. Nobody else can claim those points while you hold it."
        : practiceNames[o.holder] + " holds it now.",
    );
  else if (o.points[2] === 0)
    line = speech(
      "partner",
      "Your partner",
      "“We should’ve counted heads before we left.”",
    );
  else if (plan.round === 1 && mine === 3)
    line = speech(
      "partner",
      "Your partner",
      "“We’re both in. That’s your Bodyguard bonus sorted.”",
    );
  return `<div class="escapeStrip"><strong>Round ${plan.round} · You earned ${o.points[2]}</strong>${rows}${line}</div>`;
}
function illustratedPair(
  revealed: boolean,
  indoor: boolean,
  liked: number | null,
  selectable = false,
): string {
  const items = [
    [
      "Fly",
      "Skip every traffic jam.",
      indoor ? "Only indoors" : "A very loud takeoff",
    ],
    ["Read minds", "Never lose at poker.", "You bark out loud"],
  ];
  return `<div class="pairArt ${revealed ? "flipped" : ""}">${items
    .map(([name, benefit, cost], i) => {
      const art: Panel =
        i === 0
          ? revealed
            ? indoor
              ? "indoors"
              : "boom"
            : "fly"
          : revealed
            ? "bark"
            : "mind";
      const label = revealed ? (i ? "Buy mind reading" : "Buy flight") : name;
      const face = `${panelArt(art, name + " illustration")}<b>${i ? "B" : "A"} · ${name}</b><span>${revealed ? cost : benefit}</span>${liked === i + 1 ? "<em>First favourite</em>" : ""}`;
      return selectable
        ? button(
            "buy-" + (i + 1),
            face + `<span class="buyLabel">${label}</span>`,
            "powerPanel",
            `aria-label="${label}. ${revealed ? cost : benefit}"`,
          )
        : `<div class="powerPanel">${face}</div>`;
    })
    .join("")}</div>`;
}
function firstPurchase(): GuideScreen {
  const first = rehearsal.tryFirst;
  const bought = rehearsal.tryBought;
  const name = (i: number) => (i === 1 ? "flight" : "mind reading");
  return {
    role: "You’re the buyer",
    replay: !!first,
    cue: !first
      ? "Which would you rather have?"
      : !bought
        ? "You picked " +
          name(first) +
          ". Now you know the catches. Which one would you actually buy?"
        : (first === bought ? "You stuck with " : "You switched to ") +
          name(bought) +
          ". " +
          (first === bought
            ? "That seller earns 1 point for your purchase."
            : "That seller earns 1 for your purchase and 1 for changing your mind."),
    draw() {
      return (
        illustratedPair(!!first, true, first, !bought) +
        (bought
          ? speech(
              bought === 1 ? "indoors" : "bark",
              "Your choice",
              bought === 1
                ? "“I can still fly upstairs.”"
                : "“I’ll only read minds at the dog park.”",
            )
          : "")
      );
    },
    tap(action) {
      const value = Number(action.split("-")[1]);
      if (!first) rehearsal.tryFirst = value;
      else rehearsal.tryBought = value;
    },
    reset() {
      rehearsal.tryFirst = null;
      rehearsal.tryBought = null;
    },
  };
}
function rescuePitch(): GuideScreen {
  const { favourite, clause } = practiceDuel(rehearsal.duel);
  const indoor = clause === "Only indoors";
  const pitch = rehearsal.pitch;
  const rival = indoor
    ? "“Fly to Paris for free, then skip every queue inside the airport.”"
    : "“Sneak out quietly once, then make an entrance for the rest of your life.”";
  return {
    role: "You sell mind reading",
    replay: true,
    cue: pitch
      ? "Try saying your line aloud. In a real duel, make up your own."
      : "The first use has no catch. You get one sentence to save the sale. What’s your pitch?",
    draw() {
      const defence =
        speech("fly", "Your rival", rival) +
        (localVoice()
          ? button("listen", "Hear the rival’s pitch", "comicPick")
          : "");
      const choices = ["Win at poker", "Work with dogs"]
        .map((text, i) =>
          button(
            "pitch-" + (i + 1),
            text,
            "comicPick",
            `aria-pressed="${pitch === i + 1}"`,
          ),
        )
        .join("");
      const lines = pitch
        ? comic(
            speech(
              "mind",
              "You",
              pitch === 1
                ? "“One silent hand of poker and you can retire.”"
                : "“Start a dog training business and nobody will ever suspect a thing.”",
            ),
            speech(
              "bark",
              "Buyer",
              pitch === 1
                ? "“You’re paying for my first hand.”"
                : "“I own three cats. This could get ugly.”",
            ),
          )
        : "";
      return (
        illustratedPair(true, indoor, favourite) +
        defence +
        `<div class="comicBtns">${choices}</div>` +
        lines
      );
    },
    tap(action) {
      if (action === "listen") {
        readPitch(rival);
        return;
      }
      rehearsal.pitch = Number(action.split("-")[1]);
    },
    reset() {
      rehearsal.pitch = null;
    },
  };
}

function pressExchange(): GuideScreen {
  const s = rehearsal.news;
  const defence = rehearsal.defence;
  const responses = s.alternate
    ? [
        "She paid for the weekend package. It’s Tuesday. She’s getting incredible value.",
        "Mum’s on the guest list twice. She still owes me for the second exit.",
        "She’s the bouncer. Have you tried telling my mother to go home?",
      ]
    : [
        "I was outside checking tickets. Half of you tried to get in on a family discount.",
        "I went to my own wake first. I wasn’t missing the sandwiches again.",
        "I got stuck behind a hearse. Mine.",
      ];
  const twist = s.alternate
    ? "Your own mother is still waiting to get out."
    : "You arrived late to your own funeral.";
  return {
    role: "You’re defending yourself",
    replay: true,
    cue:
      defence === null
        ? "How would you explain this? Pick an excuse to try aloud."
        : "Keep talking. In a real game, make up your own excuse and let the reporters interrupt.",
    draw() {
      const setup = s.alternate
        ? "“The invitation said free entry. It said nothing about leaving.”"
        : "“My family’s always late. I thought paying for seats might help.”";
      const exchange = [speech("speaker", "Your opening", setup)];
      if (s.published !== false)
        exchange.push(
          speech(
            "press",
            "Reporter",
            "“A seating plan with a VIP section? Why VIP seats?”",
          ),
          speech(
            "speaker",
            "You",
            s.alternate
              ? "“They get to leave first.”"
              : "“Better view of the coffin.”",
          ),
        );
      if (s.lawyer)
        exchange.push(
          speech(
            "lawyer",
            "Your lawyer",
            s.alternate
              ? "“The coat check was a separate business.”"
              : "“A wreath is surprisingly expensive.”",
          ),
        );
      const after = s.alternate
        ? [
            "“What’s the checkout time on a mother?”",
            "“Did she get two slices of cake?”",
            "“So who’s checking her ticket?”",
          ]
        : [
            "“Even your own mother?”",
            "“Who catered this, the coroner?”",
            "“So who was driving?”",
          ];
      const buttons = (
        s.alternate
          ? ["Sell it", "Charge twice", "Blame Mum"]
          : ["Blame the queue", "Blame lunch", "Blame traffic"]
      )
        .map((label, i) =>
          button(
            "excuse-" + i,
            label,
            "comicPick",
            `aria-pressed="${i === defence}"`,
          ),
        )
        .join("");
      const reply =
        defence === null
          ? ""
          : comic(
              speech("speaker", "You", "“" + responses[defence] + "”"),
              s.published === false
                ? speech(
                    "speaker",
                    "Keep going",
                    "What happens next? Tell the room before the buzzer.",
                  )
                : speech("press", "Reporter", after[defence]),
            );
      return (
        comic(...exchange) +
        bulletin("Breaking news · Explain this too", twist, "dcBreak") +
        `<div class="comicBtns">${buttons}</div>` +
        reply
      );
    },
    tap(action) {
      rehearsal.defence = Number(action.split("-")[1]);
    },
    reset() {
      rehearsal.defence = null;
    },
  };
}

function clueWorkshop(): GuideScreen {
  const i = rehearsal.clueRound;
  const labels = ["Describe", "Act", "One word"];
  const allowed = [
    "“Bread goes in and jumps out.”",
    "Crouch, then spring up with a ding.",
    "Say “Breakfast”. Wait for a guess. Then try “Bread”.",
  ];
  const foul = [
    "“It makes toast.” Toast is part of Toaster.",
    "Saying “Pop!” is a word. Make the sound instead.",
    "“Hot bread” is two words before a guess.",
  ];
  return {
    role: "The card says Toaster",
    replay: true,
    cue: "Tap a rule to see a good clue and a mistake that costs you the card.",
    draw() {
      const art =
        i === 1
          ? `<div class="mime">${panelArt("crouch", "Crouch down")}${panelArt("jump", "Spring up like toast")}</div>`
          : panelArt(
              i === 0 ? "describe" : "single",
              i === 0
                ? "Describe the bread popping up"
                : "Hold up one finger for one word",
            );
      return `<div class="comicBtns">${labels.map((name, j) => button("clue-" + j, name, "comicPick", `aria-pressed="${i === j}"`)).join("")}</div><div class="clueArt">${art}</div><div class="fouls"><div><b>Allowed</b>${allowed[i]}</div><div><b>Pass this card</b>${foul[i]}</div></div>`;
    },
    tap(action) {
      rehearsal.clueRound = Number(action.split("-")[1]);
    },
    reset() {
      rehearsal.clueRound = 0;
    },
  };
}
function passScene(): string {
  return `<div class="passScene">${panelArt("pass", "Pass the phone to the next team")}<strong>Pass the phone to the next guesser</strong></div>`;
}
function binConversation(): string {
  return comic(
    speech("guess", "Your friend", "“Do I have four legs?”"),
    speech("yes", "You", "“Yes.”"),
    speech("guess", "Your friend", "“Do I have stripes?”"),
    speech("no", "You", "“No.”"),
  );
}
