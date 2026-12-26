"""FDA pharmacologic indexing by *direct* label/version and index/version only."""

import csv
import io
import zipfile
import re
import xml.etree.ElementTree as ET
from collections import defaultdict


def classifications(base, direct, allowed):
    index = {}
    with zipfile.ZipFile(
        base / "pharmacologic_class_indexing_spl_files.zip"
    ) as archive:
        for path in archive.namelist():
            if not path.endswith(".zip"):
                continue
            with zipfile.ZipFile(io.BytesIO(archive.read(path))) as z:
                for inner in z.namelist():
                    if not inner.endswith(".xml"):
                        continue
                    doc = ET.fromstring(z.read(inner))
                    for node in doc.iter():
                        node.tag = node.tag.split("}")[-1]
                    if doc.find("code").get("code") != "60685-5":
                        continue
                    ref = (
                        doc.find("setId").get("root").lower(),
                        doc.find("versionNumber").get("value"),
                    )
                    substance = doc.findall(
                        ".//subject/identifiedSubstance/identifiedSubstance"
                    )
                    if len(substance) != 1:
                        continue
                    name = substance[0].findtext("name", "").strip()
                    if not name:
                        continue
                    classes = defaultdict(set)
                    for term in substance[0].findall(
                        "asSpecializedKind/generalizedMaterialKind/code"
                    ):
                        tag = re.fullmatch(
                            r"(.+?)\s+\[(EPC|MoA|PE)\]", term.get("displayName", "")
                        )
                        if tag:
                            classes[tag[2]].add(tag[1])
                    if classes:
                        index[ref] = [
                            name,
                            *(sorted(classes[k]) for k in ("EPC", "MoA", "PE")),
                        ]
    links = defaultdict(set)
    with zipfile.ZipFile(base / "pharmacologic_class_mappings.zip") as z:
        with io.TextIOWrapper(
            z.open("pharmacologic_class_mappings.txt"), encoding="utf-8-sig"
        ) as f:
            for r in csv.DictReader(f, delimiter="|"):
                ref = (r["PHARMA_SETID"].lower(), r["PHARMA_VERSION"])
                if ref in index:
                    links[r["SPL_SETID"].lower(), r["SPL_VERSION"]].add(ref)
    rows = []
    ids = {}
    by_product = {}
    for code, labels in direct.items():
        refs = {}
        for pos, (setid, version) in enumerate(labels):
            for ref in sorted(links[setid.lower(), version]):
                # One label may describe a kit of unrelated preparations.
                # Require the FDA substance name to be a product ingredient too.
                if index[ref][0].casefold() not in allowed[code]:
                    continue
                if ref not in ids:
                    ids[ref] = len(rows)
                    rows.append([*ref, *index[ref]])
                refs.setdefault(ids[ref], pos)
        if refs:
            by_product[code] = sorted(refs.items())
    return {"rows": rows, "byProduct": by_product}
