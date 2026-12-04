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
