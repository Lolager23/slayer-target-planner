# Slayer XP and assignment variant comparisons

Verified 8 December 2026. This increment builds on the prayer preference branch.

## Implemented behaviour

- Creature gear cards show sourced XP/kill and combat-only XP/hour, with off-task
  XP zero and full-encounter timing qualifications.
- Target-master tables show full-cycle XP/hour. The simulator counts actual XP
  earned before its stopping point, including intervening/filler combat and partial
  target tasks. An already-observed offer credits no future combat XP.
- A separate XP hunt mode retains the target hunt, compares masters, selects
  available variants/location methods, searches block proposals and solves the
  sustainable fractional skip policy against the stationary point budget.
- Variant comparisons show gear, timing basis, XP, kills/hour, partial gross loot
  and editable net profit. Economy edits reprice locally without restarting DPS.
- New worker result kinds use the existing cancellation/progress and persistent
  calculation storage. XP calculations are not provisional 5-DPS jobs and do not
  need repeated refreshes as the separate combat warmup finishes.

## Source data and limits

The offline extractor reads existing Wiki source captures: 301 creature records,
681 sourced XP forms and 226 partial direct-drop estimates. Boss categories in
retained sources complement the guide's explicit encounter rules; phase/boss and
reanimation rates need measured full-encounter timing. Source XP handles exceptions
such as Cerberus (690) and Jad (25,250), rather than assuming XP equals HP.

Two public bulk price responses were captured, three seconds apart, with an
identifying user agent. No creature-page requests or runtime price requests were
added. Snapshot provenance and limitations are in data/reward-sources/README.md.
Unreviewed alternate-rate tables have no automatic loot total. Missing values
stay unknown; zero costs are real answers. Manual costs are not inferred from gear.
GE fees, complete shared/conditional tables, collection losses and superiors are
not fully valued. Separate wave/minion XP and generic boss-task bonuses are excluded.

XP mode supports complete-all, sustainable skips and an unlimited-funds benchmark.
The original model excluded Mortimer. Since 4.6.0, the Mortimer comparison
weights distinct assignments without replacement and averages equally likely
unlocked modifier types and their permitted values. The optimiser checks legal
block sets up to two slots and counts a paid skip once per rejected offer.
The live chooser uses the recorded blocks, unlocked choice count and available
points after the reserve. It leaves your character unchanged. Clue and superior
modifiers have no extra loot value in this model. See the [modifier rules](mortimer-modifiers-verification.md)
and the small-pool enumeration checks in `tests/mortimer-xp.test.cjs`.

The XP ranking describes repeated task cycles. Cape repeats, boosting and resets
remain outside that ranking. Target hunts retain their strategies and include XP
from ordinary boosting and reset filler.
The fractional skip objective is exact for fixed rows/block choices; variant and
block selection remain bounded and are not a global-optimum proof.

Konar uses equally weighted legal location outcomes, selecting only a variant
present there. Tests distinguish Jormungand's Prison/Isle of Stone from Fremennik
Slayer Dungeon for Basilisk Knights. Krystilia comparisons select Wilderness
locations and show a PvP badge only for Wilderness contexts.

## Validation

Build and TypeScript checks passed. The affected Node run passed 125 tests in 12
files, using pinned Electron Node 24.22.3 with concurrency 4. Two Python extraction
tests passed, including exact offline regeneration of the retained reward dataset.
Affected UI/reward cases were rerun after the final layout/disclosure changes.

Coverage includes source XP exceptions, net-profit arithmetic, unknown/zero/negative
values, import/export, actual hunt XP, full-cycle boost/reset XP, a brute-force grid
comparison of the sustainable skip solver, fully skipped infinite timings, Konar
locations, unsupported policies, real worker messages, durable result shapes and
existing target-rate/point-ledger regressions.

Six actual isolated Windows renderer cases passed, including an application-level
navigation fixture: comparison controls, persisted economy overrides without a new
worker, XP master results and returning to the preserved target hunt. Synthetic
character storage and screenshots remain outside Git under .desktop-build/.

The full release suite, Windows packaging, live-game checks and production
deployment were not run. The installed Desktop copy and real character data were
not changed.
