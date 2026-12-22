# Damage Control

**3–8 players · one phone each · 5–15 minutes · online**

Defend something absurd while your friends produce evidence you’ve never seen. Everyone gets one turn to defend themselves. The funniest defence or interruption gets the votes.

## Before the microphones go on

One player taps **Start game**, chooses a nickname and shows the QR. Friends scan or enter the room code. Try the illustrated example and tap **I’m ready**. The host starts. Keep your phone to yourself.

## One case

1. **Pick a scandal.** The speaker can switch between two choices and invite the next player as their lawyer. Use the suggested opener if you’re stuck. After 35 seconds anyone can start the case for the speaker.
2. **Go live.** Read your scandal aloud and start explaining. Friends give you five seconds before interrupting. Talk for 50–75 seconds depending on group size. Try the format on your screen, from a press conference to a job interview.
3. **Drop evidence.** Everyone else gets one private card. Wait for a gap, tap **Drop evidence**, read it aloud and ask the speaker to explain. You can add a question or just read the line. A lawyer can make the evidence sound innocent. Only one card can land every four seconds. You can let the clock run out if you’d prefer to skip.
4. **Breaking news.** Halfway through, everyone sees a twist written for that scandal. The speaker must explain it without contradicting their story. The final speaker can try connecting it all back to the opening scandal.
5. **Vote.** You have 25 seconds. Pick another person’s funniest moment and lock your star. The speaker and anyone who dropped evidence are eligible. Skipping the vote or timing out gives no star.

Each star earns one point. Once per match, a reporter may tap **Risk front page** before dropping evidence. The risk becomes final when the card goes public. Earn at least one star that turn to gain two extra points. Earn none and lose one point, even if that puts you below zero. The verdict shows the change and running total. Anyone can advance after five seconds. Highest total after one turn each wins. Tied leaders share the win.

## A round at the table

You sold tickets to your own funeral. “My family’s always late. I thought if they paid for a seat, they’d finally show up on time.”

A reporter taps **Risk front page**, then **Drop evidence**. “Why VIP seats?”

“Better view of the coffin.”

Breaking news arrives. You were late to your own funeral. “Of course I was late. I was outside checking tickets. Half of you tried to get in on a family discount.”

Both reporters vote for your defence. You earn 2 points. You vote for the VIP question. Your star gives that reporter 1 point plus 2 for risking the front page. Without your vote they’d have lost 1 point. The other reporter kept their card private and earns zero.

## Replay and testing

- The 160 original scandals each have their own twist. Each case reserves two scandals even when one goes unseen. The 560 evidence cards are separate. At eight players a full match uses 16 scandal options, eight twists and 56 reporter cards. Ten matches in a room exhaust the options and evidence without replacement. At three players the same ten matches use 60 options and 60 cards. A room expires after two hours, so the ten-game cap is a capacity limit.
- The host’s browser stores the next scandal position when storage allows. A new room makes fresh evidence deals and can repeat previous rooms. The 12 formats and 40 optional speaker challenges cycle separately.
- Publish early to frame the defence or wait for breaking news and make the speaker contradict themselves. Someone else can snag the last gap. The four-second pause protects replies. It cannot make people listen. Groups can also agree to trade votes. Treat scores as party points.
- A hands-off player can enlist a lawyer. At a quiet table a speaker may have no eligible reporter to vote for. Skip the vote. At a busy table count how many interruptions are heard, how many arrive too late and whether the speaker can respond.
- Use the [first-time playtest](playtest.md). Compare a three-person and an eight-person group. Watch for people reading their phones through the punchlines, Front page bonus confusion, obvious vote trading and whether people choose another case unprompted.

## First-time review for v0.8.0

A walkthrough on a 360 × 720 viewport found that **Go live** was partly offscreen and the vote confirmation fell below a long list of reporters. Shorter setup copy and a pinned vote button fixed those two cases. The five tutorial panels cover the host, speaker, reporters and the handover. The score example uses the same bonus calculation as the live verdict.

The packaged interface tests cover three and eight seats, a speaker handover, an empty vote, scoring and a rematch. The deck test checks every group size from three to eight over ten matches. The eight-person layout check used synthetic snapshots. The live check used three independent anonymous Firebase clients and a scripted disconnect. The speakers each gave their star to the next player, who had risked Front page. All three finished tied on five points. The first two matches exposed a race during teardown. Firebase removed the room but the host could disconnect before receiving confirmation. A separate two-client lobby test verified the closing fix and identity cleanup.

Two weaknesses to watch in person are a reporter who never finds a gap and groups who vote for the same friend every time. The microphone cooldown gives a speaker time to respond. It does not guarantee everyone gets heard. There is no enforcement of how people vote beyond eligibility, deadlines and one vote per seat. No uncoached human group has assessed the comedy or replay value yet.
