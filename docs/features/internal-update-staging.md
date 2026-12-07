# Internal update staging - 7 December 2026 (unreleased)

The unpacked, verified update now lives at
`<application>/resources/.stp-update-<attempt-id>` while the current app runs.
It no longer creates a `.stp-update-*` sibling beside the application on Desktop.
Downloads, job records and the hidden helper remain in app-owned AppData storage.

When AppData and the application share a filesystem root, the old complete app
is renamed straight into the job's `previous/` directory. Its staged child moves
with it; the helper then promotes that verified child back to the original app
path. A failed replacement is retained in the job's `failed/` directory. On the
maintainer's current Desktop/AppData setup, all these working directories are
inside the application or AppData rather than Desktop siblings.

A portable installation on a different filesystem root retains the same-volume
sibling recovery fallback for the folder swap. It attempts to move the old copy
to AppData after success, as before. A failed relocation keeps the recovery copy.
Extraction staging is internal on both paths. No copy across filesystem roots is
assumed to provide an atomic rename; real power-loss recovery is not claimed.

Rollback rebases the staged path when the old app moves, restores the old app on
an injected swap interruption and removes only this attempt's staged child after
restoration. Cleanup rejects unexpected paths and reparse points. Existing ZIP,
per-file checksum, archive-path, link, mutex and cancellation checks remain.
Occupied internal/recovery or legacy sibling paths require a fresh attempt ID;
existing files are preserved instead of cleared for retries.

## Verification and delivery

PowerShell parsing, JavaScript syntax checks and all **67 affected checks passed**,
including four new regressions and the real Electron-ASAR boundary check.
Affected Windows updater checks cover preparation with the parent alive, absence
of sibling working folders on the same-volume path, cancellation cleanup,
interruption between renames, failed restart rollback, retained old/new copies,
occupied internal/AppData recovery paths and fresh retries. The different-root
selection is simulated; actual moves and rollback run on the fixture volume.
No separate physical external-drive update was performed.

The installed updater supplies the helper for its next installation. This change
therefore affects updates initiated after this native code is installed; the
update delivering it can still use the older staging layout. Existing jobs and
recovery directories are not rewritten. Calculation fingerprints and character
storage are unchanged. No release or Desktop replacement was performed.
