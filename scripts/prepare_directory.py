"""Map the bundled Kinetiq directory to public NLM metadata. Python 3.10+."""

from pathlib import Path
import sys
import csv, io, json, zipfile, re
from collections import defaultdict, Counter

folder = Path(__file__).resolve().parents[1] / "public"
source = Path(sys.argv[1]) if len(sys.argv) > 1 else folder
out = source / "data"
out.mkdir(exist_ok=True)

z = zipfile.ZipFile(source / "RxTerms202612.zip")


def rows(part=""):
    return list(
        csv.DictReader(
            io.TextIOWrapper(
                z.open("RxTerms" + part + "202612.txt"), encoding="utf-8-sig"
            ),
            delimiter="|",
            quoting=csv.QUOTE_NONE,
        )
    )


lib = json.loads((folder / "terms.json").read_text(encoding="utf-8"))
byName = defaultdict(list)
allrows = rows()
ingredients = defaultdict(set)
labels = {}
for r in rows("Ingredients"):
    ingredients[r["RXCUI"]].add(r["ING_RXCUI"])
    labels[r["ING_RXCUI"]] = r["INGREDIENT"]
active = [r for r in allrows if not r["IS_RETIRED"] and not r["SUPPRESS_FOR"]]
for r in active:
    byName[r["DISPLAY_NAME"]].append(r)

if len(lib) != len(set(lib)) or not set(lib).issubset(byName):
    raise ValueError("Check directory against the pinned RxTerms release")
mapped = [r for n in lib for r in byName[n]]
real = {r["RXCUI"] for r in mapped}


def tab(name):
    with zipfile.ZipFile(source / (name + ".zip")) as archive:
        with io.TextIOWrapper(archive.open(name + ".txt"), encoding="utf-8-sig") as fp:
            yield from csv.DictReader(fp, delimiter="|", quoting=csv.QUOTE_NONE)


metadata = {
    (r["SETID"], r["SPL_VERSION"]): r["UPLOAD_DATE"]
    for r in tab("dm_spl_zip_files_meta_data")
    if re.fullmatch(r"[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}", r["SETID"], re.I)
    and r["SPL_VERSION"].isdigit()
}
rxlabels = defaultdict(set)
for line in tab("rxnorm_mappings"):
    code = line["RXCUI"]
    key = line["SETID"], line["SPL_VERSION"]
    if (
        code in real
        and key in metadata
        and line["RXTTY"] in ("SCD", "SBD", "GPCK", "BPCK")
    ):
        rxlabels[code].add(key)

linked = defaultdict(set)
for r in mapped:
    linked[r["GENERIC_RXCUI"] or r["RXCUI"]].update(rxlabels.get(r["RXCUI"], ()))


def tier(r):
    return (
        "direct"
        if rxlabels.get(r["RXCUI"])
        else "review"
        if linked.get(r["GENERIC_RXCUI"] or r["RXCUI"])
        else "unmatched"
    )


def slots(name):
    records = byName[name]
    sets = {tuple(sorted(ingredients[r["RXCUI"]])) for r in records}
    if len(sets) != 1 or not next(iter(sets)):
        raise ValueError("Missing or ambiguous ingredient mapping for " + name)
    return next(iter(sets))


def write(name, obj):
    (out / name).write_text(
        json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + "\n",
        encoding="utf-8",
    )


# Display terms are keys. Multiple strengths and dose forms can share a key.
catalog = {}
summary = Counter()
for name in lib:
    records = byName[name]
    counts = Counter(tier(r) for r in records)
    summary[min(counts)] += 1
    catalog[name] = dict(
        ingredients=slots(name),
        products=[r["RXCUI"] for r in records],
        labelCounts=dict(counts),
    )
write("catalog.json", catalog)
write(
    "ingredients.json",
    {i: labels[i] for i in sorted(set().union(*(ingredients[r] for r in real)))},
)
products = {}
for r in mapped:
    id = r["RXCUI"]
    g = r["GENERIC_RXCUI"] or id
    products[id] = dict(
        genericRxCui=g,
        displayName=r["DISPLAY_NAME"],
        name=r["FULL_NAME"],
        type=r["TTY"],
        routeGroup=r["ROUTE"],
        doseForm=r["RXN_DOSE_FORM"],
        strengthText=r["STRENGTH"],
        labelMatch=tier(r),
    )
    if r["GENERIC_RXCUI"] in real and ingredients[g] != ingredients[id]:
        raise ValueError("Ingredient conflict for " + id)
if len(products) != len(mapped):
    raise ValueError("Product code collision")
write("products.json", products)
# Keep direct links separate from possible candidates. Never pick a manufacturer by list order.
direct = {id: sorted(rxlabels[id]) for id in sorted(rxlabels)}
write("direct-labels.json", direct)
candidates = {
    id: sorted(linked[p["genericRxCui"]])
    for id, p in products.items()
    if p["labelMatch"] == "review"
}
write("review-only-labels.json", candidates)
write(
    "coverage.json",
    dict(
        rxTerms="202612",
        entries=len(lib),
        products=len(products),
        ingredientRxCuis=len({i for n in lib for i in slots(n)}),
        ingredientSets=len({slots(n) for n in lib}),
        multiIngredient=sum(len(slots(n)) > 1 for n in lib),
        allProductsDirect=sum(
            all(r["RXCUI"] in direct for r in byName[n]) for n in lib
        ),
        entryBestLabelMatch=summary,
        productLabelMatch=Counter(p["labelMatch"] for p in products.values()),
        directProductLabelLinks=sum(len(links) for links in direct.values()),
        distinctDirectLabelVersions=len(
            {link for links in direct.values() for link in links}
        ),
    ),
)
print((out / "coverage.json").read_text())
