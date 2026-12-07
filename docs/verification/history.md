# Verification history

## Release 4.4.0 - 7 December 2026

- [Release verification, artifact checksums and publication](4.4.0.md).
- Build, TypeScript, all 770 Node tests and all 17 Python tests passed. All 1,986
  package checksums and 1,454 corresponding source files passed verification.
- Published as latest stable; the actual packaged public updater feed and
  checksum checks passed. Isolated welcome and bank renderer checks passed.
- Desktop remains 4.3.5. Character data was not edited, and no cleanup or live
  updater installation/restart was performed.

## Folder organisation - 7 December 2026

- Moved the glossary and this history under `docs/`; all historical content is
  preserved. All 170 local links in affected documentation resolve.
- Checked the three existing Desktop distributions against their retained file
  checksums with no changed or unexpected non-sharing files. Renamed the current
  4.3.5 copy to the stable `Slayer Target Planner` folder; its matching ZIP and
  checksum remain in `share/`. No character data or application files were edited.
- Removal of old release/test outputs was blocked by automatic approval review.
  That deletion did not execute; old build outputs and two older Desktop folders
  remain. No disk-space recovery is claimed.
- Documentation/path checks only; no code change, full test run or release.

## Relevant Tank defence - 7 December 2026 (unreleased)

- Build, TypeScript and 99 affected regressions passed for corrected hybrid
  attack defences, gear shortlist retention and Tank/Prayer comparison ordering.
- [Behaviour, primary references and limits](../features/armour-fallback.md#relevant-tank-defence-correction).
  Required protection, explicit choices and calculated timing remain covered.
- No release, full release suite or Desktop application replacement.

## Unknown quests and supplied QP - 7 December 2026 (unreleased)

- Build, TypeScript and 87 affected regressions passed. A local export was
  parsed read-only; unknown names do not grant access or block planning.
- [Reward provenance, conservative defaults and cache behaviour](../features/quest-points.md#unrecognised-quest-records).
  Missing unknown rewards add no guessed QP; supplied totals are counted once.
- No release, full release suite, live character edit or Desktop replacement.

## Bank and gear overhaul - 7 December 2026 (unreleased)

- Build, TypeScript and all 224 affected checks passed across the bank/combat,
  cache, requirement, gear/weapon/ammunition and related UI suites. Ten new
  regressions cover pagination, sorting, filtering, charge families and old pins.
- Isolated Electron interaction checks verified page/size/sort controls, keyboard
  focus retention, immutable profile facts and scrolling icon results. Production
  CSS previews at 1,440/600 pixels were inspected.
- [Behaviour, eligibility policy, charge handling and limitations](../features/bank-gear-browser.md).
  The offline requirement-coverage audit was refreshed; no new requirements or
  game-mechanic formulas were introduced. Worker/cache signatures change once.
- No full release suite, release, Desktop replacement, live account-data edit or
  Wiki request was performed.

## Internal update staging - 7 December 2026 (unreleased)

- PowerShell parsing, JavaScript syntax and all 67 affected checks passed,
  including the real Electron-ASAR boundary and four new regressions.
- Actual Windows fixtures verify preparation inside resources without sibling
  staging, direct same-volume recovery to AppData, cancellation cleanup, rollback,
  failed-copy preservation, occupied internal/recovery paths and fresh retries.
  The different-root recovery selection is simulated; moves/rollback are real
  on the fixture volume. No physical external-drive acceptance was performed.
- [Workspace layout and limits](../features/internal-update-staging.md).
  The installed helper supplies the next update, so the update delivering this
  change can still use the older layout. Calculation fingerprints are unchanged.
- No full release suite, release, Desktop replacement, recovery-folder cleanup
  or live account-data write was performed.

## Release 4.3.5 - 7 December 2026

- Production build, TypeScript, all 742 Node tests and 17 Python tests passed.
- Adds Lunar frost for updater testing; calculation fingerprints are unchanged.
  Theme persistence, seven colour-contrast pairs and native rendering checked.
- Published as latest: all 1,977 package hashes, 1,445 corresponding source files,
  ZIP hashes/CRC and GitHub asset digests passed. The public packaged updater
  and checksum checks passed. Desktop copies remain untouched.
  [Release record](4.3.5.md).

## Release 4.3.4 - 7 December 2026

- Production build, TypeScript, all 742 Node tests and 17 Python tests passed.
  Real Windows/Electron visibility and updater install/rollback fixtures passed.
- Published: all 1,976 package hashes, 1,444 corresponding source files and ZIP
  checks passed; public updater/checksum checks passed before 4.3.5 publication.
- Desktop copies are intentionally unchanged for the user's updater test.
  Live-user foreground acceptance remains unrun.
  [Release record](4.3.4.md).

## Restart presentation follow-up - 7 December 2026 (unreleased)

- JavaScript syntax checks and all 62 affected desktop/updater tests passed,
  including four new regressions and strengthened first-health/result assertions.
- The real pinned Electron window fixture starts from hidden Windows PowerShell.
  The 4.3.3 baseline fails its early-visibility assertion; the changed window is
  visible before delayed renderer completion and returns to its original pin
  state. Manual reopening cannot overwrite startup health. Installer/network
  state is stubbed only in that window test; separate Windows updater regression
  fixtures still cover real installation/preparation and rollback.
- The user's exact initial foreground failure is not proven by the overwritten
  historical record. A live updater attempt with this follow-up remains unrun.
  [Evidence, changes and limits](../features/updater-restart-visibility.md).
- No full release suite, release, Desktop replacement or live account-data write
  was performed. Native source changes do not alter calculation fingerprints.

## Release 4.3.3 - 7 December 2026

- Production build, TypeScript, all 738 Node tests across 76 root test files and
  all 17 Python tests passed. No failures or skipped checks.
- Batches updater preparation/window presentation and gear-comparison fixes.
  Live user updater/foreground acceptance remains unrun.
- Published v4.3.3: all 1,974 package hashes, 1,442 corresponding source files,
  clean-root/runtime parity and ZIP checks passed. GitHub asset digests and the
  public updater/checksum matched; the packaged current-version check passed.
- Desktop 4.3.3 is verified, with the ZIP/checksum in share/. All 22 inventoried
  stored-data files remained unchanged. [Release record](4.3.3.md).

## Wider equipment warnings - 7 December 2026 (unreleased)

- Build, TypeScript and all 57 affected checks passed. The renderer regression
  checks separate warning rows, accessible associations and dynamic column spans.
- Production-CSS Electron geometry checks verified wide warnings at 1,920/2,560
  pixels and viewport wrapping at 960/480. The wide rendering was inspected.
  [Behaviour and limits](../features/gear-comparison-persistence.md).
- Calculation fingerprints are unchanged. No full release suite, release,
  Desktop replacement or real character-data change was performed.

## Required-equipment alternative checkbox — 7 December 2026 (unreleased)

- Build, TypeScript and all 57 affected checks passed, including four new
  regressions for default/outclassed filtering, selected overrides, inherited
  warnings, two-handed/missing-gear choices and real renderer interactions.
- Override alternatives require an unchecked-by-default comparison checkbox.
  Existing selected overrides remain visible with warnings. Opt-in uses cached
  results, preserves defensive-column/focus state and starts no new calculations.
- [Behaviour and limits](../features/creature-gear-selection.md). Generated
  assets/signature were rebuilt for the new comparison metadata. No full release
  suite, release, Desktop replacement or real character-data change was performed.

## Gear table width — 7 December 2026 (unreleased)

- Build, TypeScript and ten existing popup/renderer checks passed. Native Electron
  geometry checks with production CSS verified full tables at 1,920/2,560 pixels
  (including all fifteen expanded columns) and contained, scrollable tables at
  960/480 pixels. The wide rendering was visually inspected.
- The fixed 800-pixel cap is removed; eight-pixel viewport margins remain.
  [Layout evidence and limits](../features/gear-comparison-persistence.md).
  Calculation fingerprints are unchanged. No full release suite, release,
  Desktop replacement or real character-data change was performed.

## Duplicate throwable candidates — 7 December 2026 (unreleased)

- Build, TypeScript and all 50 affected tests passed. Seven new regressions cover
  ordinary poison variants, owned-only and Maxed lists, selected variants in both
  preview modes, genuine stat/speed/weight differences, ammo rules and labels.
- Identical poisoned/unpoisoned dart and knife variants share one attack-DPS row;
  poison damage remains excluded. Actual bank IDs and explicit choices survive.
  [Behaviour and limits](../features/ranged-ammunition.md).
- Generated assets and the calculation signature were rebuilt. No full release
  suite, release, Desktop replacement or real character-data change was performed.

## Gear icon and Wiki actions — 7 December 2026 (unreleased)

- Build, TypeScript and all 50 affected checks passed. A real isolated Electron
  renderer verifies icon-versus-text clicks for owned gear and examples, one slot
  comparison per click and Escape dismissal. Markup checks keep every item icon
  outside its Wiki anchor; existing selection and equipment tests passed.
- [Behaviour](../features/creature-gear-selection.md). No full release suite,
  release, Desktop replacement or real character-data modification was performed.

## Updater preparation and restart visibility — 7 December 2026 (unreleased)

- Build, TypeScript and all 59 affected updater/desktop checks passed, including
  13 new regressions. Real Windows fixtures verify preparation while the old
  process remains alive, original-file preservation, cancellation and duplicate
  launcher handoff. Focus refusal and early window races are simulated.
- Restart keeps the planner open with progress until preparation is complete,
  then raises the replacement window and flashes its taskbar if focus is refused.
  Health records visible/focused state separately. The calculation fingerprint
  remains unchanged.
- [Diagnosis, compatibility and limits](../features/updater-restart-visibility.md).
  The user's prior attempt did launch 4.3.2, but that did not establish foreground
  presentation. No live update of the new code, full release suite, release,
  Desktop replacement or character-data change was performed.

## Release 4.3.2 — 7 December 2026

- Full release verification passed: all 712 Node tests across 74 root test files,
  17 Python tests, production build and TypeScript, with zero failures/skips.
- Explicit creature-equipment choices can override required protection with
  persistent warnings; automatic recommendations retain it. Existing character
  fields and scoped recalculation remain supported.
- Published as latest stable. Both uploaded assets, public updater selection,
  1,970 package hashes, corresponding source, runtime parity and ZIP integrity
  passed. Desktop 4.3.2 is verified; all 24 stored-data hashes remained unchanged.
- Automatic approval review blocked deleting the old 4.3.1 ZIP/checksum from the
  updated folder's `share/`; they remain alongside the new sharing files.
  [Release record](4.3.2.md). Native user walkthrough was not run.

## Required creature equipment overrides — 7 December 2026 (unreleased)

- Build, TypeScript and all 133 affected tests passed, including eight new
  regressions. Coverage includes required-gear overrides, saved choices,
  comparisons, weapon/ammunition previews, cache scope, worker refresh, timing,
  popup access and affected UI flows.
- Required equipment remains automatic. Manual alternatives show warnings before
  selection and beside guide/method/planner timing, naming creature and location.
  Missing protection is not treated as a simulated defensive penalty.
- [Behaviour and compatibility](../features/creature-gear-selection.md).
  Generated assets and the calculation signature were rebuilt. No full release
  suite or native walkthrough was run. No release, Desktop copy or character
  data was changed.

## Release 4.3.1 — 7 December 2026

- Full release verification passed: all 704 Node tests across 73 root test files,
  17 Python tests, production build and TypeScript, with zero failures/skips.
- Blessings no longer produce ranged weapon/ammunition DPS pairings; compatible
  prayer utility and real ammunition choices remain supported.
- Published as latest stable. The public updater, both uploaded asset digests,
  1,967 application hashes, corresponding source and ZIP integrity passed.
- Desktop 4.3.1 and its sharing ZIP are verified; 24 stored-data hashes remained
  unchanged. The app was left closed. Automatic approval review blocked removal
  of the old 4.3.0 folder, which remains. [Release record](4.3.1.md).
  Native user walkthrough was not run.

## Ranged blessing pairings — 7 December 2026 (unreleased)

- Production build, TypeScript and all 49 affected tests passed: ranged blessing
  and ammunition selection, weapon previews, gear selection and comparisons.
- Six new regressions verify blessings do not create weapon/ammunition DPS rows,
  retain legitimate prayer utility and do not replace required ammunition. Both
  fixed and rebuilt weapon comparisons retain the selected setup correctly.
- Generated browser assets and the calculation fingerprint were rebuilt. No full
  release suite or native walkthrough was run; no release, Desktop application or
  character data was changed.

## Release 4.3.0 — 5 December 2026

- Production build, TypeScript, the complete 698-test Node suite (all 72 test
  files, concurrency four) and 17 Python tests passed, with zero failures/skips.
- This release batches updater retry recovery and all four independent usability
  review follow-ups, including the smaller findings. Existing game-rule and
  calculation limits remain explicit in the feature records.
- [Release verification](4.3.0.md) records compatibility and
  the final Windows package/publication/Desktop checks as they complete.
- Published as the latest stable release. Both uploaded asset sizes/digests,
  public updater selection, 1,965 package hashes and ZIP CRC passed. The Desktop
  4.3.0 folder and its sharing ZIP are verified; 33 character/settings/cache files
  are unchanged. The old Desktop folder remains because automatic approval review
  blocked recursive removal. The new app was left closed.

## Smaller usability findings — 5 December 2026 (unreleased)

- Completed the import review's smaller findings: grouped per-file notes and one
  visible account-identity warning, plain-language wait estimates throughout the
  tutorial/strategy/skip views, explicit selected style/location feedback, reserved
  loading metrics and reading-position preservation during background redraws.
  Larger supporting gear text complements the preceding column-width changes.
- Build and TypeScript passed. All 136 focused tests passed under Node 24.22.3,
  zero failures/skips. New regressions cover grouped/escaped notes without lost
  warnings, style/location/variant identity, automatic selection, loading states,
  reading landmarks, existing browser scroll anchoring, removed landmarks, page
  top and explicit navigation. Existing caret/menu/popup regressions still pass.
- Command: `node --test tests/smaller-usability.test.cjs tests/view.test.cjs
  tests/fresh-start-usability.test.cjs tests/import-usability.test.cjs
  tests/onboarding.test.cjs tests/setup-import-feedback.test.cjs
  tests/gear-popup.test.cjs tests/gear-comparisons.test.cjs
  tests/creature-guide.test.cjs tests/compact.test.cjs tests/hunt-tools.test.cjs
  tests/strategy-audit.test.cjs tests/ui-responsiveness.test.cjs
  tests/usability-review.test.cjs tests/selection-surfaces.test.cjs`.
- Browser component preview used production renderers/CSS/view code and synthetic
  data. Verified file disclosures and saved/automatic styles. A location landmark
  stayed at 550.6 CSS pixels while result panels grew/shrank above it (under 0.2 px
  drift); 420-pixel import/gear previews had no horizontal document overflow.
  No console errors. Reset viewport and closed temporary preview tab/server.
- Preview DPS was illustrative, not an independent combat check or another full
  native onboarding pass. Calculation fingerprint unchanged; saved results remain
  reusable. No full release suite, packaged Windows validation, publication,
  Desktop replacement or personal data edits.

[Behaviour and limits](../features/usability-review-fixes.md#smaller-findings-follow-up--5-december-2026).

## Character-import usability review — 5 December 2026 (unreleased)

- Addressed the fourth independent review's five main findings: unknown balances
  survive imports; offered-task lookup uses actual blocks rather than unpaid
  proposals; quest-import uncertainty names records and offers a correction;
  excluded gear styles explain encounter restrictions; assumed travel is labelled
  separately and retains its qualification in route recommendations.
- Smaller changes identify warnings by container/file, label selected gear styles,
  use plain long-run wording, reserve provisional coverage space and improve small
  text/comparison column sizing. No version bump or publication is included.
- Build and TypeScript passed. All 178 focused tests passed under Node 24.22.3,
  with zero failures/skips. The final presentation follow-up passed its focused
  rerun. Tests cover unknown/zero/entered balances, preserved streaks, round-trip
  imports, actual versus proposed block advice and its budget, stale worker
  scenarios, named/escaped quest warnings, all existing encounter style exclusions,
  selected styles, DLP provenance and manual overrides.
- Command: `node --test tests/import-usability.test.cjs
  tests/clean-start-usability.test.cjs tests/import-progressive-planning.test.cjs
  tests/travel-options.test.cjs tests/fresh-start-usability.test.cjs
  tests/usability-review.test.cjs tests/onboarding.test.cjs
  tests/setup-import-feedback.test.cjs tests/hunt-tools.test.cjs
  tests/compact.test.cjs tests/location-reviews.test.cjs tests/skip-policy.test.cjs
  tests/action-feedback.test.cjs tests/selection-surfaces.test.cjs
  tests/quest-points.test.cjs tests/ui-responsiveness.test.cjs tests/view.test.cjs
  tests/creature-guide.test.cjs tests/gear-comparisons.test.cjs
  tests/calculation-persistence.test.cjs`.
- Native Windows verification in newly empty separate storage passed automatic
  discovery/review/apply of the six core character exports, blank/red current
  points and the readiness request, named quest/container warnings, the DLP
  assumption grouping and a correction action scrolling/highlighting quest points.
  Task advice and excluded-style behaviour were checked through regressions;
  a second complete native tutorial/hunt walkthrough was not performed. Optional
  synthetic profile picker automation could not reliably enter a filename, so that
  check was abandoned and the verification instance closed.
- The worker build signature changes for the new recorded-offer result payload
  and revised restriction messages; older saved results will regenerate. No
  damage formula or reviewed game requirement was changed. Existing recorded zero
  balances remain recorded; imports do not guess which were intentional.
- Full release suite and packaged Windows validation not run. Personal app data,
  source exports and the independent review instance were untouched.

[Behaviour and limits](../features/usability-review-fixes.md#character-import-follow-up--5-december-2026).

## Clean-start usability review — 5 December 2026 (unreleased)

- Addressed the third review's six findings: selected-master forecast identity,
  essential versus optional setup facts, explicit preview exit and resume,
  direct task/forecast/location actions, an in-app partial-skip roll, and a
  decision-first compact layout. The welcome screen explains obtaining tasks.
- Build and TypeScript passed. All 137 focused tests passed under Node 24.22.3,
  with zero failures/skips. New regressions cover selected forecast/preparation,
  precise missing-point guidance, optional fields, preview/resume, persistent
  offer scope and funding guards, uniform random draws, location disclosures,
  compact priorities and shortcut controls.
- Command: `node --test tests/clean-start-usability.test.cjs
  tests/fresh-start-usability.test.cjs tests/usability-review.test.cjs
  tests/onboarding.test.cjs tests/setup-import-feedback.test.cjs
  tests/hunt-tools.test.cjs tests/compact.test.cjs tests/travel-options.test.cjs
  tests/location-reviews.test.cjs tests/skip-policy.test.cjs
  tests/action-feedback.test.cjs tests/selection-surfaces.test.cjs
  tests/quest-points.test.cjs tests/ui-responsiveness.test.cjs tests/view.test.cjs`.
- Isolated localhost preview passed first-character/manual setup, supplied combat
  levels and 200 Slayer points, precise missing quest-point notice, conditional
  preview and a saved Access & quests resume reminder. Selected Nieve's completed
  2,000-trial, 150-Bloodveld forecast remained separate from the recommended
  Krystilia alternative. This checks presentation, not independent math accuracy.
- A partial Trolls offer retained roll 9221 and its Complete result across full/
  compact view changes, with points unchanged. At 420 × 620 the target, selected
  master, balance and immediate decision were visible. Selecting Slayer Tower
  basement stayed at the location heading with other routes/caveats collapsed.
  Final preview console had no errors; the isolated tab was closed afterwards.
- Calculation fingerprint unchanged. Full release suite and packaged Windows
  validation not run. No publication, Desktop replacement or personal data edits.

[Behaviour and limits](../features/usability-review-fixes.md#clean-start-follow-up--5-december-2026).

## Fresh-start usability follow-up — 5 December 2026 (unreleased)

- Addressed the second independent review's five main findings: master-focused
  manual setup and explicit conditional preview, stable controls during worker
  updates, goal-first kill/drop forecasts, simpler tutorial/comparison scrolling,
  and actionable partial-skip frequency and point-budget instructions.
- Manual combat level derives from seven complete combat skills and preserves
  explicit overrides and legacy recorded levels. Full-checklist quest controls
  remain visible during the current setup visit after confirmation.
- Build, TypeScript and all 125 focused tests passed under Node 24.22.3, with
  zero failures/skips. New regressions cover the reported behaviours and the
  browser timer binding error found and corrected during preview verification.
- Focused command: `node --test tests/fresh-start-usability.test.cjs
  tests/usability-review.test.cjs tests/onboarding.test.cjs
  tests/setup-import-feedback.test.cjs tests/gear-popup.test.cjs
  tests/gear-comparisons.test.cjs tests/hunt-tools.test.cjs
  tests/rate-ranking.test.cjs tests/import-progressive-planning.test.cjs
  tests/quest-points.test.cjs tests/ui-responsiveness.test.cjs tests/view.test.cjs
  tests/action-feedback.test.cjs tests/skip-policy.test.cjs`.
- Isolated browser passed manual setup/derived combat level, 17 focused facts
  instead of an expanded 146-fact list in that scenario, conditional preview,
  changing to a 200-kill goal during live DPS work, an open native menu, resumed
  redraws and the 2,000-trial forecast headed **200 Gargoyle kills**. The median
  and session success were prominent; offer-only time was secondary. Corrected
  preview console had no errors. This did not independently validate the math.
- Calculation fingerprint unchanged. Full release suite and packaged Windows
  validation not run; no release or personal Desktop update/data edits.

[Behaviour and limits](../features/usability-review-fixes.md#fresh-start-follow-up--5-december-2026).

## Fresh-user usability review — 4 December 2026 (unreleased)

- Addressed the seven reported usability findings: per-view navigation, exact
  requirement focus, finite-point forecasts beside the recommendation, explicit
  master selection, truthful setup status, accessible personalised preparation,
  equipment-tier labels and the reported Slayer Tower room directions.
- Build and TypeScript passed. All 147 focused tests passed, zero failures or
  skips. New regressions cover setup counts/status, guide hand-off/data
  preservation, labels/order/jumps, forecast identity/uncertainty, quest/reward/
  skill recovery, Tower directions, view positions and disclosure restoration.
- Command: `node --test tests/usability-review.test.cjs tests/view.test.cjs
  tests/action-feedback.test.cjs tests/setup-import-feedback.test.cjs
  tests/onboarding.test.cjs tests/travel-options.test.cjs
  tests/location-reviews.test.cjs tests/location-combat-reviews.test.cjs
  tests/hunt-tools.test.cjs tests/rate-ranking.test.cjs
  tests/creature-guide.test.cjs tests/import-progressive-planning.test.cjs
  tests/konar-issues.test.cjs tests/creature-access.test.cjs`.
- Isolated browser preview passed: first-character/manual setup, incomplete
  readiness, step navigation, preparation and section jumps, point validation
  recovery, a 100-trial forecast shown on the recommendation, and a route warning
  landing on the exact highlighted Fremennik Exiles quest selector.
- Full release suite and packaged Windows validation not run. No release or
  Desktop replacement; existing Desktop character data was not edited.

[Behaviour, sources and limits](../features/usability-review-fixes.md).

## Updater attempt recovery — 4 December 2026 (unreleased)

- Reproduced occupied staging/backup retry failures. Used attempts now get fresh
  job IDs, with recovery copies retained. Active helpers keep their handoff files;
  a native per-install/session mutex prevents concurrent swaps. Retirement records
  prevent PID reuse from masquerading as a live installer.
- Startup timeouts persist cancellation. Late helpers check it before swapping.
  Results publish atomically, Windows sharing locks are retried, corrupt caches
  re-download, and UI errors omit the Electron invocation wrapper.
- All 41 focused updater/IPC/actual-Electron checks passed, including 11 new
  regressions and real Windows helper retry, mutex, cancellation and rollback
  fixtures. Build, TypeScript and diff checks passed. Calculation fingerprint
  unchanged. Full release suite not run; this is an unreleased batch.
- Read-only local observation confirmed released 4.2.0 installed and acknowledged
  startup. The agent did not perform that update or edit live character data.
  New retry code is not deployed or published.

[Behaviour, compatibility and limits](../features/updater-attempt-recovery.md).

## Release 4.2.0 — 4 December 2026

Full release suite passed: 638 Node tests (zero failed/skipped), 17 Python tests,
production build and TypeScript. Actual Electron ASAR and disposable Windows
updater helper checks passed under Node 24.22.3. Two stale repeatable-variant and
Catacombs-form fixtures were corrected during release validation. Final merged-head Windows checks passed: clean layout, runtime/source parity,
licences, EXE version 4.2.0, 1,944 file checksums and ZIP CRC. Uploaded asset digests
match; the anonymous public updater feed detects 4.2.0 from 4.1.5 with the correct
size/hash. Published as latest stable, with Windows ZIP and matching SHA-256 asset.
[PR #1](https://github.com/Lolager23/slayer-target-planner/pull/1) is merged and no
open PRs remain. Desktop/live character storage remains unchanged. [Release acceptance](4.2.0.md).

## Weapon audit fixes — 4 December 2026 (unreleased)

- Corrected encounter ammo/spell/style/protection gates, retained passive weapons,
  and seeded mixed crystal/Slayer and Blood Moon equipment with explicit engine
  alias matching. Six newly reviewed equip requirements work for imported banks
  without accepting unknown gear. Normal Zorya/Rondache attacks are supported;
  their unsupported specials remain excluded.
- Added selectable Soulreaper maintained stacks, gated Zeal and saturated-heart
  assumptions. Chinchompa stack damage reaches complete-batch hunter timing.
  Reviewed Catacombs defaults are nine Abyssal demons and seven Greater nechryael.
  Secondary hits for Venator/Hallowfell/Obligator remain explicitly excluded.
- Build and TypeScript passed. The broader affected run covered 156 cases: one
  old location/form fixture was corrected and its complete 11-test file passed.
  Subsequent affected pod/timing checks passed 66 cases; final fixes/setup UI
  checks passed 20, including 16 new regressions. Final comparison checks passed
  27. Counts overlap. No full release
  suite or native UI acceptance was run. The historical ranking audit was not
  overwritten with unverified new rankings.
- No release, push, Desktop replacement or live character-data mutation.

[Changes, sources, tests and remaining limits](../features/weapon-audit-fixes.md).

## Additional combat-area confirmations — 4 December 2026 (unreleased)

- Resolved 73 of the remaining 648 visible entries across 32 canonical areas;
  575 remain explicitly unconfirmed. Eight previously mixed entries also received
  narrower creature/room facts. Corrected specialist reference titles restored
  wyvern, cave-slime, dark-beast, lesser-demon and other location tables.
- Added positive-only, ground-floor spawn checks against a pinned normal-world
  boundary map. The upstream Git blob is verified; missing coverage, upper/missing
  planes, moving ships, instanced labels and historical Wilderness data cannot
  establish multi. The map and source explanations are excluded from the worker.
- Build and TypeScript passed. All 78 affected Node tests and nine Python tests
  passed, including the prior guide, bank/combat and persistent-cache checks.
  Offline generation/checks passed. Full release/native UI acceptance not run.
- No release, push, Desktop replacement or character-data changes.

[New confirmations and sources](../reference/location-combat-follow-up.csv),
[current behaviour and limits](../features/location-combat-reviews.md).

## Combat-area confirmations — 4 December 2026 (unreleased)

- Reviewed all 2,059 visible creature/form/location entries. Sourced classifications
  increased from 100 to 1,411, including mixed rooms, special rules and singles-plus.
  There are 648 remaining unconfirmed entries, explicitly retained in the audit;
  broad location names and missing source evidence were not converted into guesses.
- Corrected Catacombs brutal dragons, Jormungand dagannoths/basilisks, Tonali named
  chambers and other room exceptions. The guide exposes source revisions and
  explanations; only confirmed multi rooms permit a multi-target pod assumption.
- Build and TypeScript passed. All 74 affected Node tests and three Python parser
  tests passed. Coverage checks include every visible entry, offline regeneration,
  room exceptions, source links, escaped UI, compact worker imports, guide/gear
  calculations and persistent caching. Full release/native UI testing not run.
- This updates the calculation worker fingerprint once. Character facts, bank
  data and Desktop copy were not changed. No release or push.

[Behaviour, sources and remaining gaps](../features/location-combat-reviews.md),
[complete combat-area audit](../reference/location-combat-audit.csv).

## All-creature weapon comparison — 4 December 2026 (audit only)

- Calculated 298 creatures / 894 style cases: 847 supported and 47 unavailable.
  Expanded the audit-only optimiser to refine all 23,151 screened weapon candidates;
  checked 2,884 externally recommended weapons and 246 additional coverage probes
  through production pinned gear. Authored guides cover 79 creatures / 188 style
  cases; including RuneTools gives 286 creatures / 845 cases. Twelve creatures
  explicitly retain source gaps. RuneTools shares Wiki damage maths and is not
  independent formula validation.
- Reproduced area-weapon/pod gaps, zero Soulreaper stacks, required broad-ammo
  pruning, stale flying-enemy style gates, protection item/slot mismatches,
  Twinflame spell pruning and the Sarachnis Bowfa screening miss. Also confirmed
  omitted Obligator/Ursine/Sunspear candidates, missing Zeal support, over-broad
  special-only warnings and invalid Porazdir spell selection/autocast handling.
  All 34 observed first-place changes have explicit verdicts. Thirty focused
  mechanics assertions and direct Sarachnis reproduction passed.
- Nine isolated Electron report interaction/layout checks passed. Screenshot
  capture failed with UnknownVizError; DOM checks and 420px overflow passed.
  Full release tests not run. Application source, calculation fingerprint,
  saved character data and Desktop installation unchanged; no release or push.

[Findings and reproduction](weapon-ranking-audit.md),
[searchable results](weapon-ranking-audit.html).

## Fang accuracy — 4 December 2026 (read-only check)

- Ordinary/ornament Fang stab accuracy matched an independent enumeration of
  two attack rolls against one defence roll to 1e-10. Slash retains ordinary
  accuracy. The distinct ToA probability, attack speed and damage-distribution
  expectation checks passed. No accuracy defect found; no engine changes.

## Click-only gear comparisons — 4 December 2026 (unreleased)

- Build and TypeScript passed; all 27 affected popup, comparison and selection
  surface checks passed in bundled Node 24.22.3. Hover and focus do not open or
  start a worker; clicks toggle/switch the list. Footer interactions, dismissal,
  restored focus, same-view redraw persistence and late progress remain covered.
- Calculation fingerprint unchanged. Full suite/native acceptance not run.
  No release, push, Desktop replacement or live character-data edits performed.

[Behaviour](../features/gear-comparison-persistence.md).

## Sustainable default strategy — 4 December 2026 (unreleased)

- Build and TypeScript passed; 19 affected onboarding, setup/import and Maxed
  checks passed. A direct rendered-card/action-flow check verified Sustainable
  skips as the new-character/tutorial default, preservation of saved choices,
  the funded worked example and Back restoring the selected strategy.
- Calculation fingerprint unchanged. Full suite/live acceptance not run.
  No release, push, Desktop replacement or live character-data edits performed.

[Behaviour](../features/setup-import-feedback.md#default-hunt-strategy).

## Travel confirmation animation — 4 December 2026 (unreleased)

- Build and TypeScript passed; 52 affected travel, onboarding, view-preservation,
  setup/import-feedback and action-feedback checks passed in bundled Node 24.22.3.
- An isolated hidden Electron preview verified five-second fades, elapsed-time
  preservation through a full shell redraw with scroll restoration, independent
  pending choices and animated grid reflow. Cancellation, consumables staying
  visible, Show confirmed travel, disabled motion and character changes passed.
  The rendered midpoint was visually inspected. No live app was controlled.
- Character choices save immediately. This is temporary UI state; calculation
  fingerprint unchanged. Full suite and live user acceptance not run. No release,
  push, Desktop replacement or live character-storage edits performed.

[Behaviour and checks](../features/travel-confirmation-feedback.md).

## DLP Sailing assumption — 4 December 2026 (unreleased)

- Build and TypeScript passed; all 48 focused travel, location, onboarding and
  persistent-calculation checks passed using bundled Node 24.22.3.
- DLP automatically resolves at 87 Sailing, including imported levels. Unknown
  levels and 86 do not auto-grant it. Completed automatic options hide in setup;
  manual No persists through export/import and ordinary fairy-ring access remains
  required. The threshold matches the existing Grimstone entrance rule.
- Travel data version 2026-12-04.2 and the calculation fingerprint reflect the
  rule change. Full suite/native acceptance not run. No release, push, Desktop
  replacement or live data edits performed.

[Behaviour](../features/osrs-fairy-routes.md#dlp-sailing-assumption).

## OSRS fairy-ring routes — 4 December 2026 (unreleased)

- Build and TypeScript passed; 45 focused travel, location, onboarding and
  persistent-calculation tests passed using bundled Node 24.22.3. Full suite not run.
- BJQ is absent from active Settings/tutorial choices and every supported guide
  creature's recommended routes. Ancient Cavern uses the Outpost/whirlpool route,
  preserving Barbarian Training access. CIS requires only network access.
- Old BJQ/CIS flags migrate on a copy while preserving valid travel choices, bank
  and setup state. Invalid unrelated IDs/values are still rejected. Retained OSRS
  source captures were reused and cross-checked against current Wiki search results.
- Travel version and calculation fingerprint changed. Native user acceptance not
  run. No release, push, Desktop replacement or live character-data edits.

[Behaviour and sources](../features/osrs-fairy-routes.md).

## Repeatable creature access — 4 December 2026 (unreleased)

- Build and TypeScript passed. All 151 affected tests passed in bundled Node
  24.22.3: creature/area access, all reviewed alternatives, Konar pools, custom
  planning, guides/pickers, onboarding, saved characters/hunts/history, manual
  restrictions and calculation caches. Full suite not run.
- All 167 original keys were audited: 164 derived, three excluded quest fights,
  zero independent creature confirmations. A fully known custom character resolves
  all 164 without manual flags, and all six hellhound masters calculate with the
  mixed-boss reward enabled and its legacy method flag set to No.
- Imported shade quest states, genuine quest/skill failures, opt-in manual
  restrictions and named creature/location warnings passed. Old quest-only
  selections migrate on a copy, reset incompatible timings, preserve bank/gear,
  points and recorded history, and round-trip without repeated migration notes.
- Creature and location data regenerate offline. Calculation fingerprint changed
  for these eligibility rules; old results will be invalidated. Native user
  acceptance not run. No release, push, Desktop replacement or live data edits.

[Behaviour, assumptions and audit](../features/repeatable-methods.md).

## Unanswered facts and concise quest points — 4 December 2026 (unreleased)

- Build and TypeScript passed; 67 affected feedback, setup/import, onboarding,
  quest-point, creature-access, extension, unlock-description and editor checks
  passed in bundled Node 24.22.3. Full suite not run.
- An isolated hidden Electron render passed computed-style checks for red empty
  fields, immediate fill/clear updates, normal known zeros, incomplete quest
  totals, complete automatic totals, manual zero, collapsed details and dark/light
  colours. The captured form was visually inspected. No running app was controlled.
- Calculation fingerprint unchanged. No release, push, Desktop replacement or
  live character-data changes performed.

[Behaviour and checks](../features/setup-import-feedback.md#unanswered-account-facts).

## Setup import feedback — 4 December 2026 (unreleased)

- Production build and TypeScript passed. All 36 affected feedback, setup/import,
  onboarding and export-discovery checks passed using the bundled Electron Node
  24.22.3 runtime. An initial system Node 20.12.2 run passed 35/36, failing the
  existing linked-folder discovery check; no discovery implementation or tests
  were changed. That check passes in the application runtime.
- Successful wizard imports remain inline on their current step; Continue advances
  setup. Failed imports preserve state and retain an actionable correction.
  Ordinary success messages have no inferred fix link, and “preserved” no longer
  matches a reserve failure. Genuine setup points errors link within setup.
- Calculation fingerprint unchanged. Full suite and native UI acceptance not run.
  No release, push, Desktop replacement or live character-data changes performed.

[Behaviour and checks](../features/setup-import-feedback.md).

## 4.1.5 release — 24 November 2026

- Production build and TypeScript checks passed. Complete suite: 585 tests passed,
  none failed or skipped. This includes popup pointer/focus/timer cases, preserved
  background redraws, preview/equipped weapon equality, explicit gear pins,
  ammunition, required protection, stacked magic and scoped worker progress.
- Real-item rendering spot checks passed for melee and ammunition strength,
  integer/fractional magic percentages, zero-column hiding and matching hidden
  item columns. The UI-only columns preserve the comparison fingerprint; the
  comparison algorithm change since 4.1.4 invalidates stale saved calculations.
- Character storage/schema, bank data and saved gear choices remain unchanged.
  A read-only Desktop snapshot records the installed EXE version and EXE/ASAR
  hashes for a final unchanged-baseline comparison. No live app input, launch,
  updater action, Desktop replacement or private Site deployment is performed.
- Pointer/foreground acceptance remains for the user's updater test. Artifact
  verification and publication passed as recorded below.

Publication passed: [GitHub v4.1.5](https://github.com/Lolager23/slayer-target-planner/releases/tag/v4.1.5)
targets `325e6d46bdf703b37ee22a8a3086f51898e938bf`. The 174.5 MiB Windows ZIP
passed CRC and all 1,821 application checksums. Clean-root layout, native/browser
parity, licences, metadata, EXE product version 4.1.5 and all 1,289 corresponding
source files passed. Local and uploaded ZIP SHA-256 match:
`6a74d8297c5a9585d56bd6fed80a542b3e4b85fc44060bcee3dc28574205fe41`.
The uploaded checksum-file digest also matches its local copy. The live latest
stable feed selects 4.1.5 with that ZIP digest for the existing 4.1.3 caller through
the application's update-feed parser. Final read-only checks confirm Desktop
EXE product version 4.1.3 and identical before/after EXE and app.asar hashes.
No user-side update action, app launch or Desktop replacement was performed.

[Behaviour, reproduced figures and limits](../features/gear-comparison-persistence.md).

## Gear comparison implementation before 4.1.5 — 24 November 2026

- Follow-up display addition: Melee STR, Ranged STR and Magic damage columns
  appear when non-zero bonuses exist, including hidden alternatives. Weapon
  columns include listed ammunition. Magic damage converts engine tenths to
  percent. Real-item rendering spot checks passed for melee strength, bolt
  strength, +5% and +0.5% magic damage, zero-column hiding and matching expanded
  columns. Build, TypeScript and all 8 popup checks passed again; this UI-only
  addition preserves the comparison calculation fingerprint.

- Build and TypeScript checks passed. All 59 focused popup, comparison, gear
  selection, whole-box and ammunition tests passed; the full suite was not run.
- Popups remain interactive below the table and across same-setup background
  redraws, while navigation, changed inputs and explicit dismissal still close.
- The exact Maxed Cerberus case reproduced Emberlight's fixed-loadout 7.363 DPS
  versus its equipped 8.427 DPS. Owned/assumed weapon rows now preview the same
  rebuild as selection, including off-hands and unpinned armour. Demonbane was
  already included. Previewing does not change the character or start master jobs.
- A cold 460-candidate Maxed melee comparison took approximately 20 seconds in
  its worker and reports percentage/current item; completed comparisons are cached.
- The focused tests include actual comparison-worker messages and deterministic
  popup/focus/timer simulations. Native pointer acceptance was not run. No release,
  Desktop replacement, live character change or Wiki request was performed.

[Behaviour, reproduced figures and limits](../features/gear-comparison-persistence.md).

## 4.1.4 release — 24 November 2026

- Production build and TypeScript checks passed. Complete suite: 570 tests passed,
  none failed or skipped. This includes normal-mode restart/rollback arguments,
  restore/show/focus before health, withholding health for an invisible window,
  single-instance reveal, real Windows helper parent-exit survival and the actual
  Electron-ASAR updater boundary.
- The application/calculation fingerprint matches 4.1.3. Character storage,
  calculation inputs and saved-character schema are unchanged.
- A read-only pre-release snapshot confirms that the Desktop EXE is 4.1.3 and
  records EXE/ASAR hashes for a final unchanged-baseline check. No live app input,
  update check, replacement or restart is performed during this release.
- Native foreground acceptance is reserved for the user's 4.1.3 → 4.1.4 test.

Publication passed: [GitHub v4.1.4](https://github.com/Lolager23/slayer-target-planner/releases/tag/v4.1.4)
targets `545c99627111dc18efad8ac45927637314dd9820`. The 174.5 MiB Windows ZIP
passed CRC and all 1,818 application checksums. Clean-root layout, native/browser
parity, metadata, licences and all 1,286 corresponding source files passed.
Local and uploaded ZIP SHA-256 match:
`5f4196c6c257f61855b0b4aaab3ec4c6f716d58a4c62786e5261ebab16f9bc72`.
The latest stable feed selects 4.1.4 and that digest for a 4.1.3 caller through
the application's update-feed parser. Final read-only checks confirm Desktop
EXE product version 4.1.3 and identical before/after EXE and app.asar hashes.
No live updater action, app launch/restart, Desktop file change, character-storage
replacement or private Site deployment was performed. The user's native restart
test remains outstanding.

[Behaviour and evidence limits](../features/updater-visible-restart.md).

## Visible-restart investigation before 4.1.4 — 24 November 2026

- Read-only diagnostics for the user's 4.1.2 → 4.1.3 attempt found `restart: true`,
  `installed`, a 4.1.3 health acknowledgement and the helper's still-running new
  app process. Its window handle/title and responding status were present. This
  establishes process restart, not successful foreground presentation; the user
  reported that the expected window did not reopen.
- The helper requested Hidden for the interactive app, and startup did not
  explicitly restore/focus it. The source correction uses Normal for updated and
  rollback app launches, restores/shows/focuses the window and acknowledges health
  only when visible and not minimised. Helper/bootstrap processes remain hidden.
- All 30 focused updater, IPC and real Electron-ASAR tests passed. Added lifecycle
  regressions use mocked Electron windows; real helper tests validate restart and
  rollback window-mode arguments at a mocked Start-Process boundary. Existing
  actual parent-exit, extraction and checksum fixtures passed.
- No live app input, Desktop replacement, new release or full-suite run was
  performed. Native foreground acceptance remains unverified.

[Behaviour, evidence and limits](../features/updater-visible-restart.md).

## 4.1.3 release — 23 November 2026

- Production build and TypeScript checks passed. Complete suite: 567 tests passed,
  none failed or skipped, including the real Windows helper acknowledgement,
  parent-exit, extraction/rollback, native IPC and real Electron-ASAR boundaries.
- Desert parchment adds a light cream/copper palette with green status accents.
  A disposable browser verified selection, rendering and persistence after reload.
  Checked body, muted, accent, selected-status, warning and error text contrast
  ratios range from 4.87:1 to 13.48:1. Existing theme choices remain available.
- The theme and application-version change preserve the calculation fingerprint
  from the local 4.1.2 baseline. Character storage/schema and saved character data
  are unchanged. The user will perform the actual 4.1.2 → 4.1.3 restart/update test.

Publication passed: [GitHub v4.1.3](https://github.com/Lolager23/slayer-target-planner/releases/tag/v4.1.3)
targets `4b7cce4440ef030a05a101abbd7e88072f5c818f`. The 174.5 MiB Windows ZIP
passed CRC and all 1,817 application file hashes. Native/browser parity, clean
root, licences, metadata and all 1,285 corresponding source files passed.
Local and uploaded ZIP SHA-256 match:
`c81003ffb365f579f2fd0fcb0e45818496a5107f649236b80365275ab34df414`.
The live latest stable feed selects 4.1.3 and that digest for a 4.1.2 caller through
the application's update-feed parser. No private Site deployment was performed.
The actual native restart/update test remains for the user.

## Local 4.1.2 updater test baseline — 23 November 2026

The user requested a manual local upgrade with the corrected updater, followed by
a newer published build with an extra theme for their own update test. Version
4.1.2 is the local baseline; 4.1.3 is the intended GitHub target. The 27 focused
checks below cover the corrected helper. Its assembled package passed clean-root,
native/browser parity, metadata, licences and 1,285 corresponding source checks
at `9cbdd2b2b664dd6a2fec7dd84ec4a7d1c85f28ec`. All 1,817 files and ZIP CRC passed;
the local baseline ZIP SHA-256 is
`41db892f1470ede7dcfac3c749707455b413737eb450029afe3d2ca95ef1d858`.
The old running 4.1.0 app was closed normally. The verified 4.1.2 baseline was
moved to `Desktop/Slayer Target Planner 4.1.2 - Windows`, with its one ZIP and
checksum under `share/`. All 1,817 installed file hashes, fixed helper presence,
EXE product version and sharing digest passed. Desert parchment is intentionally
absent from this baseline, providing a visible change after updating to 4.1.3.
Character storage was neither copied nor replaced. The superseded 4.1.0 app
distribution was recycled after verification; one Slayer app folder remains on
the Desktop. Computer Use was stopped with Escape during the attempt to launch
the new baseline, and no further app input was issued. Read-only process checks
confirmed that the new copy remains closed for the user to open. No successful
live 4.1.2 → 4.1.3 update is claimed.

## Restart/update investigation before release — 23 November 2026

- Local read-only diagnostics found a staged verified 4.1.1 ZIP and install job,
  no helper result/health record, and a still-running Desktop 4.1.0 process.
- Real Windows reproduction: detached Windows PowerShell returned zero without
  executing the command, for both piped and ignored standard streams. A direct
  attached helper executed but failed the additional real parent-exit regression.
- The corrected independent hidden Windows helper acknowledges its job/version
  and process identity before the app quits. Startup failure or timeout leaves
  explicit restart requests open and actionable. Stale handoff files are reset.
- 27 focused updater, native IPC and real Electron-ASAR checks passed. These
  include actual acknowledgement, validation refusal, fixture installation after
  the real launcher parent exits, retained synthetic character data and a bounded
  missing-acknowledgement regression. Existing extraction/rollback checks passed.
- The full suite was not run, no new release was made, and the user's running
  Desktop copy, staged update and live character storage were not changed.

[Cause, implementation and verification limits](../features/updater-restart-handoff.md).

## 4.1.1 release — 23 November 2026

- Production build and TypeScript checks: passed.
- Complete suite: 562 tests passed, none failed or skipped. This includes the
  Elemental amulet's Magic 59 boundary, hunt-badge selection, complete/empty quest
  imports, conservative defaults, preserved manual facts, Tonali and Konar skill
  gates, non-blocking warnings, progressive worker results and durable-cache
  protection for provisional 5 DPS tables.
- Prior focused local-browser verification covered the large selector, changing
  the current hunt to Hellhounds, continuing background progress and usable
  master tables before DPS completion. Native Windows interaction was not run.
- Character storage/schema remain unchanged. Imported characters use negative
  assumptions for omitted quests and unresolved facts; known hard requirements
  remain enforced. The policy is included in combat cache identity.
- The existing Desktop application and live character storage are intentionally
  untouched. This release is prepared separately in ignored project build space.

Publication passed: [GitHub v4.1.1](https://github.com/Lolager23/slayer-target-planner/releases/tag/v4.1.1)
targets `fd307b058070bf0466e2a3ec82c0e33c177ccb4d`. The 174.5 MiB Windows ZIP
passed CRC and all 1,816 application checksums. Clean-root layout, native/browser
asset parity, all 1,284 corresponding source files, licences and EXE product/file
version 4.1.1 passed. Local and uploaded ZIP SHA-256 match:
`b55a3f53a443694c88eb53a22ffec6fd1481b4fe4d85af4b68933a1fa57a5274`.
The live latest stable GitHub feed selected 4.1.1 and that digest through the
application's update-feed parser for a 4.1.0 caller. This was a read-only feed
check; no updater download/install, Desktop launch/replacement, private Site
deployment or live character-storage operation was performed.

[Behaviour and focused verification](../features/import-progressive-planning.md).

## 4.1.0 release — 22 November 2026

- Production build and TypeScript checks: passed.
- Complete suite: 552 tests passed, none failed or skipped. This includes
  2,062 rendered creature-form/location combinations, all 375 canonical location
  reviews, reproducible retained-source generation, alias handling, hard quest
  and stat gates, guild exteriors, alternate entrances, manual restrictions,
  existing Maxed characters, rendered source notes and correction links.
- Regression coverage verifies that source-excerpt data contributes zero bytes
  to the production worker, while compact entrance rules remain included.
- Stalker Den, Tonali Cavern, Shaman Caves, Wilderness GWD, Scorpia and Ferox
  route/access corrections are described in the feature record. The existing
  creature audit now has 103 derived entries and 64 special method confirmations.
- Character storage and backup schema are unchanged. Known facts and deliberate
  overrides are retained; Maxed assumes new ordinary routes when no choice exists.
  Changed rule fingerprints invalidate earlier saved calculation results once.
- Cached primary sources were reused; missing references were fetched through
  spaced, sequential MediaWiki API batches. Builds and selections make no requests.
- Source inspection and automated rendering do not establish interactive UI or
  in-game route acceptance. Temporary boosts, supplies, untracked destination
  steps and special encounters retain the qualifications in the source notes.

Publication and Desktop replacement passed. GitHub v4.1.0 targets
`265f32fcf33696fc40da7953f6e41f0c3bf4a51e`. The 174.4 MiB ZIP passed CRC,
all 1,811 application file hashes and parity with 1,279 corresponding source
files. The verified local/published ZIP SHA-256 is
`f577be28ab6848ad2383cc356a2ca08d68e9a057d5411ce7b8435b8b4a54fd29`.
The owner-only private Site deployed the same release revision successfully
(deployment `appgdep_6b0368ca76788191b35e4db9953818e6`).

After the user closed 4.0.1, the verified package was moved to the Desktop as
`Slayer Target Planner 4.1.0 - Windows`, with the exact published ZIP/checksum
under `share/`. Installed hashes, source parity and EXE product version passed.
The packaged updater was loaded from that actual Desktop ASAR in the pinned
Electron runtime with disposable data. It selected live v4.1.0 and its digest for
4.0.2, and reported up to date for 4.1.0 without the extraction error. This did
not download or install a future version and did not run the main user window.
The superseded 4.0.1 Desktop folder and duplicate 4.0.2 packaging artifacts were
removed; live character storage was neither copied nor replaced. One Slayer
application folder remains on the Desktop.
[Scope and maintenance](../features/location-route-reviews.md).

## 4.0.2 release — 22 November 2026

- Production build and TypeScript checks: passed.
- Full suite: 541 tests passed, none failed or skipped. Coverage includes the
  real Electron ASAR regression, Windows extraction/rollback, all 167 reviewed
  creature gates, custom characters, strict Konar planning and named warnings.
- Two older tests expected Cow calves to retain a generic confirmation. Their
  replacements verify derived ordinary access, deliberate restricted-account
  exclusions and genuinely unconfirmed Bryophyta methods.
- 100 ordinary creature gates derive access. The 67 special method checks retain
  named explanations; actual quest/skill/location restrictions remain enforced.
- Calculation fingerprints change with the access rules; character storage and
  schema remain unchanged. No character data was rewritten for release preparation.
- The updater validates app.asar through Electron original-fs. The real Electron
  test loads the updater/helper from a packaged ASAR against disposable data.
  4.0.0/4.0.1 copies need a manual upgrade to receive this correction.
- The broader review of every guide location/travel route remains pending outside
  this bugfix; generic/unreviewed routes are not relabelled as reviewed.

Publication passed: GitHub v4.0.2 targets cb675b610d0bedc3f29fdb42b6ecc3cc14b0611b;
its latest stable ZIP digest matches
`bdecf9c81bca4a29a6b47bacae4a1f1b9dcc7a56583ed11dea6a4c786acf5222`.
The 172.9 MiB ZIP passed CRC and all 1,482 application checksums; the clean
distribution includes 950 corresponding source files matching that revision.
The packaged updater was loaded from the actual release ASAR in the real pinned
Electron runtime against disposable data, selected the live 4.0.2 feed/digest
for 4.0.1, and reported up to date for 4.0.2 without the false extraction error.
This check did not download/install a future version or interact with live characters.
The owner-only private Site deployment succeeded for the same release revision
(deployment appgdep_6b03602a28b08191b059534bd310671d). Desktop replacement is waiting
for the running 4.0.1 app to close. No interactive UI acceptance is inferred from
automated tests.

## 4.0.1 release — 22 November 2026

- Production build and TypeScript checks: passed.
- Full suite: 530 tests passed, none failed or skipped. This includes the new
  cache-stall, late-response, cancellation, stalled-write, progress coalescing,
  prepared task-recording and worker block-review regressions.
- The prior focused browser check recovered from a deliberately stalled database
  while the all-gear calculation ran, and navigation/block explanations remained
  interactive. See [the feature record](../features/ui-responsiveness.md).
- Worker calculation fingerprints invalidate the old plan shape once; the version
  bump alone does not change the worker fingerprint. Character storage and schema
  stay unchanged.
- The Windows distribution uses the clean runtime/documentation/source/share
  layout introduced in 4.0.0. Release packaging verifies corresponding source,
  native/browser asset parity, all file hashes, ZIP CRC and the published digest.

Native production acceptance passed after publication: the bundled 4.0.0 Windows
helper installed the exact 4.0.1 ZIP, launched the new EXE and received its actual
4.0.1 window-ready acknowledgement. All 1,474 installed file checksums, corresponding
source, EXE metadata and the sharing ZIP matched. The Desktop has one 4.0.1 folder,
with its ZIP/checksum under share/. The verified old application/rollback copy and
duplicate packaging artifacts were recycled as requested; live character storage
was reused and was not replaced.

Windows UI control was stopped before the in-app download action, so the installer
received the local ZIP whose hash matched GitHub's published asset digest. This
verifies real installation/relaunch/startup, not an end-to-end UI-mediated download.
The anonymous live release feed selected the correct version, asset and digest.


## 4.0.0 release — 22 November 2026

- Production build and TypeScript checks: passed.
- Complete regression suite: 524 tests passed, none failed or skipped. This includes
  the updater, persistent calculations, Eclipse burn, travel/access derivation,
  gear/hunt/strategy regressions and retirement of the migrated workbook starter.
- The release check found and fixed over-invalidation of combat results by dormant
  ordinary-area overrides. Special access confirmations still invalidate them.
- Windows helper tests performed real extraction, checksum verification, folder
  replacement and rollback in disposable fixtures using the new organised layout.
  Restart/process-health boundaries in these tests are mocked.
- The packaged native 4.0.0 window opened with Maxed selected and the existing
  custom characters present. Final Settings interaction was interrupted, so its
  links are checked in the packaged UI/source rather than claimed as clicked.
- Distribution verification checks the clean root allowlist, native and browser
  asset parity, corresponding source revision/files, licences and update metadata.
  ZIP creation verifies every archived file hash and its CRC.
- Obsolete local build/diagnostic copies and the Slayer backup folder were moved
  to the Recycle Bin. Live character storage was preserved. Artwork caches remain
  to avoid unnecessary repeat Wiki requests; previous source revisions remain in Git.

The actual future-release production auto-upgrade remains untested until a newer
GitHub release exists. 3.x copies require this one manual 4.0.0 replacement.
Native observation does not establish operation on another Windows computer.

Historical evidence lives in [docs/verification](.), beginning
with the [initial release](initial-release.md). Feature-specific
evidence and limitations remain in [docs/features](../features).
