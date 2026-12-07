# Restart preparation and window visibility — 7 December 2026 (unreleased)

The latest local update attempt acknowledged its helper at 07:28:24 UTC, launched
4.3.2 at 07:29:04 and wrote startup health at 07:29:05. The user reported that the
planner remained closed or hidden. Process inspection confirmed that the helper
started the new main process with the matching restart token. A later native
window capture showed the loaded planner. That later observation does not prove
that the restart initially appeared in front of the user's other windows.

Two gaps were identified in source: the planner quit before package extraction
and per-file verification, and startup health recorded only the version after a
visible/non-minimised check. Visibility alone did not establish foreground focus.

## Changes

- Restart keeps the current planner open while the helper extracts and verifies
  the package. A percentage and current phase appear in the update banner. The
  app quits only after a separate, identity-checked prepared acknowledgement.
- Helper startup retains its 30-second bound. Once startup is acknowledged,
  preparation has a separate ten-minute bound. Timeouts and invalid preparation
  handoffs persist cancellation before reporting failure, keeping the old app.
- The replacement window is restored, shown, raised in the window order and
  asked to take application/window focus. If it remains unfocused, its taskbar
  button flashes until focus arrives. Startup health records PID, visible and
  focused flags separately and requires a visible, ready window.
- Restart tokens forwarded through Electron's single-instance event are retained
  even before window creation or ready-to-show. A duplicate launch can exit while
  the winning instance acknowledges; the helper allows a short bounded grace
  period before treating that as failure.
- Existing package checks, install mutex, path/link guards, rollback and retry
  protection remain. Character storage and calculation fingerprints are unchanged.

The installed app supplies the helper used for its next update. Preparation before
closing therefore takes effect once this native code is installed. The new-window
reveal behaviour applies when the new version starts, including its first update
from an older build. Legacy data-only jobs without the preparation preference
retain their existing handoff behaviour.

The relevant pinned Electron APIs were checked locally and against the official
[BrowserWindow reference](https://www.electronjs.org/docs/latest/api/browser-window),
[app focus reference](https://www.electronjs.org/docs/latest/api/app#appfocusoptions)
and [taskbar flashing guidance](https://www.electronjs.org/docs/latest/tutorial/windows-taskbar#flash-frame).
Windows foreground ownership can still limit focus; raising and taskbar feedback
address that case without treating an unfocused window as a crash.

## Verification

Production build, TypeScript and **59 affected checks passed**, including 13 new
regressions. These cover real Windows preparation while the parent remains alive,
unchanged original files, cancellation/identity/time bounds, preparation progress,
health diagnostics, native focus-refusal simulation, early restart-token delivery
and an exiting duplicate launcher. Existing Windows extraction, verification,
rollback/retry, parent-exit survival and real Electron-ASAR fixtures also passed.

Foreground presentation is mocked in the regressions; a live update using this
new build has not been run. No release or Desktop replacement was performed.
Diagnosis of the user's live attempt and window was read-only. User characters,
RuneLite exports, existing updater jobs and the running planner were not modified
by this work. The full release suite remains reserved for a requested release.
