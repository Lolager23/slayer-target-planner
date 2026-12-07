# Browser hosting preparation — 7 December 2026

Status: published at **https://slayer-target-planner-web.pages.dev/** through the Git-connected Pages project `slayer-target-planner-web`. Automatic production deployments from `main` are enabled. No paid services, Windows release, Desktop replacement or real-character migration was performed.

The web changes add browser-specific storage/import guidance, a Windows download link, accurate bank folder-selection wording and an allowlisted Cloudflare upload. They share the existing calculation code. The Windows updater and automatic export discovery remain native features. Two native updater tests now use self-cleaning OS temporary folders instead of depending on an ignored scratch parent left by an earlier run.

## Checks run

- `npm run build`: passed.
- `npm run typecheck`: passed.
- Focused Node regressions: 107 tests passed across `web-hosting`, `import-usability`, `onboarding`, `export-discovery`, `setup-import-feedback`, `desktop-update-ui`, `ui-responsiveness`, `bank-combat`, `gear-sanity` and `maxed-gear`.
- `git diff --check`: passed.
- Public-upload regressions: excluded unrelated/private files, rejected linked outputs and oversized assets, recorded SHA-256 for every public file, linked exact corresponding source, retained the blob-worker CSP, and produced reproducible files on a repeated preparation.

## Browser walkthrough

Used the actual browser bundle over `http://127.0.0.1:4175` with no Electron preload. Only disposable synthetic exports were selected; installed Windows data and real RuneLite exports were untouched.

- Fresh welcome offered character creation and Maxed.
- Created a character with the setup wizard checked by default.
- Selected six Character Export files through the browser's file chooser and reviewed/applied them locally. The synthetic account was `Web Example`, with level 85 skills, three completed Fremennik quests and eight gear items. Coins were filtered out.
- Import success remained inline in setup. Unexported Slayer points stayed blank; entered a synthetic 1,000-point balance.
- Saved/exited setup; planner workers completed all ten master plans and reused combat results. Known quest restrictions and the Basilocked warning were visible.
- Creature guide displayed owned melee gear, Mirror shield protection and calculated Basilisk Knight DPS (3.106 in this fixture).
- Settings showed browser storage/import guidance and the Windows download, without native updater controls.
- Reload retained the character, level 85 Attack, 1,000 points and owned gear. Reopened Bank & gear after the final build and verified its browser folder-selection label.
- Browser error log: empty on these flows.

## Production verification

- GitHub App installation was restricted to `Lolager23/slayer-target-planner`, with the user's explicit authorisation and GitHub password confirmation.
- Initial Git deployment `7239c70d-efa9-4ba1-bdad-037b4e696aa9` successfully deployed `ce0294084135814a6e0e36b3b993203b61df6865` from `main`. The dashboard confirmed automatic deployments enabled.
- Cloudflare used Node 24.22.3 and `npm clean-install`. Build command: `npm run build:web`; output: `.desktop-build/cloudflare/site`; Electron binary download disabled. The public source page identifies the expected commit.
- HTTPS returned 200. All twelve served application/licence/source files matched the prepared build: eight byte-for-byte and four text files after Windows CRLF/Linux LF normalisation. `_headers` is configuration, not a served asset.
- CSP, framing denial, MIME sniffing protection, no-referrer and camera/microphone/geolocation/payment restrictions were present. Stable filenames use `max-age=0, must-revalidate` with ETags.
- Twenty-four missing/private paths returned 404 or 403, including `.env`, `.git`, source/config files, account exports, archives and API/admin paths. Cloudflare separately serves a managed content-signal notice at `/robots.txt`; this does not expose project files or replace access controls.
- Live browser: fresh welcome, Maxed selection, responsive planner with provisional worker results, Basilisk Knight gear/DPS for all three styles (7.651 melee, 6.880 full-HP ranged and 7.562 magic in the default scenario), browser-specific Settings and Windows download link passed. Reload retained the selected character and did not repeat first-launch setup. No browser console errors were captured on those flows.
- Browser file imports were exercised with synthetic exports on localhost above; the production-origin file chooser was not retested. Full background calculations for every creature, full release suite, native updater acceptance and another browser were not run for this hosting change.

Raw production checks and the per-file comparisons are local ignored evidence in `.desktop-build/cloudflare/security/live-check.json`. The Windows installation and its character storage were untouched.
