# Building Kinetiq with the AWS Agent Toolkit

We used the AWS CLI v2 Agent Toolkit to install the AWS Amplify skill for Codex. We used its instructions for project initialization, the frontend-only hosting configuration and the production deployment. The repository contains the resulting [Amplify Gen 3 configuration](amplify.jsonc) and [Vite and Astro build command](package.json).

## Submission checklist

Check the [AWS Amplify Your Ideas Competition rules](https://builder.aws.com/build/hackathons/f6996585-e410-3e91-911c-cffaf779e7ae/amplify-your-ideas?tab=rules) before submitting. The listed deadline is January 15, 2027 at 11:59 PM Pacific time.

- [x] Verified public access to the [repository](https://github.com/SanaanKhalid/Kinetiq), README and [MIT license](LICENSE) on December 27, 2026. [OSI approves MIT](https://opensource.org/license/mit). Retain [third-party notices](public/credits.txt).
- [x] Saved evidence of both Toolkit installation and use in the [build record](#build-evidence).
- [ ] Include the evidence with the submission and check that judges can open it.
- [ ] Confirm free-tier hosting and keep the [app](https://kinetiq-dw8h5y.amplify.app/) and [simulator](https://kinetiq-dw8h5y.amplify.app/simulator) publicly reachable through judging.
- [ ] Record a public demo under three minutes. **Say the competition name aloud** in the recording. Listen to the final upload to confirm the spoken disclosure survived editing.
- [ ] Begin the public video description with **`#AWSAmplifyCompetition`**. Put no title, emoji, space or other text before the hashtag. Verify the published description and video link while signed out.
- [ ] Publish a Builder Center article of at least 500 words. Cover the problem, build, key insight, useful resource, lessons, what to change and actual running costs. Include the app, repo and demo links and the selected category, `#commercial-potential`.

### Suggested spoken opening

> We built Kinetiq for the AWS Amplify Your Ideas Competition to show what happens after you take a medication.

### Video description starter

```text
#AWSAmplifyCompetition
Follow a medication through the body in Kinetiq. Switch between a close-up and a rotatable whole-body view without losing your place.
Try the simulator at https://kinetiq-dw8h5y.amplify.app/simulator
Explore the code at https://github.com/SanaanKhalid/Kinetiq
```

## Build evidence

The [original installation and deployment record](https://github.com/SanaanKhalid/Kinetiq/blob/8c4337983f611a4a7f4c530cb76a466ca03bd118/AMPLIFY.md) dates to December 26. The [automatic deployment handoff](https://github.com/SanaanKhalid/Kinetiq/commit/94edd9441b7cc3da3bc6e2d81477989fb74c78de) documents the move to Git-based production builds.

These deployment IDs and statuses were observed during the original Amplify Gen 3 checks.

| Change on December 27 | Git commit | Production deployment | Status at verification |
| --- | --- | --- | --- |
| Blender atlas and Advanced mode | [a750f3f](https://github.com/SanaanKhalid/Kinetiq/commit/a750f3f13cca492e3da743d71532c3906309e443) | [cszs4c3no9](https://cszs4c3no9--kinetiq-dw8h5y.amplify.app/simulator) | SUCCEEDED |
| Whole-body journey toggle | [efd845f](https://github.com/SanaanKhalid/Kinetiq/commit/efd845fa484294157e0290b832f773af9ded0970) | [j0h07kb138](https://j0h07kb138--kinetiq-dw8h5y.amplify.app/simulator) | SUCCEEDED |

### Separate verification run on December 27

The [sanitized command output and checksums](docs/evidence/amplify-2026-12-27-efd845f.txt) document a clean reproduction of `efd845f`. We installed the Amplify v3 skill with AWS Agent Toolkit in a temporary Codex home and verified the installed skill. Following its Gen 3 local build guidance, we checked the install command, build command and output directory in `amplify.jsonc`, then ran a clean install, all 45 tests and the production build.

The landing page, simulator HTML, JavaScript and CSS matched the public files byte for byte at both the deployment URL and the production URL. This check used public HTTPS and created no new deployment.

For future builds, save a dated transcript under `docs/evidence/` showing the skill version, guidance used and resulting build checks. Record the commit, deployment ID and public verification when available. Remove credentials, account identifiers and private paths before sharing.

### Health conditions build on December 28 UTC

For [the health conditions change](https://github.com/SanaanKhalid/Kinetiq/commit/389b620e9651d0f98eabf200abd69461316d4d3c), we used the locally installed AWS Amplify skill v3 in Codex. The [Toolkit installation transcript](docs/evidence/amplify-2026-12-27-efd845f.txt) records the earlier installation check. This run used the AWS plugin copy. We followed the Gen 3 detection and local build guidance, checked the repository settings against `core-app.md` and kept the existing Git deployment workflow described in `core-git.md`. We ran `npm ci`, all 51 tests and `npm run build` in a clean archive of the exact tree committed to `main`.

The [redacted build, push and verification log](docs/evidence/amplify-2026-12-28-conditions.txt) records the production result. The public [simulator](https://kinetiq-dw8h5y.amplify.app/simulator), JavaScript, CSS and condition index returned HTTP 200 and matched the local files byte for byte. A live Chrome test passed at desktop and emulated phone sizes. The local CLI had no active AWS credentials, so this record uses direct production verification without an AWS deployment ID.

### Browser model storage build on December 28 UTC

For [6041df1](https://github.com/SanaanKhalid/Kinetiq/commit/6041df1e61c1f4bebaf6869d2e2b7be44ebb09d1) we used the AWS plugin’s Amplify v3 skill in Codex. The [earlier Toolkit installation record](docs/evidence/amplify-2026-12-27-efd845f.txt) documents the installation check. We followed the skill’s Gen 3 local build guidance and its app and Git references to confirm the install, build and output settings and use the existing production branch. The [redacted transcript](docs/evidence/amplify-2026-12-28-model-storage.txt) includes the clean archive tree, install, 55 passing tests, build output, commit, push and public checks.

The [production simulator](https://kinetiq-dw8h5y.amplify.app/simulator), JavaScript, stylesheet and condition index matched the build byte for byte. A synthetic profile survived a Chrome restart and stayed deleted after a second restart. We used public HTTPS and browser checks because the CLI lacked active credentials for an AWS deployment ID lookup.

### Immersive journey build on December 28 UTC

For [01a29c4](https://github.com/SanaanKhalid/Kinetiq/commit/01a29c4f3a284ef3c3535051fc253f5f20626833), we used the AWS plugin’s Amplify v3 skill in Codex. The [earlier Toolkit installation transcript](docs/evidence/amplify-2026-12-27-efd845f.txt) documents the installation separately. We followed the Gen 3 project detection, build configuration and Git deployment guidance. The [redacted transcript](docs/evidence/amplify-2026-12-28-immersion.txt) records the effective configuration, clean tree, dependencies, 64 passing tests, local production build, commit and push to the connected `main` branch.

The [live simulator](https://kinetiq-dw8h5y.amplify.app/simulator) returned HTTP 200 and matched the clean build byte for byte, including the JavaScript, CSS and 12 organ and tissue assets checked. Chrome passed the public playback checks for an oral medicine, an investigational injection illustration and an inhaled route. Phone sizes used browser emulation. AWS CLI credentials were unavailable for a deployment ID lookup. Verification used the public site.

## Installation record

This is the installation command we used and the filtered verification output from the build machine. The skill metadata reported version `v3`. The command omits local paths from its output.

```sh
aws agent-toolkit add-skill --skill-name aws-amplify --agent codex
aws agent-toolkit list-installed-skills --agent codex --no-sign-request --query 'skills[?name==`aws-amplify`].{agent:agent,name:name}'
```

```json
[
    {
        "agent": "Codex",
        "name": "aws-amplify"
    }
]
```

## How we used the skill

1. We followed the skill's frontend-only workflow with `aws amplifygen3 local init`. The project uses `npm ci`, `npm run build` and the `dist` directory. The name in the configuration was updated to Kinetiq.
2. We checked the app name and configured credentials in the target region before using `aws amplifygen3 create --name kinetiq --yes`. The site uses static hosting without a backend.
3. We ran the tests, inspected the files and built the production bundle locally. With publication approved, we used the skill's prebuilt deployment workflow, `aws amplifygen3 deploy --prebuilt dist -e production`.
4. Amplify verified the site returned HTTP 200. We also ran a fresh browser session against the public site to test its assets and controls.

## Automatic deployments in US East (Ohio)

Amplify Gen 3 connects directly to [SanaanKhalid/Kinetiq](https://github.com/SanaanKhalid/Kinetiq). Pushes to `main` trigger the production build. Amplify runs `npm ci` and `npm run build`, then publishes `dist` to the [landing page](https://kinetiq-dw8h5y.amplify.app/) and [simulator](https://kinetiq-dw8h5y.amplify.app/simulator). The [routing rules](amplify.jsonc) serve `simulator.html` at `/simulator` and redirect the old `/landing/` address to `/`. Other branches and pull requests do not trigger deployments. The [preview environment](https://preview-ooo2--kinetiq-dw8h5y.amplify.app) accepts manual builds.

To check the active production deployment, run the following from the repository with credentials for the owning account.

```sh
aws amplifygen3 deployment get --region us-east-2 -e production
```

## Last manual production deployment

The Mac mini built the immersive simulator at commit `9d7d704` with Node.js 24 and deployed it using AWS CLI 2.44.8 before automatic deployments were enabled.

```sh
aws amplifygen3 deployment get --region us-east-2 -e production --id cb29r0kvzl
```

```json
{
    "App": "kinetiq",
    "Environment": "production",
    "Status": "SUCCEEDED",
    "Domain": "https://cb29r0kvzl--kinetiq-dw8h5y.amplify.app",
    "Completed": "2026-12-26T16:01:59.475000-06:00"
}
```

### Direct targeting on December 28 UTC

The [original Toolkit installation](docs/evidence/amplify-2026-12-27-efd845f.txt) predates this work. For [1d4c7ab](https://github.com/SanaanKhalid/Kinetiq/commit/1d4c7ab4e814baf077bf95c0cdac3d7ab4c10819), we used the Amplify v3 skill from the Codex AWS plugin. We followed the Gen 3 configuration, local build and connected Git branch guidance. The [redacted command log](docs/evidence/amplify-2026-12-28-targets.txt) records 73 Node tests, two Python checks, the build, push and [production simulator](https://kinetiq-dw8h5y.amplify.app/simulator) results. AWS CLI authentication had expired. We verified publication with HTTP 200 and identical HTML, JavaScript, CSS, coverage, mechanism and label files. Chrome passed six live journeys including desktop and emulated phone layouts.

For the [second release, f78c0bd](https://github.com/SanaanKhalid/Kinetiq/commit/f78c0bd3682b60ee498fd56aad77b6dbb671d4fa), the same Amplify v3 skill guided the local build and deployment through the connected `main` branch. The [build and deployment log](docs/evidence/amplify-2026-12-28-targets.txt) continues the [original Toolkit record](docs/evidence/amplify-2026-12-27-efd845f.txt). It includes the label index build, 76 Node tests, four Python tests and the second push. The [public simulator](https://kinetiq-dw8h5y.amplify.app/simulator) and all five checked dependencies matched the local build byte for byte. Ten browser checks passed, including separate locations for both active drugs in Soliqua. The phone check used an emulated viewport. Deployment verification used the published files because the CLI session had expired. The [coverage notes](DATA.md#what-does-the-active-drug-finale-show) explain which products have a localized example.

### Simulator visual identity on December 28 UTC

[Release 54832b4](https://github.com/SanaanKhalid/Kinetiq/commit/54832b4771a077f9a6b8dd8efb38719faaa37aae) used the AWS Amplify v3 skill supplied by the Codex AWS plugin. The [original Toolkit installation](docs/evidence/amplify-2026-12-27-efd845f.txt) predates this release. We followed the Gen 3 configuration, credentials, local build and connected Git branch guidance. The [redacted release log](docs/evidence/amplify-2026-12-28-brand.txt) records the skill references, 76 passing tests, production build, push to `main` and browser checks.

The configured CLI session had expired, so we verified the [live simulator](https://kinetiq-dw8h5y.amplify.app/simulator) directly. Its HTML, logo, JavaScript and CSS returned HTTP 200 and matched the release build byte for byte. Chrome passed the desktop Tylenol journey and the semaglutide journey in an emulated phone viewport, including whole-body playback and Advanced mode.

### Journey sequence on December 28 UTC

For [release 424eb0c](https://github.com/SanaanKhalid/Kinetiq/commit/424eb0c9c08fcfda8df990dbaed585b6988192bc), we used the installed AWS Amplify v3 skill to identify the Gen 3 app, check credentials, build locally and publish through the connected `main` branch. The [original Toolkit installation](docs/evidence/amplify-2026-12-27-efd845f.txt) predates this release. The [redacted command log](docs/evidence/amplify-2026-12-28-sequence.txt) records the rebase onto a concurrent landing-page update, 80 passing tests, the production build and the successful push.

The AWS CLI session had expired, so we checked the [public simulator](https://kinetiq-dw8h5y.amplify.app/simulator) directly. The simulator HTML, JavaScript, CSS, logo and coverage report returned HTTP 200 and matched the local build byte for byte. Chrome verified the [new stage order](DATA.md#when-does-a-journey-show-the-active-drug) with Tylenol, levothyroxine, semaglutide, Soliqua and Abilify. The timeline check used a 390 × 844 emulated phone viewport.

### Organ menu and home link on December 28 UTC

For [release f2fe260](https://github.com/SanaanKhalid/Kinetiq/commit/f2fe2606f53354289cf67427b5edc44dc70bd248), we followed the installed AWS Amplify v3 skill to confirm the Gen 3 configuration, check CLI credentials, build locally and publish from the connected `main` branch. The [original Toolkit installation](docs/evidence/amplify-2026-12-27-efd845f.txt) predates this release. The [redacted command log](docs/evidence/amplify-2026-12-28-menu-home.txt) records 80 passing tests, the build, the Git push and public deployment checks.

The AWS CLI session had expired. We verified that the [landing page](https://kinetiq-dw8h5y.amplify.app/), [simulator](https://kinetiq-dw8h5y.amplify.app/simulator), coverage report, logo, simulator JavaScript and CSS returned HTTP 200 and matched the local build byte for byte. Chrome checks covered the 14 organ choices, whole-body reset, keyboard navigation, Advanced mode and the round trip between the simulator and homepage. Phone checks used emulated viewports.

### Medication targets and test consolidation on December 28 UTC

We used the installed AWS Amplify v3 skill to check the Gen 3 configuration and credentials, build locally and publish [release 27ebe28](https://github.com/SanaanKhalid/Kinetiq/commit/27ebe28846388398a4e2f7f74b2193cb3e8a3376) through the connected `main` branch. The [original Toolkit installation](docs/evidence/amplify-2026-12-27-efd845f.txt) predates this release. The [redacted log](docs/evidence/amplify-2026-12-28-targets-tests.txt) records the 32 quick checks, all 80 JavaScript tests, 4 Python tests, build, Git push and production comparisons.

The AWS CLI and connector needed reauthentication. We verified the deployment directly against the [public simulator](https://kinetiq-dw8h5y.amplify.app/simulator). The landing page, simulator HTML, JavaScript, CSS, logo, action data and coverage report returned HTTP 200 and matched the local build byte for byte. Chrome checks covered eight journeys, including levothyroxine without a single organ pin and metformin with a liver pin. We reviewed levothyroxine and Nuedexta at a simulated phone size of 390 × 844. These checks verify software behavior and layout. Clinical review of individual products is separate.

### Medicine and diagnosis setup on December 30 UTC

For [release 0fef9e2](https://github.com/SanaanKhalid/Kinetiq/commit/0fef9e2436e494fbefba80bff7c692f50f26ae91), we used the locally installed AWS Amplify v3 skill to identify the Gen 3 app, check access, review the build settings and publish through the connected `main` branch. The [earlier Toolkit installation check](docs/evidence/amplify-2026-12-27-efd845f.txt) and [redacted release log](docs/evidence/amplify-2026-12-30-simulator.txt) document separate runs. The release log includes the clean archive build, 93 JavaScript tests, 9 Python tests, journey checks in both modes and Git push.

All 73 public files returned HTTP 200 and matched the clean build byte for byte. On the [live simulator](https://kinetiq-dw8h5y.amplify.app/simulator), Chrome opened all 78 diagnosis screens and counted 14,608 linked medication entries. We tested setup, playback and editing with sample profiles, including a 390 × 844 emulated touch screen. The local CLI lacked the Gen 3 command and the AWS connector required reauthentication, so we verified the release through public HTTPS without an AWS deployment ID.
