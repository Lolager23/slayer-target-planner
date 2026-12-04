# Travel confirmation feedback — 4.2.0

Included in 4.2.0. See [release acceptance](../verification/4.2.0.md) for the
full-suite and packaged-artifact results; implementation-stage notes below retain
their original verification scope.

Accepting a permanent travel option saves the character change immediately. In
Settings and the Character Setup Wizard, the card highlights and fades over five
seconds, then the remaining options slide into their new grid positions over
360 ms. Consumable/charged options remain toggleable. With Show confirmed travel
enabled, accepted cards remain normally visible.

Each accepted option has an independent deadline. Background content or shell
redraws retain elapsed fade time, rather than restarting it. Choosing No cancels
the pending disappearance; leaving the view, changing character or setup step,
or enabling Show confirmed travel clears the temporary feedback. Failed account
updates cancel it and redraw the actual saved state. The feedback is not stored.

Reduced-motion preferences and the app's animation setting use immediate removal.
Travel-button focus survives redraws. If the focused card disappears, focus moves
to a remaining travel control without scrolling. Page-relative layout coordinates
avoid false slide animations when a shell redraw restores the scroll position.

Build and TypeScript passed on 4 December 2026. All 52 affected travel, onboarding,
view-preservation, setup/import-feedback and action-feedback tests passed using
bundled Node 24.22.3. An isolated hidden Electron preview checked actual elapsed
opacity, a full shell redraw at a scrolled position, independent confirmations,
five-second removal, animated reflow, cancellation, persistent consumables,
Show confirmed travel, disabled motion and changing characters. The captured
midpoint was visually inspected.

The calculation fingerprint is unchanged. Full suite and live user acceptance
were not run. No release, push, Desktop replacement or live character-data edits
were performed.
