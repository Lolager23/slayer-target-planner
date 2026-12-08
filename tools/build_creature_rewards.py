"""Extract XP and conservative direct-drop estimates from retained pages. No network I/O."""
import json
import re
from pathlib import Path
from guide_wikitext import templates, fields, number, plain
ROOT = Path(__file__).resolve().parents[1]
def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))
def quantity(value):
    text = re.sub(r"\s*\(noted\)", "", plain(value), flags=re.I).replace(",", "").strip()
    if re.fullmatch(r"\d+(?:\.\d+)?", text):
        return float(text)
    match = re.fullmatch(r"(\d+)[-\u2013](\d+)", text)
    return (int(match[1]) + int(match[2])) / 2 if match else None
def probability(value):
    text = plain(value).replace(",", "").strip()
    if text.lower() == "always":
        return 1.0
    match = re.fullmatch(r"(\d+(?:\.\d+)?)/(\d+(?:\.\d+)?)", text)
    return float(match[1]) / float(match[2]) if match and float(match[2]) else None
def build():
    pages = {read(p).get("title", "").casefold(): read(p) for folder in ["sources", "variant-sources"] for p in sorted((ROOT/"data"/folder).glob("*.json"))}
    guide = read(ROOT/"data/creature-guide.json")
    variants = {v["id"]: v for v in read(ROOT/"data/catalogue.json")["variants"] + read(ROOT/"data/variant-additions.json")["variants"]}
    mapping, latest = read(ROOT/"data/reward-sources/mapping.json"), read(ROOT/"data/reward-sources/latest.json")
    prices = {row["name"].casefold(): latest["payload"]["data"].get(str(row["id"]), {}).get("low") for row in mapping["payload"]}
    result = {}
    for vid, record in guide["records"].items():
        page = pages.get(record["source"]["title"].casefold(), {})
        text = page.get("revisions", [{}])[0].get("slots", {}).get("main", {}).get("content", "")
        box = fields(next(templates(text, "Infobox Monster"), ""))
        xp = {}
        for form in record["forms"]:
            suffix = form["id"].replace("form-", "") if form["id"].startswith("form-") else ""
            value = number(box.get("slayxp"+suffix, box.get("slayxp", "")))
            xp[form["id"]] = {"value": value, "status": "source" if value is not None else "unknown"}
        total, valued, omitted, conditional, seen = 0.0, 0, 0, False, set()
        drops = []
        for body in templates(text, "DropsLine"):
            row = fields(body)
            name = plain(row.get("name", ""))
            q, chance = quantity(row.get("quantity", "")), probability(row.get("rarity", ""))
            if row.get("altrarity"):
                known = next((d for d in variants.get(vid, {}).get("drops", []) if d["name"].casefold() == name.casefold()), None)
                if known:
                    chance = known["onTask"]
                else:
                    conditional = True
            key = (name, q, chance)
            if key in seen:
                continue
            seen.add(key)
            price = 1 if name == "Coins" else prices.get(name.casefold())
            if q is None or chance is None or not 0 <= chance <= 1 or not isinstance(price, (float, int)):
                omitted += 1
                continue
            value = price * q * chance
            total += value
            valued += 1
            drops.append({"name": name, "quantity": q, "probability": chance, "unitGp": price, "expectedGp": round(value, 4)})
        # Explicit alternate rates without a reviewed on-task choice can be mutually
        # exclusive, so do not publish a misleading sum for those pages.
        result[vid] = {"measuredEncounter": bool(re.search(r"\bboss(?:es)?\b", plain(box.get("cat", "")), re.I) or next(templates(text, "Bosses"), None)), "forms": xp, "lootGpPerKill": round(total, 2) if valued and not conditional else None,
            "lootStatus": "partial-direct-drops" if valued and not conditional else "unreviewed",
            "pricedRows": valued, "omittedRows": omitted, "conditional": conditional,
            "drops": drops, "source": record["source"]}
    return {"version": "2026-12-08.1", "priceCaptured": latest["captured"], "priceSource": latest["source"],
        "priceBasis": "Latest low (instant-sell) snapshot, before GE fees; coins at face value.",
        "limitations": "Partial direct drops only. Shared tables, conditional tables, keys/chests, superiors and collection losses are not fully valued. Rare drops are long-run averages, not guaranteed income.", "records": result}
if __name__ == "__main__":
    result = build()
    (ROOT/"data/creature-rewards.json").write_text(json.dumps(result, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    print(len(result["records"]), "creatures;", sum(r["lootGpPerKill"] is not None for r in result["records"].values()), "partial loot estimates;", sum(x["value"] is not None for r in result["records"].values() for x in r["forms"].values()), "source XP forms. Zero Wiki page requests.")
