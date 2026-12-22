# Bad Company Games

Build original party games people choose to play again. The phone deals secrets, keeps time and handles bookkeeping. The memorable part should happen between people in the room. Read [the product brief](README.md), the game's rules and [the playtest checklist](games/playtest.md) before changing a game. Keep this file canonical. If CLAUDE.md is present, leave it as a pointer.

## Design the table interaction first

- Write a one-sentence pitch and an example of the moment someone will retell tomorrow. Identify what players say, who reacts and what changes as a result. Prototype that exchange before adding content or effects.
- Start with a decision a newcomer can make immediately. Give experienced players reasons to reconsider it through other players’ choices, conflicting incentives, risk, information or timing. Show at least two plausible strategies and how another player can counter each. A new rule earns its place by changing a decision.
- Play out “everyone keeps the deal”, “everyone always picks the same thing”, refusal to cooperate, a runaway leader and a player trailing badly. Check for solved openings, trivial safe wins, kingmaking and players waiting with nothing to do. Give quiet players and people who lost the last turn a concrete way back into the conversation.
- Change the situation between rounds. Avoid resetting the same puzzle with a different noun. Protect meaningful earlier choices in the finale. Keep forced downtime short. Cut a layer if explaining it takes longer than the interesting choice it creates.
- Aim the humour at the situation. Write original, speakable material, make embarrassing prompts easy to skip and avoid relying on someone being humiliated. Use original artwork and document asset provenance.

## Teach at the point of play

- Show player count, duration, and **one phone each** or **one shared phone** on the shelf and game page. Keep **Start game** the largest action. Put joining, recovery and help where needed. Keep simulation controls out of player builds.
- Put a worked visual tutorial on the game page and in the path a QR guest actually takes. Show one complete, named example using the real controls, a decision and its outcome. Include a plausible mistake and explain its consequences. Use the live rule functions and visuals wherever possible. Examples must never consume real cards, start timers, write votes or expose anyone's secrets.
- Teach the goal, first action and how to score before play. Introduce twists inline when they first matter. Explain optional actions, irreversible costs and exceptions before commitment. Show why each player scored, including zeroes, ties, timeouts and bonuses. Keep help available during play and state whether the timer continues.
- Let everyone finish learning before a timed multiplayer start. Enforce readiness on the server. Returning players should be able to skip the explanation. Check host, guest, reconnect and shared-phone screens separately. In forehead games protect the answer until the guesser is looking away.
- Keep the first useful action obvious on a small phone. Check narrow portrait screens, relevant landscape views, long names, keyboard focus, small tap targets, reduced motion and legibility without colour cues.

## Three tutorial checks before every release

Every rule change includes its teaching change. A generic “How to play” link or a happy-path test that only counts slides is insufficient. Give players the essential information before starting. Use in-game reminders to reinforce it. Use natural sentences that a friend could read aloud. Follow the same people through an entire turn. Show what each says, what the next player sees, the exact button to tap and why it changes the score. Split long explanations into focused steps. Never shorten an explanation until it reads like a list of labels. Keep navigation clear of the final paragraph and examples.

**Release gate for every playable game.** Keep the checklist in `prototype/tutorial.spec.mjs` in sync with each rules change. A player who taps only Next must still learn each essential rule, cost and exception. Optional example feedback and help alone do not count. Include a regression for the exact incident that triggered a correction. Record which entry paths, roles and outcomes were checked and which remain unverified. Hold the affected release if a known rule is missing or contradicts play.

1. **Audit the rules.** Trace each decision from the rules and scoring functions to a visible lesson. Cover setup, roles, who sees what, the first spoken line, the first tap, reveal timing, how to win, special abilities, risks, exceptions, ties, timeouts and the finale. Include a concrete mistake, the actual result and why. Keep later mechanics easy to find from the start. Compare variants separately so offline players never learn controls they cannot use.
2. **Walk through every role.** Start cold on the shelf and a fresh QR link. Follow only what a player can see, including the host, a joining guest and anyone holding a shared phone. Try the obvious choice and a plausible wrong choice. Compare the illustrated result with live scoring. Check a rematch, the shortest and largest group and a reconnect where relevant. Verify help remains usable and that examples never consume a card, start a clock, leak a secret or write a move.
3. **Review the packaged screens and regressions.** Inspect actual phone-width renders for every game, including long answers, feedback and navigation. Check that every important mechanic has an explicit regression assertion on its actual entry path. Assert the decision and its consequence, not just a heading, lesson count or code string. When a mismatch appears, fix it and repeat the affected checks. Respect machine limits and report what was scripted, visually inspected or tested by real people. Do not claim comprehension or enjoyment without uncoached play.

For guessing games, review every answer beside the exact topic a friend will say. Use the everyday category players would think of first. Split misleading groups such as sweets mixed with seeds. For Am I a Bin?, include two read-aloud clues per card, one broad and one more specific. Neither clue should say the answer or ask players to invent a clue. Verify topic, hints, scoring and the final guess on the actual card. Keep user-reported examples in regression tests.

## Build replay value into the content

- For games driven by names, questions, clues or cards, plan a large curated library. Calculate maximum draws per full game including passes and replacements. Size each playable language, category and difficulty mix for many full rematches. As a planning target, cover at least ten maximum-length games without repeats and report actual usable counts. For uncapped draws, document a realistic high-use budget and exhaustion behaviour.
- Count genuinely different answers and situations. Spelling variants, aliases, paraphrases and swapping player names in a template do not increase meaningful depth. Assign stable IDs, review near duplicates, balance categories and familiarity, and exclude answers that require insider knowledge unless players chose that pack.
- Draw without replacement across rounds and rematches. Track passes and related prompts, share history where games share a deck, handle reloads deliberately and avoid immediate repeats across reshuffles. Keep private history out of public room fields. Test tiny pools, exhausted filters and the next game after exhaustion.
- For strategy games, vary incentives, partners, events and viable plays. Keep each player's prompts stable on redraw or reconnect. Test consecutive matches for repeated scripts and stale strategies. A large prompt bank alone cannot fix a dull decision.

## Test, critique and revise

1. Write down the likeliest source of confusion and the most boring legal strategy. Reproduce both. Test smallest and largest groups, the first round, final scoring and a rematch. Check missing input, duplicate taps, disconnects, stale clients and invalid actions. Add targeted regression tests for fixes.
2. Walk through the shipped interface as a newcomer with no outside instructions. Verify what a player can infer before tapping, whether an example matches the real outcome, and whether they can explain an unexpected loss. Recheck the exact failing scenario after changes.
3. Run deterministic balance or deck checks where appropriate. Report assumptions, group sizes, repeated draws, zero streaks, dominant strategies and unresolved risks. Follow the user's machine budget. Run only relevant individual specs locally, one at a time. Leave broad validation to CI.
4. Use [the human playtest](games/playtest.md) with uncoached first-timers. Record time to a meaningful decision, requests for help, who participated, dead turns, the moment people remember and whether they voluntarily start another match. Compare a change with the prior version. Keep observations anonymous. If people are unavailable, label enjoyment and comprehension unverified and state the next human test.
5. Review the weakest round and the least engaged seat. Fix the cause, repeat the relevant checks and report what still falls short. Distinguish scripted walkthroughs, real network tests and human feedback. Never infer laughter, comprehension or replay demand from passing tests.

## Engineering and release

- Use typed TypeScript. Keep scoring and state transitions pure and separate from rendering and transport. Update rules, examples, explanatory copy and tests together. Preserve active matches or document version boundaries.
- Keep Firebase on the free tier. Follow [the multiplayer notes](multiplayer/README.md). Grant the minimum access to each seat, protect unrevealed moves and validate transitions in database rules. Edit the rules generator, regenerate the JSON and test permitted and denied actions in the emulator. Use isolated synthetic rooms for authorised live tests.
- Package only the intended files. Check the hosting allowlist, publish compatible rules before clients, verify deployed assets and include accurate test instructions and known limitations with a release. Never commit credentials, private playtest notes or local handoffs.
