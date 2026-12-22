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
        " && (!data.child('table/turn').exists() || (data.child('table/turn').val() % 5 === 0 && data.child('table/ends').child(" +
        cursor +
        "+'').exists()))))",
      ".validate":
        "$code.matches(/^[A-HJ-NP-Z2-9]{8}$/) && newData.child('table/created').val() > now - 7200000",
      table: {
        ".read": member,
        // Seat, nickname and size must be claimed in a single atomic update.
        ".validate":
          joined +
          " && (data.child('size').val() === newData.child('size').val() || (" +
          claim +
          " && newData.child('edition').val() === 5 && newData.child('ready').child(auth.uid).val() === false && newData.parent().child('deals').child(auth.uid).hasChildren(" +
          drawKeys +
          ")" +
          " && " +
          admission +
          ".child('code').val() === $code && " +
          admission +
          ".child('at').val() === now))",
        edition: {
          ".write":
            canJoin +
            " && !" +
            table +
            ".exists() && " +
            fresh +
            " && newData.val() === 5",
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
              " && newData.parent().parent().child('edition').val() === 5 && newData.parent().parent().child('players').child(auth.uid).exists()",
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
            table +
            ".child('size').val() >= 4 && newData.val() <= 50 && newData.parent().child('starts').child(newData.val()+'').val() === now && ((!data.exists() && newData.val() === 1 && (" +
            table +
            ".child('edition').val() !== 5 || (" +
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
              " && (now >= " +
              deadline +
              " || (" +
              allLocked +
              "))",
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
          ".validate": "newData.hasChildren(" + drawKeys + ")",
          $round: {
            ".read":
              member + " && " + table + ".child('ends').child($round).exists()",
            ".validate":
              "$round.matches(/^(" +
              dealTurns.join("|") +
              ")$/) && newData.isNumber() && newData.val() >= 0 && newData.val() <= 4294967295 && newData.val() % 1 === 0 && newData.getPriority() === null",
          },
        },
      },
      picks: {
        $round: {
          ".read":
            member + " && " + table + ".child('ends').child($round).exists()",
          $uid: {
            ".write":
              canLock +
              " && " +
              fresh +
              " && " +
              legalMove +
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
