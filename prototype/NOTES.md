# Riot Club · Playtest

**Direction A selected.** Riot Club uses comic covers, large tap targets and illustrated guides. The two other visual studies have been retired. The [art notes](ART.md) include the original prompts. Fonts and licenses live in assets.

Run `npm ci` and then `node prototype/preview.mjs` with Node 24, then open [the local shelf](http://127.0.0.1:4377/). The server listens on this computer only. For a single portable file, run `node prototype/preview.mjs --files-only` and copy `prototype/dist/Riot-Club.html` to a device that opens local HTML in a JavaScript-enabled browser. File preview apps may only display a static page. Playing requires no app install, camera, microphone or motion permission.

## Tonight’s five games

Tap **Start game** to open setup. Tap **How to play** for a full-screen example. Try the buttons and check the outcome. **Reset** restores the example on this step. Use **Read on** to scroll, **Next** to advance and **All steps** to jump. **Finish** returns to the game page or the lobby without starting play. Surprise me chooses only from playable games matching the filters.

### The Fine Print · 3–8 players · one phone each

[Read the worked example](../games/fine-print.md). Two sellers pitch a power each and secretly give each other a catch. Buyers lock a favourite before the reveal. Use the shared twist to rescue your deal, then predict your sales as buyers decide again. Test whether the extra point for winning someone over changes the pitch.

### Damage Control · 3–8 players · one phone each

Host a QR room online. Take turns defending a scandal while everyone else waits for a chance to drop evidence. Halfway through the defence a twist appears. The group votes in secret for the funniest moment. The [rules and worked example](../games/damage-control.md) cover lawyers, Front page, scoring and the ten-match deck budget. The downloadable file links to the hosted game for this one.

### Shared-phone categories

Choose a category before starting either forehead game. **Objects** is a good starting point for teens. Everyone can describe a pencil case, a controller or a rubber duck. **Party mix** is the default and skips celebrity trivia. Choose **Celebrities** for names or **Everything** for the full library. Nicknames count.

| Category | Cards | Full Loud & Wrong matches | Full Am I a Bin? matches |
| --- | ---: | ---: | ---: |
| Objects | 400 | 13 | 20 |
| Celebrities | 300 | 10 | 15 |
| Animals & nature | 320 | 10 | 16 |
| Food & drink | 320 | 10 | 16 |
| People & roles | 320 | 10 | 16 |
| Out & about | 340 | 11 | 17 |
| Party mix | 1,700 | 56 | 85 |
| Everything | 2,000 | 66 | 100 |

Each row assumes an unused pack. Loud & Wrong deals at most 30 cards, including passes. Am I a Bin? deals up to 20 with ten players and a swap each. Mixes reuse the same cards. The games share draw history on this browser, including passes and swaps. On exhaustion, the selected pool reshuffles and avoids the last 30 draws. If storage is blocked, history lasts until reload. Reloading ends the match.

### Loud & Wrong · 4–10 players · two teams

Split into the Rats and the Pigeons. Pick a guesser and one teammate to tap. Everyone else on the team, including the person tapping, can give clues. The guesser holds the phone against their forehead with the screen facing teammates. The teammate starts the clock. Tap **Got it** for one point or **Pass** for zero. The turn ends after five cards or 45 seconds. The other team checks the clue rule. Breaking it costs the card. For a celebrity, you may always read the topic aloud, even in silent rounds.

1. Describe the card without using any part of its name. “It gives the garden a haircut” works for lawn mower.
2. Switch guessers. Act it out. Sound effects are legal. Words cost you the card.
3. Switch again. Your whole team shares one clue word per guess. Take turns giving that word and wait for a guess before anyone gives another.

Once per team, **Take the dare** before the timer starts. Get four or five right for two bonus points. Otherwise lose one point from the turn, down to zero. Save it for your best guesser or risk it early. Tap a mistake in the recap to recalculate the score, including the dare.

Both teams play each rule. Highest total wins after three rounds. Share ties. Rematches cycle through four sets of three clue rules in the same session, including one-star reviews, silent disasters and sales pitches.

### Am I a Bin? · 2–10 players · one group

Choose a category and player count. Your friend holds the phone against their forehead with the screen facing you. Tap **Show the secret card**. You see **Elephant**. Read only the topic aloud, “Wild mammals”. If nobody recognises the answer, you can swap once before the first question.

Your friend asks, “Do I have four legs?” Say “Yes” and tap **Yes** so the phone keeps count. They have eight questions. A wrong guess uses one too. If they guess “Giraffe”, say “No” and tap **No**. Tap **Undo** to correct a mistake. After eight questions they still get one final guess.

A correct guess earns 2 points. After four questions your friend can ask for help. Explain that opening **Show hints** drops the reward to 1 point. Read “Huge grey animal” and, if needed, “Long trunk”. Hints don’t use up questions. All 2,000 cards include two clues that work offline.

When they guess “Elephant”, tap **Got it!**. If they give up or miss the final guess they score zero. Pass clockwise until everyone has had a turn. The group wins if you have at least as many points as players.

### Getaway · 4–8 players

**Online · one phone each.** Start game opens the host form on the [live site](https://bad-company-games.web.app/). Choose a nickname and tap **Create room & show QR**. Friends scan the QR or choose **Join room** and enter the code. Each player can read the visual guide in the lobby. Each player taps **I’m ready**. The host taps **Start Getaway** when everyone is ready. Each round gives you 60 seconds to agree out loud and lock a private pick. Read the [rules](../games/getaway.md) and [room behaviour](../multiplayer/README.md).

**Offline download · one shared phone.** Open Riot-Club.html from the release, choose Getaway and tap **Start game**. Read the twist, make deals, count down together and show 1–4 fingers for the route you chose. One player records everyone's number clockwise in the same order each round. The phone scores all five escapes. Rematches rotate the [middle rounds](../games/getaway.md#classic-rematches). Going back to the shelf discards scores.

## Which game earns a second round?

| Candidate | What happens face to face | Failure mode and cheap experiment |
| --- | --- | --- |
| **Getaway** | Make a promise to somebody you can see. Reveal the lie at the same instant. Everyone acts every round. | A stable split can become routine. Test whether people actually break deals for personal gain. |
| **Damage Control** | A zoo has one goat. The speaker must explain why it was spotted posing as a penguin. | A confident speaker can monopolize the table. Give everyone a headline or receipt, limit the apology to two sentences and let the next person inherit the final sentence. Count how many different people talk. |
| **Cut the Wrong Wire** | One person describes a panel and the others negotiate contradictory instructions. | The expert can take over, repeated puzzles become memorized and the panel pulls eyes down. Try one 60-second puzzle with each clue owner allowed one correction. See if the panel holder looks up. |

**Release candidate — Getaway, conditional on a rematch test.** It has the lowest content burden and no acting requirement or single busy operator. If deals are mechanical, test Damage Control alongside a revised version of Getaway. Cut the Wrong Wire is the strongest small-group follow-up once there is a reliable way to test puzzle solvability.

The other ideas have narrower jobs. **The Fine Print** repeats the performance problem. Have a sceptical buyer choose a power *before* the seller hears the catch, then allow one renegotiation. **Mouth Trap** fits a long dinner but creates disputes over exact wording. Use a witness and retire a phrase after its first contested claim. **Last Biscuit** risks quiet arithmetic and slow turns. Everyone should point to a tin at once before a single swap is allowed. **Pocket Poltergeist** has the highest setup cost. Keep the seated, single-device experiment in the technical note separate from launch.

### Two alternatives worth a paper test

- **Joint Statement** · 4–8. Give a pair 15 seconds to explain why the town clock is full of prawns. Everyone else agrees on a follow-up question. The pair must answer simultaneously in one word. A match wins the pair a point, a mismatch wins the questioners one. Rotate the pair. This gives a shy player one word to deliver and the group a reason to listen. Ban yes/no questions. Watch for pairs prearranging a universal answer.
- **The Wrong Funeral** · 4–7. Everyone gets the same deceased household object except one mourner who gets a similar one. Give a six-word eulogy each without naming it. Then vote simultaneously for the misplaced mourner. If caught, they can save themselves by naming the majority object. Try “printer” versus “toaster” and “He took three sheets at once.” The hardest part is finding pairs with multiple natural overlaps.

## Getaway under pressure

There is no universally winning route. In a base round, an empty bike pays 5 and a contested bike pays 0. Walking guarantees 1, yet loses to a successful pairing. With three others already fighting over the bike at four players, walking is the only profitable response. **Would you believe someone who calls the bike?** If two friends stick with the van, joining them guarantees you 4. Switching to the bike only beats that average if you can count on it being empty more than 80% of the time. Can you talk the other rider out of it? Winning the standings can also justify taking fewer points.

| At four | At eight |
| --- | --- |
| Van plus bike pays 4/4/4/5. A repeated trio protects the same solo winner. In round two the entire table can take the sidecar for 5 each. The bike also pays 5, so defecting can wipe three rivals without costing the defector a point. | The base vehicles fit six. At least two players must walk if all are to score. The same six can shut two people out of meaningful deals. Round two fits all eight. Round four fits five, which pushes three outsiders toward walking or spite. |

Nobody is eliminated, but repeated zeroes and forced walking can feel like missed turns. In round five, a deficit greater than 6 is insurmountable. A trailing player can join a leading pair in the sidecar and erase both scores. Any bike pick, even a collision, cancels the walker bonus. Say “empty bike” explicitly. Keep number-of-fingers, required seats and points in separate columns when teaching the twists.

**Change just round two for the next test.** Keep the normal two-seat sidecar. Pay 5 each only if its two riders took different routes in round one, otherwise pay the normal 3 each. This removes the four-person all-table tie and gives players a reason to approach someone new. It adds one fact to remember. Show the previous public routes during negotiation. The preview deliberately keeps the original rules for a baseline.

**One evening, two tables.** Start with four and eight. At each size play two five-round games using fingers. Reverse which version goes first at the second table. Rotate the starting scorekeeper. Use a tally sheet without names. Count broken promises that helped the liar, repeated exact groups, involuntary walkers, zero streaks, rules questions and people speaking in each round. After a short break offer a free choice between another heist, a two-minute horse apology and stopping. Record which game they actually start.

Recruit a second playtest group if both sizes voluntarily choose another heist, every player initiates at least one deal and nobody needs the ferry rule retaught. If only eight fails, retest at six before advertising 4–8. If people only betray to wreck a rival, revisit incentives before building rooms. Two tables are directional evidence only.

## Does the tutorial work?

Give a new group the phone with no spoken explanation. Watch whether they can start in under a minute, keep the word hidden during the handoff, score a guess and pass to the right person. Count prompts that nobody understands and turns spent reading. After each game let the group decide whether to replay, switch or stop. Log anonymous totals locally. If a rule needs explaining twice, simplify the interaction before adding more cards.
