# Repeatable Slayer methods — 4.2.0

Included in 4.2.0. See [release acceptance](../verification/4.2.0.md) for the
full-suite and packaged-artifact results; implementation-stage notes below retain
their original verification scope.

The complete 167-entry creature-access audit now contains 164 derived rules and
three excluded quest encounters. None requires a separate repeatable-method
confirmation. [The audit table](../reference/creature-access-audit.csv) records
every disposition, location, preparation note and retained source revision.

Repeatable methods assume the player prepares entry items, fees, spellbooks,
reanimation heads/runes, bait, tokens and suitable weapons. These assumptions do
not assert that an import verified the supplies. Known Slayer, quest and area
requirements remain authoritative; missing facts about genuine hard requirements
keep their existing policy. Partial quest-stage routes remain area facts.

The mixed-boss completion-method flag also defaults to Yes in normal planning.
It no longer invalidates an otherwise usable master. Mixed-boss rolls still need
appropriate full-encounter timing; individual boss secondary-roll probabilities
are outside the model. Likewise Jad/Zuk wave progression is preparation, and their
HP does not represent the whole run.

## Shades and entry preparation

Phrin, Riyl, Asyn, Fiyr and Urium shades follow completed **Shades of Mort'ton**,
including its imported quest state. Keys remain preparation notes, with no five
additional creature toggles. Loar shades outside the catacombs keep ordinary town
access. The retained [Shade Catacombs source](https://oldschool.runescape.wiki/w/Shade_Catacombs)
describes the quest and key requirements.

Wilderness boss diary/fee prerequisites and the Inferno cape unlock are explicitly
assumed prepared, rather than creating unimportable confirmation blockers. Their
requirements and PvP/full-wave caveats remain in the guide. This import does not
verify Wilderness diary tiers or a sacrificed cape. Melzar's Maze follows a started
Dragon Slayer I quest, with the key and door route assumed prepared. Restricted
accounts can still disable these areas.

## Excluded quest fights and saved characters

Dad, Arrg and the Ice Troll King are excluded from live hunt/guide choices. The
retained creature captures identify their quest fights and Nightmare Zone rematches;
the rematches are outside ordinary Slayer planning. Eldric the Ice King and Branda
the Fire Queen remain: they are repeatable Royal Titans bosses. Pit scorpions,
Undead ones, reanimations and summoned/trap-spawned alternatives also remain.

Historical IDs, sources, gear choices and task records are retained. Loading an old
character changes a selected quest-only target to the assignment's ordinary
variant and resets its method timing. Variant-specific quest timing overrides are
removed; named method/hunt presets are normalised and migration notes are added.
Character identity, bank, points and history are preserved. Unknown unrelated IDs
still fail validation. The source object is never mutated during import.

Normal Account & access and setup views omit the empty special-confirmation
section. Restricted-account mode exposes manual creature restrictions; legacy No
flags become relevant only in that mode. Dormant creature flags no longer
invalidate underlying combat caches. The calculation build fingerprint changes
for the new eligibility rules, invalidating older results when this build is used.

## Verification

Production build and TypeScript passed on 4 December 2026. All 151 affected tests
passed, including all 164 derived rules with legacy No flags, all six masters
offering hellhounds, imported shade states, genuine quest/Slayer failures, named
warnings, exclusion/picker parity, old-character migration, saved hunts/history,
restrictions, cache persistence and offline regeneration. Wiki source captures
were reused; generators made zero network requests. Two supplementary search
batches cross-checked shade access and quest/summoned encounters without a new
bulk Wiki capture.

The full release suite and native user acceptance were not run. No release, push,
Desktop replacement or live character-storage changes were performed.
