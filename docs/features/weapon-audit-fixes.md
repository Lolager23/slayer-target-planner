# Weapon audit fixes — 4.2.0

Included in 4.2.0. See [release acceptance](../verification/4.2.0.md) for the
full-suite and packaged-artifact results; implementation-stage notes below retain
their original verification scope.

This implements the verified selection, eligibility and calculation-input defects
from the [weapon audit](../verification/weapon-ranking-audit.md). That audit's
894-case rankings remain a **historical pre-fix snapshot**, not a refreshed ranking
database. No release, push, Desktop replacement or live-character edits were made.

## Implemented

| Finding | Result |
| --- | --- |
| Passive weapons lost before calculation | Obligator, Ursine/Viggora, Sunspear, Twinflame, Soulreaper, Venator, chinchompas, Hallowfell, Hallowed flail, Dual macuahuitl and halberds survive raw-stat screening. The existing engine evaluates their supported normal-hit mechanics. Four finalists per style remain bounded for performance. |
| Porazdir accepted invalid damage | Every calculation path requires Flames of Zamorak. Powered spells and Demonbane are rejected. Autocasting Accursed/Thammaron sceptre `(a)` variants are accepted; powered variants cannot autocast. |
| Turoth/Kurask ammo and staff gates | Required broad ammunition is filtered **before** selecting the strongest basic projectile. Compatible bows and Magic Dart staves can compete. Ordinary ammunition and non-damaging spells do not gain permission. Weapon comparisons share the same filters. |
| Flying enemies blocked all melee | Halberds reach the engine; ordinary melee still fails its flying-enemy check. |
| Harpie bug lantern mismatch | Required protection recognises item 7053, name Bug lantern, version Lit. Unlit lanterns and two-handed conflicts stay invalid. |
| Tortugan shield in the wrong slot | Shellbane protection occupies the cape slot, including curated examples. Ordinary gryphons do not require it; the superior preparation caveat remains. |
| Twinflame spell screening | Bolt, Blast and Wave candidates are retained alongside Surge, so its passive can determine the best spell. |
| Missing interacting armour seeds | Mixed Slayer helmet/black mask plus crystal body/legs and the Blood Moon set are seeded. All set seeds resolve explicit engine-equivalent cosmetic/charge IDs, including dyed crystal armour and recoloured Slayer helmets. Required protection and explicit slot pins still win. |
| Special warnings rejected normal attacks | Exact Zorya's tome and Rondache special-only diagnostics no longer invalidate normal attacks. Their special attacks remain excluded. Other unsupported normal effects stay restricted. |
| Reviewed equip requirements missing | Added Obligator (85 Attack), Zorya's tome (85 Magic), Rondache (80 Defence), Sunspear (50 Attack), Hallowfell (75 Attack), and Tortugan shield (no equip skill threshold). These work without accepting all unknown requirements. Six additions reduce unreviewed ordinary combat items from 158 to 152. |
| Soulreaper always had zero stacks | Settings now select 0–5 maintained stacks, defaulting to five for sustained comparisons. Notes identify the assumption and exclude ramp-up/decay. Explicit zero is retained through import/export. |
| Zeal absent | Added the unlocked prayer with 84 Prayer, 75 Attack/Strength and 70 Defence gates. It takes precedence over Piety when confirmed. New Maxed scenarios assume the unlock; ordinary characters start with it off. Existing saved prayer choices are preserved. |
| Missing saturated-heart scenario | A separate potion option uses saturated heart for magic and the existing super-combat/ranging boosts for other styles. The standard Magic-potion scenario remains available. |
| Chinchompas treated as single-target | Use the confirmed multi location and reviewed/overridden pod, capped at nine. Identical-creature aggregate damage and complete-batch hunter timing use the same stack convention as barrage. Notes disclose four-tile accuracy, homogeneous targets and idealised timing. |
| Missing Catacombs barrage pods | Default to nine Abyssal demons in the northern spawn group, and seven Greater nechryael in one room. These are room-specific planning assumptions; gathering, teleport disruption, respawns and smaller pulls still need allowances. Death spawns are excluded. |

These settings participate in the existing combat identity and durable cache
fingerprint. Hunt-only edits still reuse saved combat results. No cache files or
account data were deleted to apply these fixes.

## Sources

The pinned engine remains `3da927f4280c73154fa59e4e90eb374af5123d32`;
its formulas were not changed. Jagex describes the
[Fractured Archive weapons and Zeal](https://secure.runescape.com/m=news/the-fractured-archive---out-today?oldschool=1).
Exact equipment requirements and source revisions are retained in
`data/equipment-requirement-reviews.json` and `data/equipment-sources/`:

- [Obligator, revision 15416856](https://oldschool.runescape.wiki/w/Obligator?oldid=15416856),
  [Zorya's tome, revision 15421736](https://oldschool.runescape.wiki/w/Zorya%27s_tome?oldid=15421736),
  [Rondache, revision 15417656](https://oldschool.runescape.wiki/w/Rondache?oldid=15417656).
- [Sunspear acquisition/mechanics, revision 15372202](https://oldschool.runescape.wiki/w/Sunspear?oldid=15372202),
  [Attack unlock table, revision 15392298](https://oldschool.runescape.wiki/w/Attack/Level_up_table?oldid=15392298),
  [Hallowfell, revision 15421870](https://oldschool.runescape.wiki/w/Hallowfell?oldid=15421870),
  [Tortugan shield, revision 15193827](https://oldschool.runescape.wiki/w/Tortugan_shield?oldid=15193827).
- [Zeal, revision 15398351](https://oldschool.runescape.wiki/w/Zeal?oldid=15398351),
  [Chinchompa mechanics, revision 15327917](https://oldschool.runescape.wiki/w/Chinchompa_(weapon)?oldid=15327917).
- Existing retained [Abyssal demon spawns, revision 15391821](https://oldschool.runescape.wiki/w/Abyssal_demon?oldid=15391821)
  have nine northern coordinates; [Greater nechryael spawns, revision 15341801](https://oldschool.runescape.wiki/w/Greater_Nechryael?oldid=15341801)
  and [task strategy, revision 15359113](https://oldschool.runescape.wiki/w/Slayer_task/Nechryael?oldid=15359113)
  establish two rooms of seven. Earlier audit eight-target overrides were sensitivity
  examples, not verified default counts.

New source capture used three explicit API batches (5, 3 and 3 named pages), spaced
apart, with no crawl, HTML scraping or runtime Wiki dependency. Existing creature
and task sources were reused. The identical existing Venator page capture retains
its earlier pinned revision. Wiki adaptation attribution remains in
`THIRD_PARTY_NOTICES.txt`.

## Remaining limits

- Venator bounces, Hallowfell cleaves and Obligator's line attacks still contribute
  **primary-target DPS only**. Result notes and multi-location weapon comparison
  explanations identify this. A reviewed secondary-hit model is still needed:
  hit caps, reduced max hits, independent accuracy, target geometry and partial
  kills cannot be represented by multiplying by every creature in the pod.
  Retained references: [Venator, revision 15393748](https://oldschool.runescape.wiki/w/Venator_bow?oldid=15393748)
  and [Hallowfell cleaving, revision 15404579](https://oldschool.runescape.wiki/w/Hallowfell/Cleaving_guide?oldid=15404579).
- Soulreaper ramp-up/decay, special rotations, movement, healing, supplies and
  finite joint kill distributions are not modelled. Boss/phase and Juvinate
  finishing methods retain configured full-fight timing. Shield protection is
  not removed to imitate a guide's different antifire strategy.
- Bounded optimisation is not a global-optimum proof. The all-creature external
  ranking audit has not been rerun after these changes. Its old mechanics probe
  intentionally reproduces pre-fix defects and is not a current acceptance test.

## Validation

Build and TypeScript pass. Sixteen new production-path regressions cover the fixes,
including selected-vs-pinned set results, actual normal attacks, requirement gates,
import/export, cache inputs, UI controls and complete chinchompa hunter batches.
Affected ammo, gear, guide, account, timing, cache and Maxed tests were also run.
One older comparison fixture selected a Catacombs location while retaining the
Smoke Dungeon form; it now selects the matching form and passes.

Local traces are under ignored `.desktop-build/verification/weapon-audit-fixes*`.
The broader run covered 156 cases; the corrected comparison file passed all 11
on rerun. Subsequent pod/timing checks passed 66 cases, and the final fix/setup-UI
check passed 20; final comparison/explanation checks passed 27. Counts overlap. Full release tests and native UI acceptance were
not run; no release was requested.
