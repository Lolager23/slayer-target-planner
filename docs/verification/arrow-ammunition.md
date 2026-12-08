# Arrow ammunition coverage — 8 December 2026

Seeking-arrow IDs existed in the pinned item and combat-engine data but all nine lacked verified equipment requirements. Owned-gear profiles with unknown requirements disabled therefore excluded them. Bow pairing also stopped after eight compatible ammunition IDs, allowing attack-equivalent poison/fire variants to crowd out distinct arrow tiers and seeking effects. Regular amethyst arrows already had their level-50 Ranged requirement.

## Change

- Added equip thresholds for seeking bronze/iron (1 Ranged), steel (5), mithril (20), adamant (30), rune (40), amethyst (50), dragon (60), and broad (50 Ranged plus 55 Slayer).
- Bow candidates retain every compatible arrow tier/passive, including amethyst and seeking arrows. Equivalent metal-arrow poison/fire variants share one candidate, preferring a plain arrow actually available in the inventory. An explicitly shown arrow still remains in its weapon comparison.
- The current crossbow and blowpipe ammunition policies remain intact. Encounter-specific broad-ammunition filtering still applies. Inventory quantities are not changed.
- The existing pinned engine already applies seeking accuracy and the successful-hit floor of three. A new low-level numerical regression proves the floor while retaining the probability of misses; no additional multiplier or duplicate passive is applied.
- Rebuilt the offline requirement audit and browser assets. The worker-derived calculation version changes, so persisted results from the earlier calculation build are not reused by the updated app.

## Source

Verified against the OSRS Wiki's [Arrows equipment and seeking-arrow tables](https://oldschool.runescape.wiki/w/Arrows#Seeking_arrows), including bow compatibility and the distinction between creation unlocks and equipment requirements. The Wiki's indexed page text was available; direct page access was blocked. No new direct Wiki scraping or fabricated revision number was used. The retained pinned source in `vendor/osrs-dps/source/src/lib/Equipment.ts` and `PlayerVsNPCCalc.ts` supplied implementation evidence for compatibility and the already-present seeking damage mechanic.

## Verification

Build and TypeScript passed. All 67 focused tests passed across arrow ammunition, ranged ammunition, equipment requirements, ranged blessings, bank combat and combat caching. The focused arrow cases cover all nine skill thresholds, unknown levels, creation-skill independence, compatible versus incompatible bows, the former eight-item truncation, actual owned IDs, full weapon/ammunition DPS rows, automatic selection and preservation of an explicitly shown poison variant. Cache tests retained target-switch reuse and invalidated results for changed gear/skills.

The generated requirement audit passed reproducibility checks: nine formerly unknown ordinary items are now reviewed (2,078 reviewed / 2,222 ordinary combat items, with 144 still unreviewed). Requirements metadata is version `2026-12-08.1`; the engine baseline is unchanged.

No live character data or Desktop installation was changed. Full release tests and packaged Windows acceptance are outside this ordinary bugfix; production changes require an authorised pull-request merge.
