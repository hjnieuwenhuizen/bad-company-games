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
    assert.ok(
      [...d.querySelectorAll("#app, dialog[open]")].some((el) =>
        el.textContent.includes(text),
      ),
      text,
    );
  return { d, click, has, run: (code) => w.eval(code) };
}

test("the main action always starts setup, with an optional illustrated guide below", (t) => {
  const { d, click, has, run } = session(t, site);
  const count = run("seenWords.size");
  for (const id of run("Array.from(playable)")) {
    click("open-" + id);
    assert.doesNotMatch(
      d.querySelector("#app").textContent,
      /simulate|practice|practise|hand signals|rehearse/i,
    );
    const start = d.querySelector(".gameBody .primary");
    assert.equal(start.textContent.trim(), "Start game");
    assert.ok(
      start.compareDocumentPosition(d.querySelector(".guideLaunch")) &
        d.defaultView.Node.DOCUMENT_POSITION_FOLLOWING,
    );
    assert.equal(d.querySelector("dialog"), null);
    click("guide-open");
    assert.ok(d.querySelector("dialog.guide[open]"));
    assert.ok(d.querySelector('[data-do="guide-prev"]').disabled);
    const pages = { 0: 9, 1: 7, 2: 9, 7: 7, 8: 7, 9: 5 }[id];
    assert.ok(d.querySelector(".picture [role=img]"));
    assert.match(
      d.querySelector(".picture [role=img]").getAttribute("aria-label"),
      /\w+ \w+/,
    );
    for (let i = 1; i <= pages; i++) {
      has("Step " + i + " of " + pages);
      assert.ok(d.querySelector(".picture > *"));
      assert.doesNotMatch(
        d.querySelector(".slide").textContent,
        /\b(Sam|Jo|Ari|Dev|Bo)\b/,
      );
      assert.ok(d.querySelector(".slide p").textContent.length > 0);
      assert.equal(
        d.querySelector('.slide .picture [data-do]:not([data-do^="example-"])'),
        null,
      );
      if (i === pages) has("Finish");
      click("guide-next");
    }
    assert.equal(d.querySelector("dialog"), null);
    click("guide-open");
    has("Step 1 of");
    click("guide-next");
    click("guide-prev");
    has("Step 1 of");
    assert.equal(run("seenWords.size"), count);
    assert.equal(run("match.endAt"), 0);
    click("guide-close");
    assert.equal(d.activeElement, d.querySelector(".guideLaunch"));
    start.click();
    if (id <= 2 || id === 9) {
      if (id === 9) has("Host Uncalled For");
      if (id === 2) has("Host The Fine Print");
      if (id === 1) has("Host Damage Control");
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

test("Read on exposes the rest of a short viewport before Next advances", (t) => {
  const { d, click, run, has } = session(t, site);
  click("open-8");
  click("guide-open");
  const viewport = d.querySelector(".tourScroll");
  Object.defineProperties(viewport, {
    clientHeight: { value: 380 },
    scrollHeight: { value: 940 },
  });
  const scroll = () =>
    viewport.dispatchEvent(new d.defaultView.Event("scroll"));
  scroll();
  click("guide-more");
  assert.equal(run("guidePage"), 0);
  assert.equal(viewport.scrollTop, 344);
  viewport.scrollTop = 560;
  scroll();
  click("guide-next");
  has("Tell them the topic");
});
test("the offline download teaches the real shared-phone game", (t) => {
  const { d, click, has } = session(t);
  click("open-0");
  has("1 shared phone");
  assert.equal(d.querySelector(".enterCode"), null);
  click("guide-open");
  click("guide-next");
  has("Hold up three for the van");
  assert.equal(d.querySelectorAll(".fingerKey span").length, 4);
  const sam = d.querySelector('[data-seat="2"]');
  sam.value = "1";
  sam.dispatchEvent(new d.defaultView.Event("change", { bubbles: true }));
  tryDemo(d, "count");
  has("You earn 0");
  assert.equal(d.defaultView.eval("hands.length"), 0);
  click("guide-next");
  has("Step 3 of 4");
  click("guide-next");
  has("Bike empty · Walk +3");
  has("Bike taken · Walk +1");
  click("guide-close");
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
  click("guide-open");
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
  for (let game = 0; game < 4; game++) {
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
  assert.equal(cards.size, 120);
  assert.equal(modes.size, 12);
});

test("opening the hint list halfway leaves four questions and the final guess intact", (t) => {
  const { click, has } = session(t);
  click("open-8");
  click("ready");
  click("begin");
  for (let i = 0; i < 4; i++) click("answer-no");
  has("Show hints");
  click("rescue");
  has("Read one aloud");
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
  click("guide-open");
  click("guide-next");
  assert.equal(d.querySelectorAll(".demo .route").length, 4);
  tryDemo(d, "ride-3");
  assert.equal(
    d.querySelector(".route[aria-pressed=true] b").textContent,
    "Van",
  );
  has("Lock Van");
  click("guide-next");
  assert.deepEqual(
    Array.from(d.querySelectorAll(".receipt tbody tr"), (row) =>
      Array.from(row.cells, (el) => el.textContent),
    ),
    [
      ["Driver", "Van +4", "Van 0"],
      ["Partner", "Van +4", "Van 0"],
      ["You", "Van +4", "Bike 0"],
      ["Bike rider", "Bike +5", "Bike 0"],
    ],
  );
  has("The van is one short");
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

test("a reader controls their own readiness and can withdraw even after takeover", async (t) => {
  const { d, click, has, run } = session(t, site + "#room=FRESH234");
  run(`room={uid:"b",code:"FRESH234",now:()=>100000,setReady:async value=>{table.ready.b=value}};
 table={created:1,size:4,edition:5,players:{a:"A",b:"B",c:"C",d:"D"},seats:{1:"a",2:"b",3:"c",4:"d"},ready:{a:true,b:false,c:true,d:true}};connected=true;render()`);
  click("guide-open");
  click("guide-next");
  has("3 / 4 ready");
  run("room.uid='a';render(false)");
  assert.ok(d.querySelector('[data-do="launch"]').disabled);
  run("room.uid='b';render(false)");
  has("Step 2 of 9");
  click("guide-close");
  click("lobbyReady");
  await new Promise((resolve) => setImmediate(resolve));

  has("4 / 4 ready");
  assert.ok(!d.querySelector('[data-do="launch"]').disabled);
  click("lobbyReady");
  await new Promise((resolve) => setImmediate(resolve));
  has("3 / 4 ready");
  assert.equal(d.querySelector('[data-do="launch"]'), null);
});

for (const size of [4, 8])
  test(
    size +
      " players can follow all five rounds from the QR lobby through the finale",
    async (t) => {
      const { d, run, click, has } = session(t, site + "#room=FRESH234");
      const names = [
        "Ari",
        "Bo",
        "Sam",
        "Dev",
        "Eva",
        "Flo",
        "Gus",
        "Han",
      ].slice(0, size);
      const seats = Object.fromEntries(names.map((name, i) => [i + 1, name]));
      const players = Object.fromEntries(names.map((name) => [name, name]));
      const four = size === 4;
      const rounds = four
        ? [
            [3, 3, 1, 1],
            [3, 3, 7, 1],
            [4, 3, 3, 3],
            [3, 3, 7, 1],
            [3, 3, 3, 1],
          ]
        : [
            [3, 3, 3, 1, 2, 2, 4, 4],
            [3, 4, 7, 1, 2, 2, 4, 4],
            [3, 3, 3, 1, 2, 2, 4, 4],
            [3, 3, 3, 1, 2, 2, 4, 4],
            [3, 3, 3, 1, 2, 2, 4, 4],
          ];
      // Replace Firebase transport and the clock. Use the actual rendered choices and lock handlers.
      run(`room={uid:"Sam",code:"FRESH234",now:()=>window.clock,lock:async(n,m)=>{window.record[room.uid]=m;table.locks[room.uid]=n}};
 connected=true;syncRoom=()=>{};
 table=${JSON.stringify({ size, players, seats, edition: 5, created: four ? 101 : 102, starts: {}, ends: {}, locks: {}, ready: Object.fromEntries(names.map((n) => [n, true])) })};
 render();`);
      for (const [i, name] of names.entries())
        run(`deals.set("${name}",{3:1,4:1,5:${i}})`);
      for (const [idx, picks] of rounds.entries()) {
        const turn = idx + 1;
        run(
          `window.clock=${turn}*80000;window.record={};table.turn=${turn};table.starts[table.turn]=window.clock`,
        );
        for (const [i, move] of picks.entries()) {
          run(`room.uid="${names[i]}";onlineChoice=null;betray=false;render()`);
          const prompt = d.querySelector(".say").textContent;
          assert.ok(names.some((n, j) => i !== j && prompt.includes(n)));
          if (turn === 1) has("Tap a ride, then Lock");
          if (turn === 2) has("Optional on a full van or sidecar");
          if (turn === 3 && four)
            assert.match(
              d.querySelector('[data-do="ride-4"]').textContent,
              /Solo \+6 · Group \+1/,
            );
          if (turn === 3 && !four && i === 2) has("Double Cross spent");
          if (turn === 4) has("Ari holds the diamond");
          if (turn === 5) has("Vehicle payouts double");
          click("ride-" + (move > 4 ? move - 4 : move));
          if (move > 4) {
            click("betray");
            has(turn === 4 ? "Free this round" : "even on a miss");
          }
          click("commit");
          await new Promise((resolve) => setImmediate(resolve));
          assert.equal(run("window.record[room.uid]"), move);
          has("Lips sealed");
        }
        run(
          'window.clock+=35000;table.ends[table.turn]=window.clock;votes.set(table.turn,window.record);room.uid="Sam";render()',
        );
        const reasons = Array.from(
          d.querySelectorAll(".resultLine .reason"),
          (el) => el.textContent,
        );
        assert.equal(reasons.length, size);
        assert.ok(reasons.every(Boolean));
        if (four && turn === 1) {
          has("Too few riders. Needed 3, got 2.");
          has("Too many riders. Needed 1, got 2.");
        }
        if (four && turn === 2) {
          has("Sam betrayed Ari");
          has("Betrayal +3");
        }
        if (four && turn === 3) has("Walked alone +6");
        if (!four && turn === 2) has("Cross spent");
        if (four && turn === 4) {
          has("Ari lost the diamond to Sam");
          has("Flagged bike +1 · Police −2 (minimum 0)");
        }
        if (turn === 5) {
          has("Double fare");
          has("◆ +5");
          has("wins!");
        }
      }
    },
  );

test("timeouts and competing traitors explain zero independently", (t) => {
  const { run } = session(t, site);
  const reasons = run(`(()=>{
 const plan=escapePlan(0,2,4);
 const history=[resolveEscape(plan,[7,7,3,null],undefined,0,0,0)];
 return [0,1,2,3].map(i=>scoreReason({plan,history,names:["A","B","C","D"],me:1},i))
 })()`);
  assert.match(reasons[0], /Multiple traitors/);
  assert.match(reasons[1], /Multiple traitors/);
  assert.match(reasons[2], /Exact fit \+4/);
  assert.match(reasons[3], /No ride locked/);
});

test("each of eight people gets a different opening line, including on rematch", (t) => {
  const { run } = session(t, site);
  const lines = run(`(()=>{
 const names=["A","B","C","D","E","F","G","H"];
 const walkers=resolveEscape(escapePlan(0,1,8), Array(8).fill(4),undefined,0,0,0);
 const prompt=(matchIndex,round,walking=false)=>names.map((_,me)=>tableTalk({names,me,matchIndex,plan:{round},history:walking?[walkers]:[]}).split(", ").slice(1).join(", "));
 return [prompt(0,1),prompt(1,1),prompt(0,2,true),prompt(0,3,true)];
 })()`);
  for (const batch of lines) assert.equal(new Set(batch).size, 8);
  for (let i = 0; i < 8; i++) {
    assert.notEqual(lines[0][i], lines[1][i]);
    assert.notEqual(lines[2][i], lines[3][i]);
  }
});
function selectChoice(d, id, value) {
  const select = d.getElementById(id);
  select.value = String(value);
  assert.equal(select.value, String(value));
  select.dispatchEvent(new d.defaultView.Event("change", { bubbles: true }));
}
test("all packs support ten full matches and cycle without immediate repeats", (t) => {
  const { run } = session(t, site);
  const result = run(`(()=>{
 let state=24;
 const random=()=>((state=(Math.imul(1664525,state)+1013904223)>>>0)/4294967296);
 return themes.map(theme=>{
  const pool=deck.filter(c=>inTheme(c,theme));
  const seen=new Set(),history=[];
  const next=()=>chooseWord(pool,seen,history,random).id;
  const draws=Array.from({length:pool.length},next);
  const again=next();
  return [theme,pool.length,new Set(draws).size,draws.slice(-30).includes(again),pool.filter(c=>c.pack==="Celebrities").length];
 });
 })()`);
  const counts = Object.fromEntries(result.map(([name, n]) => [name, n]));
  assert.deepEqual(counts, {
    "Party mix": 1700,
    Celebrities: 300,
    Objects: 400,
    "Animals & nature": 320,
    "People & roles": 320,
    "Food & drink": 320,
    "Out & about": 340,
    Everything: 2000,
  });
  for (const [name, size, unique, recent, celebs] of result) {
    assert.equal(size, unique, name);
    assert.ok(size >= 10 * 30);
    assert.equal(recent, false, name);
    assert.equal(
      celebs,
      ["Celebrities", "Everything"].includes(name) ? 300 : 0,
    );
  }
  assert.throws(() => run("chooseWord([],new Set(),[])"), /Empty category/);
  assert.equal(
    run(
      `(()=>{const pool=deck.slice(0,2),seen=new Set(),tail=[];return Array.from({length:6},()=>chooseWord(pool,seen,tail,()=>0).id).join(",")})()`,
    ),
    "taylorswift,beyonce,taylorswift,beyonce,taylorswift,beyonce",
  );
  assert.throws(
    () =>
      run(
        'parseWords("# Test\\n## Test\\nYo yo|Pull|String\\nYo-yo|Twist|Toy")',
      ),
    /Invalid card/,
  );
});

test("changing games or reloading keeps passes and swaps out of overlapping packs", (t) => {
  const { d, click, has, run } = session(t, site);
  click("open-7");
  selectChoice(d, "theme", "Objects");
  has("School, home");
  click("ready");
  assert.equal(d.getElementById("theme").value, "Objects");
  assert.equal(run("seenWords.size"), 0);
  click("begin");
  assert.equal(run("match.current.pack"), "Objects");
  for (let i = 0; i < 5; i++) click("miss");
  const first = [...run("[...seenWords]")];
  assert.equal(first.length, 5);
  click("shelf");
  click("open-8");
  click("ready");
  assert.equal(d.getElementById("theme").value, "Objects");
  click("begin");
  click("swap");
  assert.equal(d.querySelector("[data-do=swap]"), null);
  assert.equal(run("seenWords.size"), 7);
  assert.deepEqual(
    [...run("[...readDraws().seen]")],
    [...run("[...seenWords]")],
  );
  assert.deepEqual([...run("[...seenWords].slice(0,5)")], first);
  assert.equal(run("match.answers.length"), 0);
  click("got");
  has("+2 this turn");
  click("correct-0");
  has("+0 this turn");
  click("correct-0");
  has("+2 this turn");
});

test("a reload after reshuffling retains the previous cycle’s recent cards", (t) => {
  const { run } = session(t, site);
  run(`deck.filter(c => c.pack === "Objects").forEach(c => seenWords.add(c.id));
       recentWords.push(...[...seenWords].slice(-30));
       drawWord("Objects");`);
  assert.equal(run("readDraws().seen.size"), 1);
  assert.equal(run("readDraws().recent.length"), 30);
  assert.deepEqual([...run("readDraws().recent")], [...run("recentWords")]);
  run('localStorage.setItem(wordKey, "not json")');
  assert.equal(run("readDraws().seen.size"), 0);
});

test("each team controls one dare and a correction recalculates the entire turn", (t) => {
  const { click, run, has, d } = session(t, site);
  click("open-7");
  click("ready");
  selectChoice(d, "theme", "Celebrities");
  has("Nicknames count");
  click("risk");
  click("risk");
  assert.equal(run("match.risk"), false);
  click("risk");
  click("begin");
  has("Free clue");
  for (let i = 0; i < 5; i++) click(i === 4 ? "miss" : "got");
  has("Dare won +2");
  has("+6 this turn");
  click("correct-0");
  has("Dare missed −1");
  has("+2 this turn");
  assert.equal(run("match.scores[0]"), 2);
  click("handoff");
  click("risk");
  click("begin");
  run("match.endAt=Date.now()-5;tick()");
  has("Time up");
  has("minimum 0");
  assert.equal(run("match.scores[1]"), 0);
  click("handoff");
  assert.equal(d.querySelector("[data-do=risk]"), null);
  has("Dare already used");
  assert.deepEqual(
    [...run("[0,1,2,3,4,5].map(h=>turnPoints(h,true))")],
    [0, 0, 1, 2, 6, 7],
  );
});
for (const count of [2, 10])
  test(
    "one private turn each for " + count + " players, with and without rescue",
    (t) => {
      const { click, run, has, d } = session(t, site);
      click("open-8");
      click("ready");
      selectChoice(d, "guessers", count);
      has("Aim for " + count);
      for (let i = 0; i < count; i++) {
        assert.equal(d.querySelector(".word"), null);
        click("begin");
        assert.equal(d.querySelector("[data-do=rescue]"), null);
        click("swap");
        if (i % 2 === 0) {
          for (let q = 0; q < 4; q++) click("answer-yes");
          click("rescue");
          assert.equal(d.querySelector("[data-do=undo]"), null);
          has("Got it! +1");
          for (let q = 0; q < 4; q++) click("answer-no");
          has("Final guess");
          assert.equal(d.querySelector("[data-do=answer-yes]"), null);
        } else has("Got it! +2");
        click("got");
        if (i < count - 1) click("handoff");
      }
      has("Target smashed!");
      assert.equal(run("match.scores[0]"), count * 1.5);
      assert.equal(run("seenWords.size"), count * 2);
      click("ready");
      click("begin");
      assert.equal(run("seenWords.size"), count * 2 + 1);
      has("Got it! +2");
    },
  );
test("the press invitation, lobby and worked verdict teach the same actions as play", (t) => {
  const { d, click, has, run } = session(t, site + "#room=FRESH234&press=1");
  has("Damage Control");
  assert.equal(d.getElementById("room-key").value, "FRESH234");
  run(`var testNow=100, sent=[];
 room={uid:"b",code:"FRESH234",now:()=>testNow, broadcast:async(...args)=>{sent.push(args)},publish:async(...args)=>{sent.push(args)},verdict:async(...args)=>{sent.push(args)}};
 table={edition:6, issue:0,created:1, size:3, seats:{1:"a",2:"b",3:"c"},players:{a:"Sam",b:"Jo",c:"Chris"},ready:{a:true,b:false,c:true}};
 connected=true;deals.set("a",{3:125});deals.set("b",{3:137});render();`);
  click("guide-open");
  has("You sold tickets to your own funeral");
  click("guide-next");
  click("guide-next");
  run("render(false)");
  has("Why VIP seats?");
  click("guide-next");
  has("earn 2 extra points");
  click("guide-next");
  has("checking tickets");
  click("guide-next");
  has("25 seconds");
  click("guide-next");
  has("two bonus points");
  assert.deepEqual(
    [...d.querySelectorAll(".demoVerdict .dcRow")].map((row) => [
      row.querySelector("b").textContent,
      row.querySelector("strong").textContent,
    ]),
    [
      ["VIP reporter", "+3"],
      ["You", "+2"],
      ["Other reporter", "+0"],
    ],
  );
  click("guide-close");
  assert.equal(run("sent.length"), 0);
  run("room.uid='a';render()");
  has("Waiting for 1");
  assert.ok(d.querySelector("[data-do=launch]").disabled);
  run("table.ready.b=true;render(false)");
  has("Start Damage Control");
  run("table.turn=1;table.starts={1:testNow}; render()");
  has("You’re up!");
  has("You charged friends");
  click("dc-swap");
  assert.doesNotMatch(
    d.querySelector("#app").textContent,
    /You charged friends/,
  );
  click("dc-swap");
  click("dc-lawyer");
  has("Lawyer on");
  click("dc-air");
  assert.deepEqual([...run("sent[0]")], [1, false, true]);
});
test("private evidence becomes public only on drop and selection stays private until vote lock", async (t) => {
  const { d, click, has, run } = session(t, site);
  run(`var testNow=100, sent=[];
 room={uid:"b",code:"FRESH234",now:()=>testNow, publish:async(...args)=>{sent.push(args)},verdict:async(...args)=>{sent.push(args)}};
 table={edition:6,issue:0,created:1, size:3, seats:{1:"a",2:"b",3:"c"},players:{a:"Sam",b:"Jo",c:"Chris"},turn:1,starts:{1:100},press:{1:{}}};
 connected=true;deals.set("a",{3:125});deals.set("b",{3:17});deals.set("c",{3:29});go("room");`);
  has("Only you can see this");
  const card = d.querySelector(".dcPrivate strong").textContent;
  run("room.uid='c';render()");
  assert.ok(!d.querySelector("#app").textContent.includes(card));
  run("testNow=35100;render()");
  has("Go live");
  run(
    "room.uid='b';table.press[1].air={at:testNow,alternate:false,lawyer:true};render()",
  );
  has("Make it sound innocent");
  has(card);
  assert.ok(d.querySelector("[data-do=dc-drop]").disabled);
  run("testNow+=5000;syncRoom()");
  click("dc-bet");
  click("dc-drop");
  await new Promise((r) => setImmediate(r));
  const [turn, id, bet] = run("sent[0]");
  assert.equal(run("exhibits[" + id + "]"), card);
  assert.equal(turn, 1);
  assert.equal(bet, true);
  run(
    "table.press[1].leaks={b:{at:testNow,bet:true,card:sent[0][1]}};room.uid='a';render()",
  );
  has(card);
  assert.equal(d.querySelector(".dcBreak"), null);
  run("testNow+=20000;syncRoom()");
  has("VIP package");
  run("testNow+=25000;syncRoom()");
  has("Who stole the show?");
  assert.equal(d.querySelector("[data-do=dc-pick1]"), null);
  assert.equal(d.querySelector("[data-do=dc-pick3]"), null);
  click("dc-pick2");
  has("Lock star · Jo");
  assert.equal(run("sent.length"), 1);
  click("dc-seal");
  assert.deepEqual([...run("sent[1]")], [1, 2]);
  run("table.locks={a:1};render()");
  has("Vote sealed");
  run("votes.set(1,{a:2,b:1,c:1});table.ends={1:testNow};render()");
  has("Front page +2");
  has("3 pts");
  has("2 pts");
});
test("ten full seasons keep both scandal choices, twists and private cards distinct at every table size", (t) => {
  const { run } = session(t, site);
  for (const [name, len] of [
    ["stories.map(x=>x[0])", 160],
    ["stories.map(x=>x[1])", 160],
    ["exhibits", 560],
  ]) {
    const arr = run(name);
    assert.equal(arr.length, len);
    assert.ok(arr.every((x) => x && x.trim() === x));
    assert.equal(
      new Set(arr.map((x) => x.toLowerCase().replace(/[^a-z0-9]/g, ""))).size,
      len,
    );
  }
  for (let size = 3; size <= 8; size++) {
    const dealt = run(`(()=>{
 const t={size:${size},issue:159},files=[],hands=[];
 for(let n=1;n<=10*t.size;n++){
 files.push(issueNumber(t,n),issueNumber(t,n,true));
 for(let i=0;i<t.size;i++)if(i!==speakerIndex(n,t.size)){
 const id=scoopIndex(t.size,n,i,4294967295-i);
 if(id%8!==i||!exhibits[id]) throw Error("Invalid scoop");
 hands.push(id);
 }}
 return [new Set(files).size,new Set(hands).size];
 })()`);
    assert.deepEqual([...dealt], [20 * size, 10 * size * (size - 1)]);
  }
});
for (const size of [3, 8])
  test(
    size + " seats can reconstruct the press finale and start a fresh match",
    (t) => {
      const { d, has, run } = session(t, site);
      run(`var testNow=1000000;
 room={uid:"u1",code:"FRESH234",now:()=>testNow};
 table={edition:6,issue:159,created:1,size:${size},turn:${size},players:{},seats:{},starts:{},ends:{},press:{},bets:{u1:2}};
 for(let i=1;i<=table.size;i++){
 table.seats[i]="u"+i;table.players["u"+i]="VeryLongPlayer0"+i;
 table.starts[i]=10;table.press[i]={air:{at:100,alternate:true,lawyer:true}};
 table.ends[i]=100000;votes.set(i,{});
 }
 table.press[2].leaks={u1:{at:400,card:0,bet:true}};
 connected=true;go("room");`);
      has("Shared victory");
      has("-1 pts");
      has("Rematch");
      has(size + " timed out");
      assert.ok(d.querySelector("[data-do=close]"));
      run("table.turn++;table.starts[table.turn]=testNow;resetNews();render()");
      has("You’re up!");
      run(
        "table.press[table.turn]={air:{at:testNow,alternate:false,lawyer:false}};room.uid='u2';render()",
      );
      has("Risk front page");
      run("table.ends[table.turn]=testNow;votes.set(table.turn,{});render()");
      assert.ok(!d.querySelector("#app").textContent.includes("-1 pts"));
    },
  );
test("Getaway teaches the diamond, police, betrayal, agenda and finale on all entry paths", (t) => {
  for (const seat of ["host", "guest", "shelf"]) {
    const { run, click, has } = session(t, site);
    if (seat === "shelf") click("open-0");
    else
      run(`room={uid:"${seat}",code:"FRESH234",now:()=>50};
 table={created:1,size:2,edition:5,seats:{1:"host",2:"guest"},players:{host:"Ari",guest:"Sam"}};go("room")`);
    click("guide-open");
    has("Steal the diamond");
    click("guide-6");
    has("diamond along with 6 points");
    click("guide-next");
    click("guide-next");
    has("You finish with 22 points");
    click("guide-3");
    has("police recognise you");
    click("guide-next");
    has("7 for the traitor");
    has("honest passenger still gets 4");
    click("guide-next");
    has("leaving 1 each");
    assert.equal(run("votes.size"), 0);
  }
});
function tryDemo(d, action) {
  const el = d.querySelector(`dialog [data-demo="${action}"]`);
  assert.ok(el && !el.disabled, action);
  el.click();
}
test("example moves teach outcomes without starting clocks, drawing cards or sending anything", (t) => {
  for (const game of [0, 1, 7, 8]) {
    const { run, click, d, has } = session(t, site);
    const tap = (action) => tryDemo(d, action);
    click("open-" + game);
    click("guide-open");
    click("guide-next");
    assert.equal(d.querySelector(".worked [role=status]"), null);
    if (game === 0) {
      tap("ride-1");
      tap("commit");
      has("Too many riders");
      tap("reset");
      tap("ride-3");
      tap("commit");
      has("Exact fit +4");
      click("guide-4");
      tap("ride-3");
      tap("betray");
      tap("commit");
      has("Multiple traitors");
      click("guide-6");
      has("Double Cross spent");
      assert.equal(d.querySelector('[data-demo="betray"]'), null);
      tap("ride-2");
      tap("commit");
      has("Your partner betrayed you");
      click("guide-4");
      tap("reset");
      tap("ride-3");
      tap("commit");
      click("guide-6");
      tap("reset");
      tap("ride-2");
      tap("betray");
      tap("commit");
      has("You stole the diamond");
      has("Betrayal +3");
      click("guide-next");
      has("Walking protects the diamond");
      tap("ride-4");
      tap("commit");
      has("You kept the diamond");
      click("guide-next");
      has("You finish with 22 points");
      has("4 + 0 + 1 + 6 + 1 = 12");
      click("example-1");
      has("One unexpected rider");
      click("guide-6");
      tap("reset");
      tap("ride-2");
      tap("commit");
      has("Your partner has the diamond.");
      click("guide-7");
      tap("reset");
      tap("ride-3");
      tap("commit");
      click("guide-8");
      has("Diamond +0");
      has("Your partner has the diamond.");
    } else if (game === 1) {
      tap("dc-swap");
      has("birthday party");
      tap("dc-lawyer");
      has("costs nothing");
      tap("dc-air");
      has("five seconds");
      click("guide-next");
      has("birthday exit fee");
      tap("dc-bet");
      has("No stars means losing 1");
      tap("dc-drop");
      click("guide-next");
      has("Would you risk the front page?");
      has("coats back");
      click("guide-next");
      has("second exit");
      assert.doesNotMatch(
        d.querySelector("dialog").textContent,
        /coffin|funeral tickets/,
      );
      click("guide-next");
      tap("dc-pick2");
      tap("dc-seal");
      has("The reporter gets the star");
      click("guide-next");
      has("You gave your star");
      has("Front page +2");
      click("example-0");
      has("Give them time");
      assert.equal(run("star"), -1);
      assert.equal(run("callLawyer || useBet || alternateStory"), false);
    } else if (game === 7) {
      tap("risk");
      has("Four right earns 6");
      tap("risk");
      has("Play it safe");
      tap("risk");
      click("guide-next");
      tap("got");
      has("Umbrella");
      has("2/5");
      tap("miss");
      has("Elephant");
      tap("got");
      tap("got");
      tap("got");
      has("+6 this turn");
      click("guide-next");
      tap("correct-0");
      has("+2 this turn");
      has("from 6 to 2");
      click("guide-5");
      has("The Pigeons win by 1");
      click("example-1");
      has("After a guess");
      click("guide-3");
      tap("correct-0");
      has("+6 this turn");
      click("guide-5");
      has("You win by 3");
    } else {
      has("Say “Wild mammals”");
      tap("answer-yes");
      has("Do I have stripes?");
      tap("answer-no");
      has("Do I eat plants?");
      tap("answer-yes");
      has("Three questions down");
      tap("got");
      has("Tap Elephant below to take back the points");
      tap("correct-0");
      has("+0 this turn");
      tap("reset");
      tap("swap");
      for (let i = 0; i < 8; i++) tap(i % 2 ? "answer-no" : "answer-yes");
      tap("undo");
      tap("answer-yes");
      has("last guess is “Giraffe!”");
      tap("got");
      has("+2 this turn");
      click("guide-next");
      has("+2 this turn");
      click("guide-next");
      has("Eats high leaves");
      has("+2 this turn");
      click("guide-5");
      has("Your group scored 5");
      click("guide-1");
      tap("reset");
      click("guide-next");
      tap("answer-yes");
      has("That was a wrong guess");
      tap("undo");
      tap("answer-no");
      has("4 questions left");
      tap("undo");
      has("5 questions left");
      tap("answer-no");
      click("guide-next");
      tap("rescue");
      has("Got it! +1");
      tap("got");
      has("+1 this turn");
      click("guide-next");
      has("+1 this turn");
      click("guide-next");
      has("Your group scored 4");
      click("example-0");
      has("They still have one last guess");
      click("guide-4");
      tap("reset");
      tap("miss");
      has("+0 this turn");
      click("guide-next");
      has("One point short");
    }
    assert.equal(
      run(
        "match.endAt+seenWords.size+votes.size+match.cards.length+match.answers.length",
      ),
      0,
    );
    assert.equal(run("room"), undefined);
    assert.equal(run("onlineChoice"), null);
    assert.equal(run("betray || match.risk || match.rescued"), false);
    d.querySelector("dialog").dispatchEvent(
      new d.defaultView.Event("cancel", { cancelable: true }),
    );
    assert.equal(d.querySelector("dialog"), null);
  }
});
test("Fine Print teaches a complete switch, costs, and vote timing on the shelf and both lobby seats", (t) => {
  for (const entry of ["host", "guest", "shelf"]) {
    const { run, click, has, d } = session(
      t,
      site +
        (entry === "guest"
          ? "#room=FRESH234&fine=1"
          : entry === "host"
            ? "#fine"
            : ""),
    );
    if (entry === "shelf") click("open-2");
    else {
      has("The Fine Print");
      if (entry === "guest")
        assert.equal(d.querySelector("#room-key").value, "FRESH234");
      run(
        'room={uid:"' +
          entry +
          '",code:"FRESH234",now:()=>50};table={created:1,size:2,edition:7,stock:0,seats:{1:"host",2:"guest"},players:{host:"Sam",guest:"Jo"}};go("room")',
      );
    }
    click("guide-open");
    click("guide-next");
    has("Lock favourite");
    tryDemo(d, "contract-2");
    tryDemo(d, "sign");
    has("The buyer likes mind reading");
    click("guide-next");
    has("catch for flight");
    tryDemo(d, "contract-1");
    tryDemo(d, "sign");
    has("warehouse");
    run("render(false)");
    has("warehouse");
    click("guide-next");
    has("first use is free");
    click("guide-next");
    has("Lock prediction");
    tryDemo(d, "contract-0");
    tryDemo(d, "sign");
    has("The buyer’s decision is still secret");
    click("guide-next");
    has("Lock purchase");
    tryDemo(d, "contract-2");
    tryDemo(d, "sign");
    has("The buyer stuck with mind reading");
    click("guide-next");
    has("You earned 1 point");
    has("missed the prediction bonus");
    has("Switch +0");
    click("guide-next");
    has("40 seconds");
    has("No final buyers means no points");
    click("guide-next");
    has("tie for first");
    click("example-2");
    has("switch bonus only counts once");
    assert.equal(run("contractChoice"), null);
    assert.equal(run("votes.size+deals.size"), 0);
  }
});
test("Fine Print seller and buyer controls, hidden choices, forecast zero and reconnect", async (t) => {
  const { run, click, has, d } = session(t, site);
  run(
    'var sent=[];room={uid:"a",code:"FRESH234",now:()=>100,verdict:async(...args)=>{sent.push(args)}};table={edition:7,stock:0,size:3,created:1,seats:{1:"a",2:"b",3:"c"},players:{a:"Sam",b:"Jo",c:"Ari"},turn:1,starts:{1:10,2:50},ends:{}};connected=true;deals.set("a",{1:1,2:9});go("room")',
  );
  has("Lock catch");
  has("Secretly ruin B");
  has("Your knees play a drum solo.");
  assert.ok(d.querySelector("[data-do=sign]").disabled);
  click("contract-9");
  click("sign");
  await Promise.resolve();
  assert.equal(run("JSON.stringify(sent)"), "[[1,9]]");
  run("table.locks={a:1};render()");
  has("Sealed");
  assert.ok(!d.querySelector(".fpPick"));
  run('room.uid="c";contractChoice=null;render()');
  has("Lock favourite");
  assert.ok(!d.querySelector("#app").textContent.includes("drum solo"));
  run("table.ends[1]=99;votes.set(1,{a:1,b:2,c:1});render()");
  has("Your knees play a drum solo.");
  has("Both sellers get this twist");
  run("table.turn=2;render()");
  has("Lock purchase");
  has("You liked A");
  run('room.uid="a";render()');
  click("contract-0");
  click("sign");
  await Promise.resolve();
  assert.equal(run("JSON.stringify(sent[1])"), "[2,0]");
  run("table.ends[2]=100;votes.set(2,{a:0,b:1,c:2});render()");
  has("Ari · A → B");
  has("Predicted 0");
  has("Switch +1");
  assert.deepEqual(
    [...d.querySelectorAll(".dcRow strong")].map((e) => e.textContent),
    ["+1", "+3"],
  );
  run("votes.clear();render()");
  has("Opening contracts");
  run("votes.set(1,{b:2,c:1});votes.set(2,{a:1,c:1});render()");
  has("No catch locked");
  has("No forecast");
});
test("All group sizes rotate fairly across ten matches without reusing powers or private choices", async (t) => {
  const { run } = session(t, site);
  const { clauseHand } = await import("../multiplayer/protocol.ts");
  for (const [deck, count] of [
    ["powers", 240],
    ["penalties", 480],
    ["exceptions", 24],
  ]) {
    const cards = Array.from(run(deck), (s) =>
      s.toLowerCase().replace(/[^a-z0-9]/g, ""),
    );
    assert.ok(cards.every(Boolean));
    assert.equal(cards.length, count);
    assert.equal(new Set(cards).size, count);
  }
  for (let size = 3; size <= 8; size++) {
    const ids = Array.from({ length: size }, (_, i) => "p" + i);
    const hands = ids.map((_, i) => clauseHand(i + 1));
    const used = new Set(),
      seen = new Set();
    for (let m = 0; m < 10; m++) {
      const positions = ids.map(() => []);
      for (let i = 0; i < size; i++) {
        const n = 2 * (m * size + i) + 1;
        const roles = run("rosterFor(" + JSON.stringify(ids) + "," + n + ")");
        assert.equal(roles.buyers.length, size - 2);
        assert.equal(roles.series, m);
        for (const p of run("powerPair({created:771,stock:119}," + n + ")")) {
          assert.ok(p >= 0 && p < 240 && !seen.has(p));
          seen.add(p);
        }
        roles.sellers.forEach((id, side) => {
          const seat = ids.indexOf(id);
          positions[seat].push(side);
          for (const key of run("handKeys(" + m + "," + side + ")")) {
            const id = hands[seat][key];
            assert.ok(id >= 1 && id <= 480 && !used.has(id));
            used.add(id);
          }
        });
      }
      for (const turns of positions) assert.deepEqual(turns.sort(), [0, 1]);
    }
  }
});
test("A seller gets at most one conversion bonus, no bonus on empty ballots, and nothing for a missed catch", (t) => {
  const { run } = session(t, site);
  const score = (a, b) =>
    Array.from(
      run(
        'settle(rosterFor(["a","b","x","y","z"],1),' +
          JSON.stringify(a) +
          "," +
          JSON.stringify(b) +
          ")",
      ),
      (r) => r.points,
    );
  const first = { a: 1, b: 2, x: 1, y: 1 };
  assert.deepEqual(score(first, { a: 0, b: 3, x: 2, y: 2, z: 2 }), [1, 5]);
  assert.deepEqual(score(first, { a: 0, b: 0 }), [0, 0]);
  assert.deepEqual(score({ a: 1, x: 1 }, { b: 1, x: 2 }), [0, 0]);
  assert.deepEqual(score(first, { z: 2 }), [0, 1]);
});
// Required explanations must survive a reader skipping every optional example.
// Keep these outcomes independent of the template that renders each lesson.
const essentialLessons = new Map([
  [
    0,
    [
      "exactly three",
      "five rounds",
      "Lock Van within 60 seconds",
      "forget to lock, you score zero",
      "one short",
      "secret agenda",
      "5 extra points at the end",
      "first time you escape on it",
      "1 point, or 2 in the finale",
      "From round 2",
      "Double Cross before locking",
      "Locking spends it even if the ride fails",
      "honest passenger still gets 4",
      "private police tip",
      "leaving 1 each",
      "can bluff",
      "walking alone",
      "Steal the diamond",
      "only person to use Double Cross",
      "free use just this round",
      "diamond along with 6 points",
      "random player who scored",
      "Vehicles pay double",
      "You finish with 22 points",
      "tie for first",
    ],
  ],
  [
    1,
    [
      "The host goes first",
      "Try the other scandal",
      "Bring a lawyer before",
      "Go live",
      "make up an excuse",
      "Drop evidence",
      "five seconds",
      "wait four seconds",
      "Once per match",
      "earn 2 extra points",
      "lose 1 point",
      "twist halfway",
      "25 seconds",
      "Lock star",
      "can’t vote for yourself",
      "two bonus points",
      "35 seconds",
      "50–75 seconds",
      "Unplayed evidence",
      "missed vote",
      "tie for first",
    ],
  ],
  [
    2,
    [
      "Two sellers",
      "You’re seller B",
      "Lock favourite",
      "your rival’s power",
      "Lock catch",
      "same twist",
      "Start final vote",
      "Lock purchase",
      "Lock prediction",
      "1 point per sale",
      "You earned 3 points",
      "prediction of zero",
      "sells twice",
      "40 seconds",
      "you score zero",
      "missed the first vote",
      "No final buyers",
      "tie for first",
    ],
  ],
  [
    7,
    [
      "two teams",
      "forehead",
      "Start 45 seconds",
      "Got it! for each correct answer",
      "tap Pass",
      "card scores zero",
      "Take the dare once",
      "four or five right and add 2 points",
      "lose 1 point",
      "can’t drop below zero",
      "Sounds are allowed",
      "one clue word per guess",
      "unfinished card earns zero",
      "correct the recap",
      "tie for first",
      "nicknames",
    ],
  ],
  [
    8,
    [
      "forehead",
      "only the topic",
      "Swap once before the first question",
      "eight questions",
      "wrong guess uses a question",
      "After four questions",
      "Show hints",
      "Wild mammals",
      "Huge grey animal",
      "Long trunk",
      "2 points to 1",
      "one last guess",
      "clockwise",
      "With four players you need 4 points together",
      "no timer",
      "Give up for zero",
      "Undo",
      "can’t undo that choice",
      "Missed it",
    ],
  ],
  [
    9,
    [
      "one phone each",
      "starts as judge",
      "45 seconds",
      "four cards",
      "Lock answer",
      "pass or a timeout earns zero",
      "without names",
      "75 seconds",
      "Award the point",
      "no verdict means no points",
      "1 point each",
      "no extra points",
      "After five seconds",
      "join order",
      "Tied leaders share the win",
    ],
  ],
]);
test("Next alone teaches the rules on every shelf, host and guest path", (t) => {
  const { d, run, click } = session(t, site);
  assert.deepEqual(
    Array.from(run("playable")),
    [...essentialLessons.keys()],
    "Add the new playable game's mechanic checklist",
  );
  for (const [id, lessons] of essentialLessons) {
    for (const path of id <= 2 || id === 9
      ? ["shelf", "host", "guest"]
      : ["shelf"]) {
      if (path === "shelf") click("open-" + id);
      else
        run(
          'room={uid:"' +
            path +
            '",code:"FRESH234",now:()=>50};table={created:1,size:2,edition:' +
            (id === 9 ? 8 : id + 5) +
            ',seats:{1:"host",2:"guest"},players:{host:"Sam",guest:"Jo"}};go("room")',
        );
      click("guide-open");
      const pages = [];
      do {
        const slide = d.querySelector(".guide .slide").cloneNode(true);
        slide.querySelector(".worked")?.remove();
        slide.querySelector(".tourSteps")?.remove();
        pages.push(slide.textContent);
        click("guide-next");
      } while (run("guidePage") !== 0 && pages.length < 20);
      for (const rule of lessons)
        assert.ok(
          pages.some((page) => page.includes(rule)),
          id + " " + path + " needs " + rule,
        );
      run('room=table=undefined;go("shelf")');
    }
  }
});
test("No topic identifies a single card in its pack and known aliases stay hidden", (t) => {
  const { run } = session(t, site);
  const topics = new Map();
  for (const { pack, topic, word, hints } of run("deck")) {
    const key = pack + " / " + topic;
    topics.set(key, (topics.get(key) ?? 0) + 1);
    if (word === "Dwayne Johnson")
      assert.doesNotMatch(hints.join(" "), /the rock/i);
    if (word === "Jennifer Lopez")
      assert.doesNotMatch(hints.join(" "), /j\.?lo/i);
    if (word === "Nail clippers")
      assert.doesNotMatch(hints.join(" "), /fingertips/i);
  }
  for (const [topic, count] of topics) assert.ok(count > 1, topic);
});
test("Every Bin answer has two short spoken clues and a topic that keeps the answer hidden", (t) => {
  const { run } = session(t, site);
  for (const { word, topic, hints } of run("deck")) {
    assert.equal(hints.length, 2, word);
    assert.notEqual(hints[0], hints[1], word);
    for (const clue of [topic, ...hints]) {
      assert.ok(clue.length > 2 && clue.length <= 48, word + " · " + clue);
      assert.ok(
        !clue.toLowerCase().includes(word.toLowerCase()),
        word + " · " + clue,
      );
    }
  }
  for (const [id, topic] of [
    ["sunflowerseeds", "Nuts and seeds"],
    ["pumpkinseeds", "Nuts and seeds"],
    ["pinenuts", "Nuts and seeds"],
    ["telescope", "Optical equipment"],
    ["toaster", "Kitchen equipment"],
    ["fishpie", "Hot dishes"],
    ["macandcheese", "Pasta dishes"],
    ["hay", "Farm and garden"],
    ["seashell", "By the sea"],
    ["waitingroom", "Inside buildings"],
    ["swimminglane", "Sports facilities"],
    ["billgates", "Tech founders"],
    ["viking", "Historical roles"],
    ["moviedirector", "Design and media"],
    ["cablecar", "Getting around"],
    ["campervan", "Road vehicles"],
    ["toiletseat", "Bathroom items"],
  ]) {
    assert.equal(run('byWordId.get("' + id + '").topic'), topic);
  }
  assert.throws(
    () => run('parseWords("# Pack\\n## Topic\\nCard|Missing second clue")'),
    /Invalid card/,
  );
});
test("The illustrated elephant turn matches the live hint controls and sunflower seeds keeps its own topic and hints", (t) => {
  const { click, run, d, has } = session(t);
  click("open-8");
  click("guide-open");
  click("guide-next");
  click("guide-next");
  click("guide-next");
  const list = () =>
    [...d.querySelectorAll(".spokenHints li")].map((e) => e.textContent);
  const expected = ["Often in bird feeders", "From a tall yellow flower"];
  assert.deepEqual(list(), []);
  tryDemo(d, "rescue");
  assert.deepEqual(list(), ["Huge grey animal", "Long trunk"]);
  click("guide-close");
  click("ready");
  assert.doesNotMatch(
    d.querySelector("#app").textContent,
    /Sunflower seeds|mime|letter/i,
  );
  click("begin");
  run('match.current=byWordId.get("sunflowerseeds");render(false)');
  has("Nuts and seeds");
  for (let i = 0; i < 4; i++) {
    assert.equal(d.querySelector("[data-do=rescue]"), null);
    click("answer-no");
  }
  assert.deepEqual(list(), []);
  has("Solve for 1 instead of 2");
  click("rescue");
  assert.deepEqual(list(), expected);
  has("4 questions left");
  has("Got it! +1");
  click("answer-yes");
  click("undo");
  assert.deepEqual(list(), expected);
  click("got");
  assert.equal(run("match.scores[0]"), 1);
  click("correct-0");
  assert.equal(run("match.scores[0]"), 0);
  click("correct-0");
  click("handoff");
  click("begin");
  assert.deepEqual(list(), []);
  has("Got it! +2");
  for (let i = 0; i < 8; i++) click("answer-yes");
  click("rescue");
  has("Final guess");
  assert.equal(list().length, 2);
  click("miss");
  assert.equal(run("match.scores[0]"), 1);
});
test("Every combination of buyer votes, catch and prediction keeps its own reveal and score", (t) => {
  const { d, click, has } = session(t, site);
  const lock = (n) => {
    tryDemo(d, "contract-" + n);
    tryDemo(d, "sign");
    click("guide-next");
  };
  click("open-2");
  for (const first of [1, 2])
    for (const clause of [1, 2])
      for (const guess of [0, 1])
        for (const purchase of [1, 2]) {
          click("guide-open");
          click("guide-next");
          lock(first);
          lock(clause);
          has(clause === 1 ? "Only indoors" : "A very loud takeoff");
          has("The buyer liked " + (first === 1 ? "flight" : "mind reading"));
          click("guide-next");
          lock(guess);
          lock(purchase);
          const won = purchase === 2,
            changed = first !== purchase;
          const score =
            Number(won) +
            Number(won && changed) +
            Number(guess === Number(won));
          has("You earned " + score + " point");
          has("Your rival earned " + (won ? 0 : 2 + Number(changed)));
          has(
            "The buyer " +
              (changed ? "switched from " : "stuck with ") +
              (first === 1 ? "flight" : "mind reading"),
          );
          click("guide-close");
        }
});
test("A reporter can publish without a bet, lose a bet, or stay quiet. Only eligible people get stars", (t) => {
  const { d, click, has } = session(t, site);
  click("open-1");
  for (const [risk, play, vote, expected] of [
    [false, true, true, "+1"],
    [false, true, false, "+0"],
    [true, true, false, "-1"],
    [true, true, true, "+3"],
    [true, false, false, "+0"],
  ]) {
    click("guide-open");
    click("guide-2");
    if (risk) tryDemo(d, "dc-bet");
    tryDemo(d, play ? "dc-drop" : "dc-wait");
    click("guide-5");
    assert.equal(!!d.querySelector('[data-demo="dc-pick2"]'), play);
    tryDemo(d, vote ? "dc-pick2" : "dc-pick0");
    tryDemo(d, "dc-seal");
    click("guide-next");
    has(vote ? "You gave your star" : "You sat out");
    assert.equal(
      d.querySelector(".demoVerdict .dcRow strong").textContent,
      expected,
    );
    click("guide-close");
  }
});
test("The fourth answer, swap, hint cost and a completed guess survive Next and Back", (t) => {
  const { d, click, has } = session(t, site);
  click("open-8");
  click("guide-open");
  click("guide-next");
  tryDemo(d, "swap");
  for (const a of ["yes", "no", "yes", "no"]) tryDemo(d, "answer-" + a);
  has("4 questions left");
  click("guide-next");
  has("4 questions left");
  click("guide-next");
  has("4 questions left");
  tryDemo(d, "rescue");
  has("Very long neck");
  click("guide-prev");
  has("Got it! +1");
  click("guide-next");
  tryDemo(d, "got");
  click("guide-next");
  has("+1 this turn");
  click("guide-next");
  has("Giraffe earned 1 with hints");
  has("Your group scored 4");
  click("guide-close");
  click("guide-open");
  click("guide-next");
  has("8 questions left");
  has("Elephant");
});
test("Early betrayal changes the diamond attempt and the fifth ride closes the actual score", (t) => {
  const { d, click, has } = session(t, site);
  click("open-0");
  click("guide-open");
  has("Bodyguard");
  const ride = (n, armed = false) => {
    tryDemo(d, "ride-" + n);
    if (armed) tryDemo(d, "betray");
    tryDemo(d, "commit");
  };
  click("guide-next");
  ride(4);
  click("guide-3");
  has("You didn’t score together");
  click("guide-4");
  ride(3, true);
  click("guide-next");
  ride(2);
  has("police watched the sidecar");
  click("guide-next");
  has("already spent");
  ride(2);
  has("Your partner betrayed you");
  click("guide-next");
  ride(4);
  click("guide-next");
  has("1 + 0 + 1 + 0 + 1 = 3");
  has("You got the diamond at random");
  has("You finish with 8 points");
  has("Bodyguard +0 · Diamond +5");
});
test("A partly played turn fills only missing cards, keeps passes, and can end in a tie", (t) => {
  const { d, click, has } = session(t, site);
  click("open-7");
  click("guide-open");
  click("guide-2");
  tryDemo(d, "miss");
  click("guide-next");
  has("We played the last 4");
  has("+3 this turn");
  has("Passed");
  click("guide-5");
  has("You tie!");
  click("guide-3");
  tryDemo(d, "correct-0");
  click("guide-5");
  has("You win by 1");
});
test("Round one compares the actual walk or lone sidecar with the promised van", (t) => {
  const { d, click, has } = session(t, site);
  click("open-0");
  click("guide-open");
  click("guide-next");
  for (const [ride, reveal] of [
    [4, "Walk +1"],
    [2, "Sidecar 0"],
  ]) {
    tryDemo(d, "ride-" + ride);
    tryDemo(d, "commit");
    click("guide-next");
    const row = d.querySelector(".receipt tbody tr:nth-child(3)");
    assert.deepEqual(
      Array.from(row.cells, (c) => c.textContent),
      ["You", reveal, "Van +4"],
    );
    click("guide-prev");
    tryDemo(d, "reset");
  }
  has("Lock choice");
});
test("Reset on the dare recap restores the original marks and keeps all five cards", (t) => {
  const { d, click, has } = session(t, site);
  click("open-7");
  click("guide-open");
  click("guide-next");
  tryDemo(d, "risk");
  click("guide-next");
  for (const action of ["got", "miss", "got", "got", "got"]) tryDemo(d, action);
  click("guide-next");
  tryDemo(d, "correct-0");
  has("+2 this turn");
  has("3 correct − 1 for missing the dare = 2.");
  tryDemo(d, "reset");
  has("+6 this turn");
  has("4 correct + 2 for the dare = 6 points.");
  assert.equal(d.querySelectorAll(".demo .adjust").length, 5);
  click("guide-5");
  has("You win by 3");
});

test("The diamond changes hands on the last van, but walking keeps the bonus", (t) => {
  const { d, click, has, run } = session(t, site);
  click("open-0");
  click("guide-open");
  click("guide-7");
  tryDemo(d, "ride-3");
  tryDemo(d, "commit");
  has("Your partner betrayed you");
  has("Robbed");
  const savedRides = run("JSON.stringify(rehearsal.rides)");
  tryDemo(d, "replay");
  assert.equal(run("JSON.stringify(rehearsal.rides)"), savedRides);
  assert.match(d.querySelector(".passenger:has(.loot)").textContent, /Partner/);
  assert.equal(
    d.querySelector(".passenger:has(b) span:not(.ink)").textContent,
    "Partner",
  );
  assert.equal(d.querySelectorAll(".passenger").length, 4);
  click("guide-next");
  has("You finish with 16 points");
  has("Diamond +0");
  click("guide-prev");
  tryDemo(d, "reset");
  tryDemo(d, "ride-4");
  tryDemo(d, "commit");
  has("You kept the diamond!");
  click("guide-next");
  has("You finish with 22 points");
  assert.equal(run("votes.size"), 0);
});

test("Buy blind, see both catches, stay or switch, then start a separate seller duel", (t) => {
  const { d, click, has, run } = session(t, site);
  click("open-2");
  for (const first of [1, 2])
    for (const buy of [1, 2]) {
      click("guide-open");
      const art = () => d.querySelector(".pairArt");
      assert.doesNotMatch(d.querySelector(".slide").innerHTML, /indoors|bark/i);
      tryDemo(d, "buy-" + first);
      has("Only indoors");
      tryDemo(d, "replay");
      assert.equal(run("rehearsal.tryBought"), null);
      has("You bark out loud");
      assert.equal(art().querySelectorAll(".powerPanel").length, 2);
      tryDemo(d, "buy-" + buy);
      has(first === buy ? "You stuck with" : "You switched to");
      assert.equal(run("rehearsal.duel.favourite.pick"), null);
      click("guide-next");
      has("You’re seller B");
      click("guide-3");
      tryDemo(d, "pitch-1");
      has("first hand");
      tryDemo(d, "pitch-2");
      has("three cats");
      click("guide-next");
      click("guide-prev");
      has("three cats");
      click("guide-0");
      has(buy === 1 ? "fly upstairs" : "dog park");
      tryDemo(d, "reset");
      assert.doesNotMatch(art().textContent, /indoors|bark/);
      click("guide-close");
    }
  assert.equal(run("votes.size"), 0);
});

test("The press follows the selected scandal, interruption, lawyer and all three excuses", (t) => {
  const { d, click, has } = session(t, site);
  click("open-1");
  for (const alternate of [false, true])
    for (const publish of [true, false]) {
      click("guide-open");
      click("guide-1");
      if (alternate) tryDemo(d, "dc-swap");
      if (publish) tryDemo(d, "dc-lawyer");
      tryDemo(d, "dc-air");
      click("guide-2");
      tryDemo(d, publish ? "dc-drop" : "dc-wait");
      click("guide-4");
      const panel = () => d.querySelector(".demoScreen").textContent;
      assert.equal(panel().includes("VIP"), publish);
      assert.equal(panel().includes("Your lawyer"), publish);
      const options = alternate
        ? ["weekend package", "guest list", "bouncer"]
        : ["family discount", "sandwiches", "hearse"];
      for (const [i, line] of options.entries()) {
        tryDemo(d, "excuse-" + i);
        assert.ok(panel().includes(line));
        if (!publish) has("Keep going");
      }
      click("guide-close");
    }
});

test("Clue styles and a separate 20 second practice round handle navigation, timeouts and corrections", (t) => {
  const { d, click, has, run } = session(t, site);
  Object.defineProperty(d, "hidden", { value: false, configurable: true });
  run("window.testNow=200;Date.now=()=>testNow");
  const before = run("JSON.stringify(match)+seenWords.size");
  click("open-7");
  click("guide-open");
  click("guide-4");
  for (const [i, reason] of [
    "Toast is part",
    "is a word",
    "two words",
  ].entries()) {
    tryDemo(d, "clue-" + i);
    has(reason);
  }
  click("guide-6");
  const end = () => run("rehearsal.sprint.game.endAt");
  assert.equal(end(), 0);
  tryDemo(d, "start");
  assert.equal(end(), 20200);
  has("20s");
  tryDemo(d, "got");
  tryDemo(d, "miss");
  run("testNow+=5000;tick()");
  has("15s");
  click("guide-prev");
  assert.equal(end(), 0);
  click("guide-next");
  has("Resume practice");
  assert.equal(d.querySelector("[data-sprint]"), null);
  tryDemo(d, "resume");
  run("testNow+=15000;tick()");
  has("You earned 1 of 5");
  has("Time up");
  tryDemo(d, "correct-2");
  has("You earned 2 of 5");
  tryDemo(d, "reset");
  tryDemo(d, "start");
  for (let i = 0; i < 5; i++) tryDemo(d, "got");
  has("You earned 5 of 5");
  assert.equal(
    new Set(run("rehearsal.sprint.game.cards.map(c=>c.word)")).size,
    5,
  );
  tryDemo(d, "reset");
  tryDemo(d, "start");
  Object.defineProperty(d, "hidden", { value: true, configurable: true });
  run("tick()");
  has("Resume practice");
  assert.equal(end(), 0);
  tryDemo(d, "resume");
  click("guide-close");
  assert.equal(end(), 0);
  assert.equal(run("JSON.stringify(match)+seenWords.size"), before);
});

test("The guesser sees identical markup for eight secrets, can narrow each down and gets one last guess", (t) => {
  const { d, click, has, run } = session(t, site);
  click("open-8");
  click("guide-open");
  const before = run("JSON.stringify(match)+seenWords.size");
  let blind;
  for (const [id, yes] of Object.entries({
    zebra: [1, 7],
    tiger: [0, 1],
    panda: [5, 7],
    lion: [0],
    giraffe: [3],
    elephant: [2],
    hippo: [6],
    kangaroo: [4],
  })) {
    run(
      'rehearsal.mystery=newMystery();rehearsal.mystery.game.current=byWordId.get("' +
        id +
        '")',
    );
    click("guide-6");
    const panel = d.querySelector(".demo").innerHTML;
    blind ??= panel;
    assert.equal(panel, blind);
    for (let i = 0; i < 8; i++) {
      tryDemo(d, "ask-" + i);
      assert.ok(
        d
          .querySelector(".speech")
          .textContent.endsWith(yes.includes(i) ? "Yes." : "No."),
      );
      if (i === 3 && id === "tiger") {
        tryDemo(d, "help");
        has("Orange with black stripes");
      }
    }
    has("Last guess");
    has("1 still possible");
    assert.equal(d.querySelector(".possibles").textContent.toLowerCase(), id);
    tryDemo(d, "guess-" + (id === "hippo" ? "panda" : id));
    has(
      id === "hippo"
        ? "You earned 0 points"
        : id === "tiger"
          ? "You earned 1 point"
          : "You earned 2 points",
    );
  }
  tryDemo(d, "reset");
  assert.notEqual(run("rehearsal.mystery.game.current.id"), "kangaroo");
  tryDemo(d, "guessMenu");
  tryDemo(d, "guess-kangaroo");
  has("7 questions left");
  click("guide-prev");
  click("guide-next");
  has("7 questions left");
  assert.equal(run("JSON.stringify(match)+seenWords.size"), before);
});

test("A pitch is opt-in, local, matches the visible catch and stops on navigation", (t) => {
  const { d, run, click } = session(t, site);
  const w = d.defaultView;
  let spoken;
  let cancelled = 0;
  const voices = [
    { lang: "en-US", localService: false },
    { lang: "fr-FR", localService: true },
  ];
  w.SpeechSynthesisUtterance = class {
    constructor(text) {
      this.text = text;
    }
  };
  w.speechSynthesis = {
    getVoices: () => voices,
    speak: (line) => {
      spoken = line;
    },
    cancel: () => cancelled++,
  };
  click("open-2");
  click("guide-open");
  click("guide-3");
  assert.equal(d.querySelector('[data-demo="listen"]'), null);
  voices.push({ lang: "en-ZA", localService: true });
  click("guide-prev");
  tryDemo(d, "contract-2");
  tryDemo(d, "sign");
  click("guide-next");
  assert.equal(spoken, undefined);
  tryDemo(d, "listen");
  assert.equal(spoken.voice, voices[2]);
  assert.match(spoken.text, /quietly/);
  assert.ok(d.querySelector(".speech").textContent.includes(spoken.text));
  assert.equal(run("rehearsal.pitch"), null);
  click("guide-next");
  assert.equal(cancelled, 1);
});
test("The crew reveal returns to the score at the top even when Lock is below the fold", (t) => {
  const { d, click, has } = session(t, site);
  let location;
  d.defaultView.HTMLElement.prototype.scrollIntoView = function (options) {
    location = [this, options.block];
  };
  click("open-0");
  click("guide-open");
  click("guide-6");
  tryDemo(d, "ride-2");
  tryDemo(d, "betray");
  tryDemo(d, "commit");
  assert.equal(location[0], d.querySelector(".demo"));
  assert.equal(location[1], "start");
  has("Repeat bike");
  has("Police −2");
  has("That was your one Double Cross.");
  tryDemo(d, "replay");
  has("You stole the diamond!");
});

test("Uncalled For hides names, carries every answer and pass through the judge's choice, and resets the round", (t) => {
  const { d, click, has, run } = session(t, site + "#room=FRESH234&uncalled=1");
  has("Uncalled For");
  click("shelf");
  click("open-9");
  has("18+");
  assert.equal(d.querySelector("#theme"), null);
  click("guide-open");
  click("guide-next");
  for (const choice of [0, 1, 5, 6, 7]) {
    const pile = [...new Set([2, choice, 5].filter(Boolean))];
    for (const pick of pile) {
      const tap = (a) => tryDemo(d, "line-" + a);
      tryDemo(d, "reset");
      tap(0);
      has("Confirm pass");
      tap(choice);
      if (choice === 5)
        assert.match(d.querySelector(".linePaper mark").textContent, /pigeon/);
      tap("lock");
      assert.equal(d.querySelector("[data-demo=line-lock]"), null);
      click("guide-next");
      for (const item of pile) {
        tap("next");
        assert.equal(
          d.querySelector(".linePaper mark").textContent,
          run("lineCards[" + (item - 1) + "]"),
        );
        assert.equal(d.querySelector(".lineTag"), null);
      }
      assert.ok(d.querySelector("[data-demo=line-award]").disabled);
      tap(pick);
      tap("award");
      click("guide-next");
      has(choice === pick ? "You earned 1 point" : "You earned 0 points");
      has("Mum says he’d have wanted it streamed.");
      if (choice === 5 && pick === 5) has("both played the pigeon");
      click("guide-prev");
      has("The judge has chosen");
      click("guide-prev");
    }
  }
  assert.equal(run("votes.size+deals.size"), 0);
  click("guide-4");
  click("example-0");
  has("short-change");
  click("example-1");
  has("automatically");
});

test("Uncalled For keeps the judge out of the hand, replays stable draws and scores ten fresh matches at every size", (t) => {
  const { run } = session(t, site);
  assert.deepEqual(
    Array.from(
      run(
        "[lineSetups.length,new Set(lineSetups.map(s=>s.phrase)).size,new Set(lineSetups.map(s=>s.tag)).size,lineCards.length,new Set(lineCards).size]",
      ),
    ),
    [80, 80, 80, 640, 640],
  );
  assert.equal(
    run(
      'lineSetups.every(({phrase,tag})=>phrase.split("___").length===2&&tag.length>0)&&lineCards.every(a=>a.trim()===a&&!/[.!?]$/.test(a))',
    ),
    true,
  );
  for (let size = 4; size <= 8; size++) {
    const stats = run(`(()=>{
   const size=${size},ids=Array.from({length:size},(_,i)=>String(i));
   const history=new Map(),awards={},seen=new Set(),scripts=new Set();
   const points=ids.map(()=>0);
   for(let n=1;n<=size*10;n++){
    const judge=(n-1)%size, picks={};
    if(judge===0)points.fill(0);
    scripts.add(lineSetup(79,n,size).phrase);
    for(let i=0;i<size;i++){
      const draw=()=>lineHand(79,n,size,i,(i+1)*987654321,history);
      const cards=draw();
      if(cards.join()!=draw().join()||cards.length!==(i===judge?0:4)||new Set(cards).size!==cards.length)throw Error('bad hand');
      if(cards.some(id=>id<1||id>640||seen.has(id)))throw Error('reused answer');
      const offset=lineIndex(79,n,size)*8;
      if(i!==judge && cards.filter(id=>id>offset&&id<=offset+4).length!==1)throw Error('missing paired card');
      if(i!==judge)picks[i]=cards[(n+i)%4];
    }
    Object.values(picks).forEach(id=>seen.add(id));history.set(n,picks);
    const card=picks[(judge+1)%size];awards[n]={card};
    for(let i=0;i<size;i++)if(picks[i]===card)points[i]++;
    for(const {id,total} of lineScores(ids,history,awards,n))if(points[Number(id)]!==total)throw Error('score drift');
   }
   return scripts.size;
  })()`);
    assert.equal(stats, size * 10);
  }
});
