# Kinetiq medication data

The [coverage report](public/data/coverage.json) describes a dated educational snapshot. A successful join means we located a source record. It does not verify a safe dose, rule out an interaction, or determine what will happen to an individual.

## What can I look up?

| Coverage in this build | Count |
| --- | ---: |
| Selectable RxTerms display names and routes | 9,422 |
| Distinct product identifiers, including strengths, formulations, brands and packs | 20,334 |
| Ingredient identifiers | 2,388 |
| Entries with more than one ingredient | 2,040 |
| Products linked directly to a DailyMed label | 16,573 |
| Products with at least one searchable section for the condition review | 16,022 |
| Products with any condition term in a searchable section | 13,901 |
| Directory products with a written warning for at least one preset | 346 |
| Guided examples with a written warning for at least one preset | 15 of 24 |
| Products with one or more matching FDA classifications | 11,786 |
| Products with a matching mechanism of action term | 7,774 |
| Products with a matching physiologic effect term | 2,645 |
| Product options matching a guided curve at a supported schedule | 121 |

The [RxTerms December 2026 release](https://lhncbc.nlm.nih.gov/MOR/RxTerms/) supplies the product names, forms, strengths and ingredient identifiers. The original [display list](public/terms.json) fixes the scope. We require every product in an entry to share its complete ingredient set. A regimen tracks the selected product with a start time and optional repeat interval. Packs use one event marker. Actual pack schedules can differ across components.

[DailyMed mappings](https://dailymed.nlm.nih.gov/dailymed/spl-resources-all-mapping-files.cfm) are joined on the exact RxNorm product identifier, label set identifier and revision. The app shows all direct label matches, retaining the mapped version number. Following the link opens the current DailyMed page, which can have changed. Generic or brand alternatives are excluded. For unmatched products the app offers a separate search by name.

We also link active ingredients to [FDA pharmacologic class indexing documents](https://dailymed.nlm.nih.gov/dailymed/spl-resources-all-indexing-files.cfm) via the versioned label and class mappings. A label may cover a kit with several different medicines. To exclude unrelated components, each indexed substance must match an ingredient of the selected product by name, ignoring letter case. This excludes some aliases and salts. The **Model and sources** dialog lists document IDs, versions, and an example linked label for each match. Class, mechanism and physiologic effect terms describe substances. Their presence alone supplies no basis for a concentration curve, organ exposure or an interaction warning.

## How do health conditions work?

**Add health conditions** is optional in the body profile. The app compares all selected conditions with every medication in the plan in the current tab. Only the shared static index is fetched, on first use. Opening a source visits the external provider. Custom notes can point to any atlas part and have no automated review. With **Remember this model** off, reloading clears the profile. If enabled, [local storage](src/modelStorage.ts) holds preset IDs and custom notes alongside the body settings. On reload the app looks up the current presets and recalculates findings for the new plan. Turning the switch off removes the saved copy and keeps the current tab active. Resetting the simulation also clears the active model.

- **Label warning** means a [written summary](src/conditions.ts) matches a specific medication and condition. These examples use named DailyMed reference labels. Medication matches use a guided example or a single ingredient and a supported route. Other brands, formulations and strengths can differ. An amber highlight identifies the organ associated with the condition. Its brightness does not quantify injury. The review never adjusts a curve or predicts how a condition will progress.
- **Label reference** locates a phrase in a label. It cannot resolve negation, determine who a statement concerns, distinguish an indication from an adverse effect or establish a contraindication. A label can cover several products. Read the original context.
- **Unknown** includes an unavailable index, no matched label and no matching phrase in the indexed sections. None of these establishes safety. An investigational journey can lack a product label.

The [section finder](scripts/build_conditions.py) uses the [openFDA drug labeling export](https://open.fda.gov/apis/drug/label/download/) dated December 25, 2026. For directory products it requires both the DailyMed set ID and version mapped to the exact product. Guided examples use a reference set ID. The index checks eight sections, prioritizing contraindications, do not use, boxed warning, ask a doctor, warnings and precautions, warnings, precautions and use in specific populations. It records one matching section, phrase and versioned source per product and condition. Only the terms in the [42-condition catalog](src/conditionCatalog.json) are indexed. Aliases help with the picker only. Phrase matches use whole words after lowercasing and replacing punctuation with spaces. The [local index](public/data/condition-labels.json) contains no patient records. As with the rest of Kinetiq, this feature is for education and has no clinical validation.

## How does the app choose a route?

The [route picker](src/delivery.ts) groups products with the same complete set of RxNorm ingredients. A matching set alone cannot establish clinical equivalence. Simple search groups same-name results and favors a common form when supported. Explicit product selections win. In the absence of a supported majority, the guided example or a listed form provides the starting view. All matching forms remain available.

For 151 single ingredients with several listed routes, [the generated defaults](src/routeDefaults.ts) use AHRQ's [2024 MEPS prescribed medicines file HC-254A](https://meps.ahrq.gov/data_stats/download_data_files_detail.jsp?cboPufNumber=HC-254A). The [generator](scripts/route_defaults.py) matches generic names exactly ignoring case, requires at least 30 positive-weight events and maps recognizable dosage forms to RxTerms groups. A group must account for over half of weighted events, including ambiguous forms in the denominator. See the [MEPS codebook](https://meps.ahrq.gov/mepsweb/data_stats/download_data_files_codebook.jsp?PUFId=H254A&prfricon=yes&sortBy=Description) for RXDRGNAM, RXFORM and PERWT24F. This descriptive US survey heuristic does not rank injection sites, brands, strengths or nonprescription purchases. Only the ingredient-to-route mapping ships with the app.

## What does a pair mean?

The index covers **21,304 distinct unordered ingredient pairs** involving 1,072 ingredient identifiers. At least one indexed ingredient appears in 5,575 directory entries. This does not mean all combinations of those entries are covered. The app compares ingredients across all selected products, including previous and future ones. Shared ingredients are displayed separately.

| Source | How it contributes |
| --- | --- |
| [Norwegian Medical Products Agency FEST 2.5.1](https://www.dmp.no/en/about-us/distribution-of-data-on-medicinal-products/electronic-prescription-support-system-fest/downloading-fest-and-safest), extraction dated 2026-12-21 | 8,088 source records cover 20,423 pairs after expansion of the listed groups. |
| Study or case report in FEST | 8,999 pairs have at least one such record. This includes group records where the study may concern another member, and findings limited to specific circumstances. Only 501 pairs have a study or case record listing just the two substances with no special condition. |
| Indirect evidence in FEST | 11,424 pairs have only indirect evidence within FEST. They may have separate US sources. |
| [US labels, FDA communications and published research](src/atlas.ts) | 1,407 pairs include these records. Of these, 881 add pairs absent from FEST. Some warnings apply to whole classes. Each rule retains its citation. |

We use active records that list two substance groups. Each candidate must have a full substance-level ATC code and a single unambiguous name match via a source name, English name or [explicit alias](scripts/build_atlas.py). We do not expand ATC prefixes or use approximate string matches. Group membership is taken from the source. The importer preserves agency IDs, evidence types, applicability conditions, original Norwegian clinical consequences and available PubMed links. English topic tags are keyword summaries. See the [agency's inclusion criteria](https://www.dmp.no/bivirkninger-og-sikkerhet/interaksjonsdata-fra-dmp/inklusjonskriterier).

The additional rules include [FDA class warnings](https://www.fda.gov/media/96472/download), selected [label evidence](https://dailymed.nlm.nih.gov/dailymed/) and [observational research](https://pubmed.ncbi.nlm.nih.gov/38517440/). The interaction panel also includes 19 guided teaching notes, counted separately. The application does not model how timing, route, dose, product composition, comorbidities or higher-order combinations affect risk. It cannot establish whether a warning applies to a particular situation. Missing evidence is always unknown. Consult a pharmacist or qualified clinician for medical decisions.

## Rebuild and verify

The committed JSON files work without downloading raw data. To rebuild, use Python 3.10+ and Node.js 24+. The commands below use a separate scratch directory. The DailyMed and FEST addresses are rolling downloads. The original file digests are in [sources.sha256](scripts/sources.sha256). Check the dates and the source changes if the files differ.

```sh
mkdir -p ../kinetiq-source
(
  set -e
  cd ../kinetiq-source
  curl -fSLO https://data.lhncbc.nlm.nih.gov/public/rxterms/release/RxTerms202612.zip
  for file in dm_spl_zip_files_meta_data rxnorm_mappings pharmacologic_class_mappings pharmacologic_class_indexing_spl_files
  do
    curl -fSLO "https://dailymed-data.nlm.nih.gov/public-release-files/$file.zip"
  done
  curl -fSLO https://www.dmp.no/globalassets/documents/om-oss/distribusjon-av-legemiddeldata/fest/festfiler/fest251.zip
  curl -fSLO https://meps.ahrq.gov/data_files/pufs/h254a/h254adat.zip
)
python3 -B scripts/prepare_directory.py ../kinetiq-source
python3 -B scripts/route_defaults.py ../kinetiq-source/h254adat.zip
python3 -B scripts/build_atlas.py ../kinetiq-source
node --experimental-strip-types scripts/coverage.mjs
npm test
npm run build
```

The DailyMed inputs for this build were retrieved December 26, 2026. Downloads and upstream operational notifications are manual. Review the [FEST provider responsibilities](https://www.dmp.no/en/about-us/distribution-of-data-on-medicinal-products/electronic-prescription-support-system-fest/responsibility-when-using-fest) before operational use. Providers should subscribe to the agency’s messages, use the latest full extraction and rebuild after updates or corrections. No automatic refresh or notification subscription is configured here. Review changed names, mappings, source criteria, limitations and count assertions before publishing a refreshed build. If updating RxTerms, also review the pinned display list, dates and product-specific tests.

### Rebuild the optional condition index

Use Python 3.11 or later with `ijson` installed. Download [download.json](https://api.fda.gov/download.json) and all the partitions listed in `results.drug.label.partitions` from that manifest into a scratch directory. Save the archives in manifest order as `01.zip`, `02.zip` and so on. The [original hashes and URLs](scripts/condition-sources.sha256) provide a comparison for rolling exports. After rebuilding the DailyMed mappings, run the following from the repository root.

```sh
python3 scripts/build_conditions.py ../kinetiq-labels
node --experimental-strip-types --test tests/conditions.test.mjs
```

Review the source hashes, product coverage and label versions when updating. The section finder does not generate the written warnings. Recheck those separately against their linked labels.

## Attribution

Contains data under the Norwegian licence for Open Government Data (NLOD) distributed by the Norwegian Medical Products Agency. [NLOD 2.0](https://data.norge.no/nlod/en/2.0) applies to this material. Kinetiq filters, combines, indexes and annotates source data as described above. The agency does not endorse this integration or assume responsibility for it. See [all attribution and third-party notices](public/credits.txt) for NLM and other materials.
