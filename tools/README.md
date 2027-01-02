# Development tools

Run commands from the project root. `build.mjs` builds the browser UI, shared
calculation core and test bundles; `serve.cjs` serves a local preview.

- `build_*.py`, `prepare_data.py` and `refresh_catalogue.py` generate retained game data.
- `capture_*.py` capture primary sources. Reuse retained sources and artwork caches;
  avoid unnecessary Wiki requests.
- Artwork/icon builders and `audit_equipment_requirements.mjs` maintain reviewed assets/data.
- `release/` contains Windows packaging, source/licence assembly, verification and ZIP creation.
- `check_git_identity.py` enforces the repository's personal Git identity.

Release commands are documented in the [project README](../README.md).
Generated bundles, artwork caches and local verification output belong under the
ignored `.desktop-build/` directory. Old packaged builds and ad hoc diagnostic
copies are disposable; keep the current deliverable on the Desktop and source history in Git.

## Maxed gear index

Run `npm run build:kits` from the repository root after changing equipment,
combat logic, the engine or guide inputs. The generator runs the full live
search for the built-in Maxed planner, XP planner and default guide styles.
It runs five offline workers and can take several minutes. Commit the
generated `data/maxed-kits.json` alongside the change. Then run `npm run build`.

Only the equipment, attack, spell and armour fallback choices are retained.
The shipped worker calculates the hit distribution, DPS and time to kill.
An absent or stale index produces a build warning and the worker falls back
to the live search. The same fallback applies to an unmatched character,
method or equipment choice. The index never reads player storage.

## Owned gear and imported characters

The setup wizard starts the normal owned-gear search and uses idle time
afterwards to prepare hunt and XP results in local calculation storage.
Preparation waits 1.2 seconds between stages, stops on changed inputs and
never updates the tutorial character. Without storage, the foreground
planner still runs. A completed worker can be reused for 15 seconds. Each
request clears the worker's combat cache and restores the caller's snapshot.

For banks with at least 80 available equipment items and 48 uncached setups,
a browser with at least four logical cores can start up to three nested
workers. The priority target and guide run first. The helper count depends
on available cores, queue length and reported memory. All helpers use the
same blob and calculation code. If nested workers are unavailable, fail or
stop sending results for 30 seconds, the parent completes the missing work.

The distribution shortcuts in `tools/dps-distributions.mjs` are applied by
the engine build without changing the pinned source. After a dependency
change, build the engine before regenerating the Maxed index, then rebuild
the app. Run `node --test tests/owned-performance.test.cjs tests/dps-distributions.test.cjs`
to check preparation, worker recovery, offer odds, NPC isolation and parity
with the pinned engine.
