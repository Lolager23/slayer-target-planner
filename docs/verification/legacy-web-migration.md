# Old website redirect and character transfer

The old Direct Upload address redirects to a transfer page on the Git-connected
current site. The page can import the old address's local characters using an
origin/source/nonce-checked popup and the existing character validators. No
private data is uploaded or placed in URLs. Old data stays intact; new-site
characters are kept and imported copies have deterministic IDs.

Source validation on 8 December 2026:

- Build and TypeScript passed.
- Eight migration/hosting unit regressions passed, covering character fact/gear
  preservation, repeat transfers after editing a copy, another tab's new data,
  quota failures, corrupt/poisoned/oversized data, profile limits, exact message
  origins/source/nonce/type, v1 migration, and the legacy deployment allowlist.
- Four existing web-hosting regressions passed, retaining strict CSP, public
  allowlisting, size/symlink rejection and browser/desktop distinctions.
- The affected-area run passed 51 tests including existing bank/combat, onboarding
  and Maxed-profile regressions. After adding restrictive meta CSP to both
  transfer documents, all 13 migration/hosting/UI checks passed again.
- The actual two-origin Chromium/Electron UI fixture passed: popup handshake,
  character review, simulated full storage, preservation of another tab's save,
  bank/point transfer, existing character preservation, unchanged old storage,
  theme transfer, repeat import deduplication and opening the normal planner.
  The fixture used disposable userData and served only local synthetic assets
  under the real origin names. All requests were GETs without character data;
  no renderer errors occurred. This is not a live user's migration.

Run affected checks with the standalone supported Node runtime:

```text
node tools/build.mjs
npm run typecheck
node --test tests/legacy-web-migration.test.cjs tests/legacy-web-migration-ui.test.cjs tests/web-hosting.test.cjs
```

Full release tests and a new Windows release are not part of this website-only
deployment. The Desktop installation, real browser characters and real character
exports remain untouched by verification. Live redirect and transfer acceptance
follows the receiver's production deployment and the old helper upload; source
tests alone do not establish Cloudflare routing or end-user browser permissions.
