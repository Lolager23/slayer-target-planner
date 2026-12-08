# Creature spell selection

Reviewed 8 December 2026. This increment builds on the strict-upgrade review branch.

The Magic card in Best in your Slots now has a native spell selector. Automatic
retains the existing best-spell/powered-staff search. An explicit spell keeps that
exact tier, checks level and configured spellbook access, and searches compatible
autocasting weapons. Powered staves are excluded while an explicit spell is set.
Pinned equipment is preserved, including incompatible pins; the unavailable result
explains how to recover. Rune ownership and manual casting rotations are not modelled.
Curated example sets retain their fixed example spells.

Choices are saved per character and creature and survive character export/import.
A choice selects Magic and calculated timing for that creature's assignments while
retaining manual rate fields. The existing scoped worker refreshes affected masters,
including applicable filler dependencies. Shared combat identities exclude the
choice: only that creature's magic/automatic keys and its method/guide result keys
change. Other creatures and melee/ranged searches remain reusable.

Validation passed: build, TypeScript, and 49 distinct affected tests across
creature-spell-selection, gear-selection, combat-cache, gear-comparisons,
required-gear-overrides and gear-item-actions test files. Tests ran with the pinned
Electron Node 24.22.3 runtime, concurrency 4. Four tests used actual isolated Windows
Electron renderers, including native spell selection, retained selection on rerender,
unavailable choices and avoiding accidental style-card activation. Worker tests
verify changed task minutes, affected-master output and no unrelated creature search.

The existing incompatible-ammunition comparison fixture initially failed because
its Adamant javelin was below the automatic Rune floor added by an earlier branch.
The fixture now explicitly permits javelins so it tests compatibility independently;
its rerun passed. No production ammunition policy was changed.

Full release suite, packaging and live-game verification were not run. No installed
Desktop application or real character data was changed.
