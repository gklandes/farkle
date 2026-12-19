# Farkle Agent Guide

## Fix bugs as they come up

- When you find a bug while working here, fix it as part of the work instead
  of only reporting it.
- Fix the root cause, and add or update a unit test that covers it.
- Run `npm test` and `npm run build` before calling the fix done.
- Keep bug fixes in their own commits, separate from other changes.
- Say what was broken and what you changed when you report back.
- Ask first if a fix would change the game's rules or intended behavior, or
  would need a large rewrite.

## Game rules as implemented

This describes what the code does, not an official rulebook. Where the two
may differ, see "Open questions" and ask before changing behavior.

### Setup
- 1 to 6 players, taking turns in the order entered.
- A "Play to Score" goal is entered (default 1000) and saved.

### A turn
1. Roll the dice that are still available (all six to start).
2. Keep scoring dice by tapping their labels. Tap a kept die to give it back.
3. Accept: the roll's points join the turn score and kept dice are set aside.
4. Then either Roll the remaining dice or Pass, which banks the turn score.
- **Farkle:** a roll with no scoring dice loses the whole turn score.
- **Hot dice:** once all six dice are set aside, all six can be rolled again.

### Scoring
Only dice from a single roll combine.

| Combination (label)      | Points                          |
|--------------------------|---------------------------------|
| Single 1 (`one`)         | 100                             |
| Single 5 (`five`)        | 50                              |
| Three of a kind (`triple`) | face x 100, but three 1s = 300 |
| Four of a kind (`4set`)  | 1000                            |
| Five of a kind (`5set`)  | 2000                            |
| Six of a kind (`6set`)   | 3000                            |
| Straight 1-6 (`straight`) | 1000                           |
| Three pairs (`3pair`)    | 1500                            |
| Two triples (`2triple`)  | 2500                            |

- Three pairs means three different faces; four of a kind plus a pair is not
  three pairs.
- **Auto-scoring:** when a combination uses every die rolled (including a
  triple on three dice, four of a kind on four, five of a kind on five), the
  dice are held automatically and the player only accepts.
- A die counts once: taking a triple or set that includes a die already kept
  as a single replaces the single.

### Not implemented
- Winning. The goal is saved but never checked: there is no final round or
  winner (`Game.finisher` and `Game.winner` are never set).
- A minimum score to get on the board or to pass.

## Where the logic lives
- `src/app/play/play.component.ts`: rolling, scoring (`roll`, `getSetObject`),
  keeping dice (`take`, `release`), and the turn (`accept`, `pass`).
- `src/app/game.service.ts`: players, turn order, saving to `localStorage`
  (key `saveGame`).
- Turn phases: `init` (turn start), `roll` (choosing dice), `full`
  (auto-scored), `farkle`, `prep` (accepted; roll or pass).
- Die status: `open` (can be rolled), `held` (kept this roll), `used` (set
  aside).
- Tests that need a particular roll mock `Math.random`; see
  `play.component.spec.ts`.

## Open questions
Current behavior that looks unintended. Each needs the owner's decision.
- A roll can be accepted with no dice kept, then rolled again. Standard Farkle
  requires keeping at least one scoring die.
- Leaving the play screen and choosing Resume (or reloading) starts a new turn
  and loses the turn in progress. Without a reload it moves to the next player;
  after a reload it starts again at the first player.
- Player rows left blank on the setup screen still take turns.

## Branches
- Work directly on the current branch. Don't create a new branch unless the
  owner explicitly asks for one.
