type LinePractice = {
  card: number | null;
  locked: boolean;
  reading: LineState;
  awarded: boolean;
};
function newLinePractice(): LinePractice {
  return {
    card: null,
    locked: false,
    reading: { pick: null, opened: 0 },
    awarded: false,
  };
}
function lineGuide(): GuideStep[] {
  const p = rehearsal.joke;
  const setup = lineSetups[0];
  const hand = [1, 5, 6, 7];
  const chosen = p.card ?? 1;
  // A second player independently offered the pigeon. The judge sees it once.
  const pile = [...new Set([2, chosen, 5])].filter(Boolean);
  const winner = p.reading.pick ?? (chosen === 1 ? 1 : 2);
  const point = linePoint(chosen, winner);
  const duplicate = chosen === 5 && winner === 5;
  const why = !chosen
    ? "You passed, so you sat this one out."
    : duplicate
      ? "You and a friend both played the pigeon. The judge read it once. You each get 1 point."
      : point
        ? "The judge chose your line. You get 1 point."
        : "The judge preferred another line. You get zero this time.";
  function resetVote(): void {
    p.reading = { pick: null, opened: 0 };
    p.awarded = false;
  }
  function choose(): GuideScreen {
    return {
      role: "Your phone · Keep it secret",
      resetLabel: "Reset round",
      cue: p.locked
        ? chosen
          ? "Locked. Try to look innocent."
          : "You passed. You can still laugh."
        : p.card === 0
          ? "Confirming a pass gives you zero. Tap a card to play instead."
          : p.card
            ? "Read it in your head. Try another card or lock this one."
            : "Which ending would get a laugh from your friend?",
      pendingAction: !p.locked && p.card !== null ? "line-lock" : undefined,
      draw: () =>
        p.locked ? linePaper(setup, chosen) : lineChoices(setup, hand, p.card),
      tap(action) {
        if (action === "line-lock") {
          p.locked = true;
          return;
        }
        resetVote();
        p.card = Number(action.slice(5));
      },
      reset() {
        Object.assign(p, newLinePractice());
      },
    };
  }
  function read(): GuideScreen {
    const done = p.reading.opened === pile.length;
    return {
      role: "Your friend’s phone · Judge",
      resetLabel: "Read again",
      pendingAction: !p.awarded && p.reading.pick ? "line-award" : undefined,
      cue: p.awarded
        ? "The judge has chosen. The next step shows who played it."
        : !done
          ? "Try reading the answers aloud for the judge. The names stay hidden."
          : p.reading.pick
            ? "Tap Award the point to make it official."
            : "Try picking the one that would make your friend laugh.",
      draw: () =>
        p.awarded ? linePaper(setup, winner) : linePile(setup, pile, p.reading),
      tap(action) {
        if (action === "line-next") p.reading.opened++;
        else if (action === "line-award") p.awarded = true;
        else p.reading.pick = Number(action.slice(5));
      },
      reset: resetVote,
    };
  }
  return [
    {
      title: "Make your friend say it",
      picture: `<div class="lineOpening"><span class="art fresh art9" role="img" aria-label="A pig in a judge’s wig snorts with laughter over a card"></span>${linePaper(setup)}</div>`,
      caption:
        "Your friend reads, “In lieu of flowers, Dad requested … blank.” Everyone else secretly finishes the sentence. Make your friend laugh and you could win the point.",
      detail:
        "Four to eight adults play together, one phone each. Scan the host’s QR code and tap I’m ready when you’re set. The host starts as judge. The judge reads the sentence and doesn’t play a card.",
    },
    {
      title: "Finish the sentence",
      picture: choose,
      caption:
        "You have 45 seconds. Tap one of your four cards to preview the joke. You can change it until you tap Lock answer.",
      detail:
        "Don’t say yours out loud. A pass or a timeout earns zero. If you tap Pass by mistake, choose a card before confirming. Here the clock is paused.",
      note:
        p.card === null
          ? "If you read on without picking, we’ll use the little funeral for Dad’s browser history."
          : undefined,
    },
    {
      title: "Who wrote that?",
      picture: read,
      caption:
        "Once everyone answers or time runs out, only the judge sees the pile. The judge reads each completed sentence aloud without names. Keep a straight face.",
      detail:
        "The judge has 75 seconds to read them all, pick the funniest and tap Award the point. Even a single answer can win. No answers or no verdict means no points.",
      note:
        p.reading.pick === null
          ? "If you skip this part, we’ll show an example verdict."
          : undefined,
    },
    {
      title: "Who got the laugh?",
      picture:
        lineWin(setup, winner) +
        scene("You earned " + point + (point ? " point" : " points"), why),
      caption:
        "The judge reads the last line under the winning sentence. That’s a parting shot, worth no extra points.",
      detail:
        "Everyone can now see who played what. If two people picked the same winning answer, they get 1 point each. The judge only reads it once.",
    },
    {
      title: "Your turn to judge",
      picture: linePaper(lineSetups[1]),
      caption:
        "After five seconds anyone can start the next round. The judge changes in join order. On your turn, read the sentence above and say “blank” at the gap.",
      detail:
        "Everyone gets fresh cards each round. After everyone judges once, the most points wins. Tied leaders share the win.",
      example: {
        prompt: "Two friends claim the same winning joke. What should you do?",
        options: [
          [
            "Pick one friend",
            "That would short-change the other player. The game awards both a point.",
          ],
          [
            "Give both credit",
            "Exactly. Both get 1 point automatically. Read the final line to the room.",
          ],
        ],
      },
    },
  ];
}
