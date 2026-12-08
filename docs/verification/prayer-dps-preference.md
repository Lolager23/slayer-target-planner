# Prayer bonus DPS preference

Verified 8 December 2026, stacked on the creature spell-selection increment.

Settings > Combat and timing exposes a per-character DPS value per prayer bonus.
It defaults to 0 for existing and new characters, accepts decimals from 0 to 100,
and survives character export/import. No prayer equipment is inferred as owned.

The recommendation objective is actual aggregate DPS plus total setup prayer
multiplied by the configured value. Thus a swap gaining 8 prayer at 0.05 can lose
up to 0.4 DPS; swapping from an existing prayer item uses the net prayer gain.
For an equal preference score, higher prayer wins before the existing sustain tie
breakers. At zero, existing recommendation and armour fallback behaviour remains.
For stacked attacks the DPS allowance uses aggregate throughput units.

The bounded search retains high-prayer alternatives alongside its offensive and
specialist candidates and applies the objective during weapon screening, slot
passes and finalist selection. Armour completion cannot undo the preference by
reducing the score. Existing owned/usable gear, ammunition, spell choices, pins
and automatic creature/location protection remain in force. This remains a bounded
search, not proof of a global optimum or a prayer-duration/potion-cost model.

Comparisons show a separately sortable preference-score column only when enabled.
Prayer totals include the entire candidate setup; the Prayer item-bonus column
retains its meaning. The numeric DPS and kill-time engine outputs are never inflated
with the preference. Calculated hunt timing uses the actual recommended equipment.
Strict-upgrade filtering additionally requires no worse preference score before
hiding a compared setup. A settings change invalidates cached combat and timing
results through the existing combat-settings identity.

Build and TypeScript checks passed. Across successful affected runs, 71 distinct
tests passed in prayer-preference, armour-fallback, gear-comparisons,
gear-comparison-sorting, gear-item-actions, strict-upgrade-review,
creature-spell-selection and required-gear-overrides. Tests used the pinned Electron
Node 24.22.3 runtime with concurrency 4. Five isolated Windows renderer checks
passed, including numeric settings validation and separate sortable score/DPS
columns. Real gear tests cross the Proselyte/Fighter torso threshold, include the
exact boundary, preserve actual damage/kill-time loss, and retain pinned gear and
Basilisk Knight protection. Decimal settings, negative/non-finite/out-of-range
imports, old defaults, persistence, cache identities and strict-filter safety are
covered. The zero-preference strict-upgrade audit regression also passed.

Full release suite and packaging were not run. No installed Desktop copy, real
character data, production deployment or release was changed.
