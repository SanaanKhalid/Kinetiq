"""Compile open ingredient, formulation, label and research index files. Standard library only."""

from pathlib import Path
from collections import defaultdict
from classes import classifications
import re, sys, json, zipfile, xml.etree.ElementTree as ET

folder = Path(__file__).resolve().parents[1] / "public" / "data"
folder.mkdir(exist_ok=True)
base = Path(sys.argv[1])
source = base / "data"


def read(name):
    return json.loads((source / (name + ".json")).read_text())


def write(name, data):
    (folder / (name + ".json")).write_text(
        json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n"
    )


cat = read("catalog")
products = read("products")
ings = read("ingredients")
direct = read("direct-labels")
assert len(cat) == 9422 and len(products) == 20334 and len(ings) == 2388
assert all(c["ingredients"] and c["products"] for c in cat.values())
assert list(cat) == json.loads((folder.parent / "terms.json").read_text())
# Never choose a possible substitute or a single manufacturer for the user.
# Load the complete label index only when requested. No product-specific network requests.
allowed = {
    code: {ings[x].casefold() for x in rec["ingredients"]}
    for rec in cat.values()
    for code in rec["products"]
}
classes = classifications(base, direct, allowed)
write("labels", direct)
write(
    "library",
    {
        "ingredients": ings,
        "classes": classes,
        "terms": [
            [
                name,
                rec["ingredients"],
                products[rec["products"][0]]["routeGroup"],
                [
                    [
                        code,
                        products[code]["name"],
                        products[code]["doseForm"],
                        products[code]["strengthText"],
                        len(direct.get(code, [])),
                    ]
                    for code in rec["products"]
                ],
            ]
            for name, rec in cat.items()
        ],
    },
)

with zipfile.ZipFile(base / "fest251.zip") as z:
    raw = re.sub(b' xmlns="[^"]+"', b"", z.read("fest251.xml"))
stamp = re.search(b"<HentetDato>([^<]+)", raw)[1].decode()[:10]


def records(tag):
    for match in re.finditer(
        b"<" + tag.encode() + b">.*?</" + tag.encode() + b">", raw, re.S
    ):
        item = ET.fromstring(match[0])
        if item.find("Status").get("V") == "A":
            yield item


translation = defaultdict(set)
for node in records("OppfVirkestoff"):
    a = node.find("Virkestoff")
    if a is not None and a.findtext("NavnEngelsk"):
        translation[a.findtext("Navn").casefold()].add(
            a.findtext("NavnEngelsk").casefold()
        )

# Explicit US/international name equivalents only. No fuzzy joins or
# expansion by class prefix, prodrug, salt family or substring.
aliases = {
    "acetylsalicylic acid": "aspirin",
    "paracetamol": "acetaminophen",
    "glyceryl trinitrate": "nitroglycerin",
    "adrenaline": "epinephrine",
    "noradrenaline": "norepinephrine",
    "salbutamol": "albuterol",
    "aciclovir": "acyclovir",
    "valaciclovir": "valacyclovir",
    "ciclosporin": "cyclosporine",
    "amfetamine": "amphetamine",
    "dexamfetamine": "dextroamphetamine",
    "ethinylestradiol": "ethinyl estradiol",
    "levothyroxine sodium": "levothyroxine",
    "aluminium hydroxide": "aluminum hydroxide",
    "cefalexin": "cephalexin",
    "rifampicin": "rifampin",
    "isoprenaline": "isoproterenol",
    "hydroxycarbamide": "hydroxyurea",
    "pethidine": "meperidine",
    "suxamethonium": "succinylcholine",
    "beclometasone": "beclomethasone",
    "calcium folinate": "leucovorin",
    "thiamazole": "methimazole",
    "mesalazine": "mesalamine",
    "alendronic acid": "alendronate",
    "ibandronic acid": "ibandronate",
    "risedronic acid": "risedronate",
    "betacarotene": "beta carotene",
    "etynodiol": "ethynodiol",
    "indometacin": "indomethacin",
    "chlorphenamine": "chlorpheniramine",
    "chlortalidone": "chlorthalidone",
    "meclozine": "meclizine",
    "mesuximide": "methsuximide",
    "zinc sulphate": "zinc sulfate",
    "tiotixene": "thiothixene",
    "tocofersolan": "tocophersolan",
    "torasemide": "torsemide",
    "insulin aspart": "insulin aspart, human",
    "insulin glulisine": "insulin glulisine, human",
    "benzatropine": "benztropine",
    "macrogol 3350": "polyethylene glycol 3350",
    "methylthioninium chloride": "methylene blue",
    "phytomenadione": "vitamin k1",
    "nicotinic acid": "niacin",
    "vitamin c": "ascorbic acid",
    "macrogol": "polyethylene glycols",
}
ids = {v.casefold(): k for k, v in ings.items()}
assert len(ings) == len(ids)


def substance(s):
    name = s.findtext("Substans", "").casefold()
    # Include only individually named substances, never combination or group codes.
    atc = s.find("Atc")
    if atc is None or not re.fullmatch(
        "[A-Z][0-9]{2}[A-Z]{2}[0-9]{2}", atc.get("V", "")
    ):
        return
    names = translation[name] | {name}
    hits = {ids[v] for n in names for v in [n, aliases.get(n)] if v in ids}
    if len(hits) == 1:
        return next(iter(hits))


def pubs(group):
    result = []
    for el in group.findall("Referanse/Lenke"):
        url = el.get("V", "")
        m = re.search(
            r"(?:pubmed\.ncbi\.nlm\.nih\.gov/|ncbi\.nlm\.nih\.gov/pubmed/(?:\?term=)?)(\d{4,9})/?(?:$|[?&#])",
            url,
        )
        if m and m[1] not in result:
            result.append(m[1])
    return result


# Topic tags point to the subject discussed in the source, never to a
# patient outcome or recommendation. The original context stays attached.
tags = [
    ("Bleeding", r"blødning|blødnings|bløding"),
    ("Heart rhythm", r"qt[- ]|arytmi|torsade|bradykardi"),
    ("Serotonin toxicity", r"seroton[ie]n[ -]?syndrom|serotonergt syndrom"),
    ("Breathing", r"respirasjon|åndedrett"),
    ("Sedation", r"sedasjon|sedativ|døsighet|cns-depresjon"),
    ("Blood pressure", r"blodtrykk|hypotensjon|hypertensjon"),
    ("Blood sugar", r"blodsukker|hypoglykemi|hyperglykemi"),
    ("Potassium", r"kalium|hyperkalemi|hypokalemi"),
    ("Kidney function", r"nyresvikt|nyrefunksjon|nyreskade|nefrotoks"),
    ("Muscle injury", r"rabdomyolyse|muskelskade|myopati"),
    ("Seizures", r"krampe|epileptiske"),
    ("Liver function", r"leverskade|levertoks|hepatotoks|leverfunksjon"),
    ("Drug levels", r"konsentrasjon|plasmanivå|serumnivå"),
    ("Drug effect", r"effekt|virkning"),
]
index = defaultdict(set)
details = []
matched = {}
for node in records("OppfInteraksjon"):
    g = node.find("Interaksjon")
    if g is None:
        continue
    sides = g.findall("Substansgruppe")
    if len(sides) != 2:
        continue
    idsides = []
    for side in sides:
        group = set()
        for s in side.findall("Substans"):
            code = substance(s)
            if code:
                group.add(code)
                matched[s.findtext("Substans")] = code
        idsides.append(group)
    pairs = {":".join(sorted([a, b])) for a in idsides[0] for b in idsides[1] if a != b}
    if not pairs:
        continue
    grouped = any(len(side.findall("Substans")) > 1 for side in sides)
    title = g.findtext("KliniskKonsekvens", "").strip()
    condition = g.findtext("Situasjonskriterium", "").strip()
    sourceid = g.findtext("Id").removeprefix("ID_")
    kind = int(g.find("Kildegrunnlag").get("V"))
    relevance = int(g.find("Relevans").get("V"))
    assert kind in (1, 2, 3, 4) and relevance in (1, 2, 3)
    topics = [k for k, p in tags if re.search(p, title, re.I)][:2]
    topics = topics if topics else ["Interaction review"]
    for key in pairs:
        index[key].add(len(details))
    details.append(
        [sourceid, kind, relevance, grouped, condition, title, pubs(g), topics]
    )


def order(i):
    _, kind, concern, group, condition, *_ = details[i]
    return (kind == 4, concern, bool(condition), group, i)


ordered = {k: sorted(v, key=order) for k, v in sorted(index.items())}
assert len({d[0] for d in details}) == len(details)
# The direct bucket only counts ungrouped, non-conditional reference
# entries with study or case evidence. Indirect evidence is always marked.
report = {
    "date": stamp,
    "matchedRules": len(details),
    "pairs": len(index),
    "ingredients": len({id for pair in index for id in pair.split(":")}),
    "studyOrCasePairs": sum(
        any(details[i][1] != 4 for i in arr) for arr in index.values()
    ),
    "singleSubstanceUnconditionalStudyOrCasePairs": sum(
        any(details[i][1] != 4 and not details[i][3] and not details[i][4] for i in arr)
        for arr in index.values()
    ),
    "onlyIndirectPairs": sum(
        all(details[i][1] == 4 for i in arr) for arr in index.values()
    ),
}
write("evidence", dict(report=report, index=ordered, details=details))


def class_count(col):
    return sum(
        any(classes["rows"][i][col] for i, _ in classes["byProduct"].get(code, ()))
        for code in products
    )


coverage = read("coverage")
coverage.update(
    classifiedProducts=len(classes["byProduct"]),
    classifiedEntries=sum(
        any(k in classes["byProduct"] for k in c["products"]) for c in cat.values()
    ),
    establishedClassProducts=class_count(3),
    mechanismProducts=class_count(4),
    physiologicEffectProducts=class_count(5),
)
write("coverage", dict(directory=coverage, evidence=report))
print(report)
print(
    "Alias joins:",
    [
        (n, ings[c])
        for n, c in matched.items()
        if not ({n.casefold()} | translation[n.casefold()]) & ids.keys()
    ][:95],
)
