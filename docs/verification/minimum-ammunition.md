# Minimum ammunition settings

Implemented on `codex/minimum-ammunition`, stacked on the arrow-coverage change
in PR #5. This is a selectable planning policy, not a change to game damage rules.

## Behaviour

- Character-specific Automatic/All tiers/manual floors for arrows, metal bolts,
  darts, knives, throwing axes, javelins and the separate broad-bolt, antler-bolt,
  kebbit-bolt, chinchompa and salamander-tar progressions.
- The approved six metal brackets span combat 3–126; maxed defaults to Rune,
  level 3 and unknown combat to All tiers. Skill imports update Automatic while
  preserving manual floors and bank quantities. Old characters need no new field.
- Seeking/fire/poison variants use base material; gem bolts use their underlying
  metal. Rune excludes adamant ruby/diamond enchantments. Single-tier special
  ammunition and prayer blessings are not forced into a metal ladder.
- Filters run before owned searches and comparisons. Direct DPS and gear-choice
  validation also enforce them. Saved choices below the floor stay visible but
  lose calculated DPS, with a link to Settings and recovery through an allowed
  ammunition/weapon swap or gear reset. Existing manual timing priority is kept.
- Complete job identities include effective floors. Individual style keys use
  their applicable floors inside a shared cache context, retaining melee/magic
  results for ordinary ranged-policy edits. Tar applies to all salamander styles.
  Existing worker cancellation, selected-creature priority and provisional hunt
  updates remain in use. Cached calculations are disposable and build-versioned.

## Verification — 8 December 2026

Passed:

```text
npm run build
npm run typecheck
Electron Node 24.22.3, --test --test-concurrency=4:
  tests/minimum-ammunition.test.cjs
  tests/arrow-ammunition.test.cjs
  tests/ranged-ammunition.test.cjs
  tests/ranged-blessings.test.cjs
  tests/gear-selection.test.cjs
  tests/bank-combat.test.cjs
  tests/combat-cache.test.cjs
  tests/persistent-calculations.test.cjs
91 passed, 0 failed
Final minimum-ammunition file after adding the all-family tier check:
14 passed, 0 failed (92 unique affected checks in total)
```

The regressions cover all metal-bracket endpoints, independent/manual settings,
profile validation and round trips, imports, actual item variants and bolt metals,
separate special progressions, thrown and loaded darts, direct DPS, forged gear
choices, below-minimum saved gear and replacement, empty eligible pools,
salamander styles, effective-key reuse, persistent cache restoration and worker
target/gear refreshes.

Brave check against an isolated local origin (`127.0.0.1:4189`) with synthetic
Maxed data: the new selectors rendered Automatic/Rune; selecting Dragon arrows
persisted after reload. Editing combat to 3 changed untouched defaults to All
tiers while retaining manual Dragon arrows. No browser errors were reported.
The real website character and desktop storage were untouched.

Full release suite, Windows packaging and in-game acceptance: not run for this
feature PR. No release or production deployment is part of this change.
