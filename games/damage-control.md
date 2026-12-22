# Damage Control

**3–8 players · one phone each · 5–15 minutes · online**

Defend something absurd while your friends produce evidence you’ve never seen. Everyone gets one turn to defend themselves. The funniest defence or interruption gets the votes.

## Before the microphones go on

One player taps **Start game**, chooses a nickname and shows the QR. Friends scan or enter the room code. Read the three illustrated panels and tap **I’m ready**. The host starts. Keep your phone to yourself.

## One case

1. **Pick a scandal.** The speaker can switch between two choices and invite the next player as their lawyer. Use the suggested opener if you’re stuck. After 35 seconds anyone can start the case for the speaker.
2. **Go live.** Read your scandal aloud and start explaining. Friends give you five seconds before interrupting. Talk for 50–75 seconds depending on group size. Try the format on your screen, from a press conference to a job interview.
3. **Drop evidence.** Everyone else gets one private card. Wait for a gap, tap **Drop evidence**, read it aloud and ask the speaker to explain. You can add a question or just read the line. A lawyer can make the evidence sound innocent. Only one card can land every four seconds. You can let the clock run out if you’d prefer to skip.
4. **Breaking news.** Halfway through, everyone sees a twist written for that scandal. The speaker must explain it without contradicting their story. The final speaker can try connecting it all back to the opening scandal.
5. **Vote.** You have 25 seconds. Pick another person’s funniest moment and lock your star. The speaker and anyone who dropped evidence are eligible. Skipping the vote or timing out gives no star.

Each star earns one point. Once per match, a reporter may tap **Risk front page** before dropping evidence. The risk becomes final when the card goes public. Earn at least one star that turn to gain two extra points. Earn none and lose one point, even if that puts you below zero. The verdict shows the change and running total. Anyone can advance after five seconds. Highest total after one turn each wins. Tied leaders share the win.

## A round at the table

Sam announces a zoo with just one goat. “It’s a very versatile animal.”

Jo taps **Risk front page**, then **Drop evidence**. “Why do we have a receipt for six decoy horses?”

Sam replies, “Those are the costumes.” Breaking news arrives. Someone has recognised the goat in the penguin enclosure.

Sam says, “We ran out of horse costumes.”

Sam gets two stars for two points. Jo gets one star and the two-point bonus for three. If nobody had voted for Jo, she’d have lost a point. A second reporter who kept their card private scores zero.

## Replay and testing

- The 160 original scandals each have their own twist. Each case reserves two scandals even when one goes unseen. The 560 evidence cards are separate. At eight players a full match uses 16 scandal options, eight twists and 56 reporter cards. Ten matches in a room exhaust the options and evidence without replacement. At three players the same ten matches use 60 options and 60 cards. A room expires after two hours, so the ten-game cap is a capacity limit.
- The host’s browser stores the next scandal position when storage allows. A new room makes fresh evidence deals and can repeat previous rooms. The 12 formats and 40 optional speaker challenges cycle separately.
- Publish early to frame the defence or wait for breaking news and make the speaker contradict themselves. Someone else can snag the last gap. The four-second pause protects replies. It cannot make people listen. Groups can also agree to trade votes. Treat scores as party points.
- A hands-off player can enlist a lawyer. At a quiet table a speaker may have no eligible reporter to vote for. Skip the vote. At a busy table count how many interruptions are heard, how many arrive too late and whether the speaker can respond.
- Use the [first-time playtest](playtest.md). Compare a three-person and an eight-person group. Watch for people reading their phones through the punchlines, Front page bonus confusion, obvious vote trading and whether people choose another case unprompted.

## First-time review for v0.8.0

A walkthrough on a 360 × 720 viewport found that **Go live** was partly offscreen and the vote confirmation fell below a long list of reporters. Shorter setup copy and a pinned vote button fixed those two cases. The three tutorial panels now explicitly identify the host, speaker and reporters. The score example uses the same bonus calculation as the live verdict.

The packaged interface tests cover three and eight seats, a speaker handover, an empty vote, scoring and a rematch. The deck test checks every group size from three to eight over ten matches. The eight-person layout check used synthetic snapshots. The live check used three independent anonymous Firebase clients and a scripted disconnect. The speakers each gave their star to the next player, who had risked Front page. All three finished tied on five points. The first two matches exposed a race during teardown. Firebase removed the room but the host could disconnect before receiving confirmation. A separate two-client lobby test verified the closing fix and identity cleanup.

Two weaknesses to watch in person are a reporter who never finds a gap and groups who vote for the same friend every time. The microphone cooldown gives a speaker time to respond. It does not guarantee everyone gets heard. There is no enforcement of how people vote beyond eligibility, deadlines and one vote per seat. No uncoached human group has assessed the comedy or replay value yet.
