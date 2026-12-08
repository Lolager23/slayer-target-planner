# Gear warning disclosure — 8 December 2026

Equipment-comparison rows now show a red circled exclamation button beside the item name. Warnings start collapsed. Clicking the icon expands the complete existing warning beneath that item across the visible table columns; clicking again collapses it. Native button semantics support keyboard operation, and accessible labels plus expanded/controls attributes describe the disclosure.

Expansion remains local to its item/ammunition row and survives changing the defensive-column display. Closing and reopening the comparison resets warnings to collapsed. Expanding a warning does not select equipment, alter a character, start a calculation or close the comparison. The existing override opt-in and selection warnings remain enforced.

## Verification

- Build and TypeScript: passed.
- 31 focused tests passed across gear item actions, required-gear overrides, selection surfaces and gear comparisons. The two real-renderer tests ran on Windows without skips.
- Actual renderer regression checked default collapse, icon expansion/collapse, separate warnings, selection isolation, expanded-state preservation on column changes, full-width colspan and reset on cached reopening without recalculation.
- Brave preview used an isolated synthetic equipment comparison with actual application CSS and the GearInspector. Visually reviewed the circled red icon and expanded Black dragon/dragonfire warning. Enter expanded the warning; Space collapsed it; selection count stayed zero. No console errors were captured.
- No production character or Desktop data was used. Full release tests and packaged Windows acceptance were not run for this UI change.

Delivery is a pull request; production remains unchanged until an authorised merge.
