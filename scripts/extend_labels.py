"""Augment the pinned baseline without discarding revisions absent from a later export."""
import json
from collections import defaultdict
from pathlib import Path
import sys

if __package__:
    from . import build_conditions as safety, build_indications as uses
else:
    import build_conditions as safety
    import build_indications as uses


def contraindications(text, ingredients):
    # Require both a reviewed ingredient and a specific restriction, never
    # just the condition name. Messages retain the qualifying circumstances.
    if ingredients & set("codeine hydrocodone oxycodone morphine hydromorphone fentanyl "
                         "buprenorphine tramadol methadone oxymorphone tapentadol".split()):
        if ("acute or severe bronchial asthma in an unmonitored setting" in text
                and "resuscitative equipment" in text):
            yield "asthma"
        if "known or suspected gastrointestinal obstruction" in text:
            yield "obstruction"
    if "bupropion" in ingredients and "seizure disorder" in text:
        yield "seizures"
    if ingredients & {"metoprolol", "carvedilol", "sotalol"} and "decompensated heart failure" in text:
        yield "failure"
    if ingredients & {"metformin", "fenofibrate"} and "severe renal impairment" in text:
        yield "kidney"
    if ingredients & {"sumatriptan", "carvedilol", "teriflunomide"} and "severe hepatic impairment" in text:
        yield "liver"
    if ("uncontrolled hypertension" in text and ingredients & {
            "sumatriptan", "rizatriptan", "eletriptan", "zolmitriptan", "naratriptan",
            "frovatriptan", "almotriptan", "epoetin alfa", "darbepoetin alfa"}):
        yield "pressure"


def records(folder):
    import hashlib
    import ijson
    import zipfile

    manifest = uses.ROOT / "scripts/supplement-sources.sha256"
    for i, line in enumerate(manifest.read_text().splitlines(), 1):
        archive = folder / f"{i:02}.zip"
        with archive.open("rb") as stream:
            if hashlib.file_digest(stream, "sha256").hexdigest() != line.split()[0]:
                raise ValueError(f"Wrong export for {archive}")
        with zipfile.ZipFile(archive) as z, z.open(z.namelist()[0]) as stream:
            for row in ijson.items(stream, "results.item"):
                if (row["set_id"], row["version"]) in uses.CODES or row["set_id"] in safety.guides:
                    yield row
        print(archive.name, flush=True)


def extend(rows):
    path = uses.DATA / "condition-labels.json"
    base = json.loads(path.read_text())
    # Rebuild all supplemental rows, even when rerun on an extended index.
    original = base.get("baseSourceCount", len(base["sources"]))
    sources = list(map(tuple, base["sources"][:original]))
    refs = {source: i for i, source in enumerate(sources)}

    def cite(source):
        if source not in refs:
            refs[source] = len(sources)
            sources.append(source)
        return refs[source]

    assert list(safety.sections.values()) == base["sections"]
    extra = uses.SUPPLEMENT | {"stableAngina", "pah"}
    mentions = {key: {cond: (section, sources[idx], phrase)
                      for cond, section, idx, phrase in base["groups"][group] if cond not in extra}
                for key, group in base["index"].items()}
    warnings = defaultdict(dict)
    sections = defaultdict(dict)
    indications = []
    for row in rows:
        source = row["set_id"], row["version"]
        meta = row.get("openfda", {})
        codes = uses.labeled_products(source)
        keys = codes + ([source[0]] if source[0] in safety.guides else [])
        if not keys or "homeopathic" in str(meta.get("spl_product_data_elements", [])).lower():
            continue
        found = {}
        for section, field in enumerate(safety.sections):
            for text in row.get(field, []):
                if text.strip():
                    found.setdefault("safety", (section, source))
                    for cond, phrase in safety.mentions(text).items():
                        if cond not in extra:
                            continue
                        for key in keys:
                            group = mentions.setdefault(key, {})
                            hit = (section, source, phrase)
                            if cond not in group or hit < group[cond]:
                                group[cond] = hit
        for field in ["indications_and_usage", "drug_interactions", "ask_doctor_or_pharmacist"]:
            if any(s.strip() for s in row.get(field, [])):
                found[field] = (0, source)
        for code in codes:
            for field, hit in found.items():
                current = sections[code]
                if field not in current or hit < current[field]:
                    current[field] = hit
        if not codes or not any(s.startswith(("ANDA", "NDA", "BLA"))
                                for s in meta.get("application_number", [])):
            continue
        exact = [code for code in codes if code in meta.get("rxcui", [])]
        if "indications_and_usage" in found:
            indications.append((source, exact, " ".join(" ".join(row["indications_and_usage"]).split())))
        text = safety.normalize(" ".join(row.get("contraindications", [])))
        for code in exact:
            route, names = uses.identity(code)
            if route not in {"Oral Pill", "Oral Liquid", "Oral Disintegrating", "Injectable"}:
                continue
            for key in contraindications(text, set(names.split(" + "))):
                warnings[code].setdefault(key, cite(source))

    groups, index = {}, {}
    for key, group in sorted(mentions.items()):
        hits = tuple((cond, section, cite(source), phrase)
                     for cond, (section, source, phrase) in sorted(group.items()))
        index[key] = groups.setdefault(hits, len(groups))
    links = {}
    for code, labels in sorted(uses.LABELS.items()):
        found = sections[code]
        links[code] = {field: cite(source) for field, (_, source) in found.items()}
        if not found:
            links[code]["label"] = cite(tuple(labels[0]))
    base.update(supplement="2026-12-31", extraConditions=sorted(extra),
                baseSourceCount=original, sources=sources, groups=list(groups), index=index,
                warnings=warnings, links=links)
    path.write_text(json.dumps(base, separators=(",", ":")) + "\n")
    print(sum(k.isdecimal() for k in index), "searchable products,", len(warnings), "with new contraindications")
    uses.build(indications, json.loads((uses.ROOT / "src/indicationIndex.json").read_text()))


if __name__ == "__main__":
    extend(records(Path(sys.argv[1])))
