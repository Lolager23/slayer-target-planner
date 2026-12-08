# Slayer XP, XP hunts and variant comparisons

Creature guides show sourced Slayer XP per kill and a combat-only XP/hour estimate
for each available gear style. Combat rates use actual kill time, attack uptime
and stacked targets, excluding travel, gathering, respawns and configured delays.
Off-task kills give zero Slayer XP. XP is not assumed to equal Hitpoints: Cerberus,
for example, gives 690 XP. Bosses, encounter phases, switches and reanimation
methods use calculated DPS timing by default, just like other mapped creatures.
Measured kills/hour, task minutes and explicit manual DPS in **Combat methods**
take priority. Damage estimates use the selected creature's stats; extra phases,
summons, gathering and encounter downtime are not inferred. Set an override when
you want those reflected in the task rate. Missing NPC/equipment mappings and
unknown sourced XP retain their normal explanations rather than invented values.

Target hunts show Slayer XP/hour over complete task cycles, including intervening
and applicable boost/reset filler tasks, requests, skips and travel. Simulated XP
counts only creatures actually killed before the stopping point; an offer-only
goal receives no credit for future target combat. Missing XP/timing affects the XP
display, not the target hunt itself.

## Maximise Slayer XP

Choose **Hunt type > Maximise Slayer XP**. Your previous target hunt is retained.
XP mode compares masters, selects available variants per assignment/location,
searches block proposals and optimises fractional skips against the steady-state
Slayer-point budget. Gear/spell/prayer preferences and measured methods remain in
effect. Proposed block purchases show their setup cost and can be saved without
recording an actual purchase.

Supported strategies are complete-all, sustainable skips and an explicitly
unlimited-funds benchmark. Mortimer modifiers, cape repeats and boosting/reset XP
policies are not ranked by this mode; unsupported cases show a reason. This is a
long-run model, not a finite-session forecast using your starting balance/streak.
Block and variant search is bounded, not a global optimum certificate.

## Compare assignment variants

Open **Compare variants** in the sidebar or a Creature guide's comparison button.
Select the assignment, master/task size and gear style. Sort by XP, gross loot,
net profit, kills/hour or name. Rates include the selected master's task size,
extensions, bracelets, configured delays and travel. Expand a creature's details
to inspect its equipment and edit:

- Gross loot GP per kill, replacing the bundled estimate.
- Supply GP per kill.
- Additional supply GP per hour spent on this creature's task.

Blank clears an override. Enter 0 when there is no cost; unknown costs leave net
profit unknown. Net profit can be negative. Costs are manual and should be reviewed
after gear changes. Edits reprice the view without restarting DPS searches. Values
are saved per character and included in character exports.

The initial data includes 681 sourced XP forms and 226 creatures with partial
direct-drop estimates, using a dated OSRS Wiki/RuneLite instant-sell price snapshot.
Ambiguous alternate-rate tables without a reviewed on-task rate are not totalled.
Shared/rare-drop tables, keys/chests, superiors, collection losses and GE fees are
not completely valued. Rare drops are long-run averages, not guaranteed income.
Separate wave/minion XP and generic boss-task completion bonuses are excluded.
Source links and the price date are displayed. Konar comparisons stay within her
legal assignment areas; Krystilia comparisons require Wilderness locations.

Calculations and imported characters stay on the device. The price snapshot is
bundled; planning does not call a live price API.
