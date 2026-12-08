# Default encounter DPS timing

Verified 8 December 2026.

Mapped bosses, phase/switch encounters and reanimation creatures now use the
ordinary calculated gear timing path. Dark Ankou no longer requires measured
full-encounter timing before variant comparisons, hunt XP or simulation XP can
be displayed. Explicit measured kills/hour, task minutes and manual DPS still
take priority. Disabling automatic timing retains its existing behaviour.

The calculation uses the selected creature's stats, expected hits to kill,
configured attack uptime, stacking and task overhead. It does not infer extra
phases, summons, gathering or encounter downtime. Combat methods remain the
place to include these through an override. Missing gear/NPC mappings, access
requirements and missing sourced XP keep their existing explanations.

## Validation

- Build and TypeScript checks passed with Node 24.22.3.
- 98 affected tests passed, with no skips or failures: encounter DPS default and
  UI, Slayer rewards, bank combat, variant coverage, selected-method DPS, gear
  selection, persistent calculations, import/progressive planning, reward UI
  and combat cache suites.
- Direct regression coverage calculates Dark Ankou, Cerberus, demonic gorillas,
  reanimated bears, Vorkath, Scurrius and Amoxliatl. Comparisons verify rates and
  XP arithmetic; the actual worker publishes Dark Ankou's calculated result.
- A deterministic Cerberus hunt and finite simulation use calculated kill time
  and credit the sourced 690 Slayer XP per completed kill.
- An isolated native Electron UI check shows calculated Dark Ankou rates, then
  saves a 100 kills/hour Combat method override and verifies the comparison
  displays 100 kills/hour and 6,000 Slayer XP/hour. Screenshots were reviewed.
  The screenshot capture refinement was rerun separately and passed.
- Existing persistent-cache regressions passed. The generated calculation-build
  fingerprint changed, so previously saved results are recalculated for this
  implementation.
- `git diff --check` passed.

The UI fixture used disposable local storage; real character data and the
installed Desktop application were untouched. The full release suite and Windows
packaging were not run because this is a focused change for review, not a release.
