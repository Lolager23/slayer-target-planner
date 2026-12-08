# Simulation starting conditions — 8 December 2026

The compact forecast and full simulator now show the saved starting Slayer points, reserve, affordable paid skips and the selected master's streak group. Unknown points/streaks remain visibly unknown. Early ordinary streaks explain the remaining zero-point completions; Mortimer does not inherit that ordinary reward rule.

The summary names whether the selected plan uses the recorded or proposed block list. Proposed blocks explicitly state whether setup points are deducted or the proposal is assumed already in place without payment. Editing links open and focus the existing main planner controls for points/reserve, the relevant streak and block costs. Calculation rules and saved character values are unchanged by displaying the summary.

## Verification

- Build and TypeScript: passed.
- 35 focused tests passed across simulation starting conditions, usability review, action feedback and view preservation.
- Covered the reported 170-point/50-reserve/zero-streak scenario, paid and unpaid block setup, insufficient setup funding, unknown versus zero facts, all three streak groups, recorded-list equivalence and correct navigation when Quick setup has duplicate controls.
- Actual Brave browser at disposable `http://127.0.0.1:4176`: both summary locations appeared; all three edit buttons focused the correct main planner input and expanded its disclosure.
- Synthetic Maxed/Vannaka scenario: 170 starting points, 50 reserved, zero normal streak, 120 spendable points, four skips and a 420-point unpaid block proposal were displayed. With 1,000 points and setup payment enabled, 420 points were deducted, leaving 530 spendable points and 17 skips. No console errors on these flows.
- Visual layout reviewed in the browser. Production character data and the Desktop application were untouched. Full release suite and packaged Windows acceptance were not run for this UI change.

Delivery is through a pull request. Production deployment follows an authorised merge into `main`; no release or direct production push is included.
