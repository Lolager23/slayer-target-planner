# Slayer Target Planner

Choose the creature you want to kill, find a suitable Slayer master, and prepare your gear and route. Import your RuneLite character exports or explore with the built-in Maxed character.

**[Open in your browser](https://slayer-target-planner-web.pages.dev/)** · **[Download for Windows](https://github.com/Lolager23/slayer-target-planner/releases/latest)** · [Release notes](https://github.com/Lolager23/slayer-target-planner/releases) · [Give feedback](https://github.com/Lolager23/slayer-target-planner/issues/new)

[Install](#install-on-windows) · [Import your character](#import-your-character) · [First hunt](#your-first-hunt-basilisk-knights) · [Gear and locations](#prepare-your-gear-and-route) · [Bank updates](#keep-your-owned-gear-up-to-date) · [Help](#troubleshooting)

The app compares task chance, waiting time and target kills per hour; explains blocks and skips; and provides creature stats, equipment choices, calculated DPS, locations and supplies. Characters stay on your device. It does not play the game or change your in-game account.

## Use in your browser

Open **[Slayer Target Planner](https://slayer-target-planner-web.pages.dev/)** and create a character or explore with Maxed. No installation is needed. In the import wizard, choose your RuneLite character folder or individual export files; the browser remembers this picker's location where supported. On the first selection, navigate to the export folder shown below.

Your characters and calculations stay in this browser for this site. They are separate from the Windows app and other devices; use **Export / Import** to move characters or keep a backup. Clearing site data can remove saved characters. Reload to receive web updates. Windows remains available with automatic export discovery and its native updater.

The website automatically builds from GitHub `main`; Windows packages and release notes remain in GitHub Releases.

## Install on Windows

![Three-step installation diagram: download the portable Windows ZIP, extract the complete folder, and launch Slayer Target Planner.exe.](docs/images/install-windows.svg)

1. Open the **[latest release](https://github.com/Lolager23/slayer-target-planner/releases/latest)** and expand **Assets**.
2. Download `Slayer.Target.Planner.<version>.-.Windows.zip`. GitHub's source-code archives are for contributors.
3. Right-click the downloaded ZIP and choose **Extract All…**. Open the extracted folder.
4. Run **`Slayer Target Planner.exe`**. Keep its DLLs, `resources` and other folders together.

This is a portable Windows x64 app: no installer, administrator access or Node.js is required. The Windows build is unsigned. A `.sha256.txt` file is included with each release for checking the downloaded ZIP.

### Choose your first character

![First-launch dialog, annotated to distinguish creating your own character from exploring with Maxed.](docs/images/first-launch.png)

1. **Create my first character** starts your account setup. Leave **Character Setup Wizard** ticked when creating later characters too.
2. **Use default Maxed** lets you explore with maxed skills, completed quests, area access and all ordinary gear assumed available. Purchased Slayer rewards and task extensions start off; enable only the ones you want to assume.

The sidebar's **New** button adds another character. Switch between characters with the selector above it. You can resume setup or replay the skippable first-hunt tutorial from **Settings → Help & updates**.

## Import your character

Manual setup also works: choose **Set up manually — no plugin needed** in the wizard and enter your account facts. You can import later.

### Export from RuneLite

In RuneLite, open **Configuration → Plugin Hub**, install **Character Export** by DZWNK, and enable its character, bank, inventory, equipment, quest and diary exports. Log into the character you intend to import, **open your bank**, then use the plugin's **Sync Available** and **Open Folder** buttons.

The [plugin's instructions](https://github.com/DZWNK/Character-Export#readme) describe its controls and export coverage. Its Windows account folders are under:

```text
%USERPROFILE%\.runelite\character-exporter\<Character Name>\
```

### Review and apply the files

In the setup wizard, open **Import files**. The Windows app looks for an exported character automatically. If there is more than one, choose the correct character subfolder. You can also use **Choose character folder** or **Choose individual files**; Ctrl+click selects several files.

![Import preview showing the export controls, character/file review, and Import reviewed files button, each numbered.](docs/images/import-review.png)

1. **Find or choose exports** from the correct character folder.
2. **Review the character name, files and import summary.** Use a matching set of exports from the same login session.
3. Select **Import reviewed files** to apply them.

| File | What the planner uses |
| --- | --- |
| `character.json` | Base skill levels; combat level is calculated from them |
| `bank.json` | Owned equipment and recognised teleport stock |
| `inventory.json` | Carried equipment and recognised teleport stock |
| `equipment.json` | Worn equipment |
| `quests.json` | Quest states, derived access and known quest-point rewards |
| `diaries.json` | Supported elite-diary facts that affect planning |

The planner filters non-gear items out of equipment recommendations. Group Storage is not automatically imported by this integration; add shared gear in **Bank & gear**, or import a supported custom Group Storage snapshot.

### Finish the facts an export cannot supply

Continue through the wizard:

- **Combat & points:** enter your current Slayer point balance, point reserve and actual task streaks. These are not supplied by Character Export. Review diaries and unlocked prayers.
- **Slayer rewards:** record purchased creature unlocks and extensions. An import does not buy rewards for you.
- **Access & quests:** review requirements relevant to your chosen master. Ordinary entrances default open; quest/skill gates are derived from known facts.
- **Travel options:** confirm teleports you can use. Permanent options hide after confirmation; consumable options remain toggleable.

Blank account fields mean unknown. Imported snapshots treat omitted quests as not started. Unrecognised quest names do not block hunts or grant assumed unlocks; only supplied QP values count for those names. Manual quest/gear overrides and answered facts survive reimports, so review an old override if a newer export seems to have no effect.

[See the annotated remaining-facts screen and field reference](docs/using-the-app.md#after-an-import).

## Your first hunt: Basilisk Knights

The built-in tutorial practices this hunt without changing your real points, bank or account facts. The screenshots below also use a **demo character**. Their timings, task decisions and results illustrate the controls; your account and completion methods determine your own results.

### 1. Choose what counts as success

![Hunt planner with annotated assignment/variant, stopping event, strategy and ranking controls.](docs/images/hunt-planner.png)

1. Click the creature beside **Target hunt**. Choose **Basilisks** as the assignment and **Basilisk Knight** as the variant.
2. Use **Finish when…** to stop at an offer, a kill count or a drop.
3. Start with **Sustainable skips (long-run)**, or choose another strategy below.
4. Set **Rank by** to **Most target kills / h** to compare how often you can kill your target over full task cycles.

Confirm the requirements and purchased unlocks shown by the planner. For this example, review the **Basilocked** reward and the quest/access requirements for Knights. A task-unlock warning links to the place to record it.

### 2. Compare masters and choose a strategy

In **Masters**, click a master's name to open **Blocks & skips**.

| Measure | How to read it |
| --- | --- |
| Chance | Chance an offer can satisfy the selected creature and location |
| Time to offer | Long-run time to a compatible task; excludes fighting the target when the goal is a task offer |
| Target kills / h | Target throughput over complete cycles, including intervening tasks and travel |
| Setup cost | Points needed for proposed block changes, separate from skipping |

For **Konar**, the location roll matters too. A Basilisks task in the Fremennik Slayer Dungeon does not let you fight Knights in Jormungand's Prison. Read the compatible-location explanation rather than treating every base assignment as a matching target.

| Strategy | Use it when… |
| --- | --- |
| Complete tasks without skipping | You want a no-paid-skip baseline |
| Sustainable skips (long-run) | You want skips funded by rewards over repeated tasks; some tasks may only be skipped sometimes |
| Spend available points | You want to spend a finite balance while keeping your reserve; run a forecast |
| Turael milestone boosting | You want quick filler tasks between main-master milestones |
| Mazchna milestone boosting | You want the same milestone approach with Mazchna as filler |
| Turael resets | You accept the normal streak change and time spent completing replacement tasks |

Proposed blocks are suggestions until you use **Review & record actual list**. Record a list after making the corresponding changes in game. Paid skips use the current balance and reserve; completion rewards are earned after completing a task.

### 3. Use the plan when you roll a task

![Selected master's task lookup and skip policy, annotated with the task search, affordable action and full/partial skip groups.](docs/images/task-decisions.png)

1. In the selected master's plan, type the offered assignment into **Look up an offered task**—for example, **Waterfiends**.
2. Read the action for your current plan and point balance. Recording a completion or paid skip updates the planner's local record; you still perform the action in game.
3. Check **Skip policy**. **Skip whenever affordable** and **Sometimes skip** are separate groups. A partial percentage is a long-run frequency, not an instruction to skip every offer of that task.

When a compatible **Basilisks** task arrives, prepare for the selected variant and location. The example roll is not a prediction of your next task.

### 4. Forecast the full hunt

Use **Forecast** or **Simulate** for your selected master, current funds, streak and stopping event. Compare the median, 90th percentile and chance of success within your chosen session length. One average does not describe the whole hunt.

The results also show assigned kills, creatures killed, tasks completed and tasks skipped. Kill/drop goals include fighting; an offer goal stops when the compatible task is obtained. [Annotated forecast and interpretation](docs/using-the-app.md#read-a-full-hunt-forecast).

## Train Slayer and compare Mortimer offers

Choose **Maximise Slayer XP** at the top of the Hunt planner. **Compare masters** ranks full task cycles. Select a master to see its **Blocks & tasks**.

For Mortimer, enter **Completed Mortimer tasks** in **Account & access → Levels & diaries**. Open **Compare Mortimer offers** and enter each assignment, modifier and value shown in game. The chooser uses your recorded blocks and unlocked choices. It checks your balance and reserve before recommending a paid skip. The long-run comparison can suggest a different block list.

Use **Compare variants** for base task sizes. Mortimer's rolled modifiers are included in the XP planner and live chooser.

## Prepare your gear and route

Open **Creature guide** beside the current target to prepare for that hunt. Open it from the sidebar to browse creatures independently.

Select the exact creature/form, then review its stats, attack styles and weaknesses. **Your gear**, **Locations**, **Trip kit** and **Creature stats** jump to the relevant section.

![Three owned-gear styles for Basilisk Knights with annotations for required shield protection, applying a style, and opening weapon comparisons.](docs/images/creature-gear.png)

1. **Required protection** is retained automatically—such as the reflecting shield in this example.
2. Compare the **Melee**, **Ranged** and **Magic** alternatives in **Best in your Slots**, then use the style you intend to play. These search your recorded usable gear; Maxed can instead assume all ordinary gear is available.
3. **Click an item's icon or info button** to open its swap comparison and selection explanation. **Click its name** to open the Wiki. Choosing a replacement saves it for that creature/style and re-optimises the unpinned slots.

Mid-level and high-end sets below are equipment examples, not claims that you own those items. Tank choices use relevant defensive bonuses for armour fallback and equal-DPS ties; prayer choices prioritise prayer. The swap list shows the whole setup's DPS and the item's bonuses. Required-equipment overrides are hidden until you explicitly enable them, with warnings when protection is missing.

Review ranked **Locations** for access, transport, cannon/multi notes and caveats, then **Trip kit** for potions and other supplies. Enable a missing teleport in **Settings → Travel options** when you obtain it.

DPS is calculated locally. Task timing can use owned-gear DPS when automatic combat timing is enabled in Settings; a retained measured/manual method can take precedence. Use **Combat methods** to review the timing source, kill delay and travel/banking time. [Calculation assumptions and timing help](docs/using-the-app.md#gear-dps-and-task-time).

## Keep your owned gear up to date

In **Bank & gear**, search under **Add equipment**, choose a result with its icon, and enter the quantity to add. You can do this as you get items, without another RuneLite export.

![Owned bank table annotated with page-size selection, slot filtering, sortable headings and manual quantity totals.](docs/images/bank-gear.png)

1. **Rows per page** controls how much equipment is visible; use the page buttons to browse the rest.
2. **Filter by gear slot** and **Search owned equipment** narrow the table.
3. Click a **column heading** to sort the entire filtered list, not just its current page.
4. A table **manual total** is an absolute owned quantity, not an increment. It survives later imports. **Clear manual** returns to the imported quantity; a manual zero makes an item unavailable.

Choose **Personal items** or **Group Storage** before editing. Enable **Include available Group Storage gear in Best in your Slots** when shared equipment should be eligible. Equivalent usable charge variants are grouped; broken or unpowered gear is not silently repaired. Non-combat and obsolete equipment are excluded from recommendations.

## Settings, updates and saved characters

In **Settings → Appearance**, choose a theme such as **Dark mode** and decide which sections or completed access checks to show. Use **Restrictions** to disable normally open locations for restricted accounts or Leagues.

The Windows app can check for stable releases at startup. Use **Settings → Help & updates → Application updates → Check for updates**, then **Restart and update** when ready. For a manual update, close the app and replace the complete application folder with the extracted new release. Your character storage is separate:

```text
%APPDATA%\Slayer Target Planner\
```

Use **Export** in the character sidebar to save your characters, gear and hunt settings as a JSON backup. Use **Import** to restore them or transfer them to another PC. Desktop, browser and local-file copies have separate storage. Theme preferences and calculation caches are separate from character exports.

Do not remove the character-storage folder when replacing the application. Saved calculations are reused while their inputs and calculation version match; relevant changes or an app update can require a refresh.

## Troubleshooting

| Problem | What to check |
| --- | --- |
| No bank gear was imported | Open the bank in RuneLite, use Sync Available, then import from the correct character folder |
| The wrong character or mixed sessions are reported | Re-sync the intended account and select one matching set of files |
| A master is unavailable or conditional | Enable **Show unavailable masters** and open its requirement explanation; follow the correction link |
| An unknown quest is listed | The warning is non-blocking. No extra unlock or missing QP reward is guessed; you can enter the in-game QP total |
| An item is unavailable | Read its skill/availability explanation in the swap list and check your recorded quantities and levels |
| DPS changed but task time did not | Review automatic timing in Settings and retained measured/manual methods in **Combat methods** |
| Import did not replace an old choice | Check manual gear totals and quest/access overrides; they are deliberately preserved |
| Early results use a default rate | Background DPS can refine provisional 5-DPS timings as calculations complete; progress names the current work |
| An update fails | Keep the whole extracted folder together, close other copies, and use the latest release for a manual replacement |

[Report a bug or suggest an improvement](https://github.com/Lolager23/slayer-target-planner/issues/new). Include the installed version, creature/master, steps and a screenshot of the relevant warning. Review character exports before sharing them: they can contain your account name and bank.

## More information

- [Contribute a change](.github/CONTRIBUTING.md) — forks and pull requests welcome; Owen reviews and merges contributions.
- [Field reference, forecasts and calculation limits](docs/using-the-app.md)
- [Developer setup and packaging](docs/development.md)
- [Technical documentation and source reviews](docs/README.md)
- [Release notes and downloads](https://github.com/Lolager23/slayer-target-planner/releases)

Screenshots use synthetic data and numbered explanatory overlays. Game data/art includes OSRS Wiki contributions; see [third-party notices](THIRD_PARTY_NOTICES.txt). Application source is [GPL-3.0-only](LICENSE). This is an independent project, not an official Jagex or RuneLite product.
