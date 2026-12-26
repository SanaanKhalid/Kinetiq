# Kinetiq

[Visit Kinetiq](https://kinetiq-b195v0.amplify.app) · [Anatomy and data credits](public/credits.txt) · [MIT license](LICENSE) · [Agent Toolkit and deployment record](AMPLIFY.md)

Kinetiq is a visual way to teach how medicines move through the body. Rotate an anatomical model, isolate an organ, change a sample dose schedule, and inspect the evidence behind a medication pair. All scenario calculations and rendering happen in the browser.

Built for the AWS Amplify Your Ideas Competition in **Commercial Potential** (#commercial-potential). We designed it for educators who want an interactive explanation they can share with a class using a single link.

## Try it

1. Open the [simulator](https://kinetiq-b195v0.amplify.app). Click **Follow dose** for a schematic journey. Drag the body to rotate, select a labeled organ, and switch between Anatomy, X-ray and Surface. The fit button shows the whole body.
2. Change the initial semaglutide example from one week to four weeks. Move the time slider to see what remains when another dose arrives. Compare a single example with a weekly schedule. You can extend the timeline to 180 or 365 days.
3. Open **Drug library**, choose tirzepatide, and select **Start a new scenario with only this medication**. Add acetaminophen. Open **Interactions** to compare study findings at the first dose and week four, then follow the evidence link.
4. Use **Edit** to change the body, height, weight, age or skin tone. Optional race or ethnicity is self-described independently. These settings change presentation only. Race is never used to infer anatomy or medication response.
5. To explore a specific product, open **Drug library → RxTerms**. Pick Warfarin (Oral Pill) and a formulation, start a new scenario, then add Ibuprofen (Oral Pill). Compare the label warning with the group and conditional records under **Interactions**. Try adding Advil to see the shared ingredient warning.

## What the simulator covers

- All **9,422** [NLM RxTerms](https://lhncbc.nlm.nih.gov/MOR/RxTerms/) entries are selectable. These are display names and routes, including brands and combinations, covering **20,334 products** and 2,388 ingredient identifiers. Each supports a timeline, route overview and ingredient comparison. The body shows a schematic path or marker where the route supports one.
- **24 guided examples** include 20 illustrative absorption and elimination models, investigational retatrutide decay and three mechanism examples. **121** directory product options can show a reference curve for a matching form, release, strength and schedule. Other options track events without predicting plasma levels.
- **21,304 distinct ingredient pairs** appear in the [interaction index](DATA.md). Of the 20,423 pairs drawn from Norwegian FEST, 8,999 have a study or case record, often for a broader group, and 11,424 have only indirect FEST evidence. Selected US labeling, FDA warnings and research add 881 further pairs. These totals count indexed pairs, including class warnings and conditional findings. Individual verification and clinical applicability vary.
- Kinetiq also has 19 guided notes. The app compares products even if scheduled apart and flags shared ingredients separately. A missing match is unknown. Interactions never silently change the curve.
- Direct [DailyMed mappings](https://dailymed.nlm.nih.gov/dailymed/spl-resources-all-mapping-files.cfm) are available for 16,573 products. The FDA pharmacologic class index adds information for 11,786 products, including 7,774 with a matching mechanism of action. Products without a direct label have a name search. See the [coverage report](public/data/coverage.json) and [data sources and rebuild guide](DATA.md).
- Per-entry references include [DailyMed](https://dailymed.nlm.nih.gov/), [PubMed](https://pubmed.ncbi.nlm.nih.gov/), NIH educational resources, and selected receptor structures in the [Protein Data Bank](https://www.rcsb.org/).

**Educational prototype.** Kinetiq has no clinical validation. It cannot determine a safe combination, choose a dose, provide a diagnosis, or predict an individual's health or weight changes. Consult a qualified healthcare professional for medication advice. The examples do not constitute prescribing instructions.

## How the model works

[The calculation module](src/science.ts) uses a simplified one-compartment model with first-order absorption and elimination. Elimination is derived from half-life. An absorption rate is solved numerically to match a representative peak time. Each curve is scaled to the modeled peak of a reference dose of that formulation. Open **Model and sources** for the reference amount. Values cannot be compared as absolute concentrations across drugs.

The repeated-dose implementation sums two geometric series so a one-year schedule can be scrubbed interactively. Fixed intervals and linear scaling omit titration, individual physiology, food effects, interactions, formulation variability and many other factors. The research example uses instantaneous arbitrary input and exponential decay. Highlights show selected sites of interest. Particle paths are schematic and organ brightness is not a tissue measurement.

The React interface is in [main.tsx](src/main.tsx). [Body.tsx](src/Body.tsx) renders local GLB assets using Three.js and WebGL 2. Two skeletons and surfaces share a composite organ model. Profile and scenario data live in tab memory and are cleared on reload. Hosting receives normal asset requests. Opening an external reference navigates to that provider.

## Run locally

Use Node.js 24 and npm. A WebGL 2 browser is needed for interactive anatomy.

```sh
npm ci
npm test
npm run dev
```

The simulator runs at `http://localhost:5173/`. To work on the [Astro landing page](landing/README.md), start `bun run dev:landing` in a second terminal and open `http://localhost:4321/`. **Enter simulation** opens the simulator.

Set `PUBLIC_SIMULATOR_URL` to the deployed simulator’s HTTPS address, then build both with `bun run build`. Preview the simulator with `bun run preview` and the landing page with `bun run preview:landing`. Each site is served at `/` on its own hostname. Tests check reference peaks, dose scaling, delayed starts, year-long recurrence against explicit sums, research and mechanism-only behavior, pair symmetry, and unknown coverage.

## AWS Amplify

We installed the Amplify v3 skill for Codex with the AWS Agent Toolkit. We used the skill to initialize [amplify.jsonc](amplify.jsonc) as a frontend-only Gen 3 project and deploy the compiled Vite directory. There is no database, authentication service, paid API, or runtime credential. The [Basic hosting plan](https://aws.amazon.com/amplify/pricing/) costs $0 within its allowances. A resource can pause at its limit.

The simulator builds to `dist/app/` and the Astro landing page builds to `dist/landing/`. The main [Amplify configuration](amplify.jsonc) publishes the landing page. The [simulator configuration](amplify.app.jsonc) targets a separate app named `kinetiq-app`. Amplify assigns the simulator its own generated hostname. Use the hostname returned by AWS as `PUBLIC_SIMULATOR_URL` when building the landing page.

To make your own deployment, install the latest AWS CLI v2, authenticate to your AWS account, and replace the app name in `amplify.jsonc` with a new name. Confirm it is unused before creating it. The commands below deploy an isolated preview.

```sh
aws agent-toolkit add-skill --skill-name aws-amplify --agent codex
aws amplifygen3 create
bun run build:app
aws amplifygen3 deploy --config amplify.app.jsonc --prebuilt dist/app --env preview
```

After deploying the simulator to production, build the landing page with its production URL in `PUBLIC_SIMULATOR_URL`, then deploy `dist/landing` with the main `amplify.jsonc`. For deployments built by Amplify, also set `PUBLIC_SIMULATOR_URL` in the main app’s environment variables. Keep the previous deployment active until the destination simulator is reachable.

## Attribution

[Adeen’s landing page](https://github.com/adeenr/kinetiq) retains its own [MIT license](landing/LICENSE). Its [credits](landing/README.md#licenses-and-credits) cover the MakeHuman mesh and Inter font.

Contains data under the Norwegian licence for Open Government Data (NLOD) distributed by the Norwegian Medical Products Agency. See the [license](https://data.norge.no/nlod/en/2.0) and [source and modifications](DATA.md).

Original Kinetiq code is MIT licensed. The adapted 3D assets retain [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). They derive from BodyParts3D © The Database Center for Life Science and the HuBMAP Human Reference Atlas by Kristen Browne and Heidi Schlehlein, via [Human Atlas](https://github.com/slorksmo/Human-Atlas). See [credits and third-party notices](public/credits.txt) for modifications, data provenance and other licenses.
