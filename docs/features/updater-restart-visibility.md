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


## Follow-up after 4.3.3 - 7 December 2026 (unreleased)

The user reported another hidden restart and confirmed manually reopening the
EXE. The updater-launched process remained alive. Its saved health record was
modified after the helper had already recorded installation success. Source
inspection confirmed that a manual second-instance launch reused the old update
token and rewrote health, so that record cannot establish initial presentation.
The attempt used the 4.3.2 helper to install 4.3.3; its extraction interval still
occurred after closing the app. No initial screenshot or immutable health record
exists, so the precise foreground failure in that attempt is not proven.

Restart-token launches now create and reveal the native window before loading
its renderer. A background colour covers the loading interval. Normal launches
retain their existing first-paint behaviour. Completed page load is a fallback
for a missing/late first-paint event, with a shared once-only completion guard.
Windows attention requests briefly enter the topmost band and restore the
previous pin state, then retain the existing focus/taskbar handling. This uses
Electron's documented [window visibility and topmost APIs](https://www.electronjs.org/docs/latest/api/browser-window).

Manual reopening still reveals the existing window, but supplies no update
health acknowledgement unless that new launch actually carries an update token.
The updater preserves its first successful health record per job/process, with
trigger and timestamp; failed writes may retry. The helper embeds its observed
startup confirmation in the terminal result so later starts cannot erase that
evidence. Version and installation identity checks remain enforced.

A real pinned Electron window launched from hidden Windows PowerShell reproduced
a related issue: the 4.3.3 code remained invisible while a deliberately delayed
renderer loaded. The changed code was visible before that renderer completed,
remained unpinned, and did not certify a manual reopen. Networking/installer state
is a stubbed boundary in this window fixture; it does not perform a real update
or establish foreground success over the user's particular game/window setup.
The separate native updater regressions still exercise installation and rollback.

No release, Desktop replacement or live account-data write was performed for this
follow-up. The full suite remains reserved for the next requested release.
