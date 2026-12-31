# Kinetiq

[Visit Kinetiq](https://kinetiq-dw8h5y.amplify.app/) · [Launch the 3D simulator](https://kinetiq-dw8h5y.amplify.app/simulator) · [Anatomy and data credits](public/credits.txt) · [MIT license](LICENSE) · [Agent Toolkit and deployment record](AMPLIFY.md)

Kinetiq is a visual way to teach how medicines move through the body. Rotate an anatomical model, isolate an organ, change a sample dose schedule, and inspect the evidence behind a medication pair. All scenario calculations and rendering happen in the browser.

Built for the AWS Amplify Your Ideas Competition in **Commercial Potential** (#commercial-potential). We designed it for educators who want an interactive explanation they can share with a class using a single link.

## Try it

1. Open the [simulator](https://kinetiq-dw8h5y.amplify.app/simulator). Choose **Start simulation** for a two-step guide or **Skip tutorial and enter medications** to go straight to search. Select a medication, optionally link a diagnosis, then review the formulation and route. Select **Continue**. Enter adult measurements or choose **Use sample profile**. Race or ethnicity is optional. Rotate the preview and select **Start simulation**. Drag to look around or scrub the timeline. The arrow keys change chapters, **H** hides or restores controls, and Escape returns to the atlas. With reduced motion enabled, playback starts paused. Sound is optional.
2. During playback use **Settings → Edit journey → Add medication** to queue another journey. Try semaglutide and switch between **Injection** and **Oral pill**. Select any medication to edit it, review interaction evidence, or switch tracks during playback. Each story plays independently. Open **Settings** and turn on **Advanced mode** for cellular mechanisms, an alphabetical drug library and the schedule timeline. On a phone, switch between **Plan** and **3D model**. Open **Model and sources** for half-life references and **Model parameters & export** for a supported single-unit curve.
3. Open **Drug library**, choose tirzepatide, and select **Start a new scenario with only this medication**. Add acetaminophen. Open **Interactions** to compare study findings at the first dose and week four, then follow the evidence link.
4. Use **Edit** to change the body, height, weight, age or skin tone. Optional race or ethnicity is self-described independently. These settings change presentation only. Race is never used to infer anatomy or medication response.
5. To explore a specific product, open **Drug library**. Search for warfarin, choose the oral pill and a formulation, start a new scenario, then add oral ibuprofen. Compare the label warning with the group and conditional records under **Interactions**. Try adding Advil to see the shared ingredient warning.
6. Add **Apixaban**, then use **Short-term scenario → Try medication** for oral **Ibuprofen**. This adds a single event without a diagnosis. Continue to the body profile and add **Chronic kidney disease** without a medication. In **Whole body**, select the red vessel or kidney marker to see the explanation and sources. **Plan warnings** also opens the review from close-up views. No warning does not establish safety. Check with a doctor or pharmacist.

## What the simulator covers

- All **9,422** [NLM RxTerms](https://lhncbc.nlm.nih.gov/MOR/RxTerms/) entries are selectable. These are display names and routes, including brands and combinations, covering **20,334 products** and 2,388 ingredient identifiers. Each supports a timeline, route overview and ingredient comparison. The body shows a schematic path or marker where the route supports one.
- Every medication has a guided journey. The same search includes **24 sample scenarios**: 20 illustrative absorption and elimination models, investigational retatrutide decay and three mechanism examples. **121** directory product options can export a reference curve for a matching form, release, strength and schedule. Other options track events without predicting plasma levels. Half-life references are available for 585 directory options, including 202 additional matches from the label index.
- **21,420 distinct ingredient pairs** appear in the [interaction index](DATA.md). Of the 20,423 pairs drawn from Norwegian FEST, 8,999 have a study or case record, often for a broader group, and 11,424 have only indirect FEST evidence. Selected US labeling, FDA warnings and research add 997 further pairs. These totals count indexed pairs, including class warnings and conditional findings. Individual verification and clinical applicability vary.
- Kinetiq also has 19 guided notes. The app compares products even if scheduled apart and flags shared ingredients separately. A missing match is unknown. Interactions never silently change the curve.
- Direct [DailyMed mappings](https://dailymed.nlm.nih.gov/dailymed/spl-resources-all-mapping-files.cfm) are available for 16,573 products. The FDA pharmacologic class index adds information for 11,786 products, including 7,774 with a matching mechanism of action. Products without a direct label have a name search. See the [coverage report](public/data/coverage.json) and [data sources and rebuild guide](DATA.md).
- The optional [condition review](DATA.md#how-do-health-conditions-work) includes 95 presets and custom notes. 8,870 products have a linked chapter and 2,295 have at least one written medication–condition warning. Label excerpts and name matches in Drug Interactions are reading aids, not additional verified pairings or warnings. The model cannot infer safety, organ damage or severity from a condition name.
- Per-entry references include [DailyMed](https://dailymed.nlm.nih.gov/), [PubMed](https://pubmed.ncbi.nlm.nih.gov/), NIH educational resources, and selected receptor structures in the [Protein Data Bank](https://www.rcsb.org/).

**Educational prototype.** Kinetiq has no clinical validation. It cannot determine a safe combination, choose a dose, provide a diagnosis, or predict an individual's health or weight changes. Consult a qualified healthcare professional for medication advice. The examples do not constitute prescribing instructions.

## Inside the journey

Choose **Simplified** for plain language or **Advanced** for cellular mechanisms and evidence. Pick a diagnosis after selecting a medicine, or use **Browse by diagnosis** to start with a condition. All 91 conditions have a dedicated chapter in both modes. For directory products, expand **Uses, warnings and interactions** below the half-life to open label sources or see what’s missing. Plan checks include both journey diagnoses and standalone profile conditions. Only profile conditions persist across reloads, and only if you enable **Remember this model** under **Optional details** on a private device. Conditions can change the warnings, not the example clearance curves.

Link **Metformin** and **Insulin** to **Type 2 diabetes**. In playback, choose that condition under **Diagnosis view** to see the mapped sites together and follow each medication’s role. Switch back under **Medication view** for the full individual journey. Unsupported pairings appear separately as **Background only**, without action markers. Short-term scenarios stay separate. The comparison does not predict a combined response.

The [diagnosis directory](DATA.md) links 8,870 products and 24 sample scenarios to diagnosis chapters. Check the role and source for each link. Some illustrate prevention, symptom relief or research. **Background only** lets you explore the condition and medication separately when no link is available. Coverage is incomplete and the examples cannot determine an appropriate treatment.

The product picker filters by name, strength and formulation. For haloperidol, compare the short-acting injection and the long-acting decanoate form. Each has its own muscle entry scene and half-life reference. Where supported, carrier proteins appear alongside the drug in the bloodstream.

The ten [featured examples](src/setup.ts) are a curated selection of guided journeys, including familiar over-the-counter products and several common prescriptions from [ClinCalc DrugStats](https://clincalc.com/DrugStats/Top300Drugs.aspx). They are educational examples without a clinical recommendation or ranking.

Switch between **Cinematic** (1), **First person** (2) and **Whole body** (3) without changing playback time or speed. The first two views follow the dose or the available route illustration. Tap the map to open the rotatable model at the current stage. Press **M** or use **Settings** to toggle the map. Settings also offer optional spoken stage introductions when an English voice is installed locally, and haptics on supported devices. Drag the body to rotate, pinch or scroll to zoom, or focus the model with Tab and use the left and right arrows, +, − and Home. Gold highlights follow each chapter. Receptor scenes can show a tissue example from the same journey. Events with no modeled location stay on the timeline.

The [chapter planner](src/journey.ts) separates the visual story from the exposure model. Playback pauses the model clock. Chapter duration, particle counts and position are illustrative. Biological processes overlap. The camera sometimes visits a site of action or clearance without attempting to trace the path of an individual molecule.

- The opening example follows [swallowing and digestion](https://www.niddk.nih.gov/health-information/digestive-diseases/digestive-system-how-it-works), [intestinal absorption and first pass](https://www.msdmanuals.com/professional/clinical-pharmacology/pharmacokinetics/drug-absorption), and [acetaminophen metabolism and excretion](https://pmc.ncbi.nlm.nih.gov/articles/PMC6800176/). The [mechanism of pain relief](https://www.ncbi.nlm.nih.gov/books/NBK482369/) is still under study.
- [Route choices](src/delivery.ts) match the complete ingredient set, including combinations. [US survey data](DATA.md#how-does-the-app-choose-a-route) help select a starting route. Changing form can change the product or strength. These alternatives are for visual comparison only.
- [Oral semaglutide](https://dailymed.nlm.nih.gov/dailymed/drugInfo.cfm?setid=27f15fac-7d98-4114-a2ec-92494a91da98) follows a tablet to the stomach. Supported injectable peptides start with a camera move from the abdomen, thigh or upper arm into subcutaneous tissue. The opening view defaults to the abdomen for framing. The choice has no effect on exposure. [Retatrutide is investigational](https://www.fda.gov/drugs/drug-alerts-and-statements/fdas-concerns-unapproved-glp-1-drugs-used-weight-loss). Its hypothetical journey illustrates research, with no dose or injection technique.
- The [receptor scene](src/scene/receptor.ts) illustrates a single binding event, even for compounds that activate multiple receptors. Its shape and colors are schematic. Directory peptide timelines track events only. A device concentration never sets a simulated dose.
- Simple mode illustrates one pill per oral pill journey. Larger counts open a safety screen with [Poison Control information](https://www.poison.org/first-aid-for-poisonings). This limit describes the animation. It cannot establish a safe quantity, predict combined effects or simulate a fatal outcome.
- In Advanced mode, eligible medications accept 1–100 pills or events per scheduled time. Multiple units show an overdose warning and one representative pathway. Blood-level estimates and CSV export are disabled for that scenario. Returning to simple mode clears the multiplier.
- Other directory products without a guided match show a route or general region where known, plus ingredients and available classification terms. A mixed pack or unspecified injection gets an abstract marker. The 3D objects represent general forms and cannot identify an actual product.

[The atlas renderer](src/scene/atlasScene.ts) starts with a lightweight [Blender overview](HUMAN.md) for the selected body, then loads the detailed meshes for the current view. Tap an organ or use **Explore organs** to focus on any of the 14 structures independently of a medication. Drag to rotate and pinch or scroll to zoom. The pause button beside each selected organ controls its illustrative motion. During the journey the model breathes, the heart beats and pulses travel along vessels on the same playhead. The renderer stops drawing when the view settles and no motion or playback is active.

[Interior scenes](src/scene/interior.ts) load [Blender environments](JOURNEY.md) by chapter. Three.js adds tissue motion, tablet breakup, fluid, instanced cells and a depth-aware lens. The camera can travel from an organ to a [microscopic illustration](src/scene/micro.ts) of its tissue. Rendering resolution adapts during playback. The Blender projects can be regenerated and edited offline. The rendering approach draws on [OpenAI’s Astra browser game walkthrough](https://developers.openai.com/blog/building-afterlight-with-astra) and Three.js guidance on [instancing](https://threejs.org/docs/pages/InstancedMesh.html) and [post-processing](https://threejs.org/manual/pages/post-processing.html). [Web Audio](src/scene/sound.ts) generates the optional ambience locally.

### Reproducing a scene

For another visual pass, start with a playable sequence and compare frames at the same times. This prompt adapts the approach in [Afterlight](https://developers.openai.com/blog/building-afterlight-with-astra) to the simulator.

> Open the retatrutide research journey with the sample profile and upper arm selected. Capture frames at 1.2, 6, 15, 24 and 28 seconds on desktop and mobile. Check whether the viewer can follow the gold subject from the body surface into tissue, blood and the receptor pocket. Improve the weakest transition using camera motion, depth and light. Keep the subject clear of captions. Preserve reversible seeking and reduced motion. Render repeated geometry with instancing. Compare the same frames again and check the frame time before adding detail.

## How the model works

[The calculation module](src/science.ts) uses a simplified one-compartment model with first-order absorption and elimination. Elimination is derived from half-life. An absorption rate is solved numerically to match a representative peak time. Each curve is scaled to the modeled peak of a reference dose of that formulation. Open **Model and sources** for the reference amount. Values cannot be compared as absolute concentrations across drugs.

The repeated-dose implementation sums two geometric series so a one-year schedule can be scrubbed interactively. Fixed intervals and linear scaling omit titration, individual physiology, food effects, interactions, formulation variability and many other factors. The research example uses instantaneous arbitrary input and exponential decay. Highlights show selected sites of interest. Particle paths are schematic and organ brightness is not a tissue measurement.

The React interface is in [main.tsx](src/main.tsx). [Body.tsx](src/Body.tsx) renders local GLB assets using Three.js and WebGL 2. Two skeletons and surfaces share a composite organ model. By default, reloading clears the profile and medication plan. Turn on **Remember this model** in the profile to keep one model in this browser’s local storage. It includes units, measurements, body model, skin tone, optional race or ethnicity, selected conditions and custom notes. Anyone using this browser profile can see it. Use this on a private device. Turn the switch off to delete the saved copy, or use **Reset simulation** in Advanced mode to remove it and clear the current scenario. Medication choices and playback stay in the tab. Hosting receives normal asset requests. Opening an external reference navigates to that provider.

## Run locally

Use Node.js 24 and npm. A WebGL 2 browser is needed for interactive anatomy.

```sh
npm ci
npm test
npm run dev
```

For a quick check of setup, dose calculations, journeys and targeting, run `npm run test:quick`. Run `npm test` for the full JavaScript suite, including all 20,334 product options, interactions, condition checks and 3D assets.

The simulator runs at `http://localhost:5173/`. To work on the [Astro landing page](landing/README.md), start `npm run dev:landing` in a second terminal and open `http://localhost:4321/`. **Enter simulation** opens the simulator.

Build both with `npm run build` and inspect them with `npm run preview`. The preview serves the landing page at `/` and the simulator at `/simulator`.

## AWS Amplify

We installed the Amplify v3 skill for Codex with the AWS Agent Toolkit. We used the skill to initialize [amplify.jsonc](amplify.jsonc) as a frontend-only Gen 3 project and deploy the compiled Vite directory. There is no database, authentication service, paid API, or runtime credential. The [Basic hosting plan](https://aws.amazon.com/amplify/pricing/) costs $0 within its allowances. A resource can pause at its limit.

The build saves the Vite entry page as `dist/simulator.html` and the Astro landing page as `dist/index.html`. Deploy the whole `dist/` directory with the routes in [amplify.jsonc](amplify.jsonc).

To make your own deployment, install the latest AWS CLI v2, authenticate to your AWS account, and replace the app name in `amplify.jsonc` with a new name. Confirm it is unused before creating it. The commands below deploy an isolated preview.

```sh
aws agent-toolkit add-skill --skill-name aws-amplify --agent codex
aws amplifygen3 create
npm run build
aws amplifygen3 deploy --prebuilt dist
```

## Attribution

[Adeen’s landing page](https://github.com/adeenr/kinetiq) retains its own [MIT license](landing/LICENSE). Its [credits](landing/README.md#licenses-and-credits) cover the MakeHuman mesh and Inter font.

Contains data under the Norwegian licence for Open Government Data (NLOD) distributed by the Norwegian Medical Products Agency. See the [license](https://data.norge.no/nlod/en/2.0) and [source and modifications](DATA.md).

Original Kinetiq code is MIT licensed. The adapted 3D assets retain [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). They derive from BodyParts3D © The Database Center for Life Science and the HuBMAP Human Reference Atlas by Kristen Browne and Heidi Schlehlein, via [Human Atlas](https://github.com/slorksmo/Human-Atlas). See [credits and third-party notices](public/credits.txt) for modifications, data provenance and other licenses.
