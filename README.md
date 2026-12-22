# Bad Company Games

**Good friends. Terrible decisions. One phone each.**

We were sitting around a fire with time to kill and no board games.
Everyone had a phone. What if that was enough?

Bad Company Games is a collection of party games designed for people sitting together.
The idea is simple. One person picks a game, everyone joins with a QR code or room code,
and the phones deal the secrets. The arguments happen in person.

[**Play Riot Club**](https://bad-company-games.web.app/) · [Riot Club instructions](prototype/NOTES.md) · [Play Getaway without the app](games/getaway.md)

For local development, run `node prototype/preview.mjs` with Node 24 and open [Riot Club](http://127.0.0.1:4377/). Three games have interactive practice turns and one-phone play. The connected room is a simulation.

| One-phone games | Players | How to play |
| --- | --- | --- |
| **Getaway** | 4–8 | Make a deal and reveal your escape route with fingers. |
| **Loud & Wrong** | 4–10 | Two teams take turns helping a teammate guess the card on their forehead. Describe it, act it out, then give one word at a time. |
| **Am I a Bin?** | 2–10 | Ask eight yes/no questions to identify the card on your forehead. Pass the phone clockwise and aim for a perfect group score. |

## The first game

### Getaway &nbsp; / &nbsp; 4–8 players &nbsp; / &nbsp; 10 minutes

You've just robbed a casino. Three of you have agreed to take the van.
You'd trust these people with your life. Unfortunately, there's also a motorbike
worth five points and it only fits one.

Negotiate out loud. Pick an escape route in secret. Reveal together.
If the wrong number of people show up for a vehicle, everyone on it gets caught.

> “You said you were in the van.”
>
> “I said the van was a good idea.”

[Full rules, five rounds and an example reveal →](games/getaway.md)

## On the drawing board

| Game | Players | What happens around the table |
| --- | --- | --- |
| **Damage Control** | 3–8 | You're the spokesperson for a hotel with a horse in the lift. Halfway through your apology, someone leaks a receipt for **six more horses**. Keep talking. |
| **The Fine Print** | 3–8 | Sell the group a ridiculous superpower. Your neighbour holds the secret side effect and has ten seconds to ruin your pitch. Vote on which deal you'd still take. |
| **Mouth Trap** | 4–10 | Secretly get another player to say a particular phrase in normal conversation. Play in the background all evening. Accuse someone too early and you give them a point. |
| **Cut the Wrong Wire** | 2–5 | One player sees a bizarre control panel. Everyone else holds different parts of the manual. Explain how to disarm it without showing anyone your screen. |
| **Last Biscuit** | 3–6 | Take another biscuit or bank your haul. The tin rattles before disaster strikes. Spend a limited trick card to swap tins, peek or palm a biscuit before a rival opens the lid. |
| **Pocket Poltergeist** | 2–6 | One player hides a virtual ghost near a real object. The hunters get contradictory clues and three camera scans to find it. This is the optional augmented reality game. |

## What the app should feel like

- Open a link and play as a guest. Installing the PWA is optional.
- Filter the shelf by group size, time and mood. Explain a game in under a minute.
- Put the phones down between decisions. No TV, printed cards or permanent referee.
- Keep choices private until the reveal. Make it easy to rejoin after a dropped connection.
- Offer a one-phone fallback for a patchy signal. Keep the camera optional.

Connected rooms are planned. The first test is whether people ask for another round.

## Release the static playtest

Use Node 24 and the Firebase CLI from a clean checkout. Only the dedicated Hosting directory is public. The standalone HTML file in `prototype/dist/Riot-Club.html` can be attached to the matching GitHub release.

```sh
node prototype/preview.mjs --files-only
node prototype/release-check.mjs
firebase deploy --only hosting --project bad-company-games
```

The current games run in memory. Production Hosting blocks outbound data connections and serves scripts, fonts and artwork from its own origin. No Firebase data services are needed. Firestore, Realtime Database and Storage rules deny all client access, including authenticated users. They are defensive configuration for future provisioning. [Hosting and data rules deploy separately](https://firebase.google.com/docs/rules/manage-deploy). Before enabling a data service, configure its locked mode, apply the corresponding rules explicitly and verify access against that specific resource. Never use the simulated room code to authorize data access.
