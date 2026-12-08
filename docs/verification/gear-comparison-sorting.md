# Gear comparison attack bonuses and sorting

Implemented on `codex/gear-comparison-sorting`, stacked on the minimum-ammunition
PR #6. No combat formula, recommendation ranking or character data is changed.

## Behaviour

- A separate unchecked **Show individual attack bonuses** checkbox reveals stab,
  slash, crush, magic and ranged accuracy. Attack headers say ATK, distinguishing
  them from the optional defensive columns. Weapon rows add listed ammunition
  accuracy, matching the existing weapon-plus-ammunition strength convention.
- Item names and numeric column headings are native sort buttons. Numeric fields
  start descending and names ascending; clicking again reverses direction.
  Sorting includes the equipped item. Null DPS stays last in both directions;
  equal values retain the original recommendation order.
- **Reset order** returns to the original order with the equipped item first.
  Required-equipment filters remain in force, and expanded outclassed items sort
  within their separate table. Warnings stay paired with their item and span the
  visible columns. Checkbox state, disclosure state, header focus and scrolling
  survive display changes. Reopening starts with the default order and toggles.
- Sorting works on existing comparison results without mutating them, selecting
  gear or starting another worker. Existing calculation caches remain valid.

## Verification — 8 December 2026

Build and typecheck passed. Electron Node 24.22.3 ran:

```text
--test --test-concurrency=4
tests/gear-comparison-sorting.test.cjs
tests/gear-item-actions.test.cjs
tests/fresh-start-usability.test.cjs
tests/required-gear-overrides.test.cjs
tests/relevant-tank-defence.test.cjs
tests/strict-upgrades.test.cjs
tests/ranged-ammunition.test.cjs
tests/ranged-blessings.test.cjs
tests/weapon-preview.test.cjs
74 passed, 0 failed
```

This includes eight new sorting/data/rendering regressions and three actual
Windows Electron renderer fixtures. The new renderer case clicks attack and
defence controls, sorts accuracy in both directions and DPS numerically, verifies
focus/warning/disclosure preservation, resets order and reopens cached results.
It asserts one calculation request and zero equipment selections throughout.
The pre-existing weapon-preview fixture now explicitly selects All ammunition
tiers so its enchanted-bolt checks continue to test swapping independently of the
new default Rune policy from PR #6.

Full release suite, Windows release packaging and live user-data testing: not
run. This PR does not release, merge or deploy to production.
