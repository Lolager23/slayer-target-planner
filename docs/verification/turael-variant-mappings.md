# Turael variant mapping repair

Verified 8 December 2026.

The catalogue builder assumed the penultimate assignment-table column contained
creature alternatives. Turael's captured table has two alternative columns and
then a Slayer-point-farming location column. The builder consequently read
Slayer Tower as the Banshee alternative and omitted Twisted Banshee's Turael
mapping. The runtime correctly rejected that incomplete mapping.

The builder now locates alternative columns by the Monster table's headers,
collects both noteworthy and ordinary alternatives, and removes repeated titles.
It ignores the suggested farming-location column. This restores 81 existing
creature/task pairings for Turael, including Twisted Banshees, bats, bears,
Scurrius, kalphites and spiders. All alternatives were taken from retained
revisioned sources, without further Wiki scraping:

- [Turael/Slayer assignments](https://oldschool.runescape.wiki/w/Turael/Slayer_assignments),
  revision 15395763.
- [Twisted Banshee](https://oldschool.runescape.wiki/w/Twisted_Banshee), revision
  15339672, lists Turael and describes Banshee task credit.

The same 296 creature IDs remain. A semantic comparison verified unchanged
creature stats, requirements, sources and master task quantities/weights. Only
alternative lists and assignment mappings changed; record order follows source
discovery. Konar/Wilderness restrictions and real quest, skill and restricted
account area checks remain in force. Saved characters retain their IDs and
methods. The generated calculation fingerprint changes to invalidate old results.

## Validation

- Build, TypeScript and `git diff --check`: passed.
- 87 affected tests passed with no failures or skips: catalogue reproducibility,
  variant coverage, Turael variants, creature access, Konar locations/issues,
  Krystilia dragons, Slayer rewards, target unlocks and reset maths.
- New regressions verify both alternative columns, shared Turael/Spria mappings,
  calculated Twisted Banshee comparison rates, a finite Turael target hunt and
  actual comparison-worker output.
- Negative regressions retain Slayer level, Priest in Peril, disabled Catacombs
  and unsupported Konar mapping checks.

No full release suite, Windows packaging or production deployment was performed.
Installed Desktop files and real character storage were not changed.
