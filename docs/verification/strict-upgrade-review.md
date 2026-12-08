# Full strict-upgrade policy review

Reviewed 8 December 2026 against `0d51775` and the pinned combat engine
`3da927f4280c73154fa59e4e90eb374af5123d32`. This covers the entire former
allowlist: 385 item IDs, including cosmetic variants and entries already excluded
from ordinary combat. It is not an assertion that every equipment item in the
game is plain stat gear.

## Findings and fixes

| Finding | Before | Resolution |
| --- | --- | --- |
| Attack reach omitted | Shortbow was a strict upgrade over Longbow: better speed/weight, identical attack stats, but less reach. | Separate reviewed shortbow/longbow reach groups. One cannot hide the other. Same-reach ordinary tier upgrades remain eligible. |
| Utility items treated as plain stats | Barrows gloves could hide Cooking and Goldsmith gauntlets. Dramen staff was also eligible despite fairy-ring/quest utility. | Remove all three from both sides of the stat-dominance relation. Keep their usable bank and comparison entries. |
| Special-attack weapons admitted | Magic shortbow, Magic longbow and Rune claws qualified as plain stat gear. | Keep them visible and out of stat-only dominance, regardless of normal-attack DPS. The pinned supported-cost table caught the bows; its unsupported-special list also identifies Rune claws. |
| Broad name patterns could approve new variants automatically | A future item sharing an ordinary name could inherit approval. | Replace patterns with reviewed IDs, exact names/versions/slots/categories and reach groups. New/unreviewed items stay outside dominance. |
| Capability and data proof incomplete | Same weapon category alone did not establish matching reach or ammunition options; missing stat keys could be treated as zero. | Require reach/category/handedness compatibility, no slower known positive attack speed, complete finite stat groups and a compatible-ammunition superset. Missing metadata cannot prove an upgrade. |
| Warning-bearing comparison candidates | A stronger row was not explicitly forbidden from adding equipment requirements/warnings. | Pending equipment, new protection warnings and a new required-equipment override cannot establish dominance. Non-finite DPS cannot prove it either. |

The chosen item and encounter-required items remain protected from pruning.
Level/usability checks still precede automatic pruning; a weapon you cannot equip
does not hide a usable one. Charge-state handling, special protections and
intentional selections retain their existing behaviour. Bank quantities and
manual overrides are not deleted when the display omits a stat-inferior item.

## Complete list disposition

[Policy registry](../../data/strict-upgrade-policy.json) contains all 376 approved
IDs with their capability identity, plus the nine exclusions and reasons. Six
are the utility/special weapons above. The remaining three are Blue skirt and
its gold/trim variants, already non-combat candidates; explicit approval is now
removed too. Of the 376 raw approved IDs, 260 remain after the assumed-gear
catalogue collapses equivalent cosmetic identities.

| Slot | Approved raw IDs | Scope reviewed |
| --- | ---: | --- |
| Head | 45 | Ordinary metal, leather/coif, wizard, approved mystic/infinity, Fremennik/rock-shell/spined/skeletal/granite variants. |
| Cape | 3 | Obsidian, Fire and Infernal cape stat comparisons. |
| Neck | 16 | Listed ordinary stat amulets, Fury/Torture/Anguish/Occult and approved cosmetics. No elemental, salve, teleport, blood-fury or set-effect necklace. |
| Weapon | 74 | Listed ordinary metal weapons, basic/Yew-or-lower bows, ordinary metal crossbows and basic Staff/Magic staff. Same attack-style category and reviewed reach group required. |
| Body | 61 | Listed plain metal/leather/d’hide/magic/Fremennik armour variants. No set-effect, god protection or degradable armour added. |
| Shield/off-hand | 51 | Listed plain metal shields and defenders plus reviewed ordinary shields. Required creature-protection items remain outside the list. |
| Legs | 71 | Approved plain armour variants. No Slayer/Barrows/Void/Crystal/Moon/Shayzien effects admitted. |
| Hands | 20 | Listed stat gloves/vambraces, including Barrows gloves. Cooking/Goldsmith/Chaos utility is excluded. |
| Feet | 21 | Listed ordinary stat boots. No charge, recoil, creature-protection or diary utility admitted. |
| Ring | 14 | Listed regular/imbued stat rings and four DT2 stat rings. No teleport, recoil, special-regeneration, charge or other passive-effect rings admitted. |
| Ammunition | 0 | Consumable ammunition and its effects never establish permanent-stat dominance. |

Unsupported colour/charge versions and all other IDs remain excluded from the
proof even when their names resemble approved gear. That conservative status
means they stay available, subject to normal combat relevance and equip checks;
it is not a claim that their own stats/effects have been fully reviewed.

Core pinned equipment and calculation source hashes are retained in the policy.
An engine data/mechanics change makes the audit fail and calls for another review
instead of silently expanding this approval.

## Exhaustive pair and DPS audit

[Audit results](../../data/strict-upgrade-audit.json) enumerate all 2,484 permitted
ordered upgrade pairs. Every pair was checked for no reverse upgrade and, for
weapons, unchanged attack styles and no lost compatible ammunition. Reach groups
are independently checked by the regression suite.

For every pair, actual calculations compare the same attack style and setup
against hellhounds, ice giants and black demons. Armour is exercised in melee,
ranged and magic; weapons use their supported styles and representative compatible
basic/enchanted ammunition. Checks use All ammunition tiers, standard potions and
confirmed offensive prayers to avoid conflating this relation with the separate
minimum-ammunition policy. Caching avoids repeating identical item calculations.

- 22,662 DPS comparisons from 3,318 actual calculations.
- No unsupported fixtures, lost styles/ammunition, reverse relationships or DPS
  regressions were found in the final audit.
- This establishes the recorded stat/capability relation and the tested damage
  matrix. It does not prove a global gear optimum, in-game survival, price/value,
  Wilderness death loss, quest/clue outfit convenience or every encounter mechanic.

Reproduce after building:

```text
node tools/audit_strict_upgrades.mjs data/strict-upgrade-audit.json
```

## Sources

The review combines pinned equipment data, attack-style/ammunition mappings,
named passive-effect branches and supported/unsupported special-attack lists
with targeted game-reference checks. No bulk Wiki scraping was performed.

- [Ranged weapon types](https://oldschool.runescape.wiki/w/Ranged): shortbow/longbow speed and reach trade-off.
- [Passive effects](https://oldschool.runescape.wiki/w/Passive_effect): passive/set effects stay outside plain-stat approval.
- [Special attacks](https://oldschool.runescape.wiki/w/Special_attacks), [Magic shortbow](https://oldschool.runescape.wiki/w/Magic_shortbow), [Magic longbow](https://oldschool.runescape.wiki/w/Magic_longbow), [Rune claws](https://oldschool.runescape.wiki/w/Rune_claws).
- [Dramen staff](https://oldschool.runescape.wiki/w/Dramen_staff), [Cooking gauntlets](https://oldschool.runescape.wiki/w/Cooking_gauntlets), [Goldsmith gauntlets](https://oldschool.runescape.wiki/w/Goldsmith_gauntlets): retained non-stat utility.

## Affected regressions

Build and typecheck passed. Electron Node 24.22.3 ran these affected files with
`--test --test-concurrency=4`: **93 passed, 0 failed**.

```text
tests/strict-upgrade-review.test.cjs
tests/strict-upgrades.test.cjs
tests/bank-browser.test.cjs
tests/elemental-spells.test.cjs
tests/gear-comparison-sorting.test.cjs
tests/gear-item-actions.test.cjs
tests/required-gear-overrides.test.cjs
tests/relevant-tank-defence.test.cjs
tests/gear-selection.test.cjs
tests/combat-cache.test.cjs
tests/persistent-calculations.test.cjs
```

The ten new review regressions cover registry identity/source drift, unknown
variants, reach, utility/specials, passive/protection/charge exclusions, malformed
metadata, warning-bearing comparisons, preserved selections, every recorded pair
and reproducibility of the full audit. Existing tests cover native renderer
sorting/overrides, selected-gear use, bank pagination, timing and worker caching.

No live character data was used. Full release suite, packaging and in-game
acceptance were not run. No merge, release or production deployment is included.
