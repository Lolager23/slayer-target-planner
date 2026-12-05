# Installer retry recovery — 4.3.0

Retries reused the download job's ID for installation staging, backup and failed
copies. If a previous helper was still running, or an interrupted attempt left a
folder behind, the next helper rejected the occupied destination. Reusing the
same handoff files could also replace an earlier helper's acknowledgements.

The updater now:

- Gives a used installation attempt a new job ID and an ordinary copy of its
  cached ZIP. The pending record changes atomically only after that copy succeeds.
  Existing staging, backup, failed-copy and diagnostic files are retained.
- Refuses to overwrite handoff files while their installer is active. A native
  Windows mutex also prevents distinct attempts from swapping the same app folder
  concurrently. The mutex is scoped to the Windows session. No process is killed
  to obtain the installation folder.
- Records helper retirement after cleanup and mutex release, so a subsequently
  reused process ID does not look like an active installer. Legacy jobs without
  that record retain the conservative process-liveness check.
- Checks occupied destinations before acknowledging startup. A startup timeout
  writes a cancellation record; a late helper checks cancellation before it can
  replace the installed app. Killing the short launcher alone was insufficient.
- Publishes terminal results atomically and retries transient Windows sharing
  errors during the startup handshake. A brief file lock must not close the app
  or trigger another installer.
- Keeps valid cached ZIPs for explicit retries, but checks the feed/download again
  after an archive-verification failure, both in the same session and after reload.
- Shows the actionable installer error without Electron's remote-method wrapper.

Retired jobs' cached ZIPs and recovery files are retained. This can temporarily use
additional disk space; retries do not delete an old rollback copy to free a path.
Character storage, bank data, saved hunts and calculation fingerprints are unchanged.

## Verification

Focused checks cover actual Windows retry installation with all three old folder
types occupied, active-helper protection, per-install mutex contention, cancellation,
atomic replacement of an earlier result, transient sharing locks, PID reuse,
corrupt-cache retries and UI error text. Existing extraction/hash/security,
rollback, launcher-parent exit and real Electron ASAR checks remain in the same run.
All **41 focused checks passed**, including 11 new regressions. Build and
TypeScript pass. The calculation fingerprint is unchanged. The full release suite
is reserved for a requested release.

Read-only diagnosis of the reported installation subsequently confirmed released
version 4.2.0, an installed result and its 4.2.0 startup health acknowledgement.
That update completed independently of this unreleased source fix; the agent did
not edit the live updater metadata, replace the Desktop app or touch character data.

Included in 4.3.0. Automated Windows installer fixtures cover the new retry paths;
live-user acceptance of retries and recovery from every power-loss/filesystem
failure are not claimed. See [release evidence](../verification/4.3.0.md).
