# Connected Getaway · Earlier proposal

**Historical design only.** The released version uses [Firebase Realtime Database and anonymous authentication](../multiplayer/README.md) to stay on Spark.

Assume a single group of 4–8 together in person, one guest seat per browser, public internet on potentially different networks and no permanent accounts. Low stakes, short games and no trusted host phone. The connected design below is a recommendation. The local preview implements none of its backend.

## Choice and cost

**Start with a small TypeScript PWA served as static files and a same-origin Worker routing WSS connections to one SQLite-backed Durable Object per room.** Each room serializes its own decisions. No central game clock, SQL cluster, pub/sub tier or permanent lobby process. Keep the rules portable. The room lifecycle and alarm adapter are the vendor-specific part.

| Option | Economics and operating model | Tradeoff for this game |
| --- | --- | --- |
| Cloudflare Worker + Durable Object | [Worker Free](https://developers.cloudflare.com/workers/platform/pricing/) includes 100,000 requests/day. [Durable Objects Free](https://developers.cloudflare.com/durable-objects/platform/pricing/) separately includes 100,000 requests and 13,000 GB-s/day, SQLite only. Idle objects eligible for hibernation incur no duration charge. | One authority for secrets, timeouts and scoring. Persist before notifying since [WebSocket hibernation](https://developers.cloudflare.com/durable-objects/best-practices/websockets/) clears memory while keeping connections. Free-limit exhaustion can stop play. |
| Firebase Realtime Database | [Spark pricing](https://firebase.google.com/pricing) lists 100 simultaneous connections, 1 GB stored and 10 GB/month downloaded. Eight active seats per room would allow roughly 12 full rooms at one connection per seat before other clients. | Good subscriptions and presence. Need a trusted resolver for deadlines and reveal. Public and private paths must be disjoint since [parent reads grant descendant access](https://firebase.google.com/docs/database/security/core-syntax). More moving parts for this case. |
| Direct WebRTC data channels | Still need signaling and often a [TURN relay](https://webrtc.org/getting-started/turn-server) across networks. Relay traffic has an operating cost. | A star makes one phone the trusted referee and loses it on departure. An eight-player mesh needs 28 peer links and still lacks authority. Avoid for launch. |

A pilot can target **$0 in service fees within free allowances**, excluding a domain. For scale intuition, 100 six-player matches per day with five rounds produce 3,000 locks and 600 initial joins. Billing counts depend on how those events are transported. Account separately for upgrades, alarms, retries, room creation, reads, writes and duration. Measure the real pilot against each quota. No per-second broadcasts. Refuse new rooms before a burst consumes the budget for active ones. No paid resources provisioned.

## Three boundaries

1. **Rules** — plain TypeScript. Pure functions for offers, resolving picks, updating totals and selecting all tied winners. Inputs include round number and immutable seat order. No timers, browser APIs, random IDs, network or database calls. Use the same functions for hand scoring.
2. **Room** — validates envelopes and membership, orders commands, persists one small snapshot and handles alarms. The only component that can see all locks. Construct outgoing messages by explicitly selecting allowed fields. Never serialize the storage record to clients.
3. **UI** — render the shelf, room, private ballot and reveal. Send intentions. A small local reducer handles draft selection, pending acknowledgement and reconnect banners. Use TypeScript with Vite and a small view layer such as Preact. Only lift a common room interface out when game two actually needs it.

### One round on the wire

```ts
type Route = 1 | 2 | 3 | 4
type Seat = string
type Lock = {
  type: "lock"
  matchId: string
  round: number
  requestId: string
  route: Route
}
type PublicRound = {
  matchId: string
  round: number
  revision: number
  phase: "talk" | "pick" | "sealed"
  seats: readonly Seat[]
  totals: Record<Seat, number>
  deadlineMs: number
  lockedCount: number
  offers: readonly { route: Route, required: number | null, points: number }[]
  twist: string
}
type PrivateReceipt = { seat: Seat, requestId: string, accepted: true }
type LockRecord = { requestId: string, route: Route }
type ServerOnly = { locks: Partial<Record<Seat, LockRecord>> }
type Reveal = {
  matchId: string
  round: number
  revision: number
  showAtMs: number
  picks: Record<Seat, Route | null>
  deltas: Record<Seat, number>
  totals: Record<Seat, number>
}
```

- **Create / join.** Generate a random six-character unambiguous code and atomically reserve it if unused. QR encodes an HTTPS join URL with only the code. Typing it reaches the same guest-name screen. Join by POST, never claim a seat on link preview. Issue a random room-bound resume credential in a short-lived [Secure, HttpOnly, SameSite cookie](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie). Keep only its digest and seat mapping on the server. No camera or mic permission needed in the app. The OS camera can open the link.
- **Start.** Host requests start. Room freezes the roster, generates a fresh match ID, publishes the first offers, twist and 45-second talk deadline. The UI shows a local countdown based on server time. The pick phase then runs for at most 15 seconds. Late arrivals wait outside until rematch. Existing seats can resume at any time.
- **Lock.** The client keeps a draft locally until confirmation. Verify current session, match, round, phase, server deadline and route. Derive seat from the session. Persist the first valid lock and receipt atomically. Only that seat gets the receipt. Broadcast a count, never pick values, per-route counts or individual selection times. Omit the prototype perspective switcher. Any data sent to the browser is visible to its owner.
- **Resolve.** At the last lock or deadline, freeze once. Missing picks become null, earn zero and occupy no seats. Persist results and totals once under the match/round key. Schedule reveal after a short shared countdown. Keep picks server-side until the scheduled release, then fan out one revision and start the animation on receipt. Network jitter prevents guaranteed frame-level synchronization. A reconnect after release renders the outcome immediately. The example in seat order Ari, Bo, Cleo, Dev, Eli is `[3,3,1,4,1] → [0,0,0,1,0]`.
- **Next / rematch.** Show who shared each route, then standings. Any connected player can advance after an eight-second reading window. Auto-advance after 30 seconds if the group is still connected. Return to the lobby after five rounds, preserve willing seats, accept waiting guests and reset scores under a fresh match ID. No silent carryover of picks.

## Failure policy

| Case | Behaviour |
| --- | --- |
| Ack lost, duplicate tab or stale packet | Idempotency key is match, round, seat and request ID. An identical accepted retry gets the same receipt. Reject a changed payload or second lock. Ignore older revisions and send a fresh snapshot on gaps. Supersede the old socket on resume. |
| Tab suspended, network switch, host leaves | [Browsers can freeze timers or discard pages](https://developer.chrome.com/docs/web-platform/page-lifecycle-api). On visibility return or socket loss, reconnect with jittered backoff, authenticate, fetch public state plus own lock status. Do not queue offline picks into the next round. Reassign lobby controls to the longest-connected remaining seat after a short grace period. The server clock keeps running. |
| Absent player | An accepted pick survives departure. Count a missed deadline as zero without a route. Offer to drop persistently missing seats between rounds. Below four active players pause for up to 60 seconds, then end as incomplete and offer rematch or hand play. Never fabricate a pick. |
| Object restart or delayed timer | Store deadlines and revision with the snapshot. Arm one alarm for the earliest due transition or expiry. Reconcile elapsed time on every command and wake. Guard transitions by phase and round because [alarms can run more than once](https://developers.cloudflare.com/durable-objects/api/alarms/). No in-memory interval keeping a room awake. |
| Guessing, griefing, quota exhaustion | A room code locates a lobby and never reclaims a seat. Rate-limit create, failed joins and commands, cap payload and roster size, validate origin and schema, escape nicknames, let host remove unknown lobby guests. Enforce per-message authorization per [OWASP WebSocket guidance](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html). Fail visibly and offer hand play. |
| Expiry | Keep nicknames, session digests, current round, scores and minimal deduplication receipts. Discard old raw picks once no longer needed. No chat, contacts, camera frames, tokens or ballot bodies in analytics or logs. Invalidate after 30 idle minutes or two hours absolute. Check on access, close sockets and delete room data via alarm. Treat private playtest notes as local-only. |

## Offline contract

A first visit without a connection cannot fetch the app. Use the spoken rules and a notes app if somebody knows them. A previously connected device can use a [service worker](https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API/Using_Service_Workers) to cache versioned shell, fonts, offers and local scorekeeper. Show offline readiness only after verifying required assets. [Browser storage can be evicted](https://developer.mozilla.org/en-US/docs/Web/API/Cache). Never cache room snapshots or session endpoints.

One prepared phone stays on the table. Read the twist, negotiate for 45 seconds, count down together and simultaneously show **1 bike, 2 sidecar, 3 van, 4 walk**. Fingers always denote the route even if the required headcount changes. Enter signals clockwise, check the result, then advance. Everyone plays, including the person entering scores. No network transport, shared secret storage or joining is involved. For a mid-game outage offer an explicit restart on one phone. Do not silently combine divergent results.

## Optional experiment · Pocket Poltergeist

Stay seated. Pick three well-lit tabletop objects and give each a name. On one compatible phone the hider places a ghost by one object, hides the overlay and passes that same phone without ending the session. Other phones get text clues about the three objects, one from a lying witness. Hunters have three seated scans. Only the scanner requests camera permission on demand. Keep the view on device, avoid faces, retain no imagery, stop the camera on exit.

[Poor lighting or too few features](https://developers.google.com/ar/reference/java/com/google/ar/core/TrackingFailureReason) can break tracking. Pause guesses on loss. If tracking fails, permission is denied or [WebXR is unavailable](https://developer.mozilla.org/en-US/docs/Web/API/WebXR_Device_API), use the same three named objects as buttons and point from a seat. Never ask players to walk around a fire. Different devices establish different coordinate systems. [Cloud Anchors](https://developers.google.com/ar/develop/cloud-anchors) require hosting and resolving a shared map over the internet on supported devices, adding compatibility, consent and failure cases. Keep the anchor on one device.

## First milestone after approval

One connected Getaway round, four to eight guests, rematch and the equivalent hand round. Defer additional titles, accounts, public matchmaking and AR. Validate the following before extending to five connected rounds.

- One Android and one iPhone on separate Wi-Fi and mobile networks join by QR and typed code with no install. Denied camera permission still permits entry. A new guest cannot replace an existing seat.
- Inspect all outbound messages through the reveal. No route values tied to seats before release. The canonical betrayal and honest counterexample match the published scores. Two fast locks, an alarm retry and a stale previous-match command cannot score twice.
- Background a locked phone, close the host tab, reconnect over another network and let one unlocked seat time out. The room advances, totals agree, and the returning player gets the right state. Verify expiry blocks resume.
- A prepared device in airplane mode can finish a hand round. A fresh offline device is never advertised as ready. Check reduced motion, keyboard focus, long nicknames and readable tap targets on small screens.

These are future acceptance checks. No connected behavior or device interoperability is claimed by this study.
