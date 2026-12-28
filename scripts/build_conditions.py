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

import ijson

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


def build(folder):
    meta = json.loads((folder / 'download.json').read_text())['results']['drug']['label']
    by_key = {}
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
    (data / 'condition-labels.json').write_text(json.dumps(result, separators=(',', ':')) + '\n')
    (root / 'scripts/condition-sources.sha256').write_text('\n'.join(hashes) + '\n')
    print(sum(k.isdecimal() for k in index), 'directory products searched,',
          sum(k.isdecimal() and bool(by_key[k]) for k in index), 'with references,',
          len(sources), 'distinct cited labels')


if __name__ == '__main__':
    build(Path(sys.argv[1]))
