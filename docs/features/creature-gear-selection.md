# Selectable creature gear — 3.0.21

## Override alternatives require opt-in — 7 December 2026 (unreleased)

The comparison table now has **Show alternatives that override required
equipment** above it whenever such alternatives exist. The checkbox starts
unchecked on each opening, including cached comparisons. Required-slot
replacements and two-handed weapons that remove required shield protection are
absent from both the main and outclassed lists until it is enabled. Warnings and
**Use anyway** remain visible after opt-in.

An already selected override stays visible with its warning. Warnings inherited
from another slot do not hide ordinary choices in the slot being inspected.
Unchecking filters alternatives without resetting saved gear. The toggle uses
the cached comparison; it does not start workers or change character data, and
preserves the defensive-column setting and checkbox focus. No empty toggle is
added when the comparison has no override alternatives.

Build, TypeScript and all 57 affected checks passed. Four added regressions cover
default/outclassed filtering, existing overrides and unrelated warnings,
two-handed/missing-gear cases and an isolated real Electron interaction. The
renderer checks opt-in/opt-out, guarded selection, retained warnings/focus and
defensive columns, cached reopening and no additional calculation requests.
No full release suite, release, Desktop replacement or character-data change was
performed.

## Item icon actions — 7 December 2026 (unreleased)

Wiki links now contain only item text. Artwork sits beside the link, so clicking
an icon in a gear slot follows that slot's existing comparison/swap action.
Owned gear remains selectable in the popup; example sets retain their reference
comparisons. Text clicks keep the Wiki action, and hovering does not open menus.
The existing information button remains available for keyboard use.

Build, TypeScript and all 50 affected checks passed. A real isolated Electron
renderer verifies owned/example icon clicks open one correct slot comparison,
text clicks retain their Wiki destination, and Escape closes the popup. A markup
regression covers owned, unknown and compound/example item references. Existing
selection, popup, ammunition and required-equipment override tests also passed.
No release, Desktop replacement or character-data change was performed.

## Required-equipment overrides — 4.3.2, 7 December 2026

Manual creature/style choices can now replace required equipment, including a
basilisk's mirror shield. The comparison shows a red warning and **Use anyway**
before selection. Choosing a two-handed weapon can also remove required shield
protection. Automatic recommendations keep the original requirements; unsafe
alternatives are not reported as automatic search failures merely for scoring
higher DPS. Resetting the style restores its automatic protection.

Warnings name the creature, location, selected item and missing requirement. They
remain visible beside guide metrics, in Completion methods and in the hunt's
combat-timing summary with a correction link. These are offensive estimates:
missing-equipment penalties, additional damage, healing and interrupted attacks
are not simulated. Actual engine failures still produce unavailable DPS.

When a character lacks required gear, the missing slot and weapon picker remain
accessible. Valid choices can be saved one at a time if several set pieces are
missing; interim DPS stays unavailable until a supported setup exists. Ownership,
skill levels, combat families, ammunition and two-handed/off-hand compatibility
still apply. Choices use the existing per-creature/style save fields and scoped
recalculation; other creatures do not receive these overrides.

Build, TypeScript and all 133 affected tests passed. Eight new regressions cover
save/import/reset, absence of required gear, two-handed swaps, head/neck/boots,
multiple missing set pieces, visible guide/method warnings and missing-slot popup
access. Existing selection, preview, ammunition, cache, worker and UI tests were
updated and passed. No full release suite or native walkthrough was run, and no
release, Desktop replacement or character-data change was performed during that
focused check. The [4.3.2 release record](../verification/4.3.2.md) covers subsequent
full verification and delivery.

The original 3.0.21 implementation and verification below describe its former
mandatory-protection policy; manual overrides above supersede that restriction.

The slot comparison in **Best in your Slots** now includes **Use item** actions. Selections are saved per character, creature variant and combat family. This supports intentional downgrades as well as upgrades. Selected slots remain fixed through weapon screening, set seeds, slot refinement and prayer/defensive armour fallback; remaining slots are optimised normally. Empty slots can also open the comparison. **Reset Melee/Ranged/Magic gear choices** returns that style to automatic equipment selection.

Only available, wearable items with a supported comparison can be selected. Required creature/location equipment remains enforced. Ranged weapon rows save the exact weapon/ammunition pair, including enchanted crossbow bolts and loaded blowpipe darts. Two-handed weapons remove optional off-hands, while mandatory protection prevents incompatible swaps. If a later bank/level/access change makes a saved choice unusable, the style explains the problem and offers its reset control. Curated example sets remain comparison references, rather than editable character equipment.

Selecting gear also selects that combat style and calculated timing for the creature's assignment methods. The per-method `useSelectedGear` flag allows this without changing the character-wide automatic-timing setting. Manual DPS and measured rate values, task delay, travel, extensions and location rules are retained as fields; choosing measured/manual timing again still takes priority. Boss/phase/switch encounters retain configured full-fight timing. Gear overrides are optional validated fields in existing schema-2 character exports; no bank ownership, purchased reward or account fact is fabricated. Older characters need no migration.

Gear overrides enter the individual creature/style combat cache key, not the character-wide combat identity. Selected-method preview keys include that creature's choices too. A dedicated `gear-selection` worker refreshes the selected guide creature and the masters offering its assignment. Reset/Turael or Mazchna boosting dependencies extend that affected-master set when a filler task changes. Existing combat results for other creatures stay reusable; the worker does not warm every creature. Master optimisation and extension comparisons use the updated task timing and can consequently revise block/skip choices and rankings. Previously completed simulations for affected masters are invalidated, rather than silently retained with old timing.

The UI merges refreshed master plans into the existing list. Unaffected plans stay present. Pending changes accumulate if another creature is edited before the worker completes. Worker identity checks reject cancelled responses; an initial planner run cannot overwrite newer refreshed master plans with its older character snapshot. Progress shows a percentage and the current creature/master. General character edits and explicit full recalculation still use the normal full-plan workflow.

## Verification

Production build, strict TypeScript and all **424 JavaScript tests** passed. Ten new regressions cover forced downgrade/upgrade/reset and task-time changes, armour fallback, style/creature isolation, export round trips and invalid imports, exact crossbow/blowpipe ammunition, two-handed equipment and mandatory shields, per-method timing with character-wide timing disabled or unset, local combat/preview cache invalidation, affected-master/filler dependencies, and the real scoped worker. The warmed-worker regression observes new DPS searches only for Hellhound, publishes only affected master plans and verifies unchanged combat minutes for unrelated tasks.

Synthetic localhost browser QA used **Unlock warning QA**, leaving native applications and real character data untouched. A Hellhound melee downgrade from Abyssal whip to Dragon scimitar changed **4.047 DPS / 30.63 seconds** to **3.467 DPS / 35.47 seconds**. A manually selected body armour piece remained fixed; ranged and magic setups retained their previous results. Choices persisted after reload. Upgrading restored the original melee metrics; resetting restored automatic prayer armour. Selecting **Rune crossbow + Ruby bolts (e)** retained that exact pair and displayed **3.760 full-HP DPS / 35.34 seconds**, with the specific HP-dependent expected kill time. Local scoped progress and completed master-plan reuse were observed, with no browser error logs. These numbers describe the synthetic fixture, not any player's bank or universal weapon ranking. Packaged source/assets and ZIP integrity are verified during release assembly; native live-app interaction was not run.
