# Creature-specific combat-area reviews — 4.2.0

Included in 4.2.0. See [release acceptance](../verification/4.2.0.md) for the
full-suite and packaged-artifact results; implementation-stage notes below retain
their original verification scope.

The Creature Guide now reads revisioned combat-area facts for each creature and
listed location. This replaces many missing flags and corrects broad assumptions
that were being applied across different rooms. The data covers all 298 selectable
creatures; every visible form/location combination has a recorded review outcome.

## Results and limits

Of 2,059 visible creature/form/location entries, 1,484 now have a combat
classification: 873 single-way, 453 multi-combat, six singles-plus, 105 mixed-room
and 47 special-engagement entries. Previously only 100 had a combat flag. These
are entries across creature forms, not 2,059 distinct physical places. Evidence
covers at least one listed spawn in 252 canonical locations; that does not prove
every room or creature in those locations has the same rules.

The remaining 575 entries retain an explicit unconfirmed state. They mostly
involve broad town/region labels, minor incidental spawns, or sources that describe
travel without establishing the exact combat boundary. Their records are included
in the [complete audit](../reference/location-combat-audit.csv). Absence from a
multi-combat list, permission to use a cannon, or a nearby monster's room is not
evidence that these are single-way. No in-game boundary verification was run.

The follow-up pass resolved **73 of the previous 648 unconfirmed entries across
32 canonical areas**, and narrowed eight previously mixed entries using more
specific evidence. The [follow-up list](../reference/location-combat-follow-up.csv)
records each changed creature/form/location and its sources. Examples include both
Fossil Island wyvern caves, Mourner Tunnels, several crab spots, cave bugs/slimes,
and individual outdoor spawns. Tonali's southern earthen-nagua rooms are now
confirmed singles; the Sun Chamber remains multi. Ancient zygomites have a
confirmed multi spawn in Stalker Den without changing other stalker-room rules.
Amoxliatl retains its own solo-instance explanation instead of inheriting the
nearby ordinary frost-nagua area's flag.

Important corrections include:

- Catacombs brutal dragons are single-way; ordinary chambers remain multi.
- Jormungand's Prison dagannoths are multi, while basilisks and knights are singles.
- Taverley, Brimhaven, Iorwerth and other reviewed single-way dungeons no longer
  require a missing manual multi confirmation. Cannon permission stays separate.
- Tonali's named Moon/Sun chambers are multi. This evidence is not extended to
  southern chambers merely because the same creatures appear there.
- Gryphon Caves, Stalker Den, araxyte rooms, Smoke Dungeon and other mixed areas
  display **mixed rooms**, with an explanation of the relevant sections.
- Revenant Caves and the lesser Wilderness boss lairs display **singles-plus**.
- Tormented demons' one/two/three engagement rules are distinguished from ordinary
  multi-combat. Solo boss and quest exceptions do not imply stackable boss spawns.
- Canifis werewolves remain single-way; the rooftop cannon trick works by keeping
  the player out of direct combat, not by changing the street's combat rules.

The badge has a short explanation on hover. Expand **Reviewed combat area** for
the scope and source links/revisions. Only a confirmed multi-combat spawn receives
the multi ranking benefit or accepts a multi-target pod override. Mixed, special
and unconfirmed areas retain conservative single-target planning. This change does
not implement the weapon/multi-target DPS fixes identified by the separate audit,
nor does a multi flag establish the number of stackable targets.

## Sources and maintenance

`tools/location_combat_tables.py` reads explicit Yes/No cells in retained Slayer
location tables. It respects nested template/link pipes and rejects incomplete,
rowspan and ambiguous rows. Table facts remain scoped to the assignment and
named location; one monster's table is not copied onto every creature in a town.
`tools/location_combat_rules.py` records reviewed room/creature exceptions with
their owning sources. Named-chamber rules can require a matching location label.
The verified title map in `tools/combat_source_titles.py` resolves specialist
pages whose spelling, singular/plural or capitalisation differs from the
assignment display name. Supplementary Defence pure facts are matched to the
named monster, not every creature sharing its task or region.

Existing captures were reused. Additional references were requested through the
MediaWiki API in five sequential batches of at most ten, with five-second gaps,
plus one explicit four-title follow-up. Redirects and absent pages are retained
as well as successful captures. There was no Wiki HTML scraping or parallel page
fetching, and neither normal builds nor application use request Wiki data.
The follow-up used one bounded task-title index lookup and two sequential API
batches totalling 15 explicit references, with a five-second gap.

The follow-up also retained the normal-world Multi Lines map at commit
`694b258744a4dcb2c9d19b18a7aae38875eb9113` (8 June 2026). Its exact upstream Git
blob is verified offline. It supplies **positive-only evidence** for 23 previously
unreviewed source rows: every published spawn tile must be inside an enabled,
non-removed, non-Wilderness mapped rectangle. All duplicate source rows for a
location are checked together. Missing coordinates/planes, upper floors, moving
ships and instanced/quest labels are excluded. Missing map coverage never means
single-combat; no DMM map or disabled/historical Wilderness rectangles are used.
Movement outside a mapped boundary remains an explicit caveat. This is published
boundary evidence, not live in-game acceptance.

Reproduce offline:

```text
python tools/build_location_combat_reviews.py
python tools/build_location_combat_reviews.py --check
python tests/location_combat_tables_test.py
python tests/location_combat_map_test.py
npm run build
npm run typecheck
```

`data/location-combat-reviews.json` retains the explanations and 173 source
identities. `data/location-combat-rules.json` contains only calculation modes.
The retained BSD-licensed boundary source and licence are organised under
`data/combat-map-sources/`. Its publisher and pinned commit are labelled separately
from Wiki revision links. The calculation worker excludes both the detailed
evidence JSON and the map payload; editing presentation
notes alone does not invalidate its persistent calculation fingerprint. This
behaviour/data change does invalidate older calculations once, as required.
Saved character facts, gear and manual location restrictions are unchanged.

The generated CSV has 1,147 source creature/location rows, including 746 with
reviewed outcomes and 401 explicit source gaps. Some source rows repeat a label
for different versions. Runtime forms and synthetic locations account for the
different visible-entry counts above.

## Verification

Build and TypeScript passed. All 78 affected Node tests and nine Python parser/map
tests passed, covering all visible entries, revisioned sources, room exceptions,
unknown preservation, UI labels/escaping, offline regeneration, worker payload,
guide behaviour, gear calculations and persistent cache behaviour. Boundary checks
cover uncovered tiles, partial/duplicate rows, missing planes, moving/instanced
locations, half-open rectangle edges, historical data and a tampered source blob. The full
release suite and interactive/native UI acceptance were not run. No release,
push, Desktop replacement or live character-data edit was performed.
