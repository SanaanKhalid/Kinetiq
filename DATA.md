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
| Products with an indexed Indications and Usage section | 15,391 |
| Products with a linked diagnosis chapter, including reference examples | 8,870 |
| Products with an excerpt from Indications and Usage | 5,903 |
| Products with an indexed Drug Interactions section | 11,021 |
| Products with at least one searchable section for the condition review | 15,971 |
| Products with any condition term in a searchable section | 14,141 |
| Directory products with a written warning for at least one preset | 2,295 |
| Guided examples with a written warning for at least one preset | 16 of 24 |
| Products with one or more matching FDA classifications | 11,786 |
| Products with a matching mechanism of action term | 7,774 |
| Products with a matching physiologic effect term | 2,645 |
| Product options matching a guided curve at a supported schedule | 121 |

The [RxTerms December 2026 release](https://lhncbc.nlm.nih.gov/MOR/RxTerms/) supplies the product names, forms, strengths and ingredient identifiers. The original [display list](public/terms.json) fixes the scope. We require every product in an entry to share its complete ingredient set. A regimen tracks the selected product with a start time and optional repeat interval. Packs use one event marker. Actual pack schedules can differ across components.

[DailyMed mappings](https://dailymed.nlm.nih.gov/dailymed/spl-resources-all-mapping-files.cfm) are joined on the exact RxNorm product identifier, label set identifier and revision. The app shows all direct label matches, retaining the mapped version number. Following the link opens the current DailyMed page, which can have changed. Generic or brand alternatives are excluded. For unmatched products the app offers a separate search by name.

We also link active ingredients to [FDA pharmacologic class indexing documents](https://dailymed.nlm.nih.gov/dailymed/spl-resources-all-indexing-files.cfm) via the versioned label and class mappings. A label may cover a kit with several different medicines. To exclude unrelated components, each indexed substance must match an ingredient of the selected product by name, ignoring letter case. This excludes some aliases and salts. The **Model and sources** dialog lists document IDs, versions, and an example linked label for each match. Class, mechanism and physiologic effect terms describe substances. Their presence alone supplies no basis for a concentration curve, organ exposure or an interaction warning.

<a id="what-does-the-active-drug-finale-show"></a>

## When does a journey show the active drug?

An action scene explains the effect, the tissue or system involved and the source. A specific action already shown in a journey skips the separate **Active drug** recap. Broad actions use a cellular view and leave the whole body free of a single destination pin. When the target is uncertain, the same chapter explains what is known.

For example, the [Synthroid prescribing information](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=1e11ad30-1041-4520-10b0-8f9d30d30fcc) describes T4 replacement, conversion to T3 and signaling in the cell nucleus. The [American Thyroid Association](https://www.thyroid.org/hypothyroidism/) describes the role of thyroid hormones in energy use. They also contribute to [growth and bone turnover](https://pubmed.ncbi.nlm.nih.gov/26862888/). A separate heart rhythm warning can still appear when the selected health conditions warrant it. Safety chapters follow the therapeutic action.

The same distinction applies to [systemic glucocorticoids](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f02ffa5a-1292-4ec9-bb54-e2cd2db4be74) and [ibuprofen](https://medlineplus.gov/druginfo/meds/a682159.html). A mention of arthritis alone cannot choose a joint for these systemic examples. Form and co-ingredients also matter. The [Paxlovid label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8a99d6d6-fd9e-45bb-b1bf-48c7f761232a) explains how ritonavir slows nirmatrelvir breakdown. The [Kaletra label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=8290add3-4449-4e58-6c97-8fe1eec972e3) describes that role for lopinavir.

When a swallowed product has a distant anatomical target, the illustration can follow an absorbed fraction through the [liver on its first pass](https://www.msdmanuals.com/professional/clinical-pharmacology/pharmacokinetics/drug-bioavailability) and into [circulation](https://www.msdmanuals.com/home/drugs/administration-and-kinetics-of-drugs/drug-distribution-within-the-body). Local gut action alone does not add those steps. An early liver visit is distinct from a later liver effect or metabolism scene. Where shown, clearance follows the action. If the route of elimination is unknown, a general decline in circulating material can illustrate clearance without naming an organ. The chapter order helps explain processes that can overlap in the body. Playback time cannot measure organ exposure or predict an individual response.

The [journey builder](src/journey.ts) preserves the original product while choosing a route or reference curve. The [target mapping](src/targets.ts) uses product, route and named active substances to select educational examples. For instance, the [Viagra label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=d905dc8d-917f-4ea3-a4ee-a1ecf6967d4e) describes the role of PDE5 in erectile tissue, shown in a transverse section. The [Revatio label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=f158fe10-d5dc-4432-b2c9-fc665401291b) describes pulmonary vascular smooth muscle. A generic sildenafil entry alone does not select either site. A representative reference can illustrate an action shared by a family of drugs. It is never substituted for the selected product in the label index.

The [site examples](src/targetSites.ts) and [regional examples](src/regionalExamples.ts) use exact names, known routes and selected product exceptions. The [whole-body landmarks](src/scene/targetRegions.ts) identify a representative tissue, such as the lining of a knee joint, marrow in the pelvis or a lymph node. The close-ups depict joint tissue, marrow, bone remodeling, a nerve synapse and a lymph node using reusable 3D geometry. These schematic markers cannot resolve a particular patient's anatomy. Blood targets can light up the vascular network. A systemic or microbial target can be shown at microscopic scale without assigning a single organ. Switching to **Whole body** retains the stage and playhead. Where the 3D scene is microscopic, **See close-up** returns to it.

For **1,363** options, the [label rules](scripts/label_sites.py) select a [specific teaching example](src/labelSites.ts) using the indexed revision of the [openFDA drug label](https://open.fda.gov/apis/drug/label/). This requires a single active substance, an allowed ingredient and form, the RxCUI on that label and a matching phrase in indications or purpose. A warning or metabolism mention cannot select a site. For example, [methotrexate](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=0e30eaef-5a09-4104-8a11-c32933eadeab) can illustrate a joint when the label includes rheumatoid arthritis. A product may have several uses. The text filter can miss context and the mappings have not had independent clinical review.

Of these label-based examples, **1,211** have an anatomical marker. Across the catalog, **283** options illustrate the tissue where a cancer can originate and **349** show a downstream response. Other markers can show a site of immune activity. Read the named example to distinguish these from a direct molecular binding site. They do not establish a tumor location, an injection site, or where a drug will concentrate in a particular person.

| Product target evidence | Product options |
| --- | ---: |
| Action example | 11,807 |
| At least one ChEMBL mechanism in a fully mapped active set | 5,056 |
| Short label excerpt | 1,116 |
| Classification or indexed effect | 271 |
| Limited data | 2,084 |
| Total | 20,334 |

The [coverage report](public/data/coverage.json) counts distinct product options, including strengths. These measures overlap.

- **17,504** have an action or molecular target example for at least one active drug. **16,863** have examples covering their active set. A mapped example can represent only one use, mechanism or biological process. It does not mean all targets or clinical outcomes are known.
- **11,396** have a localized example for at least one active substance. This includes **4,962** with a dedicated organ, vascular structure or erectile tissue view. Other sites use regional markers. Entry, processing and warning markers do not contribute to the count. **10,279** have a location for each active drug, **1,117** have partial anatomical coverage and **8,938** have no location assigned.
- **3,229** combination products have component scenes. Expand **Component targets** or **Partially mapped** during an action scene to jump to a mapped component. **641** products have partial target coverage.
- **1,473** products have a multi-tissue action, including combinations. **882** have at least one component with multiple database actions that cannot be clinically ranked here.
- **4,044** products use **Active drug**. Of those, **1,023** illustrate a broad action, **191** have mechanism records but a label that explicitly describes uncertainty, and **2,830** have no mapped target example. Unknown sites stay unassigned.
- **8,450** products include a referenced blood transport, binding, metabolism or urinary clearance scene. References include general distribution examples as well as matched product labels. **2,802** injectable options have a resolved injection route in the label index or the curated haloperidol examples.
- **9,861** journeys end with a clearance scene, including general illustrations of declining exposure. **7,325** journeys have six or more stages. Stage count measures playback depth only. The 24 guided examples are separate from these directory counts.

### Sources and limitations

The [mechanism extractor](scripts/build_mechanisms.py) uses [ChEMBL 37 from EMBL-EBI](https://www.ebi.ac.uk/chembl/) and [its web services](https://www.ebi.ac.uk/chembl/api/data/). The adapted [mechanism data](public/data/mechanisms.json) retain the [Creative Commons Attribution-ShareAlike 3.0 Unported license](https://creativecommons.org/licenses/by-sa/3.0/). We filtered phase 4 records, normalized action names, and grouped referenced mechanisms with positive disease efficacy, direct interaction and molecular mechanism flags. The case-insensitive preferred name must identify a single parent. The resulting index contains 1,477 ingredient identifiers with a match for at least one component of 14,811 products. The app prefers explicit product and route examples. When several database targets or actions remain, the scene names short lists or shows a count. It uses a specific diagram only when the records agree on the diagram type. Expand **Mechanism records** to inspect the records and open the compound references. When a matched label explicitly describes an uncertain mechanism, the label takes priority over a database-only illustration. Order has no clinical significance. The original reference may describe a different preparation of the active substance. The model cannot infer the intended use, predominant target, binding geometry, benefit or safety of a specific product from this dataset.

The [schematics](src/scene/targetDiagrams.ts) illustrate concepts such as [cell signaling](https://www.ncbi.nlm.nih.gov/books/NBK9924/) and [bacterial targets](https://www.ncbi.nlm.nih.gov/books/NBK7986/). Shapes, movements and particle counts are illustrative. The [pathway extractor](scripts/pathway_facts.py) requires a matching product identifier and route. Four explicitly checked label revisions supply a missing intravenous route. Packs also require consistent injection forms. Multi-route labels are skipped. Only single-active products can receive automated process tags. The extractor looks for positive descriptions in pharmacokinetics or clinical pharmacology, filtering some negations, comparisons and study contexts. These rules can still miss context or describe a metabolite, co-medication or related formulation. The linked label is the reference. A metabolism or excretion scene does not imply that the organ is at risk, or that this is the major route.

The [offline extractor](scripts/build_actions.py) matches 16,118 products to a label set and revision from the [December 25, 2026 openFDA snapshot](scripts/action-sources.sha256). For each product it selects one mapped revision, favoring a short mechanism excerpt, then more available excerpts and sections. A single revision can cover multiple strengths or an entire kit. **818** selected products link to revisions shared by different sets of active ingredients. The simulator retains the link and excludes automatic sites, movement tags and excerpts from these shared revisions. Of the remaining products, **9,424** have a short pharmacology excerpt and **1,933** have a short purpose phrase. Playback further filters study descriptions, animal observations, cross-references and repeated headings. Expand **Product evidence** to read supporting excerpts where available. Counts can overlap. Entries are filtered opening sentences or phrases with headings removed, subject to omission of dosing language, cross-references and long passages. They are automatically extracted and have not been individually clinically reviewed. A quotation can describe background research, uncertainty or only one component. Open the cited label for context. The linked DailyMed page may be newer. Advanced mode shows available sections and indexed mechanism terms where available. The app loads static indexes without sending the selected medication or profile to a third party.

## How do health conditions work?

**Add health conditions** is optional in the body profile. The app compares all selected conditions with every medication in the plan in the current tab. Only the shared static index is fetched, on first use. Opening a source visits the external provider. Custom notes can point to any atlas part and have no automated review. With **Remember this model** off, reloading clears the profile. If enabled, [local storage](src/modelStorage.ts) holds preset IDs and custom notes alongside the body settings. Advanced mode includes optional status, self-reported severity and history notes in the same saved profile. They supply context only and never change a clinical warning, exposure curve or treatment recommendation. Use a private device and avoid identifiable information. On reload the app looks up the current presets and recalculates findings for the new plan. Turning the switch off removes the saved copy and keeps the current tab active. Resetting the simulation also clears the active model.

- **Label warning** uses [written summaries](src/conditions.ts) for guided examples or a single ingredient and a supported route. A named reference label can differ in brand, formulation or strength. **Label contraindication to review** uses [additional rules](scripts/extend_labels.py) requiring the mapped set and revision, product RxCUI, an NDA, ANDA or BLA identifier, a supported route, a specified active ingredient and a qualifying phrase in Contraindications. This includes combination products. For example, the [metformin oral solution label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=df61d56e-18ff-404c-b671-42b39aa23574) identifies severe renal impairment, not all kidney disease. Kinetiq does not assess whether restrictions apply. A red marker locates the relevant risk area, not the severity or likelihood of injury.
- **Product precaution to review** requires a mapped label revision, matching RxCUI, NDA/ANDA/BLA identifier and specific wording in a safety section. Rules cover renal excretion and adverse reactions, impaired hepatic clearance, seizure history and qualified cautions for severe heart failure or advanced kidney disease. The clearance illustrations show a general process, not a change to simulated concentrations. A finding may concern one component or a specific population.
- **Label reference** locates a phrase in a label. It cannot resolve negation, determine who a statement concerns, distinguish an indication from an adverse effect or establish a contraindication. A label can cover several products. Read the original context.
- **Unknown** includes an unavailable index, no matched label and no matching phrase in the indexed sections. None of these establishes safety. An investigational journey can lack a product label.

[Diagnosis pathways](src/indications.ts) cover all 95 conditions. Each [condition chapter](src/diagnosisTopics.ts) describes the condition, locates relevant anatomy where possible and links to a reference such as [MedlinePlus](https://medlineplus.gov/healthtopics.html). The disease location and the medication’s site of action can differ. Choosing a diagnosis preserves the formulation’s route.

Advanced mode adds a mechanism reference and reading time to each chapter. [Transport and tissue chapters](src/stageScience.ts) explain physiology, not measured movement of the selected product. [Action chapters](src/targetScience.ts) use the resolved target for each component after diagnosis-specific changes. A pathway describes normal signaling unless the product evidence establishes how the drug changes it. For uncertain or unmapped actions, general principles such as binding kinetics illustrate what the evidence cannot establish. Condition chapters link separately to the disease overview and the scientific background. These educational examples are not clinical validation of any drug–condition pairing.

The [indication extractor](scripts/build_indications.py) reads only Indications and Usage from the same pinned [openFDA labeling export](https://open.fda.gov/apis/drug/label/download/) as the condition finder. It checks the DailyMed set ID and revision, filters common negative statements and requires both a [scoped phrase](scripts/indication_rules.txt) and a [matching route and full ingredient list](scripts/indication_groups.json). It excludes mixed-ingredient label mappings and separates alcohol prep pads from injections. A brand without a mapped label can show a **Matching formulation** reference when the unbranded clinical description, active ingredients, route, form and strength match. The [index](src/indicationIndex.json) stores references and scope identifiers.

The index holds 14,967 links from 3,610 label revisions covering 8,282 products, plus 465 products with a matching reference formulation. Additional examples distinguish class effects, symptom relief, prevention, complications and investigational studies. The [diagnosis-specific actions](src/diagnosisActions.ts) resolve different uses before the simulator builds tissue scenes. For example, the same adalimumab product can show inflammation in skin, bowel tissue or a joint. A response marker illustrates where the effect is relevant. It cannot predict where the medication will concentrate.

**Background only** keeps the condition and medication separate whenever Kinetiq lacks a supported link. Label warnings and the saved health profile never establish a use. Automated matching can miss uses or overlook qualifications such as age or severity. The catalog has no independent clinical validation and cannot establish eligibility for treatment.

The [half-life index](public/data/half-lives.json) adds 202 product references and uses the same label revisions as the condition review. It requires a single ingredient and a compatible route, a mapped product code in the label, and an explicit statement naming the parent drug with a value or range. Conflicting values are withheld. Extracted values are display references only. Guided examples and selected formulations use separately cited reference estimates. An unavailable value means the app lacks a supported estimate for that form.

The [section finder](scripts/build_conditions.py) uses two [openFDA label exports](https://open.fda.gov/apis/drug/label/download/): December 29, 2026 for the initial 78 presets and December 31 for 17 more, including stable angina and pulmonary arterial hypertension. Both require a mapped DailyMed set ID and revision for directory products. Guided examples use a reference set ID. Searchable products differ by snapshot: 15,971 for the initial presets and 15,440 for the additions. It checks contraindications, do not use, boxed warning, ask a doctor, warnings and precautions, warnings, precautions and use in specific populations. It records one matching section, phrase and versioned source per product and condition. Aliases help with the picker only. Phrase matches use whole words after lowercasing and replacing punctuation with spaces. The [local index](public/data/condition-labels.json) contains no patient records.

**Uses, warnings and interactions** links each directory product to RxNav and, where available, DailyMed. The December 31 supplement locates sections without treating their presence as evidence for any particular pairing. With no indexed sections, a direct label or a separate name search is offered. Of 11,464 products without linked chapters, 7,071 have an indexed use section, 1,140 have a mapped label without an indexed use section, and 3,253 have neither. These are review gaps, not clinical conclusions.

For mapped revisions with a matching RxCUI and application identifier, the supplement also selects short opening sentences from Indications and Usage where available. These excerpts may omit restrictions or concern multiple strengths. They never select diagnoses. **Drug Interactions text matches** searches both directions for selected single-word ingredient names in the other product's interaction section. The index has such terms for 8,152 products. It misses aliases, multiword names and class references, and can include irrelevant mentions or negative results. These matches never add evidence counts or red markers.

The [profile fit](src/scene/profileFit.ts) scales upright height against the base mesh bounds in meters. Body mass adjusts frame width and abdominal contours. The surface, skeleton, markers and organs share a common coordinate frame. Age affects the illustrated posture. These measurements cannot recover an individual’s body composition, anatomy or organ function. Race is never used to infer anatomy or drug response.

## How does the app choose a route?

The [route picker](src/delivery.ts) groups products with the same complete set of RxNorm ingredients. A matching set alone cannot establish clinical equivalence. Simple search groups same-name results and favors a common form when supported. Explicit product selections win. In the absence of a supported majority, the guided example or a listed form provides the starting view. All matching forms remain available.

For 151 single ingredients with several listed routes, [the generated defaults](src/routeDefaults.ts) use AHRQ's [2024 MEPS prescribed medicines file HC-254A](https://meps.ahrq.gov/data_stats/download_data_files_detail.jsp?cboPufNumber=HC-254A). The [generator](scripts/route_defaults.py) matches generic names exactly ignoring case, requires at least 30 positive-weight events and maps recognizable dosage forms to RxTerms groups. A group must account for over half of weighted events, including ambiguous forms in the denominator. See the [MEPS codebook](https://meps.ahrq.gov/mepsweb/data_stats/download_data_files_codebook.jsp?PUFId=H254A&prfricon=yes&sortBy=Description) for RXDRGNAM, RXFORM and PERWT24F. This descriptive US survey heuristic does not rank injection sites, brands, strengths or nonprescription purchases. The app includes the route mapping and a [frequency order](src/prescriptionOrder.json) for 228 single ingredients with at least 30 positive-weight records. Simplified mode prioritizes weighted event counts within the same search relevance tier. Ingredients without a comparable rank follow alphabetically. The condition picker prioritizes a curated set of [common US chronic conditions](https://www.cdc.gov/pcd/issues/2025/24_0539.htm), then lists the rest alphabetically. Advanced mode uses alphabetical order throughout.

## What does a pair mean?

The index covers **21,420 distinct unordered ingredient pairs** involving 1,073 ingredient identifiers. At least one indexed ingredient appears in 5,578 directory entries. This does not mean all combinations of those entries are covered. The app compares ingredients across all selected products, including previous and future ones. Shared ingredients are displayed separately.

| Source | How it contributes |
| --- | --- |
| [Norwegian Medical Products Agency FEST 2.5.1](https://www.dmp.no/en/about-us/distribution-of-data-on-medicinal-products/electronic-prescription-support-system-fest/downloading-fest-and-safest), extraction dated 2026-12-21 | 8,088 source records cover 20,423 pairs after expansion of the listed groups. |
| Study or case report in FEST | 8,999 pairs have at least one such record. This includes group records where the study may concern another member, and findings limited to specific circumstances. Only 501 pairs have a study or case record listing just the two substances with no special condition. |
| Indirect evidence in FEST | 11,424 pairs have only indirect evidence within FEST. They may have separate US sources. |
| [US labels, FDA communications and published research](src/atlas.ts) | 1,957 pairs include these records. Of these, 997 add pairs absent from FEST. Some warnings apply to whole classes. Each rule retains its citation. 1,016 pairs have a site rule before route checks. |

We use active records that list two substance groups. Each candidate must have a full substance-level ATC code and a single unambiguous name match via a source name, English name or [explicit alias](scripts/build_atlas.py). We do not expand ATC prefixes or use approximate string matches. Group membership is taken from the source. The importer preserves agency IDs, evidence types, applicability conditions, original Norwegian clinical consequences and available PubMed links. English topic tags are keyword summaries. See the [agency's inclusion criteria](https://www.dmp.no/bivirkninger-og-sikkerhet/interaksjonsdata-fra-dmp/inklusjonskriterier).

The 3D view highlights a subset of named [pair rules](src/atlas.ts) and duplicate acetaminophen exposure. [Plan warnings](src/planWarnings.ts) cover the whole list, including the short-term event. Red markers open the reason and source. Generic topic matches, unknowns and unreviewed mentions cannot trigger a marker. Missing highlights never establish safety.

Selected systemic NSAID class warnings cover swallowed and injected medicines. [Caldolor (IV ibuprofen), section 7](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=1eaa7790-f1a1-4f51-b10a-cbbaf033f684) describes interactions with ACE inhibitors, ARBs, beta blockers, diuretics, lithium and methotrexate. [Otrexup (injected methotrexate), section 7.1](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=9ab8ce16-f7de-41d4-a4c8-1c742621b6d5) describes NSAID precautions and distinguishes high-dose toxicity reports. These rules exclude topical forms and local bupivacaine/meloxicam instillation, which the directory groups with injections.

The vessel illustration represents hemostasis, not a predicted bleeding location. [Apixaban labeling](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=7be1f4c1-bb2f-4ded-ae9a-515d2a22f93e) describes factor Xa inhibition and increased bleeding risk with NSAIDs. The [Aurobindo ibuprofen tablet reference label](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=00872852-680a-41b3-901b-b991b12a176d) describes reversible platelet effects and reduced prostaglandin synthesis and renal blood flow in susceptible patients. This reference explains the mechanism, not every selected brand or strength. Neither animation estimates risk, severity, blood flow or timing.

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

### Rebuild the condition and pharmacology indexes

Use Python 3.11 or later with `ijson` installed. Download [download.json](https://api.fda.gov/download.json) and all the partitions listed in `results.drug.label.partitions` from that manifest into a scratch directory. Save the archives in manifest order as `01.zip`, `02.zip` and so on. The [condition hashes](scripts/condition-sources.sha256) and [action hashes](scripts/action-sources.sha256) refer to different rolling exports. Keep them in separate folders. The action extractor requires its pinned files. After rebuilding the DailyMed mappings, run the following from the repository root.

The [supplement](scripts/supplement-sources.sha256) requires a third folder containing the December 31 partitions. To reproduce just the supplemental pass, start with the checked-in indexes and run `extend_labels.py` alone. It rebuilds the additional condition matches and rules while retaining the baseline records.

```sh
python3 scripts/build_conditions.py ../kinetiq-labels
python3 scripts/build_indications.py ../kinetiq-labels
python3 scripts/extend_labels.py ../kinetiq-supplement
python3 scripts/build_actions.py ../kinetiq-action-labels
python3 scripts/build_mechanisms.py ../kinetiq-chembl
python3 -B -m unittest discover -s tests -p 'test_*.py'
node --experimental-strip-types scripts/coverage.mjs ../product-coverage.csv
node --experimental-strip-types --test tests/conditions.test.mjs tests/catalog.test.mjs tests/targets.test.mjs tests/scenario.test.mjs
python3 -m unittest discover -s tests -p 'test_*.py'
node --experimental-strip-types scripts/check_diagnoses.mjs
```

The mechanism build needs curl and downloads the ChEMBL pages into the specified cache directory. It checks the [pinned result](scripts/chembl-sources.sha256) before writing. Use a new directory when reviewing an upstream release. The optional CSV argument exports one row per product for review, including missing components, matched examples, anatomical sites, actions without a single location, action captions and sources, scope, label uncertainty, shared-label exclusions, the matched label rule, stage counts and available label identifiers. A missing location can be intentional. The automated checks test consistency across the catalog. Clinical accuracy still requires review of individual products and indications.

Review the source hashes, product coverage and label versions when updating. The section finder does not generate the written warnings. Recheck those separately against their linked labels.

## Attribution

Contains data under the Norwegian licence for Open Government Data (NLOD) distributed by the Norwegian Medical Products Agency. [NLOD 2.0](https://data.norge.no/nlod/en/2.0) applies to this material. Kinetiq filters, combines, indexes and annotates source data as described above. The agency does not endorse this integration or assume responsibility for it. See [all attribution and third-party notices](public/credits.txt) for NLM and other materials.
