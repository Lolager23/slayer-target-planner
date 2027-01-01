# Using Slayer Target Planner

Start with the [illustrated installation and first-hunt guide](../README.md). This reference explains the account fields and results that most often need interpretation. [Downloads and release notes](https://github.com/Lolager23/slayer-target-planner/releases) live in GitHub Releases.

For XP rates, training hunts and gear/loot comparisons, see
[Slayer XP and assignment variants](features/slayer-rewards.md).

## After an import

Check the destination character and gear assumption in the review. Expand each container to see added, removed and changed quantities. The list compares imported snapshots. Manual totals still take priority. **Undo import** restores the previous character state before the next edit.

After setup, try the suggested eligible task or keep your existing target. The practice skip spends only practice points. Expand the probability lesson if you want to understand the chance and wait columns.

![Account setup after a synthetic import, with Slayer points, reserve and normal task streak highlighted.](images/account-facts.png)

1. **Current Slayer points:** enter the balance shown in game. An export supplies no balance; blank remains unknown. Zero is a real answer if you have no points.
2. **Points to keep in reserve:** the part of your balance the planner must preserve. A skip must be affordable before its action.
3. **Normal task streak:** enter the real streak. New-character zeroes are starting assumptions, not imported account facts. Wilderness and Mortimer streaks have separate fields.

| Field or checklist | Meaning |
| --- | --- |
| Base combat skills | Imported base levels, with combat level derived automatically unless manually overridden |
| Quest points | Known completed-quest rewards, plus supplied rewards/totals for unknown names; enter an in-game total to override |
| Elite diaries | New imports refresh automatic answers. A saved choice takes priority until you select **Use automatic detection**. |
| Unlocked prayers | Prayers you actually unlocked; review these after importing |
| Purchased task unlocks | Rewards bought or enabled in game; high stats or completed quests do not purchase them |
| Task extensions | Extensions you bought; these apply across masters and variants for that assignment |
| Area access | Ordinary entrances default open; known quest/skill gates derive from account facts |
| Travel options | Detected or manually enabled routes. Consumable teleports remain switchable |

A manual value wins over an imported value. To follow a new snapshot, clear the relevant override or return the control to Auto. Reimporting one gear container replaces that container's snapshot; other containers and manual quantities remain.

Planner requirement links can open Account & access with a filter, such as **Basilocked**. The shared filter is visible beside the area, quest, unlock and extension lists, with a **Clear filter** button. It stays active while you edit this page and clears when you navigate away. Unlock cards show searchable creature and affected-master tags, including replacement names such as Steve and Kuradal.

The Windows export-folder picker starts in `.runelite/character-exporter`, or the closest existing parent. In supported browsers, folder and file selection share a remembered export location after you choose it once. A website cannot select your private RuneLite directory by path on the first visit; paste the displayed export path into the picker or use RuneLite's **Open Folder** to locate it. Other browsers use the standard file/folder chooser.

Quest exports have three broad progress states, not detailed quest steps. Where the app cannot derive a partial quest stage or special requirement, review its named warning. Unknown quest names never invent access. Unanswered facts after a full import use conservative assumptions and warnings rather than requiring every account field before any hunt can run.

## Controls that follow your setup

The highlighted step in the character wizard marks your position. Choose another step to jump there. On **Account & access**, start typing to reveal **Clear filter**. The bank shows page controls only when the filtered results span multiple pages.

Add a second acceptable target to set priorities. Choose Turael or Mazchna boosting to set the milestone. Under **Saved hunts**, select a saved hunt to reveal **Delete saved hunt**.

In **Full simulation & strategy comparison**, open **Current assignment and cape state**. Choose an active task to enter remaining kills, or a pending offer to enter its options. Konar location checks appear for targets and Mortimer options ask for the appropriate modifier. For a fresh request with cape repeats enabled, supply your previous master and assignment.

## Check an offer at a master

Select your master and type the assignment into **Look up an offered task**. The balance shows your reserve and remaining spendable points. **Compare offers** holds up to three alternatives against the same starting balance. Check the actual location for Konar. Use the Mortimer XP chooser for modifiers.

The current and proposed columns show the same strategy with each list already in place. A change of +0.50 pp means an increase from, for example, 2.00% to 2.50% per offer. The setup cost appears separately. Choose the block basis for the forecast below.

**Quick complete** previews the new balance and streak. Confirm the action you took in game, or cancel. **Undo** reverses the latest edit. Paid skips and Mortimer modifiers have separate review steps.

Use **Record completed task** for timing samples. For example, enter 100 kills, 16 active fighting minutes, 3 minutes gathering monsters and 1 waiting for respawns. This gives 300 kills/hour. Exclude travel and banking. Review the suggestion in the lookup or **Combat methods** before applying it. The planner combines kills and minutes across recorded completions of that assignment and variant. Check for different rooms and equipment before replacing a saved measurement.

## Read a full hunt forecast

![Simulated hunt showing time and session-success metrics, average assigned kills and task counts, and the cumulative success curve.](images/simulation.png)

1. Read **Median**, **90th percentile** and **Success within session** together. A long tail can make the mean much higher than the median. None of these figures guarantees the outcome of one hunt.
2. **Average per hunt** reports assigned kills, actual creatures killed, tasks completed and tasks skipped. These include intervening tasks; assigned kills are not the same as target kills.

The curve shows the chance of reaching the stopping event by a given time. Session hours set the session-success question. Trial count controls simulation sampling; the random seed makes the same scenario repeatable.

**Offer goals** stop at a compatible task offer, before target combat or its completion reward. **Kill goals** include reaching the target quantity. **Drop goals** also include drop randomness. Choose the stopping event before comparing time estimates.

Unfinished trials stay in success-probability denominators. When the run cannot resolve a requested quantile, that value is withheld rather than made up. Sampling intervals do not cover errors in gear, task timings, drop rates or other modelling inputs. Increase the offer horizon or review the setup when unresolved trials matter.

An analytical master-table estimate is a long-run comparison, not the same result as a finite-budget simulation. Use the forecast for funded skips, boosting, resets, current tasks and kill/drop goals. The selected master stays the forecast's master until you choose another.

The **Starts from your saved character** panel beside the forecast and simulator lists your starting points, reserve, affordable skips and relevant task streak. Check these against your in-game account: Character Export does not supply points or streaks. At a low ordinary streak, the panel explains the remaining completions that award no points. Unaffordable skips become completed tasks in the simulation.

Choose **Blocks for this hunt** before running a forecast. The options apply to every master in the comparison. They leave your recorded blocks unchanged.

| Choice | Blocks used | Cost at the start |
| --- | --- | --- |
| Use my current blocks | The list you recorded in **Tasks & blocks** | None |
| Buy proposed blocks | The proposed list | The cost of blocks you still need to buy |
| Assume already paid | The proposed list | None |

For example, Vannaka proposes seven new blocks at 60 points each. With 500 points and a reserve of 50, paying 420 leaves 30 spendable points for one skip. Assuming you already paid leaves 450 spendable points for 15 skips.

![Vannaka starting conditions showing 15 paid skips with current blocks, one after buying the proposal and 15 if already paid.](images/block-choices.png)

To replace a block on a full list, tick the new task and choose the one to remove. Cancelling leaves the list unchanged. If your target is already blocked, **Compare proposed blocks** lets you try a different list without changing your recorded one.

When maximising Slayer XP, the comparison uses proposed blocks. **Best so far** covers only the masters checked. If you cancel, **Resume comparison** picks up the remaining masters. Check **Net Slayer points** to see whether the strategy spends more than it earns.

## Trip checklist

Tick supplies in **Creature guide → Trip kit**. They stay checked when you visit **Bank & gear** and return during the same session. Each character has a separate active checklist. Changing creature, form or location starts a new list. **Reset trip** clears your checks without changing bank quantities.

## Gear DPS and task time

The progress bar counts distinct DPS searches. **Calculated** counts new searches, **reused from cache** counts saved results, and **duplicates avoided** counts additional requests that share a result. Masters still use their own task sizes, weights, skips and points. While the background search runs, unfinished automatic methods show a provisional 5 DPS.

Locations can share a result when combat conditions match. Creature form, Wilderness combat, heat protection and stack size can require separate searches. For example, Krystilia's Hellhounds use Wilderness bonuses. A saved location outside the Wilderness is flagged for that master. The Wilderness zombie estimate uses level 18 because the source lists levels 18 and 24 without assigning a level to each spawn.

**Best in your Slots** performs a bounded search of usable owned gear, or assumed ordinary gear when that setting is enabled. It checks supported styles, ammunition, reviewed equipment requirements and required creature/location items. Explicit gear choices stay pinned while other slots are re-optimised.

Under **Settings → Combat**, set **DPS value per prayer bonus** to allow prayer gear to replace a faster setup. The default is 0. At 0.05, gaining 8 prayer permits up to 0.4 DPS lost. The search compares actual aggregate DPS plus the preference multiplied by total setup prayer, so swaps use the net prayer gained. Stacked attacks use aggregate DPS. The preference applies to all combat styles, including tank setups, while required protection and pinned gear remain fixed. Comparisons show a separate sortable preference score; displayed DPS and kill time always use actual gear performance. This setting is saved per character and is not an estimate of potion cost or prayer duration.

In the Magic card, choose **Magic spell** to save an exact supported spell for this creature. Available choices follow Magic level, the configured spellbook and known spellbook quest access. **Automatic** restores the normal best-spell/powered-staff search. A specific spell requires a compatible autocasting weapon; if you pinned an incompatible weapon, reset that gear choice. Runes are assumed available. Changing the spell selects Magic for this creature, preserves your recorded manual rates, and refreshes its calculated task timing and affected master plans in the background. Other creatures and combat styles reuse their cached gear searches.

**Settings → Ammunition** sets a floor for each ammunition family. Automatic metal floors follow combat level: 3–23 All tiers, 24–43 Iron, 44–64 Steel, 65–85 Mithril, 86–105 Adamant and 106–126 Rune. Unknown combat level includes all tiers. Manual choices survive later imports; returning a selector to Automatic follows imported or edited levels again.

The floor applies to thrown weapons, loaded blowpipe darts, ammunition swaps and weapon pairings. Seeking, poison and fire variants follow their material. Enchanted bolts follow their underlying metal, so a Rune floor excludes adamant ruby/diamond bolts (including enchanted ones); dragon versions remain eligible. Broad bolts, antler bolts, kebbit bolts, chinchompas and salamander tar have separate progressions. Single-tier special ammunition remains eligible; normal weapon/level checks still apply. Tar floors apply in every salamander style.

Bank quantities are retained. If a saved choice falls below a raised minimum, its DPS becomes unavailable with a Settings link. Choose higher-tier ammunition, reset that style’s gear choices, or lower the minimum. The app does not substitute a lower tier silently. Affected searches and hunt timings refresh in background workers, reusing unaffected style searches; measured/manual timing retains its existing priority.

For DPS-neutral armour choices, **Tank** favours defence against the creature's actual attack accuracy types, then prayer. **Prayer** reverses those two priorities. Hybrid names matter: magical melee uses Magic defence. When several defence types genuinely apply, their bonuses are averaged equally. This is not a simulation of incoming damage, attack frequency or survival.

**Elemental spell unlocks** are recorded in Settings, Account & access and the setup wizard. Confirm only fragments you have broken and consumed: whispering wind, deep water, living earth and burning fire each permanently add +2 base max hit to their own element’s standard spells. They work independently of prayers and stack with a matching elemental amulet. Normal characters start with these off; Maxed assumes all four unlocked. Imports preserve your choices and do not infer consumption from bank ownership or quests.

Elemental amulet and the four component amulets require 59 Magic to equip; altar Runecraft requirements apply to making them. Their +2 is added before magic damage and elemental weakness bonuses, so a final max-hit increase can exceed two. Component amulets affect their own element; Elemental amulet covers all four. The gear search retains these effects even when higher raw-stat necklaces are available. Combat assumptions identify the applied amulet and fragment bonuses.

Search for a weapon while the comparisons are still running. The guide works on matching weapons first. Saving an item can also switch the creature’s combat style. Use **Undo item and style change** to restore the previous choice during the same session.

The swap list's DPS belongs to the **whole resulting setup**. Prayer and defensive columns show item bonuses. Weapon previews can rebuild the remaining unpinned gear, while most other one-slot comparisons hold the rest fixed. Read the comparison's own explanation for its scope.

Enable **Show individual attack bonuses** to compare stab, slash, crush, magic and ranged accuracy alongside the optional defensive bonuses. Weapon rows include their listed ammunition in attack bonuses. Click an item/stat heading to sort, then click again to reverse it. Unavailable DPS stays at the bottom in either direction. **Reset order** restores the default recommendation order with the shown setup first. These display controls do not change gear or recalculate DPS.

The strict-upgrade filter applies only to reviewed permanent stat gear. A candidate must preserve every combat bonus, weight, speed, weapon reach and ammunition option, with at least one improvement. Utility, special attacks, passives, sets, charges and creature protection stay outside that proof. Shortbows do not hide longer-reaching longbows. The bank and swap list share this policy; selected gear stays visible, and the swap list lets you expand stat-inferior choices. “Upgrade” here compares combat stats and capabilities, not price or death-loss risk.

**Mid-level** and **high-end** gear are curated equipment examples. Their displayed DPS is calculated at the active character's levels; the example's item unlocks are assumed. They do not assert that you own those items.

Task time combines combat with configured attack uptime, between-kill delay and travel/banking. If **Combat methods** retains a measured/manual timing, that can take precedence over a DPS estimate. Bosses, phases, switches and reanimation methods use calculated combat estimates by default as well. These estimates use the listed creature stats and do not infer extra encounter phases, summons or downtime; override the method when you want a measured full-fight rate.

Estimates do not generally include special-attack rotations, thralls, healing, movement or every encounter mechanic. Multi-target throughput needs an appropriate location and pod size. Reviewed limitations are shown with the setup; changing a figure does not verify that it is achievable in game.

## Conservative gear and supply estimates

In **Creature guide**, compare the combined and single-target figures for your chosen room. **Conservative · single target** removes ideal stacking. Choose a style to save that preview. The guide shows combat-only XP. The hunt uses the saved timing method, including any measured override.

In **Settings → Combat**, set a Wilderness equipment budget in GP. A blank or zero value clears it. The cap covers the entire recommended kit at the 8 December 2026 instant-buy snapshot, counting 100 projectiles per ammunition stack. Gear without a price is excluded. A pinned item can make the setup unaffordable. Example outfits, consumable supplies and charges are separate. The cap estimates equipment cost. Actual loss depends on skull status, item protection and death rules.

In **Combat methods**, open **Steel cannon** for a confirmed room. The example assumes 900 balls per hour and 6 useful damage per shot, or 1.5 extra DPS. Replace both values with observations from that room. Include misses, shots at other creatures and wasted damage in the average. [Cannon placement and firing rules](https://oldschool.runescape.wiki/w/Dwarf_multicannon) limit the useful rate. The planner shortens only the calculated fighting time and preserves respawns and travel. Changing rooms suspends that preset. Manual and measured rates already include any damage you observed.

Expand the variant's **rates, gear and economy assumptions** in **Compare variants** to choose an hourly food or potion preset. Edit the resulting GP value for your trip. The cost of a full hour of enabled cannon ammunition is added separately, so exclude it from other supply inputs. These costs affect net profit. Combat boosts are set independently.

## Blocks, skips and extensions

- **Actual blocks** are the list recorded as active in game. **Proposed blocks** are a possible future list; review and record them after making the real change.
- A paid skip costs points before completion rewards can be earned. Removing a block is not a refund.
- **Sometimes skip** describes a long-run fraction. The task lookup uses the current balance/reserve and keeps a once-per-offer decision until you request a new offer.
- **Turael boosting** completes filler tasks before a main-master milestone. **Turael resets** replace tasks and change the normal streak. Their times include the filler/replacement work.
- Confirm purchased extensions in setup or Account & access. Kills-per-hour comparisons can show the difference an extension makes; an in-app recommendation does not buy it.

## Storage and privacy

Character JSON exports contain account facts, owned items and hunt settings. They can reveal your account name and bank. Calculation caches and appearance preferences are separate. Keep character exports private unless you intend to share that information.

The app reads selected local exports and does not upload your bank or quest data. Online actions include GitHub update checks/downloads, optional public hiscores lookup for an entered name, and source links you open. Offline calculations use bundled data and a pinned combat engine; they do not scrape the Wiki while you plan.

The Windows app's character storage is `%APPDATA%\Slayer Target Planner\`. Browser and local-file copies have their own storage. Replacing the application folder keeps the Windows character store; transferring to a different device or storage environment requires Export/Import.

For a problem, use [Give feedback](https://github.com/Lolager23/slayer-target-planner/issues/new) and include the installed version, target, selected master, settings needed to reproduce it and the exact warning. An example character export can help if you have reviewed it for private data.
