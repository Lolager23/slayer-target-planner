# Documentation

Start with the [project README](../README.md), [domain vocabulary](reference/glossary.md)
and [current verification record](verification/history.md).

[4.4.0 release verification](verification/4.4.0.md) batches the following changes.

4.4.0: [relevant Tank defence](features/armour-fallback.md#relevant-tank-defence-correction)
corrects hybrid attack accuracy and retains defensive candidates across gear slots.

4.4.0: [unknown quest handling](features/quest-points.md#unrecognised-quest-records)
keeps imports and hunts usable, counts supplied QP and grants no assumed unlocks.

4.4.0: [Bank & gear browser](features/bank-gear-browser.md) adds sortable
pagination, icon search, shared combat filtering and safe charge-family quantities.

4.4.0: [internal update staging](features/internal-update-staging.md) keeps
unpacked updates inside resources, with same-volume recovery directly in AppData.

[4.3.5 release verification](verification/4.3.5.md) covers the Lunar frost theme
and the latest updater test target.

[4.3.4 release verification](verification/4.3.4.md).

4.3.4: [restart window follow-up](features/updater-restart-visibility.md)
shows the native window before renderer loading and preserves initial startup evidence.

4.3.3: [release verification](verification/4.3.3.md) covers updater restart and
gear-comparison fixes. The development notes below retain their original dates.

Included in 4.3.3: [wider equipment warnings](features/gear-comparison-persistence.md)
span the comparison table and wrap to fit smaller windows.

Included in 4.3.3: [required-equipment alternatives](features/creature-gear-selection.md)
stay hidden until an unchecked comparison checkbox is enabled.

Included in 4.3.3: [responsive comparison width](features/gear-comparison-persistence.md)
lets the full table use wide windows while preserving scrolling on smaller ones.

Included in 4.3.3: [duplicate throwable rows](features/ranged-ammunition.md) are grouped
by equal attack stats, with selected poison variants preserved and labelled.

Included in 4.3.3: [gear icon actions](features/creature-gear-selection.md) open slot
comparisons while Wiki links are limited to item text.

Included in 4.3.3: [visible updater preparation and restart](features/updater-restart-visibility.md)
keep the planner open through package checks and improve window/taskbar feedback.

4.3.2: [required creature equipment overrides](features/creature-gear-selection.md)
allow deliberate swaps with visible warnings while automatic protection stays on.

4.3.1: [ranged ammunition comparisons](features/ranged-ammunition.md) keep blessings
out of weapon/ammunition DPS pairings while retaining compatible prayer utility.

4.3.0: [fresh-user usability fixes](features/usability-review-fixes.md) improve
navigation, setup progress, hunt forecasts and personalised creature preparation.
The fresh-start follow-up adds master-focused manual questions, stable calculation
updates, goal-first forecasts and practical partial-skip instructions.
The clean-start follow-up keeps the selected master's forecast prominent, adds
in-app offer decisions and setup resume, and shortens location and compact flows.
The import follow-up preserves unknown balances, bases current-offer advice on
recorded blocks, names quest warnings and separates assumed travel from evidence.
The smaller-findings pass groups repeated file notes, clarifies saved gear styles
and preserves the reading position during background result updates.

4.3.0: [installer retry recovery](features/updater-attempt-recovery.md) isolates
retry folders, prevents concurrent installs and cancels late startup attempts.

4.2.0: [weapon-audit fixes](features/weapon-audit-fixes.md) correct equipment eligibility,
passive candidates, spell/set searches and sustained combat assumptions.

4.2.0: [creature-specific combat-area confirmations](features/location-combat-reviews.md)
includes room exceptions, sources and a complete audit of remaining unconfirmed entries.

Audit: [all-creature weapon comparison](verification/weapon-ranking-audit.md)
includes a searchable report, all 894 creature/style cases, external recommendation
coverage and reproduced calculation/selection gaps. Rankings are a pre-fix snapshot;
see the fix record above for implemented changes and remaining limits.

4.2.0: [gear comparison lists open only on click](features/gear-comparison-persistence.md#click-only-opening--unreleased-4-december-2026), without hover/focus calculations.

4.2.0: [travel confirmation feedback](features/travel-confirmation-feedback.md)
highlights accepted permanent options, fades them for five seconds and animates reflow.

4.2.0: [OSRS fairy-ring corrections](features/osrs-fairy-routes.md) removes
the RS3-only BJQ route and obsolete paid CIS activation setting.
DLP now defaults to unlocked at 87 Sailing, with manual overrides preserved.

4.2.0: [repeatable Slayer methods](features/repeatable-methods.md) removes
special creature confirmation blockers, derives shade access and excludes quest fights.

4.2.0: [inline setup import feedback](features/setup-import-feedback.md)
keeps successful imports in the wizard and removes spurious correction links.
Unanswered account facts are highlighted red, and quest-point details are collapsed.

The 4.1.5 update adds [stable gear popups and equipped weapon previews](features/gear-comparison-persistence.md), with strength and magic-damage comparison columns.

The 4.1.4 bugfix adds [visible restart after updating](features/updater-visible-restart.md).

The 4.1.3 update fixes [restart/update process handoff](features/updater-restart-handoff.md)
and adds the Desert parchment theme.

The 4.1.1 bugfix adds [imported-account defaults, progressive DPS and hunt selection](features/import-progressive-planning.md).

The 4.1.0 minor release adds [the complete listed-location review index](features/location-route-reviews.md).

| Folder | Contents |
| --- | --- |
| [features](features/) | Implemented behaviour, calculation assumptions and feature-specific evidence |
| [verification](verification/) | Historical verification records; their dates and versions remain explicit |
| [design](design/) | Original implementation plan |
| [reference](reference/) | Generated review tables |

The 4.0.0 changes are [automatic updates](features/automatic-updates.md),
[saved calculations](features/calculation-persistence.md),
[Eclipse burn and travel](features/eclipse-travel-options.md) and
[the project/distribution layout](features/folder-layout.md).

The 4.0.2 bugfix includes: [derived creature access](features/creature-access.md) and
[the extracted-folder updater check](features/extracted-update-check.md).
