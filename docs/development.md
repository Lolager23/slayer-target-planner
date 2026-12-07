# Development and maintenance

For installing and using the released app, start with the [user guide](../README.md). Release announcements and change lists belong in [GitHub Releases](https://github.com/Lolager23/slayer-target-planner/releases). The documents under `verification/` retain acceptance evidence, limitations and exact source/artifact revisions.

## Run the project

Use Node.js 22.12+ and Python 3.12+. Release checks currently use Node.js 24.22.3. Install the pinned dependencies and build before running tests or documentation captures.

```powershell
npm ci
npm run build
npm run typecheck
npm start
```

`npm start` serves the browser build locally. `Open Planner.cmd` and `dist/index.html` are additional local entry points; their browser storage is independent of the portable Windows app.

[Cloudflare browser deployment](deployment/cloudflare.md) describes the public upload build, free-address hosting, source/licence links and browser-specific checks. Windows packaging remains separate.

During ordinary work, run affected regressions and build/type checks. Run the full suite for a requested release:

```powershell
node tools/build.mjs
node --test --test-concurrency=4 tests/*.test.cjs
python -m unittest discover -s tests -p '*_test.py'
```

PowerShell users can pass explicit root test files when their Node version does not expand that pattern:

```powershell
$testFiles = Get-ChildItem tests -File -Filter '*.test.cjs' | Select-Object -ExpandProperty FullName
node --test --test-concurrency=4 $testFiles
```

Root tests deliberately exclude historical fixtures and ignored scratch scripts. Do not weaken checks or treat recorded historical results as evidence for a changed build. Native Windows fixtures, actual packaged-renderer checks and a user's live updater/restart acceptance are distinct results.

## Build the portable Windows distribution

Start with a clean, committed checkout. Use a new output folder, rather than overwriting another release.

```text
npm run package:windows -- <new-output-directory>
python tools/release/assemble_windows_share.py <distribution-folder>
node tools/release/verify-windows-share.cjs <distribution-folder>
python tools/release/package_share.py <distribution-folder> <new-zip-path>
```

The assembly includes corresponding Git source, pinned engine source, production dependency source and notices. The ZIP builder creates and checks per-file SHA-256 entries, validates ZIP CRCs and produces an external checksum. Verify uploaded asset sizes/digests and the public updater feed before recording a release as complete.

Keep Node.js new enough to load the pinned ASAR tooling. Keep account data, credentials, `.git`, hosting metadata and `.desktop-build` out of distributions. [Folder layout](features/folder-layout.md) describes the expected Windows root and source structure.

## Documentation images

Generate the annotated screenshots from the actual browser build using disposable Electron user data:

```powershell
npm run build
& '.\node_modules\electron\dist\electron.exe' '.\tools\docs\capture-user-guide.cjs'
```

The capture tool creates synthetic character exports and uses the production controls to show import review, setup, planning, simulation, gear and bank pages. It never reads real RuneLite exports or installed app storage. Numbered overlays are explanatory annotations, not app controls. Review every generated image and its callout manifest before committing. The installation diagram is a maintained SVG in `docs/images/`.

## Data, boundaries and attribution

- `src/domain`, `src/rules`, `src/analysis`: typed model, eligibility and planning calculations.
- `src/state`: character validation, migration, snapshots and persistence identities.
- `src/ui`: application state and cancellable offline workers.
- `desktop`: Electron shell, local export discovery, public hiscores and verified portable updates.
- `data`: retained source captures and generated rule/guide metadata.
- `vendor`: the pinned combat engine and its corresponding source.
- `dist`: generated offline browser assets. Historical v1 engines/fixtures under `tests/fixtures/v1` are not deployed.

The runtime calculates locally using retained data and the pinned OSRS Wiki combat engine with application-specific encounter/timing rules. A bounded search is not a proof of global gear/strategy optimality, and source-data review is not in-game acceptance. [Model notes](using-the-app.md#gear-dps-and-task-time) explain user-facing limits.

Refresh source data into a candidate directory first:

```text
python tools/refresh_catalogue.py --output <new-candidate-directory> --version <new-data-version>
```

Review its diff, requirements and migration impact before adoption. Other offline generators include `tools/build_catalogue.py`, `tools/build_mortimer_modifiers.py` and `tools/build_variant_additions.py`. No Wiki Lua or spreadsheet code is executed by the app.

Use the repository's personal Git identity and installed identity guards; do not bypass hooks or change the machine's global work identity. Preserve existing user changes and never rewrite published tags to update their evidence. A later verification-document commit can record publication without changing the tagged source bundle.

See the [documentation map](README.md), [domain vocabulary](reference/glossary.md), [implementation plan](design/implementation-plan.md), [verification history](verification/history.md), [licence](../LICENSE) and [third-party notices](../THIRD_PARTY_NOTICES.txt).
