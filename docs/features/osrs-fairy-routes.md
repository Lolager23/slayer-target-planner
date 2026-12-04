# OSRS fairy-ring corrections — 4.2.0

Included in 4.2.0. See [release acceptance](../verification/4.2.0.md) for the
full-suite and packaged-artifact results; implementation-stage notes below retain
their original verification scope.

BJQ is unused in [OSRS's fairy-ring list](https://oldschool.runescape.wiki/w/Fairy_rings#Unused_combinations).
The repairable Ancient Cavern BJQ destination belongs to
[RuneScape 3](https://runescape.wiki/w/Fairy_ring), and was incorrectly included in
the authored travel settings and route recommendations. It has been removed from
both. The retained OSRS Ancient Cavern source (revision 15358063) describes the
Games necklace to Barbarian Outpost, then south to the Baxtorian Falls whirlpool.
The guide now recommends that route and an explicit walking/whirlpool fallback.
Both retain the actual Barbarian Training entrance requirement.

The same review found a separate paid CIS activation setting. OSRS removed that
payment on 10 January 2024, as recorded in the retained fairy-ring capture and its
[change history](https://oldschool.runescape.wiki/w/Fairy_rings#Changes). CIS now
uses ordinary fairy-ring network access without a separate destination toggle.

The active travel catalogue contains 36 options. Older characters with either
retired setting load normally: validation removes only `fairy-bjq` and `fairy-cis`
from travel overrides/learned destinations, preserving all valid travel settings,
character data and bank contents. Unrelated unknown IDs and invalid values still
fail validation. Original retained source captures are unchanged.

Build and TypeScript passed on 4 December 2026, with 45 focused travel, location,
onboarding and persistent-calculation tests. Regression checks scan recommended
routes for every supported guide creature for BJQ, exercise the real entrance
gate and Games necklace availability, verify CIS with just network access, and
round-trip legacy travel choices without losing other data. The travel data
version and calculation fingerprint changed, invalidating old calculated results
when this build is used. Full suite and native user acceptance were not run.
No release, push, Desktop replacement or live character-data edits were performed.

## DLP Sailing assumption

DLP now defaults to unlocked at 87 Sailing, assuming the player has made the first
Grimstone visit. Levels below 87 or an unknown level do not auto-grant it. The
normal fairy-ring network requirement still applies, and an explicit manual No
continues to override automatic detection. The level-based assumption itself does
not write a manual/learned unlock or reset saved choices.

Imported Sailing levels immediately resolve the destination and hide its card
from the unanswered travel list; Show confirmed travel keeps it reviewable. Route
notes and the Settings explanation identify this as an assumption. The threshold
matches the existing Grimstone entrance rule. Travel data is 2026-12-04.2.

Build and TypeScript passed; all 48 focused checks passed, including the 86/87
boundary, unknown levels, imported levels, route availability, setup visibility,
manual No and quest/network gates. The calculation fingerprint changes for this
rule update. Full suite and native acceptance not run; unreleased, with no Desktop
or live character-storage changes.
