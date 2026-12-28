"""Build the ingredient-level ChEMBL index. See DATA.md for scope and licensing."""

import hashlib
import json
import subprocess
import sys
import urllib.parse
from collections import defaultdict
from pathlib import Path

root = Path(__file__).resolve().parents[1]
data = root / "public/data"
sources = root / "scripts/chembl-sources.sha256"
api = "https://www.ebi.ac.uk/chembl/api/data/"
fields = {
    "molecule": "molecule_chembl_id,pref_name,molecule_hierarchy",
    "mechanism": (
        "molecule_chembl_id,parent_molecule_chembl_id,mechanism_of_action,"
        "target_chembl_id,mechanism_refs,action_type,disease_efficacy,"
        "direct_interaction,molecular_mechanism"
    ),
}


def pages(folder, entity):
    offset = 0
    while True:
        file = folder / f"{entity}{offset}.json"
        params = {
            "max_phase": 4,
            "limit": 1000,
            "only": fields[entity],
            "offset": offset,
        }
        if not file.exists():
            url = api + entity + ".json?" + urllib.parse.urlencode(params)
            subprocess.run(
                ["curl", "--compressed", "-fsSL", "--retry", "3", "-o", file, url],
                check=True,
            )
        content = json.loads(file.read_bytes())
        rows = content[entity + "s"]
        meta = content["page_meta"]
        if meta["offset"] != offset or not rows:
            raise ValueError(f"Incomplete page: {file.name}")
        yield from rows
        offset += len(rows)
        if offset == meta["total_count"]:
            return


def build(folder):
    folder.mkdir(exist_ok=True, parents=True)
    # Prefer identity over recall. Do not collapse stereoisomers, shorten
    # ingredient names or match a trade name by substring.
    parents = defaultdict(set)
    for m in pages(folder, "molecule"):
        if m["pref_name"]:
            parents[m["pref_name"].casefold()].add(
                (m["molecule_hierarchy"] or {}).get("parent_chembl_id")
                or m["molecule_chembl_id"]
            )
    mechanisms = defaultdict(dict)
    for m in pages(folder, "mechanism"):
        if not (
            m["disease_efficacy"]
            == m["direct_interaction"]
            == m["molecular_mechanism"]
            == 1
            and m["mechanism_refs"]
            and m["target_chembl_id"]
            and m["parent_molecule_chembl_id"]
        ):
            continue
        action = m["action_type"].lower()
        phrase = m["mechanism_of_action"]
        if not phrase.lower().endswith(" " + action):
            raise ValueError(phrase)
        key = (phrase[: -(len(action) + 1)], action, m["target_chembl_id"])
        parent = m["parent_molecule_chembl_id"]
        # Reference the actual record, which can be a salt of this parent.
        if key not in mechanisms[parent] or parent == m["molecule_chembl_id"]:
            mechanisms[parent][key] = m["molecule_chembl_id"]
    products = json.loads((data / "library.json").read_text())
    matched = {}
    for code, name in products["ingredients"].items():
        keys = parents.get(name.casefold(), set())
        if len(keys) != 1:
            continue
        rows = mechanisms[next(iter(keys))]
        if rows:
            matched[code] = sorted([*k, v] for k, v in rows.items())
    text = (
        json.dumps(matched, ensure_ascii=False, sort_keys=True, separators=(",", ":"))
        + "\n"
    )
    if hashlib.sha256(text.encode()).hexdigest() != sources.read_text().split()[0]:
        raise ValueError(
            "ChEMBL contents changed. Review the new release before refreshing the snapshot."
        )
    (data / "mechanisms.json").write_text(text)
    print(len(matched), "ingredients with referenced mechanisms")


if __name__ == "__main__":
    build(Path(sys.argv[1]))
