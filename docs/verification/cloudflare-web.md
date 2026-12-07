# Browser hosting preparation — 7 December 2026

Status: public upload prepared; Cloudflare publication and production-address verification are pending account sign-in. No paid services, Windows release, Desktop replacement or real-character migration was performed.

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

Production HTTPS, response headers, source archive availability and public CDN file integrity still need checking after deployment. No full release suite or native updater acceptance was run for this web-hosting preparation.
