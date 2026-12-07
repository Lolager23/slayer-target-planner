# Bank and gear browser - 7 December 2026 (unreleased)

Bank & gear separates adding equipment from browsing recorded gear. The add
picker shows a bounded, scrollable icon list instead of twelve plain buttons.
Each result is one Add action; Wiki links remain in the owned table. Poisoned
ammunition has visible suffixes. Search by name or item ID, with the slot filter
shared by the owned list and picker. The add quantity is retained while searching.

The table sorts its whole filtered dataset before pagination. Item, slot,
available quantity, manual quantity and requirements headings toggle ascending
and descending order. Rows per page is 10, 25 (default), 50 or 100, with First,
Previous, Next and Last controls and current ranges/page counts. Sorting and
filters reset to page one; stale page numbers clamp after edits. Empty results
have an explicit message. These controls are view state, never profile edits or
calculation requests. Stable control IDs preserve keyboard focus across redraws.

## Shared eligibility and obsolete equipment

The bank picker/table and automatic combat availability use ordinary-game combat
eligibility: historical/removed/activity-only items and items without beneficial
combat stats or a reviewed combat utility are excluded. Protection, survival,
prayer, defensive gear and actual ammunition remain eligible. Imported facts are
retained for export and separate travel detection, rather than deleted from old
characters. Non-combat/historical additions do not change combat-cache identity.

A recorded permanent stat item is hidden when a usable owned item is strictly no
worse in all combat stats, speed and weight and better in at least one. The same
partial order prunes automatic gear searches. A higher-tier item the character
cannot equip cannot eliminate their lower-tier gear. Trade-offs, charge costs,
set effects, protection and unreviewed combat utility are retained. Existing
intentional per-creature downgrades remain valid; obsolete/non-combat legacy pins
are ignored with the existing explanation instead of blocking the style.
Zero manual overrides remain editable, including for a normally outclassed item.

## Charge families and quantity edits

The existing engine identities group equivalent jewellery charges and usable
Barrows degradation states. Full/partial charged states with identical name,
combat properties, weight and recorded skill requirements also share a logical
item, covering full/partial Tridents of the Seas. These inventory identities are
kept separate from the unchanged upstream engine alias function. Old saved pins
resolve through the current inventory identity without rewriting the character.

Amounts count physical items, not remaining charges. Uncharged powered weapons
and broken armour are never promoted to usable charged gear. Uncharged stat
jewellery remains usable, correcting its previous exclusion after normalisation.
Charge states with different stats, such as charged/uncharged dragonfire shields,
remain distinct and labelled. No charge replenishment, remaining-use estimate or
new charge-cost model is inferred.

Personal/group manual edits clear aliases of the same family before saving one
absolute total. Clearing the override restores the imported family count; zero
remains an explicit removal. Group quantities use the same canonical aggregation
as personal inventory. Imported snapshots and unrelated manual entries survive.

## Verification and limits

Build and TypeScript passed. All 224 affected checks passed across bank/import,
combat eligibility, strict upgrades, gear selection/comparisons, requirement
coverage, Maxed, cache persistence, ammunition, armour, weapon effects and UI
state/link suites, including ten new regressions. The failed old bank-slot label
expectation was restored and its complete file rerun successfully.

An isolated Electron renderer using the production stylesheet verified sorting,
paging, page-size changes, preserved sort focus, unchanged profile facts and a
scrolling 79-result Rune picker with icons. Wide (1,440px) and narrow (600px)
previews were visually inspected. A synthetic 400-item render loop measured
roughly 4.4ms median locally after removing repeated per-row quantity aggregation;
this is a local sanity check rather than a cross-device performance guarantee.

The requirement audit was regenerated offline for the changed eligibility scope:
2,222 ordinary combat candidates, 2,069 reviewed and 153 unreviewed. Existing
requirement facts/gates remain; no missing requirements were invented. No Wiki
requests, live account edits or Desktop replacement were performed.

Search/identity changes update the worker fingerprint, so older saved results
refresh once. The damage and accuracy formulas are unchanged. The full release
suite and packaging remain reserved for the next requested release.
