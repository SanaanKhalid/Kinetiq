# Kinetiq

[Launch the 3D simulator](https://kinetiq-b195v0.amplify.app) · [Anatomy and data credits](public/credits.txt) · [MIT license](LICENSE) · [Agent Toolkit and deployment record](AMPLIFY.md)

Kinetiq is a visual way to teach how medicines move through the body. Rotate an anatomical model, isolate an organ, change a sample dose schedule, and inspect the evidence behind a medication pair. All scenario calculations and rendering happen in the browser.

Built for the AWS Amplify Your Ideas Competition in **Commercial Potential** (#commercial-potential). We designed it for educators who want an interactive explanation they can share with a class using a single link.

## Try it

1. Open the [simulator](https://kinetiq-b195v0.amplify.app). Click **Follow dose** for a schematic journey. Drag the body to rotate, select a labeled organ, and switch between Anatomy, X-ray and Surface. The fit button shows the whole body.
2. Change the initial semaglutide example from one week to four weeks. Move the time slider to see what remains when another dose arrives. Compare a single example with a weekly schedule. You can extend the timeline to 180 or 365 days.
3. Open **Drug library**, choose tirzepatide, and select **Start a new scenario with only this medication**. Add acetaminophen. Open **Interactions** to compare study findings at the first dose and week four, then follow the evidence link.
4. Use **Edit** to change the body, height, weight, age or skin tone. Optional race or ethnicity is self-described independently. These settings change presentation only. Race is never used to infer anatomy or medication response.

## What the simulator covers

- 18 interactive entries, with 14 illustrative absorption and elimination models, an investigational retatrutide decay example, and three mechanism-only entries covering insulin and two supplements.
- 19 documented pairs. The app enumerates every pair in the selection, including earlier and future medications. It explicitly marks gaps as unknown. A missing note cannot establish safety. Study findings are shown separately and never silently applied to another person's curve.
- A searchable snapshot of 9,422 [NLM RxTerms](https://clinicaltables.nlm.nih.gov/apidoc/rxterms/v3/doc.html) names and routes. Directory links take you to a DailyMed search. Directory entries do not automatically have 3D or interaction models.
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

The simulator runs at `http://localhost:5173/`. To work on the [Astro landing page](landing/README.md), start `npm run dev:landing` in a second terminal and open `http://localhost:4321/landing/`. **Enter simulation** opens the simulator.

Build both with `npm run build` and inspect them with `npm run preview`. The preview serves the simulator at `/` and the landing page at `/landing/`. Tests check reference peaks, dose scaling, delayed starts, year-long recurrence against explicit sums, research and mechanism-only behavior, pair symmetry, and unknown coverage.

## AWS Amplify

We installed the Amplify v3 skill for Codex with the AWS Agent Toolkit. We used the skill to initialize [amplify.jsonc](amplify.jsonc) as a frontend-only Gen 3 project and deploy the compiled Vite directory. There is no database, authentication service, paid API, or runtime credential. The [Basic hosting plan](https://aws.amazon.com/amplify/pricing/) costs $0 within its allowances. A resource can pause at its limit.

The combined build writes the simulator to `dist/` first, then adds the static Astro page in `dist/landing/`. Deploy the whole `dist/` directory so the two share a domain.

To make your own deployment, install the latest AWS CLI v2, authenticate to your AWS account, and replace the app name in `amplify.jsonc` with a new name. Confirm it is unused before creating it. The commands below deploy an isolated preview.

```sh
aws agent-toolkit add-skill --skill-name aws-amplify --agent codex
aws amplifygen3 create
npm run build
aws amplifygen3 deploy --prebuilt dist
```

## Attribution

[Adeen’s landing page](https://github.com/adeenr/kinetiq) retains its own [MIT license](landing/LICENSE). Its [credits](landing/README.md#licenses-and-credits) cover the MakeHuman mesh and Inter font.

Original Kinetiq code is MIT licensed. The adapted 3D assets retain [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). They derive from BodyParts3D © The Database Center for Life Science and the HuBMAP Human Reference Atlas by Kristen Browne and Heidi Schlehlein, via [Human Atlas](https://github.com/slorksmo/Human-Atlas). See [credits and third-party notices](public/credits.txt) for modifications, data provenance and other licenses.
