"""Select a teaching context from a positive indication on a linked SPL.

The ingredient and form allowlist is deliberately narrow. Each key has a
handwritten illustration in src/labelSites.ts. A matching indication alone
doesn't identify the site of action, particularly in systemic disease.
"""

import re

oral = {
    "Oral Pill",
    "Oral Liquid",
    "Oral Disintegrating",
    "Oral Suspension Powder",
    "Oral Granules",
    "Chewable",
    "Oral Solution Powder",
    "Oral Pellet",
}
injection = {"Injectable"}
systemic = oral | injection
rules = {}


def register(key, forms, names, indication):
    match = re.compile(r"\b(?:" + indication + r")\b")
    for form in forms:
        for name in names.split("|"):
            assert (form, name) not in rules
            rules[form, name] = key, match


register(
    "arthritis",
    systemic,
    "methotrexate|leflunomide|hydroxychloroquine|abatacept|anakinra|certolizumab pegol|golimumab|tofacitinib|baricitinib|upadacitinib|sulfasalazine|apremilast|deucravacitinib",
    "rheumatoid arthritis|psoriatic arthritis",
)
register(
    "steroid",
    systemic,
    "dexamethasone|methylprednisolone|prednisolone|prednisone|hydrocortisone|triamcinolone|betamethasone",
    "rheumatoid arthritis",
)
register(
    "jointPain",
    oral | {"Topical"},
    "ibuprofen|naproxen|indomethacin|meloxicam|diclofenac|celecoxib|etodolac|sulindac|ketoprofen|nabumetone|oxaprozin|piroxicam|flurbiprofen|fenoprofen|tolmetin|meclofenamate",
    "osteoarthritis|rheumatoid arthritis",
)
register(
    "plaques",
    systemic | {"Topical"},
    "risankizumab|guselkumab|tildrakizumab|ixekizumab|secukinumab|brodalumab|bimekizumab|calcipotriene|calcitriol|tapinarof|roflumilast|tazarotene|acitretin",
    "plaque psoriasis|psoriasis vulgaris",
)
register(
    "eczema",
    systemic | {"Topical"},
    "dupilumab|tralokinumab|lebrikizumab|pimecrolimus|tacrolimus|crisaborole|ruxolitinib|abrocitinib|nemolizumab",
    "atopic dermatitis",
)
register(
    "gut",
    systemic | {"Rectal"},
    "vedolizumab|mirikizumab|budesonide|etrasimod|infliximab",
    "ulcerative colitis",
)
register(
    "cough",
    oral | {"Oral Lozenge"},
    "dextromethorphan",
    "relie(?:f of|ves?) cough|cough suppressant",
)
register(
    "asthma",
    injection | {"Inhalant"},
    "omalizumab|benralizumab|mepolizumab|reslizumab|tezepelumab|ciclesonide|mometasone|flunisolide|beclomethasone",
    "asthma",
)
register(
    "decongest",
    oral | {"Nasal"},
    "clemastine|carbinoxamine|triprolidine|dexbrompheniramine|cyproheptadine|cetirizine|loratadine|chlorpheniramine|azelastine|ciclesonide|flunisolide",
    "allergic rhinitis|hay fever",
)
register("epinephrine", injection | {"Nasal"}, "epinephrine", "anaphylaxis")
register(
    "anesthetic",
    injection,
    "lidocaine|bupivacaine|ropivacaine|mepivacaine|chloroprocaine|prilocaine",
    "(?:peripheral |major |minor )?nerve blocks?|peripheral nerve blockade",
)
register(
    "gast",
    oral,
    "magnesium hydroxide|magnesium carbonate|aluminum hydroxide|calcium carbonate|sodium bicarbonate",
    "antacid|heartburn|acid indigestion",
)
register(
    "enteric",
    oral,
    "methylnaltrexone|naldemedine|naloxegol|alvimopan",
    "opioid[- ]induced constipation|gastrointestinal recovery|gastrointestinal function",
)
register(
    "acne",
    oral | {"Topical"},
    "minocycline|isotretinoin|sarecycline|adapalene|clindamycin|dapsone|azelaic acid|trifarotene",
    "acne vulgaris|severe recalcitrant nodular acne",
)
register(
    "cystitis",
    oral,
    "nitrofurantoin|fosfomycin|trimethoprim|pivmecillinam|gepotidacin",
    "cystitis|uncomplicated urinary tract infections?",
)
register(
    "spasm",
    oral | injection,
    "pyridostigmine|neostigmine",
    "myasthenia gravis|neuromuscular block",
)
register(
    "constipation",
    oral | {"Rectal"},
    "glycerin|bisacodyl|linaclotide|plecanatide|lubiprostone|prucalopride",
    "constipation",
)
register(
    "contraception",
    oral | injection | {"Implant"},
    "levonorgestrel|norethindrone|norgestrel|drospirenone|medroxyprogesterone|etonogestrel|ulipristal",
    "contraception|contraceptive|prevent(?:ion of)? pregnancy",
)
register(
    "eye",
    injection,
    "ranibizumab|faricimab|brolucizumab|aflibercept|pegaptanib",
    "macular degeneration|macular edema",
)
register(
    "pulmonary",
    systemic | {"Inhalant"},
    "treprostinil|iloprost|epoprostenol|riociguat|sotatercept|bosentan|macitentan|ambrisentan",
    "pulmonary arterial hypertension",
)
register(
    "erectile",
    injection | {"Urethral"},
    "alprostadil",
    "treatment of erectile dysfunction",
)
register("bladder", oral, "phenazopyridine", "urinary tract")
register(
    "viral",
    oral,
    "entecavir|adefovir dipivoxil|tenofovir alafenamide|tenofovir disoproxil|lamivudine|telbivudine",
    "chronic hepatitis b|human immunodeficiency virus|hiv-1 infection",
)
# These examples depict tissue of origin or a relevant cell population.
# Disease location can vary, e.g. a metastatic tumor can be elsewhere.
register(
    "breast",
    systemic,
    "trastuzumab|pertuzumab|neratinib|lapatinib|tucatinib|palbociclib|ribociclib|abemaciclib|elacestrant|fulvestrant|tamoxifen|toremifene|alpelisib|capivasertib|inavolisib|epirubicin|eribulin|ixabepilone|sacituzumab govitecan|docetaxel|paclitaxel|doxorubicin|capecitabine",
    "breast cancer|carcinoma of the breast",
)
register(
    "lung",
    systemic,
    "crizotinib|lorlatinib|alectinib|ceritinib|brigatinib|ensartinib|gefitinib|osimertinib|erlotinib|afatinib|dacomitinib|mobocertinib|sotorasib|adagrasib|pemetrexed|gemcitabine|vinorelbine|selpercatinib|tepotinib|capmatinib|amivantamab|bevacizumab",
    r"non[- ]small[- ]cell lung cancer|nsclc",
)
register(
    "prostate",
    systemic,
    "bicalutamide|enzalutamide|flutamide|nilutamide|darolutamide|apalutamide|cabazitaxel",
    "prostate cancer|carcinoma of the prostate",
)
register(
    "marrow",
    systemic,
    "nilotinib|imatinib|dasatinib|ponatinib|bosutinib|asciminib|gilteritinib|midostaurin|venetoclax|cytarabine|azacitidine|decitabine|arsenic trioxide|daunorubicin|idarubicin|blinatumomab|enasidenib|ivosidenib|mercaptopurine|thioguanine|quizartinib|inotuzumab ozogamicin|gemtuzumab ozogamicin",
    "myeloid leukemia|myelogenous leukemia|lymphoblastic leukemia|aml|cml",
)
register(
    "myeloma",
    systemic,
    "selinexor|lenalidomide|pomalidomide|thalidomide|daratumumab|isatuximab|bortezomib|carfilzomib|ixazomib|elotuzumab|teclistamab|talquetamab|elranatamab|melphalan",
    "multiple myeloma",
)
register(
    "colon",
    systemic,
    "fluorouracil|oxaliplatin|irinotecan|panitumumab|cetuximab|regorafenib|ziv-aflibercept",
    "colorectal cancer|colon cancer|carcinoma of the colon",
)


def indication(row):
    text = " ".join(
        " ".join(row.get(k, [])) for k in ("indications_and_usage", "purpose")
    )
    return " ".join(text.lower().split()), set(row.get("openfda", {}).get("rxcui", []))


def context(code, term, ingredients, information):
    if len(term[1]) != 1:
        return
    rule = rules.get((term[2], ingredients[term[1][0]].lower()))
    text, codes = information
    if not rule or code not in codes:
        return
    key, pattern = rule
    for hit in pattern.finditer(text):
        prefix = re.split(r"[.;!?]", text[: hit.start()])[-1]
        if not re.search(
            r"\b(?:not|no|never|avoid|except|excluding|contraindicated|without|unproven|history of)\b",
            prefix,
        ):
            if key == "viral":
                if "chronic hepatitis b" in text and "hiv" in text:
                    return
                if hit.group() == "chronic hepatitis b":
                    return "hepatitis"
                if ingredients[term[1][0]].lower() in (
                    "tenofovir disoproxil",
                    "lamivudine",
                ):
                    return "hiv"
                return
            return key
