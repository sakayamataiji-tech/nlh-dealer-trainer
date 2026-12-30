# NLH Dealer Trainer

A training web app for No-Limit Hold'em dealers: hand reading, winner judgment, side pots and rake, played from the dealer's seat.
Next.js (static export) + TypeScript + Tailwind CSS + Lucide. No backend; progress is stored in LocalStorage.

```bash
npm install
npm run dev      # http://localhost:3000
npm run test     # engine + stats unit tests (Vitest)
npm run build    # static export → ./out (deploy anywhere)
```

## Architecture

```
src/engine/            Poker rules engine (framework-free, fully unit-tested)
  cards.ts deck.ts shuffle.ts         52-card deck, Fisher–Yates, seeded RNG
  handEvaluator.ts                    7 cards → best 5 (wheel, royal, kickers)
  handComparator.ts                   n-way showdown, returns ALL winners (split-ready)
  bettingEngine.ts                    NLH betting state machine (legal actions only, min-raise, incomplete all-in)
  potCalculator.ts                    independent action-log replay → pot per street, uncalled return
  sidePotCalculator.ts                contribution-based main/side pots, eligibility, odd-chip split
  rake.ts                             cash-game rake: %, MAX in BB, no flop no drop, jackpot drop, rounding to a chip
  strategy.ts                         GTO-inspired bots: position-based preflop ranges (no limping), postflop play by real hand strength
  scenarioGenerator.ts                random scenarios per mode & level; answers derived by the engine
  grading.ts                          answer check, FAST/NORMAL/SLOW, score
  explain.ts                          facts for the explanations: why a hand wins, how each pot adds up
  realTable/types.ts                  REAL TABLE MODE design (post-MVP)
src/stats/             Stats schema (schemaVersion), repository interface, aggregations, rating, weakness
src/features/training/ Session controller, setup and result screens, the 4 mode views
src/components/        Cards, seats, bets, keypad; components/table/ draws the table itself (SVG) and places the seats
src/app/               HOME, /train/[mode], /stats
src/i18n/              All wording (ja / en), hand names and descriptions
src/fonts/             Archivo and M PLUS 1 (both SIL OFL), bundled so the app looks the same everywhere, also offline
tests/                 Vitest suites
```

Flow (spec §19): **Scenario generation → rules engine computes the answer → user answers → compare → explanation**.
No answers are hard-coded; generator "targets" (e.g. "make a straight") only filter which random deals are kept, and the
answer is always recomputed by the evaluator / calculators.

Conventions: bet/raise amounts are **"to"** amounts (the player's total on that street).

The four modes:

- **Hand reading** (♠): name the player's best hand, then push up the board cards that play.
- **Winner** (♥): replays a full hand at a 6–9 handed table (bets, folds, flop / turn / river). Only the 2–4 players who reach showdown turn their cards up, and the question and its timer start there.
- **Side pot** (♦): each player's total bet is on the table in front of them; work out the main pot, every side pot and the uncalled return.
- **Rake** (♣): the hand is over and the final pot is shown; work out the rake, the jackpot drop and the payout under the house rules from the setup screen. It replaced the old Pot mode: `/train/pot/` still opens Rake, and old Pot results stay in the stats.

Every question reads the same way: where you are (step bar), what is asked, and the thing to press. An answered step can be pressed to correct it before the last one is entered. After the answer comes the right one with its reason (`explain.ts`): the kicker that decided, `(8,000 − 4,000) × 4`, `35 × 10% = 3.5 → 4`.

Bets are shown on the table, not in a text log. The action log with amounts is only available after answering (`src/engine/playback.ts`).

## The look

The app is a card room at night, seen from the dealer's seat.

- **Four cloths.** Each mode has its own suit and table colour. `data-cloth="spade|heart|diamond|club|room"` on any element re-colours everything inside it; the tokens are at the top of `src/app/globals.css`.
- **Ivory is what you touch** (cards, main buttons, the dealer button). `good`, `bad` and `warn` mean right, wrong and slow, so don't use them as decoration.
- **The light around the table is the timer** (`TableLight`): one lap lasts until an answer counts as slow, then it turns green or red with the verdict.
- **Headings and main buttons** use `font-heading`: Archivo for letters and figures, M PLUS 1 for Japanese. The Japanese file only holds the characters of the wording; `tests/headingFont.test.ts` fails when one is missing, and `scripts/subset-heading-font.py` cuts a new file.
- **Phones.** The table takes whatever height the answer panel leaves. A mode sets that with `phoneFit` on `PokerTable` (`--rest` = height of everything else, `--min` / `--max` = limits), and `phoneSeats` in `components/table/geometry.ts` puts the seats on three sides so that they never cover the bets.

## Language, settings, storage

Language: Japanese / English (toggle on the home and stats screens; first visit follows the browser language). Strings live in `src/i18n/messages.ts` and `hands.ts`. Japanese is written for someone on their first day: Japanese words only, one word per thing (the list is at the top of `messages.ts`), and the English name of a hand next to the answer. Seat names (BTN, SB, BB …) are the same in both.

Settings (folded away on the setup screen, with a one-line summary): player count (automatic by level, or fixed 2–9), ante (none / BB ante = 1 BB / everyone = 1/8 BB — antes are dead money added to the main pot), the board-card step for Hand reading and Winner (any equivalent selection is accepted), and the house rules for Rake (blinds, %, cap in BB, rounding, smallest chip, no flop no drop, jackpot drop).

Storage: `StatsRepository` (LocalStorage implementation) holds a single versioned document (`schemaVersion: 1`); swapping in a Supabase repository only requires implementing `load/save/clear`.

## Release

Production release steps (custom domain, operator info, DNS, branch protection, checklist): see [docs/RELEASE.md](docs/RELEASE.md).
Included: privacy policy & terms (ja/en), OGP/SEO (robots.txt, sitemap.xml), offline support (service worker), result backup export/import, 404/error screens, PR CI.

## Playing on a phone

The app is deployed to GitHub Pages by `.github/workflows/deploy.yml` on every push:

**https://sakayamataiji-tech.github.io/nlh-dealer-trainer/**

- One-time setup: repository **Settings → Pages → Build and deployment → Source: "GitHub Actions"**, then re-run the "Deploy to GitHub Pages" workflow (or push any commit).
- On the phone, open the URL and use **Share → Add to Home Screen** (iOS Safari) or **Install app** (Android Chrome); it then launches full-screen like an app.
- Everything runs in the browser; progress is kept in that phone's LocalStorage (it is not shared with other devices).
- Touch devices use the on-screen keypad for Side pot / Rake (the OS keyboard is suppressed so it never covers the table).

The build reads `PAGES_BASE_PATH` (e.g. `/nlh-dealer-trainer`) for the sub-path; local `npm run dev` / `npm run build` need nothing.
