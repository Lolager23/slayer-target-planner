# Account requirement filters and unlock tags — 7 December 2026

The planner's Basilocked correction populated `accessSearch` and scrolled to the reward card. The only search box was above Area access, outside that destination's viewport, and the query survived navigation away and back.

The account page now repeats the shared, labelled search input and Clear filter control beside the area, quest, task-unlock and extension lists. An active query explains its shared scope. Leaving Account & access discards it; same-page updates retain it. Clearing/editing filters does not change character facts, rewards, gear or calculated inputs. Edits restore the same input and text selection.

All 13 supported task-unlock cards show affected assignment/creature and master tags, preserving reward-shop order and whole-card toggles. Tags derive from task requirements, alternative requirements and explicit weight dependencies. Heavy Frost's non-gating display scope is declared in the existing reward metadata. Full master names make Steve, Kuradal and Konar searchable. Stop the Wyvern is now found by affected-master searches even though its description does not list those masters.

Checks passed:

- `npm run build` and `npm run typecheck`.
- 54 focused Node tests across account-filter, unlock-descriptions, extension-rewards, action-feedback, target-unlocks and onboarding.
- The reproducer executes the actual app render, click and input handlers in an isolated DOM harness: open the Basilocked correction, retain it through refresh, navigate away/back to restore all 13 rewards, edit any mirrored filter with cursor selection preserved, and clear it without changing character data.
- Tag cases cover every modeled reward, multiple affected creatures, removal and weight rewards, replacement master names, nested requirements and escaped labels/query text.
- `git diff --check`.

No full release suite, native Desktop replacement or new GitHub release was performed. A live visual check is still pending; Cloudflare upload is waiting for the user's browser-file selection. The prepared web upload should be rebuilt from the reviewed commit before publication.

Separate source observation for a future calculation review: the current frost-dragon task rows lack an `unlockWeight` dependency despite the existing Heavy Frost description. This change adds display tags only and does not correct or claim validation of that calculation.
