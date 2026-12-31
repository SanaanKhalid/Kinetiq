"""Augment the pinned baseline without discarding revisions absent from a later export."""
import json
import re
from collections import defaultdict
from functools import lru_cache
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


@lru_cache(maxsize=512)
def cautions(text):
    rules = []
    if re.search(r"\bsubstantially excreted by the kidneys?,? and the risk of (?:adverse|toxic) reactions"
                 r"(?: to [a-z0-9 -]{1,85})? may be greater in patients with impaired renal function\b", text):
        rules.append(("kidney", "excretion"))
    if re.search(r"\bavoid use [^.]{1,160}advanced renal disease unless benefits are expected to outweigh "
                 r"(?:the )?risk of worsening renal function\b", text):
        rules.append(("kidney", "renalRisk"))
    if re.search(r"\bavoid use [^.]{1,160}severe heart failure unless benefits are expected to outweigh "
                 r"(?:the )?risk of worsening heart failure\b", text):
        rules.append(("failure", "heartFailure"))
    if re.search(r"\b(?:use|used) cautiously in patients with a history of seizures\b", text):
        rules.append(("seizures", "seizureHistory"))
    if re.search(r"\b(?:impairment of liver function may lead to accumulation of|"
                 r"hepatic impairment metabolize metronidazole slowly, with resultant accumulation of|"
                 r"citalopram oral clearance was reduced by 37% and half-life was doubled in patients with reduced hepatic function|"
                 r"in patients with chronic mild liver impairment, sertraline clearance was reduced)\b", text):
        rules.append(("liver", "hepaticClearance"))
    return rules


def use_excerpt(text):
    text = re.sub(r"^(?:1 )?indications?(?: (?:and|&) usage)?\s*[:.-]?\s*", "", text, flags=re.I)
    first = re.split(r"(?<=[.!?])\s+", text, 1)[0]
    if (not 25 <= len(first) <= 380 or not first.endswith(".")
            or first.count("(") != first.count(")") or first.count("[") != first.count("]")
            or not re.search(r"\b(?:indicated|used|treatment|prevention|relief)\b", first, re.I)
            or re.search(r"[\[\]•<>:]|\b[a-z]\.$|\b(?:mg|ml|mcg|kg|dose|dosage|daily|see|administer|take|"
                         r"should|must|recommended|following|table|fig|e\.g|i\.e|vs|no|st|dr|units?)\b", first, re.I)):
        return ""
    return first


ingredient_ids = {name.lower(): key for key, name in uses.LIB["ingredients"].items()
                  if re.fullmatch(r"[a-zA-Z]{5,}", name)
                  and name.lower() not in {"water", "oxygen", "glucose", "sodium", "potassium",
                                           "calcium", "magnesium", "phosphate", "alcohol", "carbon",
                                           "insulin", "nitrogen", "lactate", "glycerin", "sugar",
                                           "prothrombin", "protease", "dopamine", "norepinephrine",
                                           "estradiol", "progesterone", "histamine", "adenosine",
                                           "serotonin", "cortisol", "albumin", "glucagon", "thyroid"}}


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
    precautions = defaultdict(dict)
    excerpts, mentions_by_label = {}, defaultdict(dict)
    sentences = {}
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
            text = " ".join(" ".join(row["indications_and_usage"]).split())
            indications.append((source, exact, text))
            excerpt = use_excerpt(text)
            if excerpt:
                for code in exact:
                    if code not in excerpts:
                        excerpts[code] = [cite(source), sentences.setdefault(excerpt, len(sentences))]
        if "drug_interactions" in found and exact:
            words = set(re.findall(r"\b[a-z]{5,}\b", " ".join(row["drug_interactions"]).lower()))
            matches = {ingredient_ids[w] for w in words & ingredient_ids.keys()}
            for code in exact:
                for other in sorted(matches.difference(uses.TERMS[code][1])):
                    mentions_by_label[code].setdefault(other, source)
        for field in ("warnings_and_cautions", "use_in_specific_populations", "precautions", "warnings"):
            text = " ".join(" ".join(row.get(field, [])).lower().split())
            if not text:
                continue
            for condition, rule in cautions(text):
                for code in exact:
                    if condition not in precautions[code] or rule == "renalRisk":
                        precautions[code][condition] = [rule, cite(source), safety.sections[field]]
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
    interactions = {}
    for code, by_ingredient in mentions_by_label.items():
        by_source = defaultdict(list)
        for ingredient, source in by_ingredient.items():
            by_source[cite(source)].append(ingredient)
        interactions[code] = list(by_source.items())
    base.update(supplement="2026-12-31", extraConditions=sorted(extra),
                baseSourceCount=original, sources=sources, groups=list(groups), index=index,
                warnings=warnings, links=links, precautions=precautions,
                interactionMentions=interactions, uses=excerpts, sentences=list(sentences))
    path.write_text(json.dumps(base, separators=(",", ":")) + "\n")
    print(sum(k.isdecimal() for k in index), "searchable products,", len(warnings), "with new contraindications")
    uses.build(indications, json.loads((uses.ROOT / "src/indicationIndex.json").read_text()))


if __name__ == "__main__":
    extend(records(Path(sys.argv[1])))
