"""Conservative anchors for teaching scenes, never estimates of drug levels."""

import re

# RxTerms "Injectable" alone never identifies the route. Only use the precise
# route from a matching product in a single-route label.
entry = {
    "INTRAVENOUS": "iv",
    "SUBCUTANEOUS": "sc",
    "INTRAMUSCULAR": "im",
    "INTRAVITREAL": "vitreous",
    "INTRATHECAL": "spinal",
    "INTRA-ARTICULAR": "joint",
}

# Match positive descriptions of a process in clinical pharmacology, not
# mentions in warnings, disease names, interaction studies or dosage tables.
exclude = re.compile(
    r"\b(?:not|no|never|lack\w*|negligible|unlikely|little|poorly|undetectable|"
    r"unknown|undetermined|insufficient|unbound|without|neither|fai(?:l|led)|"
    r"impair\w*|dysfunction|insufficiency|disease|failure|decreased|reduced|"
    r"rat[s]?|mice|dog[s]?|monkeys?|animals?|rabbit[s]?|in vitro|"
    r"interactions?|co-?administer\w*|concomitant|inhibitors?|inducers?|"
    r"avoid\w*|circumvent\w*|bypass\w*|minimal\w*|limited|less than|trace|low|very small|"
    r"table|auc|parameters|mechanism of action|possible|may|could|absent|"
    r"compared|versus|vs|other drugs|pediatric|overdose|pregnan\w*)\b"
)
patterns = {
    "uptake": r"\b(?:absorbed (?:from|after|following|orally|through)|(?:well|rapidly|readily|completely|extensively|slowly|partially) absorbed|(?:peak|maximum) (?:mean )?(?:plasma|serum|blood) concentrations? (?:are|is|occur\w*|of|were|was)|(?:plasma|serum) concentrations? (?:peak|reach))\b",
    "binding": r"\b(?:bound to (?:human )?(?:plasma proteins?|serum proteins?|(?:serum |plasma )?albumin)|(?:plasma|serum) protein binding (?:of .{1,48} )?(?:is|was|ranges|averages) (?:about |approximately )?\d{2,3}|binds (?:strongly |primarily |mainly )?to (?:human )?(?:plasma proteins?|serum proteins?|albumin))\b",
    "liver": r"\b(?:metaboli[sz]ed (?:\w+ ){0,3}(?:in|by) the liver|hepatic (?:first.pass )?metabolism|first.pass (?:metabolism|effect) (?:in|by) the liver|metabolism (?:occurs |takes place )(?:\w+ ){0,2}in the liver)\b",
    "transformation": r"\b(?:metaboli[sz]ed (?:primarily |mainly |predominantly )?(?:by |via |to |through )|undergoes (?:extensive )?(?:oxidative |first.pass )?metabolism)\b",
    "urine": r"\b(?:(?:eliminated|excreted|recovered) (?:\w+ ){0,4}(?:in|via|through) (?:the )?urine|(?:excreted|eliminated) (?:\w+ ){0,3}by (?:the )?kidneys|urinary excretion (?:of .{1,35} )?accounts)\b",
}
anchors = {name: re.compile(pattern) for name, pattern in patterns.items()}


verified_iv = {
    ("68cd4f06-70e1-40d8-bedb-609ec0afa471", "16"),
    ("35b2db65-4c6c-4173-ab56-b2bca69193bd", "8"),
    ("ef9144f5-10c3-47d9-a7c6-ab5ff11e9bf8", "5"),
    ("996fc33a-26d3-4fae-bd0c-a2edd7764539", "1"),
}


def evidence(row):
    meta = row.get("openfda", {})
    routes = set(meta.get("route", []))
    fields = row.get("pharmacokinetics") or row.get("clinical_pharmacology", [])
    text = " ".join(" ".join(fields).lower().split())
    findings = {}
    for s in re.split(r"(?<=\.)\s+", text):
        if len(s) > 425 or "<" in s or exclude.search(s) or not s.endswith("."):
            continue
        for name, anchor in anchors.items():
            if name not in findings and anchor.search(s):
                findings[name] = s
    # Some kit revisions have no structured route. For these specific
    # labels the route is explicit in the prescribing information.
    if not routes and (row["set_id"], row["version"]) in verified_iv:
        routes = {"INTRAVENOUS"}
    return meta.get("rxcui", []), routes, findings


def pathway(code, term, proof):
    codes, routes, findings = proof
    _, ingredients, route, _ = term
    if code not in codes:
        return []
    if route == "Pack":
        product = next(p for p in term[3] if p[0] == code)
        forms = re.findall(r"\([^()]*\)", product[1])
        if (
            routes == {"INTRAVENOUS"}
            and forms
            and all(re.search(r" Injection(?: \[.*?\])?\)$", f) for f in forms)
        ):
            return ["iv"]
        return []
    if route == "Injectable":
        choices = sorted(entry[r] for r in routes if r in entry)
        if len(routes) != 1 or len(choices) != 1:
            return []
        tags = choices
    elif (
        route
        in {
            "Oral Pill",
            "Oral Liquid",
            "Chewable",
            "Oral Disintegrating",
            "Oral Suspension Powder",
            "Oral Solution Powder",
            "Oral Granules",
            "Oral Pellet",
            "Oral Suspension Tablet",
            "Oral Suspension Granules",
            "Oral Wafer",
            "Oral Powder",
        }
        and routes == {"ORAL"}
        or route == "Transdermal"
        and routes == {"TRANSDERMAL"}
    ):
        tags = []
    else:
        return []
    # Do not transfer findings between components in combination labels.
    if len(ingredients) != 1 or tags and tags[0] in {"joint", "spinal", "vitreous"}:
        return tags
    for key in anchors:
        if key in findings and not (key == "transformation" and "liver" in findings):
            tags.append(key)
    return tags
