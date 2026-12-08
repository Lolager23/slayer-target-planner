# Elemental amulets and raid spell unlocks

Implemented on `codex/elemental-spell-unlocks`, stacked on PR #7. Investigation
and affected-area verification performed 8 December 2026. The pinned engine is
unchanged (`3da927f4280c73154fa59e4e90eb374af5123d32`).

## Elemental amulet calculation check

The +2 calculation already existed in `BaseCalc.hasMatchingElementalAmulet` and
`PlayerVsNPCCalc.getPlayerMaxMagicHit`. It applies to the matching standard
element, before percentage damage and weakness adjustments, and adds to Chaos
gauntlets for bolt spells. Elemental amulet covers all four elements. Powered
staves, Ancient Magicks and demonbane spells receive no elemental amulet boost.

The reproducible defect was the application's bounded slot shortlist: it kept
eight necklaces ranked by raw stats, plus selected special effects. Elemental
amulets have zero visible magic damage %, so Maxed's large gear pool removed them
before their base-hit effect was calculated. Against an ice giant, the original
automatic result used Occult/Fire Surge at 63 max hit and 13.057 DPS; a direct
amulet swap in the same setup gave 13.677 DPS. Fire giants and frost dragons
reproduced the same missed-upgrade problem.

All five amulets now survive magic slot shortlisting. Four component amulets
also lacked reviewed equipment requirements; they now use the same 59 Magic
equip gate as Elemental amulet. Their altar Runecraft requirements are creation
requirements, not additional wear gates. Requirement audit coverage increases
from 2,078 to 2,082 of 2,222 ordinary combat candidates (140 remain unreviewed).

Primary game-reference equipment pages checked:

- [Elemental amulet](https://oldschool.runescape.wiki/w/Elemental_amulet)
- [Amulet of air](https://oldschool.runescape.wiki/w/Amulet_of_air)
- [Amulet of water](https://oldschool.runescape.wiki/w/Amulet_of_water)
- [Amulet of earth](https://oldschool.runescape.wiki/w/Amulet_of_earth)
- [Amulet of fire](https://oldschool.runescape.wiki/w/Amulet_of_fire)

These were verified through indexed page contents; direct page access was not
available. No bulk Wiki scraping or access-control bypass was used.

## Fractured Archive fragment unlocks

The pinned engine already supports four fragment buffs in `types/SpellMax.ts`,
but the application supplied `false` for every one. The adapter now supplies
independent character confirmations for whispering wind, deep water, living
earth and burning fire. Each consumed fragment adds +2 base hit to its matching
element. Bank ownership and quests do not prove consumption. Imports preserve
these confirmations, and prayer settings do not disable their permanent effect.

Controls appear in Settings, Account & access and the setup wizard beside other
combat unlocks. Normal characters default off. Fresh Maxed assumes all four on;
existing built-in Maxed profiles gain only missing flags, preserving explicit
false values and custom character data. Settings always allows correction of a
confirmed flag. Account/setup follow the completed-access display preference.

Damage notes identify active amulet and fragment effects. Cache identities and
the rebuilt worker version prevent old combat/plan results from hiding changes.
Calculated hunt timing consumes the resulting DPS and expected kill time;
measured/manual timing priority is retained.

[Jagex's raid reward description](https://secure.runescape.com/m=news/the-fractured-archive---everything-you-need-to-know?oldschool=1)
confirms that fragment base damage benefits from magic damage and elemental
weakness. [Elemental fragments](https://oldschool.runescape.wiki/w/Elemental_fragments)
documents the individual consumed upgrades.

Example after the fix, using Maxed's full gear search against an ice giant,
magic/prayer approach, prayers and potions off:

| Fragment assumptions | Selected neck / spell | Max hit | DPS |
| --- | --- | ---: | ---: |
| All off | Amulet of fire / Fire Surge | 67 | 13.884 |
| All on | Amulet of fire / Fire Surge | 71 | 14.713 |

The full search can re-optimise other slots, so these rebuilt results are
distinct from the original one-slot swap above. The component amulet and
Elemental amulet have equivalent damage for that one matching element.

## Verification

Passed `npm run build`, `npm run typecheck` and the offline requirements audit.
Electron Node 24.22.3, `--test --test-concurrency=4`, ran:

```text
tests/elemental-spells.test.cjs
tests/equipment-requirements.test.cjs
tests/maxed-profile.test.cjs
tests/bank-combat.test.cjs
tests/weapon-audit-fixes.test.cjs
tests/strict-upgrades.test.cjs
tests/combat-cache.test.cjs
tests/persistent-calculations.test.cjs
tests/fresh-start-usability.test.cjs
102 passed, 0 failed
```

A subsequent regression for the older Maxed gear-assumption migration passed
with the elemental and Maxed test files: 18 passed, 0 failed. There are 103
distinct affected checks in total. Coverage includes every standard spell
tier/element and component amulet, matching/mismatching fragments, prayer-off
behaviour, additive Chaos gauntlets, damage %, Slayer, weaknesses and tomes,
unaffected spell families, DPS/TTK, crowded banks, requirement boundaries,
validation/imports, Maxed migrations, cache keys and calculated hunt timing.

Brave on isolated `127.0.0.1:4190`: Maxed displayed all four consumed-fragment
cards enabled. Turning off burning fire remained off after reload; no browser
errors were reported. Real website and desktop characters were untouched.

Full release suite, Windows packaging and live game acceptance: not run. No
merge, release, desktop replacement or production deployment is included.
