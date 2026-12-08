# Reward source snapshots

The two JSON files retain public bulk responses from the OSRS Wiki/RuneLite price
API, with their source URLs and UTC capture times. They were retrieved once with
an identifying SlayerTargetPlanner user agent, spaced three seconds apart. No
creature pages were fetched for this increment.

Run `python tools/build_creature_rewards.py` to rebuild the derived reward facts
offline using these responses and existing source/variant page captures. Runtime
code bundles only derived facts. Drop values are partial. Wiki templates are not
executed. Ambiguous alternate-rate tables have no automatic total. Latest low
prices are used before GE fees, with Coins at face value. Numeric quantity ranges
use their arithmetic mean. Missing/unparsed/unpriced rows are omissions, not zero.
Source-derived boss categories require measured full-encounter timing.

Refreshes should deliberately retain new capture metadata, rebuild and review the
extract. This is not a background refresh or scraping task.
