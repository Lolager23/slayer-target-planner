# Fresh-user usability review fixes

Unreleased, 4 December 2026. Based on an independent UI-only review of 4.2.0.

## Fresh-start follow-up — 5 December 2026

The second independent review started with empty storage and completed the setup
wizard and all eight tutorial lessons. Its five main findings are addressed:

- Manual setup has a direct entry on the first page and a Continue action at the
  top. Access setup starts with a chosen master's unanswered facts, one at a
  time. Its task pool, target variant and configured completion methods determine
  the questions; known closed or blocked assignments do not add questions. Quest
  gates ask for their owning quest. The full account checklist is optional and
  collapsed. A clearly labelled conditional preview opens the planner without
  granting quests, purchases or access. Known unmet requirements still apply.
- Worker redraws coalesce and wait for active editors, open native menus and
  pointer interactions. Closing a modern Chromium select allows results to
  refresh without requiring blur; older browsers retain a focused select until
  blur. Progress has reserved space, full text on hover, a stable cancel button
  and an explicit provisional label. Cached-result redraws use the same guard.
- Kill and drop goals put the full-goal forecast ahead of offer statistics. The
  heading repeats the requested creature/quantity or drop. Before simulation it
  asks for a forecast; it does not present offer time as completion time. Master
  ranking remains analytical; a forecast evaluates that master's selected goal.
- Tutorial skip lists have no inner vertical scroller, expanded cards do not
  stretch neighbouring card borders, and the lesson action stays at the bottom
  of the viewport. Gear comparisons use one scrolling panel; individual defensive
  columns are optional while DPS, offensive bonuses, prayer and relevant defence
  remain visible. Detail text and expansion markers are larger.
- Partial skips now explain a once-per-new-offer roll from 1 to 10,000, its cutoff,
  and the recorded point/reserve/setup budget. The instructions explicitly say
  not to reroll the same offer. Mortimer's multiple choices and actual modifiers
  still need the pending-offer simulation; the frequency is a long-run policy,
  not a promise that every offer should be skipped.

Manual combat level now derives once all seven combat skills are supplied.
Explicit combat-level overrides and legacy recorded levels are preserved; clearing
the field restores automatic mode. The optional mode flag survives backups.
Newly completed quest controls in the full setup checklist remain for that visit.

Focused verification uses Node 24.22.3, build and TypeScript. New regressions cover
master-specific questions, closed pools, quest ownership, conditional labels,
native menus, pointer holds, browser timer receivers, stable progress controls,
combat derivation/overrides, goal labels, partial-skip implementation and scrolling.
An isolated browser check confirmed manual setup (17 focused questions rather
than the expanded 146-fact checklist in that scenario), derived combat level,
conditional preview, a kill-goal change during live combat work, and the final
200-Gargoyle forecast beside its secondary offer estimate. The preview caught and
reproduced a native timer receiver error; the corrected preview had no browser
errors. These are UI checks, not independent validation of forecast mathematics.

The full release suite and packaged Windows checks were not run. Calculation
fingerprint, published version and personal Desktop data are unchanged.

| Finding | Change |
| --- | --- |
| Navigation lost the user's place | Scroll and disclosure state are remembered per character and view. New setup steps start at the heading. Worker refreshes retain the current editor and position. Requirement actions focus and highlight the exact quest, reward or skill control. |
| Headline estimate was detached from a finite-point forecast | The recommended-master card now offers **Forecast with your current points**, showing that master's simulated median, session success interval and unfinished trials beside the stationary estimate. Full results remain available through a direct jump. |
| Recommended and selected masters were confusing | The selector says **Viewing strategy for**. The recommendation names the currently viewed master and offers **Use recommended master**. A forecast selects the master it simulates. Results arriving after a master switch stay attached to their originating master. |
| Wizard checkmarks overstated completion | Navigation no longer grants completion checkmarks. Import status depends on an applied import, with an explicit manual-setup label otherwise. Readiness counts all 18 skill fields used in setup, including noncombat requirements, and shows combat level separately. Hunter is now included in the wizard as well as Account & access. |
| Personalised preparation was hard to reach | **Prepare this hunt** explicitly transfers the chosen hunt creature, method location and style to the guide without editing the character or hunt. Sticky shortcuts jump to owned gear, locations, trip kit and stats. Owned gear appears before example loadouts. Ordinary guide navigation continues to preserve its independent creature selection. |
| Example stat labels contradicted DPS inputs | Equipment examples are labelled as mid-level/high-end equipment calculated at the active character's levels. They no longer claim to calculate with 99 stats. |
| Slayer Tower directions and location feedback were unclear | Tower arrival options now continue to the Bloodveld room or task-only basement. The route strip uses an available arrival option. Choosing a location highlights its confirmation in place instead of jumping up to the setup. Combat-area disclosures spell out single-way, multicombat, singles-plus and mixed rules. |

Slayer Tower directions were checked against the [Tower](https://oldschool.runescape.wiki/w/Slayer_Tower), [Bloodveld](https://oldschool.runescape.wiki/w/Bloodveld) and [Slayer ring](https://oldschool.runescape.wiki/w/Slayer_ring) references. No bulk Wiki crawl was performed. Room-specific directions were added for the reported Tower case; this is not a new audit of every location's walking directions.

## Smaller-findings follow-up — 5 December 2026

The smaller findings from the character-import review now have a complete pass:

- Gear-container notes are grouped under expandable filename summaries with gear
  and teleport counts. Repeated details stay available; missing account identity
  remains visible once, and general quest/level warnings remain outside disclosures.
- Tutorial tables, strategy labels, skip explanations and comparison CSV headers
  use average-wait/long-run wording instead of stationary-model jargon.
- Saved gear methods name their style and location before results arrive. Explicit
  and fastest-available choices show **Selected**. Viewing another location offers
  an apply action rather than falsely marking that location selected. Legacy
  assignment methods only supply the label when they match the viewed variant.
- Loading equipment reserves a metrics region. Background redraws preserve a
  visible reading landmark or focused main control when earlier content grows or
  shrinks. Route changes and user actions keep their existing navigation rules;
  a missing landmark safely falls back to the saved scroll position. No additional
  planner or gear calculations run for this presentation behaviour.
- Supporting gear/comparison copy is larger, with the wider numeric columns from
  the import follow-up retained. Selected styles also have a visible card border.

Build, TypeScript and 136 focused regressions passed. A localhost component preview
used the production renderers, stylesheet and view-preservation code with synthetic
data. File-note expansion and explicit/automatic style feedback worked. During
result growth/shrinkage, its location reading landmark stayed within 0.2 pixels of
its original screen position. Import and gear views had no horizontal document
overflow at a 420-pixel viewport. The preview console had no errors; its temporary
viewport was reset and the tab/server closed. Displayed DPS was an illustrative
fixture, not an independently validated combat result or a new full-app review.

Calculation fingerprint, published version, Desktop copy and personal data remain
unchanged. The full release suite and packaged Windows checks were not run.

## Character-import follow-up — 5 December 2026

The fourth independent review used a real RuneLite export in isolated storage.
Its five main findings are addressed:

| Finding | Change |
| --- | --- |
| Unexported points became zero and were described as supplied | Account import preserves unknown balances, real zero balances, recorded streaks and Mortimer progression. Setup explicitly identifies unedited zero streaks as starting assumptions. Readiness requests current Slayer points when blank. |
| Offered-task advice answered using future block purchases | The lookup uses recorded blocks and the current balance, with no proposed setup purchase deducted. Future block suggestions appear separately. Already recorded blocks prompt an in-game list/master check; they do not claim to cancel an existing assignment. Unaffordable skips fall back to completion advice; unknown balances request entry. |
| Omitted quests and unrecognised records were confusing | Setup and Account & access consistently distinguish unknown pre-import quests from omitted post-import quests, which count as not started. Unmapped started/completed names are listed before and after applying an import, with their conservative effect and a correction link to a verified quest-point total. This override changes block allowance, not quest access. |
| Kraken's excluded styles suggested a broken gear import | Encounter-specific reasons appear before bank/weapon troubleshooting. Excluded style cards are collapsed without empty equipment diagrams. Kraken distinguishes unreachable Melee from reduced Ranged damage; Magic remains supported. The same mechanism covers existing encounter style restrictions. |
| Sailing-derived DLP appeared confirmed | Travel says **Show enabled travel**, with a separate **Enabled by assumption** group. Available routes retain assumption badges and explanations. DLP still defaults to enabled at the requisite Sailing level, with manual overrides and network requirements retained. |

Container import warnings now identify their filename and container. A saved gear
style says **Selected**. Long-run wording replaces the reported stationary-model
jargon in the main summaries. Combat coverage reserves space before plans arrive;
supporting setup/gear text is larger and comparison columns have more room.

The worker retains the recorded-block scenario it already computes for proposal
comparisons. Lookup redraws and searches reuse it, with no synchronous planner or
gear search. A stale or missing recorded-block scenario displays a waiting message.
Offer rolls use this same scenario and current balance. The proposal, character
facts, points and task history remain unchanged by looking up an assignment.

An existing recorded zero is preserved: import cannot distinguish an earlier
default from an intentional balance. Users should enter their real balance and
streaks. Unrecognised quest names still need reviewed reward metadata or a verified
manual total; no reward mapping is guessed. There is no weapon-damage formula
change. The worker build signature changes so saved plans regenerate with the
recorded-offer scenario and revised encounter reasons.

Build, TypeScript and 178 focused tests passed. The final small presentation
changes also passed a focused rerun. Native Windows verification used newly empty,
isolated storage: automatic discovery, review and import of the six core export
files; blank/red Slayer points; precise readiness guidance; named quest/container
warnings; separate DLP assumptions; and the quest-point correction link visibly
highlighting its field. Gear/task behaviour is covered by the regressions, not a
claimed second complete native tutorial/hunt walkthrough. A synthetic profile
picker check was abandoned when native dialog automation could not reliably enter
the filename. The verification instance was closed; personal Desktop data, source
exports and the independent review instance were untouched. No release or full
release suite is included.

## Clean-start follow-up — 5 December 2026

The third independent review found six remaining usability problems:

| Finding | Change |
| --- | --- |
| The recommended master overshadowed the selected master's completed forecast | The main summary now follows the selected master, its saved preparation and its own forecast. A different analytical recommendation appears in a separate alternative card. |
| Manual setup looked like a large mandatory checklist | Combat and Slayer levels remain visible; additional skills and global completeness totals are collapsed. Readiness names the precise missing point field and shows questions for the chosen master. Missing facts remain unknown. |
| Conditional preview unexpectedly left setup | The action explicitly says it saves and leaves setup. A planner reminder names the saved step and offers one-click resume. |
| Task decisions, forecasts and location selection were hard to reach | Offered task and Forecast shortcuts jump directly to their sections. Location selection is beside the title; secondary travel options and caveats stay collapsed when selecting a location. |
| Partial skips required an external random roll | Each partial-skip task has an in-app once-per-offer roll and a clear Skip or Complete result. The result checks current points, reserve and planned block costs. Recording a task remains a separate action. |
| Compact mode still hid the immediate decision | Target, selected master, points, forecast and offered-task action appear first. Policy explanations and preparation details are collapsed. Conditional previews retain a visible warning. |

The welcome screen also explains that the planner compares obtaining matching
Slayer tasks before preparing gear and travel.

Offer rolls use uniform cryptographic draws over 1–10,000 and persist in a bounded
local cache scoped to character, master, assignment and latest recorded task.
Redraws, policy changes and restarts retain the original roll. Recording a task
advances the scope; **New offer — clear this roll** explicitly starts another.
The app cannot independently detect a newly offered in-game task. A changed
policy or point balance can change the advice while preserving the same draw.
Unavailable storage falls back to the current session. Neither rolling nor
clearing a roll spends points or records tasks. Mortimer's multiple choices and
modifiers still require the full pending-offer simulation.

Build, TypeScript and 137 focused tests passed. An isolated browser check covered
manual setup and precise quest-point guidance, preview/resume at Access & quests,
a selected Nieve forecast separate from the Krystilia alternative, a stable
Trolls partial-skip roll with unchanged points, compact mode at 420 × 620, and
Slayer Tower location selection without expanding caveats. The preview reported
no browser errors. These checks do not independently validate forecast mathematics.
Calculation fingerprints, version, releases and personal Desktop data are unchanged.
The full release suite and packaged Windows validation were not run.

## Verification and limits

Build, TypeScript and focused regressions passed. New regressions cover truthful
manual setup status, noncombat missing fields, explicit hunt-to-guide transfer,
gear order and labels, forecast identity and uncertainty, exact requirement links,
Tower arrival/room directions, per-view scroll/disclosures and worker refreshes.
See the current count and command in [the verification record](../verification/history.md).

In an isolated localhost preview, a synthetic character exercised first-character
setup, step transitions, incomplete readiness, the hunt preparation shortcut,
gear/location section jumps, a missing-points correction link and a 100-trial
forecast. The median and session probability appeared on the recommendation.
A missing Fremennik Exiles route requirement opened its exact quest selector,
scrolled it into view and highlighted it. The initial visual check caught a jump
centering a tall section; jumps now align the heading below the shortcut bar.

The preview used separate browser storage. No Desktop character data was edited.
The full release suite, packaged Windows validation and in-game route acceptance
were not run. No version bump, publication or Desktop replacement is included.
