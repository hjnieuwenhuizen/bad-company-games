// Run against the packaged scripts. No Firebase connections or browser driver.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";

const site = "https://bad-company-games.web.app/";
function session(t, url = "file:///Riot-Club.html") {
  const portable = url.startsWith("file:");
  const file = portable
    ? "Riot-Club.html"
    : url.startsWith(site)
      ? "hosting/app.js"
      : "A.html";
  const source = readFileSync(
    new URL("./dist/" + file, import.meta.url),
    "utf8",
  );
  const dom = new JSDOM(
    file === "hosting/app.js"
      ? `<div id="app"></div><script>${source}</script>`
      : source,
    {
      url,
      runScripts: "dangerously",
      beforeParse(window) {
        window.scrollTo = () => {};
      },
    },
  );
  const w = dom.window;
  t.after(() => w.close());
  const d = w.document;
  const click = (action) => {
    const element = d.querySelector(`[data-do="${action}"]`);
    assert.ok(element && !element.disabled, action);
    element.click();
  };
  const has = (text) =>
    assert.ok(d.querySelector("#app").textContent.includes(text), text);
  return { d, click, has, run: (code) => w.eval(code) };
}

test("the main action always starts setup, with an optional illustrated guide below", (t) => {
  const { d, click, has, run } = session(t, site);
  const count = run("deck.length");
  for (const id of run("Array.from(playable)")) {
    click("open-" + id);
    assert.doesNotMatch(
      d.querySelector("#app").textContent,
      /simulate|practice|practise|hand signals|rehearse/i,
    );
    const start = d.querySelector(".gameBody .primary");
    assert.equal(start.textContent.trim(), "Start game");
    assert.ok(
      start.compareDocumentPosition(d.querySelector(".guide")) &
        d.defaultView.Node.DOCUMENT_POSITION_FOLLOWING,
    );
    assert.ok(d.querySelector('[data-do="guide-prev"]').disabled);
    const pages = id === 0 ? 6 : 3;
    for (let i = 1; i <= pages; i++) {
      has("Step " + i + " of " + pages);
      assert.ok(d.querySelector(".picture > *"));
      assert.ok(d.querySelector(".slide p").textContent.length > 0);
      assert.equal(d.querySelector(".slide button"), null);
      if (i === pages) has("Read again");
      click("guide-next");
    }
    has("Step 1 of");
    click("guide-next");
    click("guide-prev");
    has("Step 1 of");
    assert.equal(run("deck.length"), count);
    assert.equal(run("match.endAt"), 0);
    start.click();
    if (id === 0) {
      has("Create room & show QR");
      assert.equal(d.querySelector("#room-key"), null);
    } else assert.ok(d.querySelector('[data-do="begin"]'));
    click("shelf");
  }
  click("onlineJoin");
  assert.ok(d.querySelector("#room-key"));
});

test("local preview opens real setup and preserves the distinction between host and guest", (t) => {
  const { d, click, has } = session(t, "http://127.0.0.1:4377/?variant=A");
  has("Multiplayer · 1 phone each");
  click("open-0");
  for (const [cls, hash] of [
    ["startGame", "host"],
    ["enterCode", "join"],
  ]) {
    const url = d.querySelector("." + cls).href;
    assert.equal(url, site + "#" + hash);
    const view = session(t, url);
    assert.ok(view.d.querySelector("#alias"));
    assert.equal(!!view.d.querySelector("#room-key"), hash === "join");
  }
});

test("the offline download teaches the real shared-phone game", (t) => {
  const { d, click, has } = session(t);
  click("open-0");
  has("1 shared phone");
  assert.equal(d.querySelector(".enterCode"), null);
  click("guide-next");
  has("Hold up three for the van");
  assert.equal(d.querySelectorAll(".fingerKey span").length, 4);
  click("guide-next");
  click("guide-next");
  has("Step 4 of 4");
  click("hands");
  has("Score round");
});

test("QR guests keep their guide step on lobby updates and get real choices on start", (t) => {
  const { d, click, has, run } = session(t, site + "#room=FRESH234");
  assert.equal(d.querySelector("#room-key").value, "FRESH234");
  run(`room = {uid:"b", code:"FRESH234", now:()=>1000};
       table = {created:100, size:4, players:{a:"A",b:"B",c:"C",d:"D"},seats:{1:"a",2:"b",3:"c",4:"d"}};
       connected = true; render();`);
  has("How to play");
  click("guide-next");
  has("60 seconds");
  run("render(false)");
  has("Lock your ride in secret");
  assert.equal(run("onlineChoice"), null);
  run("room.uid='a'; render(false)");
  has("Assemble the crew");
  has("How to play");
  run("table.turn=1; table.starts={1:1000}; render()");
  assert.equal(d.querySelector(".guide"), null);
  assert.ok(d.querySelector('[data-do="commit"]').disabled);
  d.querySelector(".help").open = true;
  click("ride-3");
  has("Lock Van");
  assert.ok(d.querySelector(".help").open);
  // The same room can be reloaded on any turn. Results use the same twist as the pick screen.
  for (let n = 1; n <= 50; n++) {
    run(`table.turn=${n}; table.starts[table.turn]=1000; render(false)`);
    const twist = run("onlineTwist(table,table.turn)");
    assert.equal(
      d.querySelector("h1").textContent,
      run("twists[" + twist + "-1][0]"),
    );
    run(`votes.set(table.turn, {a:1,b:1,c:4,d:4});
         (table.ends ??= {})[table.turn]=1000; render()`);
    const earned = twist === 6 ? 6 : 0;
    const bike = Array.from(d.querySelectorAll(".outcome")).find((row) =>
      row.textContent.includes("Motorbike"),
    );
    assert.equal(bike.querySelector("strong").textContent, "+" + earned);
    if (n % 5 === 1) assert.equal(bike.lastElementChild.textContent, "0 pts");
  }
  has("Room limit reached");
});

test("hand-signal rematch displays the capacity it actually scores", (t) => {
  const { d, click, has } = session(t);
  click("open-0");
  click("hands");
  const submit = () => {
    const seats = d.querySelectorAll("[data-hand]");
    for (const [i, e] of seats.entries()) {
      e.value = i < 2 ? "1" : "4";
      e.dispatchEvent(new d.defaultView.Event("change", { bubbles: true }));
    }
    click("count");
  };
  for (let i = 0; i < 5; i++) {
    submit();
    click("scores");
    if (i < 4) click("next");
  }
  click("rematch");
  submit();
  click("scores");
  click("next");
  has("The tandem menace");
  submit();
  has("Motorbike · 2/2");
  has("+6");
});

test("both teams get matching rules, different on replay, and no duplicate cards", (t) => {
  const { d, click, has } = session(t);
  click("open-7");
  const cards = new Set(),
    modes = new Set();
  for (let game = 0; game < 2; game++) {
    click("ready");
    let first;
    for (let turn = 0; turn < 6; turn++) {
      const mode = d.querySelector(".lesson strong").textContent;
      if (turn % 2 === 0) {
        modes.add(mode);
        first = mode;
      } else assert.equal(mode, first);
      assert.equal(d.querySelector(".word"), null);
      click("begin");
      for (let j = 0; j < 5; j++) {
        cards.add(d.querySelector(".word h1").textContent);
        click(turn % 2 ? "miss" : "got");
      }
      if (turn !== 5) click("handoff");
    }
    has("The Rats win!");
    has("The Rats 15");
  }
  assert.equal(cards.size, 60);
  assert.equal(modes.size, 6);
});

test("a halfway mime leaves four questions and the final guess intact", (t) => {
  const { click, has } = session(t);
  click("open-8");
  click("ready");
  click("begin");
  for (let i = 0; i < 4; i++) click("answer-no");
  has("mime a clue");
  has("4 questions left");
  for (let i = 0; i < 4; i++) click("answer-yes");
  has("Final guess");
  click("undo");
  has("1 question left");
  click("answer-no");
  click("got");
  has("Mystery solved!");
});

test("rematches give every group fresh twists and honour the advertised payouts", (t) => {
  const { run } = session(t);
  for (let seed = 0; seed < 3; seed++) {
    let previous;
    for (let game = 0; game < 10; game++) {
      const order = [...run(`heistOrder(${game}, ${seed})`)];
      assert.equal(order[0], 1);
      assert.equal(order[4], 5);
      assert.equal(new Set(order).size, 5);
      if (previous) assert.ok(order.some((id) => !previous.includes(id)));
      previous = order;
    }
  }
  assert.deepEqual([...run("score(6,[1,1,4,null])")], [6, 6, 1, 0]);
  assert.deepEqual([...run("score(7,[3,1,2,2])")], [7, 5, 3, 3]);
  assert.deepEqual([...run("score(8,[2,2,2,1])")], [6, 6, 6, 2]);
  assert.deepEqual([...run("score(5,[2,2,4,null])")], [6, 6, 3, 0]);
});

test("the Getaway examples show real choices and payouts without locking a ride", (t) => {
  const { d, click, has, run } = session(t, site);
  click("open-0");
  click("guide-next");
  assert.equal(d.querySelectorAll(".screenCut .route").length, 4);
  assert.equal(d.querySelector(".chosen b").textContent, "Van");
  has("Lock Van");
  const points = () =>
    Array.from(d.querySelectorAll(".receipt .earned,.receipt .busted"), (el) =>
      Number(el.textContent),
    );
  click("guide-next");
  assert.deepEqual(points(), [4, 0, 0]);
  click("guide-next");
  assert.deepEqual(points(), [4, 4, 4, 0, 0, 7, 4, 0, 0]);
  click("guide-next");
  has("Police tip");
  click("guide-next");
  has("Steal the diamond");
  assert.equal(run("onlineChoice"), null);
  assert.equal(run("deals.size + votes.size"), 0);
  assert.equal(run("betray"), false);
});

test("a reconnect reconstructs a spent cross, tip and holder from revealed information", async (t) => {
  const { click, has, d, run } = session(t, site + "#room=FRESH234");
  run(`room = {uid:"b", code:"FRESH234", now:()=>1000, ownDraws:async()=>({3:1,4:0,5:4}),
    read:async n=>n===2?{a:2,b:6,c:4,d:4}:{a:1,b:4,c:2,d:2},
    revealedDraw:async(id,n)=> {if(n>3)throw Error("unrevealed");return 1}};
    table={created:104,edition:4,turn:4,starts:{1:10,2:20,3:30,4:40},ends:{1:19,2:29,3:39},size:4,players:{a:"A",b:"B",c:"C",d:"D"},seats:{1:"a",2:"b",3:"c",4:"d"}};
    connected=true;render();syncRoom();`);
  await new Promise((resolve) => setImmediate(resolve));
  has("Internal Affairs");
  has("Double Cross spent");
  has("A holds the diamond");
  has("Ask A");
  assert.equal(run("deals.get('a')?.[5]"), undefined);
  assert.equal(d.querySelector(".tip"), null);
  click("ride-2");
  has("Lock Sidecar");
});
