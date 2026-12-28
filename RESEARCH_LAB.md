# Research Lab for Advanced mode

**Deferred idea, December 2026.** Keep Simple mode unchanged. The first version should run on the user's device, with no additional AWS compute charge per simulation. Amplify would continue to host the app and deliver its assets.

## First question to explore

How would the same active ingredient behave in an immediate-release tablet and a hypothetical slower-release tablet? Let a pharmacist duplicate an existing example, change its release profile and compare both simulations on a shared timeline.

1. Start with a known formulation or a blank scenario. Record ingredients, amounts and units, route, release profile, schedule and sources.
2. Ask for the parameters the selected model needs. Record which values were measured, drawn from published work or assumed. Leave unknown inputs blank and explain which results depend on them.
3. Compare curves on a common scale. Show peak level, time to peak and total exposure only when the model supports those comparisons. Show how a range of assumptions changes the results.
4. Synchronize Close-up and Whole body with each scenario. Distinguish illustrative highlights from calculated tissue concentrations. Keep unsupported stages on the timeline.
5. Allow local export of inputs, units, assumptions, model version, results and limitations so another researcher can reproduce the comparison.

## Scientific limits

The current [model](src/science.ts) scales each curve to a reference peak. Independently normalizing two formulations can hide differences in their peaks. Start by testing a shared scale and an explicit release model against reference data.

A new molecule could be entered as a hypothesis. A name, structure or ingredient list alone cannot establish human exposure, interactions, toxicity or clinical benefit. Separate measured observations from simulated outputs and label hypothetical inputs throughout the interface and exports. Do not infer clinical safety, recommend doses or use the avatar as evidence of a patient's response.

## Engineering plan

- Run calculations in a Web Worker so the 3D view stays responsive. Consider WebAssembly if profiling shows a bottleneck. Keep unpublished formulas on the device by default.
- Verify unit conversions, release and accumulation behavior, and reproducibility. Compare results with independent observations before making claims about predictive performance.
- Benchmark representative phones before considering optional cloud jobs for large population studies or molecular simulations. If needed, estimate each job's cost and obtain consent before uploading a formula.
- Later, evaluate organ-specific models, exposure–response data and molecular structure imports separately. Each needs evidence for its intended use.

Useful references include [PK-Sim formulations](https://docs.open-systems-pharmacology.org/v12/working-with-pk-sim/pk-sim-documentation/pk-sim-formulations) and [FDA guidance on model-informed development](https://www.fda.gov/media/184747/download).
