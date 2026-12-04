# Character setup import feedback

Successful Character Export imports stay on the current wizard step. Confirmation
appears inline with the import controls and directs the player to Continue, without
opening a floating notification or navigating to the hunt planner. Manual gear
edits, account overrides and imported-file tracking retain their existing rules.

Ordinary success notifications elsewhere have no inferred correction link.
Warnings and errors retain correction links; points validation inside setup links
to the setup controls. The reserve matcher requires a complete word so
“preserved” cannot be mistaken for a point-reserve error.

Affected verification on 4 December 2026: production build and TypeScript passed;
36 feedback, setup/import-flow, onboarding and export-discovery tests passed with
the bundled Electron Node 24.22.3 runtime. Tests cover successful import, Continue,
failed import preserving state, genuine corrections and link-free success notices.
The system Node 20.12.2 run passed 35/36: its existing linked-folder discovery
check failed; the same check passed in the application runtime. No discovery code
or test expectations were changed.

The calculation fingerprint is unchanged. The full release suite and native UI
acceptance were not run. This change is unreleased; the Desktop test copy and its
character data were not modified.

## Unanswered account facts

Unanswered account numbers show an Unknown placeholder, red label/border and a
tinted background. The highlight follows the current input without a page redraw.
Known zero values stay normal; blank optional planning overrides are not flagged.
Unconfirmed fact cards and unknown quest selectors use the same treatment.

Quest points show a short automatic total (or a lower bound with an incomplete-data
warning). Detailed reward counts, block-slot rules and provenance are collapsed
under Details in setup. An empty manual override is not an unknown fact when the
quest-derived total is complete. Manual totals remain authoritative.

Build, TypeScript and 67 affected checks passed. An isolated hidden Electron
render verified empty/filled/cleared inputs, known zeros, complete automatic and
manual-zero quest totals, collapsed details and dark/light theme colours. The
rendered form was inspected. Calculations and their fingerprint are unchanged;
no full suite, release or live Desktop modification was performed.

## Default hunt strategy

New characters and the first-hunt practice scenario now inherit Sustainable skips
as their default. The “Pick how to reach your target” lesson highlights that
strategy initially. Its selected strategy is remembered separately from the later
funded 30-point worked example, so going Back restores the player's choice.
Existing saved character strategies remain unchanged. The explicit final action
labelled “Use this target & funded strategy” still applies that worked example.

Build, TypeScript and 19 affected onboarding, setup/import and Maxed checks passed.
A direct renderer/action-flow check verified the default selection, advancing to
the funded example, Back restoring three different selected strategies, and saved
explicit strategy round trips. The calculation fingerprint is unchanged; profile
strategy remains a calculation input. Unreleased; no full suite or Desktop changes.
