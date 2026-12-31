"""Build the local section finder. Run with a directory containing download.json
from api.fda.gov and its drug/label archives, named 01.zip, 02.zip, etc.
Requires ijson. No user information is read or sent."""
from collections import defaultdict
from functools import lru_cache
import hashlib
import json
from pathlib import Path
import re
import sys
import zipfile


root = Path(__file__).resolve().parents[1]
data = root / 'public' / 'data'
catalog = json.loads((root / 'src/conditionCatalog.json').read_text())
sections = {
    'contraindications': 'Contraindications',
    'do_not_use': 'Do not use',
    'boxed_warning': 'Boxed warning',
    'ask_doctor': 'Ask a doctor',
    'warnings_and_cautions': 'Warnings and precautions',
    'warnings': 'Warnings',
    'precautions': 'Precautions',
    'use_in_specific_populations': 'Use in specific populations',
}
# Guided examples with a DailyMed label can use their own set directly.
guides = set(re.findall(r'source: label\("([0-9a-f-]+)"\)', (root / 'src/science.ts').read_text()))
guides.update(['201b860d-dc3c-4380-affa-e757bf2103cf', '4a64522f-b7d8-47f7-bf07-c9e8f1086425'])
products = defaultdict(list)
library = json.loads((data / 'library.json').read_text())
by_product = {p[0]: (ids, route) for _, ids, route, forms in library['terms'] for p in forms}
for rxcui, records in json.loads((data / 'labels.json').read_text()).items():
    for set_id, version in records:
        products[set_id, version].append(rxcui)


def normalize(text):
    return ' ' + ' '.join(re.findall('[a-z0-9]+', text.lower())) + ' '


terms = [(condition['id'], [(normalize(t), t) for t in condition['terms']])
         for condition in catalog]


@lru_cache(maxsize=1500)
def mentions(text):
    # Return only a search term and the section in which it appears.
    # Negation, attribution and severity are deliberately not classified.
    normalized = normalize(text)
    found = {}
    for key, phrases in terms:
        for phrase, display in phrases:
            if phrase in normalized:
                found[key] = display
                break
    return found


@lru_cache(maxsize=None)
def half_life_pattern(ingredient):
    """Only a complete sentence naming the parent and a single value or range."""
    name = re.escape(ingredient)
    metric = r'(?:(?:mean|average|terminal|elimination|plasma|serum|apparent|effective) ){0,4}half[- ]life'
    number = r'\d+(?:\.\d+)?'
    return re.compile(
        rf'(?:the )?(?:{metric} (?:of|for) {name} (?:is|was|ranges from)|'
        rf'{name} has (?:a |an )?{metric} of) '
        rf'(?P<value>(?:about |approximately )?{number}(?: ?(?:to|[-–]) ?{number})? '
        r'(?:minutes?|hours?|days?|weeks?))\.', re.I)


def half_lives(row, codes):
    # Exclude shared kit labels, mixed routes, dose-specific statements,
    # metabolites and headings that supply no identifiable active substance.
    if len({tuple(by_product[c][0]) for c in codes}) != 1:
        return
    ids, _ = by_product[codes[0]]
    if len(ids) != 1:
        return
    meta = row.get('openfda', {})
    routes = set(meta.get('route', []))
    if len(routes) != 1:
        return
    pattern = half_life_pattern(library['ingredients'][ids[0]])
    fields = row.get('pharmacokinetics') or row.get('clinical_pharmacology', [])
    for sentence in re.split(r'(?<=\.)\s+', ' '.join(' '.join(fields).split())):
        match = pattern.fullmatch(sentence)
        if not match:
            continue
        for code in codes:
            _, route = by_product[code]
            if code not in meta.get('rxcui', []):
                continue
            if ((route in ('Oral Pill', 'Oral Liquid') and routes == {'ORAL'}) or
                    (route == 'Injectable' and routes <= {'INTRAVENOUS', 'INTRAMUSCULAR', 'SUBCUTANEOUS'})):
                yield code, match['value'].lower()


def build(folder):
    import ijson
    from build_indications import SUPPLEMENT

    meta = json.loads((folder / 'download.json').read_text())['results']['drug']['label']
    by_key = {}
    estimates = defaultdict(dict)
    hashes = []
    for i, part in enumerate(meta['partitions'], 1):
        archive = folder / f'{i:02}.zip'
        with archive.open('rb') as handle:
            digest = hashlib.file_digest(handle, 'sha256').hexdigest()
            hashes.append(f"{digest}  {part['file']}")
        with zipfile.ZipFile(archive) as z, z.open(z.namelist()[0]) as handle:
            count = 0
            for row in ijson.items(handle, 'results.item'):
                count += 1
                source = row['set_id'], row['version']
                keys = list(products.get(source, []))
                for code, value in half_lives(row, keys):
                    estimates[code].setdefault(value, source)
                if source[0] in guides:
                    keys.append(source[0])
                if not keys:
                    continue
                references = {}
                searchable = False
                for priority, field in enumerate(sections):
                    for text in row.get(field, []):
                        if not text.strip():
                            continue
                        searchable = True
                        for key, phrase in mentions(text).items():
                            if key in SUPPLEMENT or key in {"stableAngina", "pah"}:
                                continue
                            references.setdefault(key, (priority, source, phrase))
                if searchable:
                    for key in keys:
                        record = by_key.setdefault(key, {})
                        for cond, hit in references.items():
                            # One reproducible example per product and condition.
                            if cond not in record or hit < record[cond]:
                                record[cond] = hit
            assert count == part['records'], (count, part['records'])
        print(archive.name, len(by_key), flush=True)

    sources = sorted({source for record in by_key.values() for _, source, _ in record.values()})
    ref = {source: i for i, source in enumerate(sources)}
    groups = {}
    index = {}
    for name, record in sorted(by_key.items()):
        group = tuple((key, section, ref[source], phrase)
                      for key, (section, source, phrase) in sorted(record.items()))
        index[name] = groups.setdefault(group, len(groups))
    result = dict(date=meta['export_date'], sources=sources, sections=list(sections.values()),
                  index=index, groups=list(groups))
    # Withhold a readout when mapped labels disagree. These are references
    # for display only. Never derive a curve or dose from label text.
    half = {code: [value, *source] for code, found in sorted(estimates.items())
            if len(found) == 1 for value, source in found.items()}
    (data / 'half-lives.json').write_text(json.dumps(half, separators=(',', ':')) + '\n')
    print(len(half), 'product half-life references')
    (data / 'condition-labels.json').write_text(json.dumps(result, separators=(',', ':')) + '\n')
    (root / 'scripts/condition-sources.sha256').write_text('\n'.join(hashes) + '\n')
    print(sum(k.isdecimal() for k in index), 'directory products searched,',
          sum(k.isdecimal() and bool(by_key[k]) for k in index), 'with references,',
          len(sources), 'distinct cited labels')


if __name__ == '__main__':
    build(Path(sys.argv[1]))
