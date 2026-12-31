"""Build diagnosis pathways from the pinned SPL Indications and Usage sections.

Use the exact same archives as build_conditions.py. Work files stay outside
the application. No text from warnings, precautions or studies is searched.
"""
from collections import defaultdict
from pathlib import Path
from functools import lru_cache
import hashlib
import json
import re
import sys
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SUPPLEMENT = {"acne", "atopic", "psoriasis", "constipation", "uti", "hiv",
              "ms", "severePain", "dmd", "sma", "ghd", "hypokalemia",
              "maleHypogonadism", "antibodyDeficiency", "chemoNeutropenia"}
DATA = ROOT / "public/data"
LIB = json.loads((DATA / "library.json").read_text())
LABELS = json.loads((DATA / "labels.json").read_text())
TERMS = {p[0]: (name, tuple(sorted(ids)), route, p)
         for name, ids, route, forms in LIB["terms"] for p in forms}
CODES = defaultdict(list)
for code, refs in LABELS.items():
    for source in refs:
        CODES[tuple(source)].append(code)


def labeled_products(ref):
    # Co-packaged alcohol prep pads are separate RxCUIs. They must never
    # receive the indications of the injectable medicine in the kit.
    codes = [c for c in CODES.get(ref, ()) if identity(c) != ("Topical", "isopropyl alcohol")]
    if not codes or len({TERMS[c][1] for c in codes}) != 1:
        return []
    routes = {TERMS[c][2] for c in codes} - {"Pack"}
    if len(routes) > 1 and not all(r.startswith("Oral ") or r in {
        "Chewable", "Effervescent"
    } for r in routes):
        return []
    return codes


def extract(archive, expected):
    import ijson

    with archive.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != expected:
            raise ValueError(f"Wrong export for {archive.name}")
    rows = []
    with zipfile.ZipFile(archive) as z, z.open(z.namelist()[0]) as stream:
        for record in ijson.items(stream, "results.item"):
            ref = (record["set_id"], record["version"])
            codes = labeled_products(ref)
            if not codes:
                continue
            fields = record.get("indications_and_usage", [])
            text = " ".join(" ".join(fields).split())
            if not text:
                continue
            meta = record.get("openfda", {})
            if any("homeopathic" in str(s).lower() for s in meta.get("spl_product_data_elements", [])):
                continue
            rows.append([ref, codes, text])
    return rows


def archives():
    return [line.split()[0] for line in (ROOT / "scripts/condition-sources.sha256").read_text().splitlines()]


# Keep the matcher deterministic, with one named scope per rule. Only the
# indication field is passed to this function. Warnings have a separate index.

RULES = []
for line in (ROOT / "scripts/indication_rules.txt").read_text().splitlines():
    if line and not line.startswith("#"):
        ids, scope, pattern = line.split("|", 2)
        RULES.append((ids.split(), scope, re.compile(r"\b(?:" + pattern + r")\b")))

NEGATIVE = re.compile(
    r"\b(?:not (?:been )?(?:indicated|effective|recommended|intended|approved|established|studied|shown|evaluated|known|demonstrated|for|used)|"
    r"does not|do not|no evidence|no benefit|no indication|lack of|except|excluding|contraindicat\w*|"
    r"should not|must not|avoid|insufficient|without|not for use|has not|have not|is not|are not|"
    r"limitations? of use|not a treatment|increased risk|may cause|worsening of|warning|not to be used)\b"
)


@lru_cache(maxsize=24000)
def find_scopes(text):
    hits = set()
    text = text.lower().replace("’", "'")
    text = text.replace("with and without secondary generalization", "")
    text = re.sub(r"(hypokalemia(?: in adults and children)?) with or without metabolic alkalosis", r"\1", text)
    text = re.sub(r"diuretic dose reduction (?:is|are) insufficient", "diuretic dose reduction falls short", text)
    text = re.sub(r"who do not require frequent\s*(?:\(e\.g\., weekly\)\s*)?opioid dosage escalation",
                  "whose opioid dosage escalation is infrequent", text)
    for part in re.split(r"[.;!?\n•]+|(?=\blimitations? of use\b)", text):
        words = " ".join(re.findall(r"[a-z0-9]+", part))
        if "atopic dermatitis" in words:
            # Prior treatment failure is a qualifier, not a negated indication.
            words = words.replace("is not adequately controlled", "remains uncontrolled")
            words = words.replace("are not advisable", "are unsuitable")
        if not words or NEGATIVE.search(words):
            continue
        for i, (_, _, pattern) in enumerate(RULES):
            if i not in hits and pattern.search(words):
                hits.add(i)
    return tuple(sorted(hits))


def candidates(rows):
    for ref, codes, text in rows:
        for i in find_scopes(text):
            for code in codes:
                yield code, i, tuple(ref)


def identity(code):
    _, ids, route, _ = TERMS[code]
    return route, " + ".join(sorted(LIB["ingredients"][s].lower() for s in ids))


def appropriate_product(code, i):
    """Exclude differently marketed uses, strengths and formulations."""
    name, ids, route, p = TERMS[code]
    brand = name.split(" (")[0].upper()
    description = p[1].lower()
    conditions = RULES[i][0]
    if route == "Topical" and description.startswith("roflumilast "):
        if "atopic" in conditions:
            return description.startswith(("roflumilast 1.5 mg/ml topical cream", "roflumilast 0.5 mg/ml topical cream"))
        if "psoriasis" in conditions:
            return description.startswith("roflumilast 3 mg/ml topical ")
    if "acne" in conditions and description.startswith("tazarotene "):
        return description.startswith(("tazarotene 1 mg/ml topical ", "tazarotene 0.001 mg/mg topical gel",
                                       "tazarotene 0.45 mg/ml topical lotion"))
    if brand in {"BRISDELLE", "ZYBAN"} or (ids == ("32937",) and "7.5 mg" in description):
        return False
    if "diabetes" in conditions and (brand in {"SAXENDA", "ZEPBOUND", "WEGOVY"} or
                                     "weight management" in description):
        return False
    if "obesity" in conditions and brand in {"MOUNJARO", "VICTOZA", "OZEMPIC", "RYBELSUS"}:
        return False
    if ids == ("1364430",) and route.startswith("Oral Suspension") and conditions != ["clot"]:
        return False
    if "ed" in conditions and brand in {"ADCIRCA", "ALYQ", "TADLIQ", "REVATIO", "LIQREV"}:
        return False
    if "lung" in conditions and brand in {"CIALIS", "VIAGRA"}:
        return False
    if "mtc" in conditions and ids == ("1363268",) and "capsule" not in description:
        return False
    if route == "Pack" and "adalimumab" in description and (
        "psoriasis" in description or "hidradenitis" in description or
        "uveitis" in description or "colitis" not in conditions or
        ("crohn" not in description and "ulcerative colitis" not in description)
    ):
        return False
    if route == "Pack" and "colitis" in conditions:
        if "crohn" in description and "ulcerative colitis" not in description:
            return "crohn" in conditions
        if "ulcerative colitis" in description and "crohn" not in description:
            return "ulcerative" in conditions
    return True


def equivalent_forms(products):
    def signature(code):
        _, ids, route, form = TERMS[code]
        return ids, route, re.sub(r" \[[^\]]+\]$", "", form[1]), form[2], form[3]

    generic = {signature(code): code for code in sorted(products)
               if "[" not in TERMS[code][3][1] and TERMS[code][2] != "Pack"}
    links = {}
    for code in sorted(TERMS):
        name, ids, route, form = TERMS[code]
        if (LABELS.get(code) or "[" not in form[1] or route == "Pack" or
                not form[3] or form[3] == "mixed"):
            continue
        ref = generic.get(signature(code))
        if ref and all(appropriate_product(code, i) for i, _ in products[ref].values()):
            links[code] = ref
    return links


def build(rows, base=None):
    # A match must ALSO belong to the reviewed set of route + complete
    # ingredient signatures for this use. Never expand from one component.
    allowed = json.loads((ROOT / "scripts/indication_groups.json").read_text())
    groups = {scope: set(names) for scope, names in allowed.items()}
    found = defaultdict(dict)
    if base:
        assert base["scopes"] == [s for _, s, _ in RULES[:len(base["scopes"])]]
        for code, links in base["products"].items():
            for key, (i, source) in links.items():
                if key not in SUPPLEMENT:
                    found[code][key] = (i, tuple(base["sources"][source]))
    for code, i, source in candidates(rows):
        if bool(base) != (RULES[i][0][0] in SUPPLEMENT):
            continue
        if not appropriate_product(code, i):
            continue
        _, scope, _ = RULES[i]
        if " | ".join(identity(code)) not in groups.get(scope, ()):
            continue
        for key in RULES[i][0]:
            item = (i, source)
            if key not in found[code] or item < found[code][key]:
                found[code][key] = item
    sources = sorted({source for uses in found.values() for _, source in uses.values()})
    index = {source: i for i, source in enumerate(sources)}
    products = {code: {k: [i, index[source]] for k, (i, source) in sorted(uses.items())}
                for code, uses in sorted(found.items())}
    # For brands without their own mapped revision, an exact unbranded
    # clinical form can supply an explicitly labeled *reference* example.
    equivalents = equivalent_forms(products)
    result = {"scopes": [s for _, s, _ in RULES], "sources": sources,
              "products": products, "equivalents": equivalents}
    (ROOT / "src/indicationIndex.json").write_text(json.dumps(result, separators=(",", ":")) + "\n")
    print(len(products), "products,", sum(map(len, products.values())), "links,", len(sources), "labels")


def records(folder):
    for i, digest in enumerate(archives(), 1):
        yield from extract(folder / f"{i:02}.zip", digest)


if __name__ == "__main__":
    build(records(Path(sys.argv[1])))
