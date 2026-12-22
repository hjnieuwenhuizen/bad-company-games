// Run against the packaged scripts. No Firebase connections or browser driver.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { JSDOM } from "jsdom";

function session(t, invite = false) {
  const file = invite ? "hosting/app.js" : "Riot-Club.html";
  const source = readFileSync(
    new URL("./dist/" + file, import.meta.url),
    "utf8",
  );
  const dom = new JSDOM(
    invite ? `<div id="app"></div><script>${source}</script>` : source,
    {
      url: invite
        ? "https://bad-company-games.web.app/#room=FRESH234"
        : "file:///Riot-Club.html",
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

test("every playable title teaches a turn before play without using a real card", (t) => {
  const { d, click, has, run } = session(t);
  const count = run("deck.length");
  for (const id of run("Array.from(playable)")) {
    click("open-" + id);
    assert.equal(d.querySelectorAll(".steps li").length, 3);
    has("How to play");
    has("Practice · No points");
    if (id === 0) {
      click("demo-bike");
      has("Everyone gets zero");
      click("again");
      click("demo-van");
      has("+4 each");
    } else if (id === 7) {
      click("demo-blender");
      has("lawn mower");
      click("again");
      click("demo-mower");
      has("Got it!");
    } else {
      assert.equal(id, 8, "Add a practice scenario for the new game");
      click("demo-open");
      has("yes or no");
      click("demo-alive");
      click("demo-sock");
      has("Got it!");
    }
    click("shelf");
  }
  assert.equal(run("deck.length"), count);
  assert.equal(run("match.endAt"), 0);
  assert.equal(run("match.scores[0]"), 0);
});

test("QR guests practise in the lobby, keep their answer through updates and get real choices on start", (t) => {
  const { d, click, has, run } = session(t, true);
  assert.equal(d.querySelector("#room-key").value, "FRESH234");
  run(`room = {uid:"b", code:"FRESH234", now:()=>1000};
       table = {created:100, size:4, players:{a:"A",b:"B",c:"C",d:"D"},seats:{1:"a",2:"b",3:"c",4:"d"}};
       connected = true; render();`);
  has("How to play");
  has("60 seconds");
  click("demo-van");
  run("render(false)");
  has("Perfect fit!");
  assert.equal(run("onlineChoice"), null);
  run("room.uid='a'; render(false)");
  has("Assemble the crew");
  has("How to play");
  run("table.turn=1; table.starts={1:1000}; render()");
  assert.equal(d.querySelector(".sample"), null);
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

test("untimed heist teaches betrayal, police, diamond theft and final bonuses without sharing state", (t) => {
  const { click, has, d, run } = session(t);
  click("open-0");
  click("rehearse");
  const lock = (ride, cross = false) => {
    click("ride-" + ride);
    if (cross) click("betray");
    click("commit");
  };
  has("Secret agenda");
  has("Split the loot");
  assert.equal(d.querySelector('[data-do="betray"]'), null);
  lock(3);
  has("Clean getaway");
  click("advance");
  has("Double Cross");
  click("ride-2");
  click("betray");
  click("ride-1");
  assert.equal(run("betray"), false);
  lock(2, true);
  has("sold out Ari");
  click("advance");
  has("Only you know");
  has("Double Cross spent");
  lock(1);
  has("Police raided");
  click("advance");
  has("Free Double Cross");
  has("Ari holds the diamond");
  lock(3, true);
  has("lost the diamond to Rookie");
  click("advance");
  has("Last Flight Out");
  lock(4);
  has("◆ +5");
  has("Total includes");
  click("advance");
  has("Split the loot");
  click("shelf");
  assert.equal(run("deals.size + votes.size"), 0);
});

test("a reconnect reconstructs a spent cross, tip and holder from revealed information", async (t) => {
  const { click, has, d, run } = session(t, true);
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
