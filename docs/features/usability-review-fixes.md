# Fresh-user usability review fixes

Unreleased, 4 December 2026. Based on an independent UI-only review of 4.2.0.

| Finding | Change |
| --- | --- |
| Navigation lost the user's place | Scroll and disclosure state are remembered per character and view. New setup steps start at the heading. Worker refreshes retain the current editor and position. Requirement actions focus and highlight the exact quest, reward or skill control. |
| Headline estimate was detached from a finite-point forecast | The recommended-master card now offers **Forecast with your current points**, showing that master's simulated median, session success interval and unfinished trials beside the stationary estimate. Full results remain available through a direct jump. |
| Recommended and selected masters were confusing | The selector says **Viewing strategy for**. The recommendation names the currently viewed master and offers **Use recommended master**. A forecast selects the master it simulates. Results arriving after a master switch stay attached to their originating master. |
| Wizard checkmarks overstated completion | Navigation no longer grants completion checkmarks. Import status depends on an applied import, with an explicit manual-setup label otherwise. Readiness counts all 18 skill fields used in setup, including noncombat requirements, and shows combat level separately. Hunter is now included in the wizard as well as Account & access. |
| Personalised preparation was hard to reach | **Prepare this hunt** explicitly transfers the chosen hunt creature, method location and style to the guide without editing the character or hunt. Sticky shortcuts jump to owned gear, locations, trip kit and stats. Owned gear appears before example loadouts. Ordinary guide navigation continues to preserve its independent creature selection. |
| Example stat labels contradicted DPS inputs | Equipment examples are labelled as mid-level/high-end equipment calculated at the active character's levels. They no longer claim to calculate with 99 stats. |
| Slayer Tower directions and location feedback were unclear | Tower arrival options now continue to the Bloodveld room or task-only basement. The route strip uses an available arrival option. Choosing a location highlights its confirmation in place instead of jumping up to the setup. Combat-area disclosures spell out single-way, multicombat, singles-plus and mixed rules. |

Slayer Tower directions were checked against the [Tower](https://oldschool.runescape.wiki/w/Slayer_Tower), [Bloodveld](https://oldschool.runescape.wiki/w/Bloodveld) and [Slayer ring](https://oldschool.runescape.wiki/w/Slayer_ring) references. No bulk Wiki crawl was performed. Room-specific directions were added for the reported Tower case; this is not a new audit of every location's walking directions.

## Verification and limits

Build, TypeScript and focused regressions passed. New regressions cover truthful
manual setup status, noncombat missing fields, explicit hunt-to-guide transfer,
gear order and labels, forecast identity and uncertainty, exact requirement links,
Tower arrival/room directions, per-view scroll/disclosures and worker refreshes.
See the current count and command in [the verification record](../../VERIFICATION.md).

In an isolated localhost preview, a synthetic character exercised first-character
setup, step transitions, incomplete readiness, the hunt preparation shortcut,
gear/location section jumps, a missing-points correction link and a 100-trial
forecast. The median and session probability appeared on the recommendation.
A missing Fremennik Exiles route requirement opened its exact quest selector,
scrolled it into view and highlighted it. The initial visual check caught a jump
centering a tall section; jumps now align the heading below the shortcut bar.

The preview used separate browser storage. No Desktop character data was edited.
The full release suite, packaged Windows validation and in-game route acceptance
were not run. No version bump, publication or Desktop replacement is included.
