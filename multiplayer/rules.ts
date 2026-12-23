// Expand shared predicates into Firebase RTDB's expression-only rules format.
import { dealTurns } from "./protocol.ts";
import { writeFileSync } from "node:fs";
const room = "root.child('rooms').child($code)";
const table = room + ".child('table')";
const auth =
  "auth != null && auth.token.firebase.sign_in_provider === 'anonymous'";
const active =
  auth + " && " + table + ".child('created').val() > now - 7200000";
const member =
  active + " && " + table + ".child('players').child(auth.uid).exists()";
const safe = "newData.exists() && newData.getPriority() === null";
const fresh = "!data.exists() && " + safe;
const nowStamp = fresh + " && newData.val() === now";
const cursor = table + ".child('turn').val()";
const current =
  member +
  " && " +
  cursor +
  " != null && $round === " +
  cursor +
  "+'' && !" +
  table +
  ".child('ends').child($round).exists()";
const deadline = table + ".child('starts').child($round).val() + 60000";
const canLock = current + " && now < " + deadline + " && auth.uid === $uid";
const canJoin =
  auth +
  " && !" +
  table +
  ".child('turn').exists() && !" +
  table +
  ".child('players').child(auth.uid).exists()";
const first = table + ".child('seats/1').val() === auth.uid";
const joined = "newData.hasChildren(['created','size','seats','players'])";
const admission =
  "newData.parent().parent().parent().child('admissions').child(auth.uid)";
const claim =
  "newData.child('seats').child(newData.child('size').val()+'').val() === auth.uid && newData.child('players').child(auth.uid).exists()";
// A seat may only change its own flag before launch. Test all occupied seats
// against the committed roster, including after host takeover.
const allReady = Array.from({ length: 8 }, (_, i) => {
  const seat = table + ".child('seats/" + (i + 1) + "')";
  return `(!${seat}.exists() || ${table}.child('ready').child(${seat}.val()).val() === true)`;
}).join(" && ");
const allLocked = Array.from({ length: 8 }, (_, i) => {
  const seat = table + ".child('seats/" + (i + 1) + "')";
  return (
    "(!" +
    seat +
    ".exists() || " +
    table +
    ".child('locks').child(" +
    seat +
    ".val()).val() === " +
    cursor +
    ")"
  );
}).join(" && ");
// Crosses stay in the sealed ballot. Compare only against earlier revealed turns.
const round = "((" + cursor + " - 1) % 5 + 1)";
const eventSeed = "(" + table + ".child('created').val() + " + cursor + ")";
function unused(i: number): string {
  const prior =
    room +
    ".child('picks').child((" +
    cursor +
    " - " +
    round +
    " + " +
    i +
    ")+'' ).child(auth.uid)";
  return (
    "(" +
    round +
    " <= " +
    i +
    " || !" +
    prior +
    ".exists() || " +
    prior +
    ".val() <= 4)"
  );
}
const extra = "(" + round + " === 4 && " + eventSeed + " % 2 === 1)";
const freePrevious = "(" + round + " === 5 && " + eventSeed + " % 2 === 0)";
const spend =
  "(" +
  round +
  " >= 2 && (" +
  extra +
  " || (" +
  unused(2) +
  " && " +
  unused(3) +
  " && (" +
  freePrevious +
  " || " +
  unused(4) +
  "))))";
const modern = table + ".child('edition').val() >= 4";
const bike =
  "(newData.val() === 1 && (!(" +
  modern +
  ") || " +
  round +
  " !== 3 || " +
  eventSeed +
  " % 3 !== 1))";
const legalMove =
  "(" +
  bike +
  " || newData.val() === 2 || newData.val() === 3 || newData.val() === 4 || ((" +
  modern +
  ") && (newData.val() === 6 || newData.val() === 7) && " +
  spend +
  "))";
const drawKeys = JSON.stringify(dealTurns.map(String)).replaceAll('"', "'");
const news = table + ".child('edition').val() === 6";
const size = table + ".child('size').val()";
const podium = "((" + cursor + " - 1) % " + size + " + 1)";
const speaker = table + ".child('seats').child(" + podium + "+'').val()";
const press = table + ".child('press').child(" + cursor + "+'')";
const air = press + ".child('air/at')";
const onAir =
  air + ".exists() && now < " + air + ".val() + 35000 + 5000 * " + size;
const voting =
  air + ".exists() && now >= " + air + ".val() + 35000 + 5000 * " + size;
const cutoff = air + ".val() + 60000 + 5000 * " + size;
const target = table + ".child('seats').child(newData.val()+'')";
const legalStar =
  "newData.isNumber() && (newData.val() === 0 || (" +
  target +
  ".exists() && " +
  target +
  ".val() !== auth.uid && (newData.val() === " +
  podium +
  " || " +
  press +
  ".child('leaks').child(" +
  target +
  ".val()).exists())))";
const receipt = press + ".child('leaks').child(auth.uid)";
const validFlag = {
  ".validate": "newData.isBoolean() && newData.getPriority() === null",
};
const stamp = {
  ".validate": "newData.val() === now && newData.getPriority() === null",
};
const newsFields = {
  issue: {
    ".write":
      canJoin +
      " && !" +
      table +
      ".exists() && " +
      fresh +
      " && newData.parent().child('edition').val() === 6 && newData.isNumber() && newData.val() >= 0 && newData.val() < 160 && newData.val()%1 === 0",
  },
  bets: {
    $uid: {
      ".write":
        member +
        " && " +
        news +
        " && auth.uid === $uid && " +
        safe +
        " && newData.val() === " +
        cursor +
        " && (!data.exists() || data.val() <= " +
        cursor +
        " - " +
        podium +
        ") && !" +
        receipt +
        ".exists() && newData.parent().parent().child('press').child(" +
        cursor +
        "+'').child('leaks').child(auth.uid).child('bet').val() === true",
    },
  },
  press: {
    $round: {
      air: {
        ".write":
          current +
          " && " +
          news +
          " && " +
          fresh +
          " && (auth.uid === " +
          speaker +
          " || now >= " +
          table +
          ".child('starts').child($round).val()+35000)",
        ".validate": "newData.hasChildren(['at','alternate','lawyer'])",
        at: stamp,
        alternate: validFlag,
        lawyer: validFlag,
        $other: { ".validate": false },
      },
      // Reserve time for the opening line and a response to the last card.
      mic: {
        ".write":
          current +
          " && " +
          news +
          " && " +
          safe +
          " && newData.val() === now && now >= " +
          air +
          ".val() + 5000 && (!data.exists() || now >= data.val()+4000) && !" +
          receipt +
          ".exists() && newData.parent().child('leaks').child(auth.uid).child('at').val() === now",
      },
      leaks: {
        $uid: {
          ".write":
            current +
            " && " +
            news +
            " && " +
            fresh +
            " && auth.uid === $uid && auth.uid !== " +
            speaker +
            " && " +
            onAir +
            " && (!" +
            press +
            ".child('mic').exists() || " +
            press +
            ".child('mic').val() <= now-4000)",
          ".validate":
            "newData.parent().parent().child('mic').val() === now && newData.hasChildren(['at','card','bet']) && (newData.child('bet').val() === false || newData.parent().parent().parent().parent().child('bets').child(auth.uid).val() === " +
            cursor +
            ")",
          at: stamp,
          bet: validFlag,
          card: {
            ".validate":
              "newData.getPriority() === null && newData.isNumber() && newData.val() % 1 === 0 && newData.val() >= 0 && newData.val() < 560 && " +
              table +
              ".child('seats').child((newData.val()%8+1)+'').val() === auth.uid",
          },
          $other: { ".validate": false },
        },
      },
    },
  },
};
// Each Fine Print duel spans two ballots. On the first, advertisers
// choose one of two private clauses. The second is their forecast.
const fine = table + ".child('edition').val() === 7";
// Uncalled For. Only the current judge can open the anonymous set.
// Keep attribution separate until an immutable verdict (including a timeout).
const uncalled = table + ".child('edition').val() === 8";
const judge = "auth.uid === " + speaker;
const drawOpen = `(${uncalled} && ${current} && auth.uid === $uid && !(${judge}) && now < ${table}.child('starts').child($round).val()+45000)`;
const entries = room + ".child('entries').child($round)";
const hand = room + ".child('hands').child($round).child(auth.uid)";
const awards = table + ".child('awards')";
const award = awards + ".child(" + cursor + "+'')";
const packBase = `(((${table}.child('stock').val()+(${cursor}-${podium})/${size})%10)*64)`;
const unplayed = Array.from(
  { length: 7 },
  (_, i) =>
    `(${podium}<=${i + 1} || !${room}.child('entries').child((${cursor}-${i + 1})+'').child(newData.val()+'').exists())`,
).join(" && ");
const inHand = [0, 1, 2, 3]
  .map((i) => `newData.val() === ${hand}.child('${i}').val()`)
  .join(" || ");
const lineVote = `(${drawOpen} && (newData.val()===0 || ((${inHand}) && ${unplayed} && newData.parent().parent().parent().child('entries').child($round).child(newData.val()+'').val()===true)))`;
const closed = `${table}.child('ends').child($round)`;
const fourDifferent = [0, 1, 2, 3]
  .flatMap((i) =>
    Array.from(
      { length: i },
      (_, j) => `newData.child('${i}').val()!==newData.child('${j}').val()`,
    ),
  )
  .join(" && ");
const comedyPaths = {
  hands: {
    $round: {
      $uid: {
        ".read": member + " && " + uncalled + " && auth.uid === $uid",
        ".write": drawOpen + " && " + fresh,
        ".validate":
          "newData.hasChildren(['0','1','2','3']) && " + fourDifferent,
        $slot: {
          ".validate": `$slot.matches(/^[0-3]$/) && newData.getPriority()===null && newData.isNumber() && newData.val()%1===0 && newData.val()>${packBase} && newData.val()<=${packBase}+64`,
        },
      },
    },
  },
  entries: {
    $round: {
      ".read": `${member} && ${uncalled} && ${closed}.exists() && ((${judge} && $round===${cursor}+'') || ${awards}.child($round).exists())`,
      $card: {
        ".write": `${current} && ${uncalled} && !(${judge}) && newData.val()===true && newData.getPriority()===null && !${room}.child('picks').child($round).child(auth.uid).exists() && $card.matches(/^[1-9][0-9]{0,2}$/) && $card===newData.parent().parent().parent().child('picks').child($round).child(auth.uid).val()+''`,
      },
    },
  },
};
const lineAwards = {
  $round: {
    ".write": `${member} && ${uncalled} && $round===${cursor}+'' && ${closed}.exists() && ${fresh}`,
    ".validate": "newData.hasChildren(['at','card'])",
    at: stamp,
    card: {
      ".validate": `newData.isNumber() && newData.getPriority()===null && ((newData.val()===0 && (!${entries}.exists() || now>=${closed}.val()+75000)) || (${judge} && now<${closed}.val()+75000 && ${entries}.child(newData.val()+'').val()===true))`,
    },
    $other: { ".validate": false },
  },
};
const writersLocked = Array.from({ length: 8 }, (_, i) => {
  const seat = table + ".child('seats/" + (i + 1) + "')";
  return `(!${seat}.exists() || ${seat}.val()===${speaker} || ${table}.child('locks').child(${seat}.val()).val()===${cursor})`;
}).join(" && ");
const closeBox = `(${uncalled} && (now>=${table}.child('starts').child($round).val()+45000 || (${writersLocked})))`;

const comedy = "(" + news + " || " + fine + " || " + uncalled + ")";
const start = table + ".child('starts').child($round).val()";
const phaseIndex = "((" + cursor + " - 1) % (" + size + " * 2))";
const duel = "((" + phaseIndex + " - " + phaseIndex + " % 2) / 2)";
const series =
  "((" + cursor + " - 1 - " + phaseIndex + ") / (" + size + " * 2))";
const pitchSide = [
  table + ".child('seats').child((" + duel + "+1)+'').val() === auth.uid",
  table +
    ".child('seats').child(((" +
    duel +
    "+1+" +
    series +
    "%(" +
    size +
    "-1))%" +
    size +
    "+1)+'').val() === auth.uid",
];
const seller = "(" + pitchSide.join(" || ") + ")";
const clauses = pitchSide
  .map((side, idx) => {
    const cards = [1, 2].map(
      (k) =>
        "newData.val() === " +
        room +
        ".child('deals').child(auth.uid).child((" +
        series +
        "*4+" +
        (2 * idx + k) +
        ")+'').val()",
    );
    return "(" + side + " && (" + cards.join(" || ") + "))";
  })
  .join(" || ");
const fineVote =
  "(" +
  fine +
  " && " +
  current +
  " && auth.uid === $uid && now < " +
  start +
  "+40000 && newData.isNumber() && newData.val()%1 === 0 && ((!" +
  seller +
  " && (newData.val()===1 || newData.val()===2)) || (" +
  cursor +
  "%2===1 && (" +
  clauses +
  ")) || (" +
  cursor +
  "%2===0 && " +
  seller +
  " && newData.val()>=0 && newData.val()<=" +
  size +
  "-2)))";
const fineKeys = JSON.stringify(
  Array.from({ length: 40 }, (_, i) => String(i + 1)),
).replaceAll('"', "'");
const fineHand =
  "newData.parent().parent().parent().child('table/edition').val() === 7";
const fineCard =
  "(" +
  fineHand +
  " && $round.matches(/^([1-9]|[1-3][0-9]|40)$/) && newData.val()>=1 && newData.val()<=480 && newData.parent().parent().parent().child('table/seats').child(((newData.val()-1)%8+1)+'').val() === auth.uid)";
const roomComplete =
  "((" +
  uncalled +
  " && " +
  cursor +
  " % " +
  size +
  " === 0 && " +
  award +
  ".exists()) || (" +
  news +
  " && " +
  cursor +
  " % " +
  size +
  " === 0) || (" +
  fine +
  " && " +
  cursor +
  " % (2*" +
  size +
  ") === 0) || (!" +
  comedy +
  " && " +
  cursor +
  "%5===0))";
const admissionDeal = "newData.parent().child('deals').child(auth.uid)";
const allowDeal =
  "((newData.child('edition').val()===8 && newData.child('stock').exists() && " +
  admissionDeal +
  ".child('3').exists()) || (newData.child('edition').val() === 7 && newData.child('stock').exists() && " +
  admissionDeal +
  ".hasChildren(" +
  fineKeys +
  ")) || (newData.child('edition').val() === 5 && " +
  admissionDeal +
  ".hasChildren(" +
  drawKeys +
  ")) || (newData.child('edition').val() === 6 && newData.child('issue').exists() && " +
  admissionDeal +
  ".child('3').exists() && !" +
  admissionDeal +
  ".child('5').exists()))";
const rules = {
  ".read": false,
  ".write": false,
  admissions: {
    $uid: {
      ".write":
        auth +
        " && auth.uid === $uid && " +
        safe +
        " && (!data.exists() || data.child('at').val() <= now - 3000)",
      ".validate": "newData.hasChildren(['code','at'])",
      at: {
        ".validate": "newData.val() === now && newData.getPriority() === null",
      },
      code: {
        ".validate":
          "newData.isString() && newData.val().matches(/^[A-HJ-NP-Z2-9]{8}$/) && newData.getPriority() === null",
      },
      $other: { ".validate": false },
    },
  },
  rooms: {
    $code: {
      ".write":
        auth +
        " && !newData.exists() && data.exists() && (data.child('table/created').val() <= now - 7200000 || (" +
        first +
        " && (!data.child('table/turn').exists() || (" +
        roomComplete +
        " && data.child('table/ends').child(" +
        cursor +
        "+'').exists()))))",
      ".validate":
        "$code.matches(/^[A-HJ-NP-Z2-9]{8}$/) && newData.child('table/created').val() > now - 7200000",
      ...comedyPaths,
      table: {
        ...newsFields,
        awards: lineAwards,
        stock: {
          ".write":
            canJoin +
            " && !" +
            table +
            ".exists() && " +
            fresh +
            " && ((newData.parent().child('edition').val()===7 && newData.val()<120) || (newData.parent().child('edition').val()===8 && newData.val()<80)) && newData.isNumber() && newData.val()>=0 && newData.val()%1===0",
        },
        ".read": member,
        // Seat, nickname and size must be claimed in a single atomic update.
        ".validate":
          joined +
          " && (data.child('size').val() === newData.child('size').val() || (" +
          claim +
          " && newData.child('ready').child(auth.uid).val() === false && " +
          allowDeal +
          " && " +
          admission +
          ".child('code').val() === $code && " +
          admission +
          ".child('at').val() === now))",
        edition: {
          ".read": active + " && !" + table + ".child('turn').exists()",
          ".write":
            canJoin +
            " && !" +
            table +
            ".exists() && " +
            fresh +
            " && (newData.val() === 5 || newData.val() === 6 || newData.val()===7 || newData.val()===8)",
        },
        ready: {
          $uid: {
            ".write":
              auth +
              " && auth.uid === $uid && " +
              safe +
              " && newData.isBoolean() && !" +
              table +
              ".child('turn').exists() && !newData.parent().parent().child('turn').exists()" +
              " && newData.parent().parent().child('edition').val() >= 5 && newData.parent().parent().child('players').child(auth.uid).exists()",
          },
        },
        created: { ".write": auth + " && " + nowStamp },
        size: {
          ".read": active + " && !" + table + ".child('turn').exists()",
          ".write":
            canJoin +
            " && " +
            safe +
            " && ((!data.exists() && newData.val() === 1) || (data.exists() && newData.val() === data.val()+1 && newData.val() <= 8))",
        },
        seats: {
          $slot: {
            ".write":
              canJoin +
              " && " +
              fresh +
              " && $slot === newData.parent().parent().child('size').val()+'' && newData.val() === auth.uid",
          },
        },
        players: {
          $uid: {
            ".read": active + " && auth.uid === $uid",
            ".write":
              canJoin +
              " && " +
              fresh +
              " && auth.uid === $uid && newData.isString() && newData.val().matches(/^[A-Za-z0-9][A-Za-z0-9 _-]{0,15}$/) && newData.parent().parent().child('seats').child(newData.parent().parent().child('size').val()+'').val() === auth.uid",
          },
        },
        turn: {
          ".write":
            member +
            " && " +
            safe +
            " && " +
            "((" +
            uncalled +
            " && " +
            size +
            " >= 4 && newData.val() <= 10*" +
            size +
            " && (!data.exists() || (" +
            award +
            ".exists() && now>=" +
            award +
            ".child('at').val()+5000))) || (" +
            fine +
            " && " +
            size +
            " >= 3 && newData.val() <= 20*" +
            size +
            ") || (" +
            news +
            " && " +
            size +
            " >= 3 && newData.val() <= 10*" +
            size +
            ") || (!" +
            comedy +
            " && " +
            size +
            " >= 4 && newData.val() <= 50)) && newData.parent().child('starts').child(newData.val()+'').val() === now && ((!data.exists() && newData.val() === 1 && (" +
            table +
            ".child('edition').val() < 5 || !" +
            table +
            ".child('edition').exists() || (" +
            allReady +
            ")) && (" +
            first +
            " || now >= " +
            table +
            ".child('created').val()+90000)) || (data.exists() && newData.val() === data.val()+1 && " +
            table +
            ".child('ends').child(data.val()+'').exists() && now >= " +
            table +
            ".child('ends').child(data.val()+'').val()+5000))",
        },
        starts: {
          $round: {
            ".write":
              member +
              " && " +
              nowStamp +
              " && $round === newData.parent().parent().child('turn').val()+'' && newData.parent().parent().child('turn').exists()",
          },
        },
        ends: {
          $round: {
            ".write":
              current +
              " && " +
              nowStamp +
              " && (" +
              closeBox +
              " || (" +
              fine +
              " && (now >= " +
              start +
              "+40000 || (" +
              allLocked +
              "))) || (" +
              news +
              " && " +
              voting +
              " && (now >= " +
              cutoff +
              " || (" +
              allLocked +
              "))) || (!" +
              comedy +
              " && (now >= " +
              deadline +
              " || (" +
              allLocked +
              "))))",
          },
        },
        locks: {
          $uid: {
            ".write":
              member +
              " && auth.uid === $uid && " +
              safe +
              " && newData.val() === " +
              cursor +
              " && data.val() !== newData.val() && newData.parent().parent().parent().child('picks').child(newData.val()+'').child(auth.uid).exists()",
          },
        },
      },
      deals: {
        $uid: {
          ".read": member + " && auth.uid === $uid",
          ".write":
            canJoin +
            " && auth.uid === $uid && " +
            fresh +
            " && newData.parent().parent().child('table/players').child(auth.uid).exists()",
          ".validate":
            "newData.parent().parent().child('table/edition').val() >= 6 || newData.hasChildren(" +
            drawKeys +
            ")",
          $round: {
            ".read":
              member +
              " && !" +
              comedy +
              " && " +
              table +
              ".child('ends').child($round).exists()",
            ".validate":
              "newData.isNumber() && newData.val()%1===0 && newData.getPriority()===null && (" +
              fineCard +
              " || (!(" +
              fineHand +
              ") && (newData.parent().parent().parent().child('table/edition').val()!==8 || $round==='3') && $round.matches(/^(" +
              dealTurns.join("|") +
              ")$/) && newData.val() >= 0 && newData.val() <= 4294967295))",
          },
        },
      },
      picks: {
        $round: {
          ".read":
            member +
            " && " +
            table +
            ".child('ends').child($round).exists() && (!(" +
            uncalled +
            ") || " +
            awards +
            ".child($round).exists())",
          $uid: {
            ".write":
              fresh +
              " && (" +
              lineVote +
              " || " +
              fineVote +
              " || (" +
              news +
              " && " +
              current +
              " && auth.uid === $uid && " +
              voting +
              " && now < " +
              cutoff +
              " && " +
              legalStar +
              ") || (!" +
              comedy +
              " && " +
              canLock +
              " && " +
              legalMove +
              "))" +
              " && newData.parent().parent().parent().child('table/locks').child(auth.uid).val() === " +
              cursor,
          },
        },
      },
    },
  },
};
const json = JSON.stringify({ rules }, null, 2) + "\n";
if (process.argv.includes("--write"))
  writeFileSync(new URL("../database.rules.json", import.meta.url), json);
export default json;
