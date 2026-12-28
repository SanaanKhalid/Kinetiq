"""Build product-linked label excerpts offline from the condition review archives.

Use the same openFDA download, order and hashes as build_conditions.py.
Run with a path to the folder containing 01.zip through 14.zip.
"""

import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path

from label_sites import context, indication
from pathway_facts import evidence, pathway

root = Path(__file__).resolve().parents[1]
data = root / "public/data"
sections = ["mechanism_of_action", "pharmacokinetics", "pharmacodynamics"]
headings = ["Mechanism of Action", "Pharmacokinetics", "Pharmacodynamics"]


def lead(row, i):
    """One short, complete opening sentence. Never stitch or paraphrase prose."""
    text = " ".join(" ".join(row.get(sections[i], [])).split())
    text = re.sub(
        r"^(?:12\s*\.\s*\d\s*)?" + headings[i] + r"\s*[:\-]?\s*",
        "",
        text,
        flags=re.IGNORECASE,
    )
    text = re.sub(
        r"^(?:Absorption, Distribution, Metabolism and Excretion )?(?:Absorption|Distribution|Elimination|Metabolism|Excretion)[: ]+[- ]*(?=[A-Z])",
        "",
        text,
    )
    # Reject dosing language, cross references and section fragments.
    match = re.match(r"([A-Z][^.?!]{24,235}\.)(?:\s|$)", text)
    if not match:
        return ""
    s = match[1]
    if (
        len(s.split()) > 25
        or len(s.split()) < 5
        or s.count("(") != s.count(")")
        or re.search(
            r"[\[\]<>®™•:;]|\b(?:mg|mcg|kg|ml|g|units|dose|doses|dosage|administer|take|recommended|should|must|do not use|once daily|twice daily|daily use|prescribed|prescribing|contraindicated|instructions|see|fig|e\.g|vs|i\.e|table|ref|et al)\b",
            s,
            re.IGNORECASE,
        )
        or re.search(
            r"\b[A-Za-z]\.$|\b(?:Fig|Eq|No|Dr|approx|Ref|Vol|min|hrs?|sec|conc)\.$",
            s,
            re.IGNORECASE,
        )
    ):
        return ""
    return s


def purpose(row):
    # OTC Drug Facts often supplies the therapeutic role in a short phrase.
    text = " ".join(" ".join(row.get("purpose", [])).split())
    text = re.sub(
        r"^(?:OTC - |drug facts )?(?:purposes?\b[ :.-]*)?(?:section |uses )?",
        "",
        text,
        flags=re.IGNORECASE,
    )
    text = re.sub(r" +PURPOSE +", " / ", text)
    if not (3 <= len(text) <= 110 and len(text.split()) <= 14):
        return ""
    if not re.fullmatch(r"[A-Za-z][A-Za-z ,()/'&.\-]+", text):
        return ""
    if re.search(
        r"\b(mg|mcg|doses?|dosage|recommended|take|inactive|ingredients?|warnings?|use|apply|as directed|directions?|should|must|administer)\b",
        text,
        re.IGNORECASE,
    ):
        return ""
    return text


def shared_groups(labels, products, groups):
    # An SPL can describe several unrelated medicines in one kit. RxCUI
    # membership alone cannot attribute its free text to one component.
    actives = {}
    for code, links in labels.items():
        names = tuple(sorted(products[code][1]))
        for link in links:
            actives.setdefault(tuple(link), set()).add(names)
    return {
        str(i): True for i, row in enumerate(groups)
        if len(actives[tuple(row[:2])]) > 1
    }


def build(folder):
    import ijson

    labels = json.loads((data / "labels.json").read_text())
    wanted = {tuple(pair) for links in labels.values() for pair in links}
    library = json.loads((data / "library.json").read_text())
    terms = library["terms"]
    products = {p[0]: t for t in terms for p in t[3]}
    selected = {}
    found = {}
    for i, line in enumerate(
        (root / "scripts/condition-sources.sha256").read_text().splitlines(), 1
    ):
        file = folder / f"{i:02}.zip"
        with file.open("rb") as f:
            if hashlib.file_digest(f, "sha256").hexdigest() != line.split()[0]:
                raise ValueError(f"Wrong version of {file.name}")
        with zipfile.ZipFile(file) as z, z.open(z.namelist()[0]) as stream:
            for row in ijson.items(stream, "results.item"):
                key = row["set_id"], row["version"]
                if key not in wanted:
                    continue
                lines = [lead(row, j) for j in range(3)] + [purpose(row)]
                # Index available chapters independently of whether an excerpt fits.
                mask = sum(
                    1 << j
                    for j, k in enumerate(
                        sections
                        + [
                            "clinical_pharmacology",
                            "drug_interactions",
                            "contraindications",
                            "indications_and_usage",
                            "purpose",
                        ]
                    )
                    if row.get(k)
                )
                found[key] = (lines, mask)
                selected[key] = evidence(row), indication(row)
        print(file.name, len(found), flush=True)
    groups, index, paths, sites = {}, {}, {}, {}
    for code, links in sorted(labels.items()):
        # A single revision per product. Never import from an ingredient match.
        candidates = [tuple(link) for link in links if tuple(link) in found]
        if not candidates:
            continue

        def score(k):
            lines, mask = found[k]
            return (bool(lines[0]), sum(map(bool, lines)), mask.bit_count())

        best = max(candidates, key=score)
        lines, mask = found[best]
        facts, info = selected[best]
        tags = pathway(code, products[code], facts)
        site = context(code, products[code], library["ingredients"], info)
        if site:
            sites[code] = site
        if tags:
            paths[code] = tags
        record = (*best, mask, *lines)
        index[code] = groups.setdefault(record, len(groups))
    with (data / "actions.json").open("w") as out:
        json.dump(
            {
                "index": index,
                "groups": list(groups),
                "paths": paths,
                "sites": sites,
                "shared": shared_groups(labels, products, groups),
            },
            out,
            ensure_ascii=False,
            separators=(",", ":"),
        )
        out.write("\n")
    print(len(index), "products", len(groups), "labels")


if __name__ == "__main__":
    build(Path(sys.argv[1]))
