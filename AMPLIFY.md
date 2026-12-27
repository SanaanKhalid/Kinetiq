# Building Kinetiq with the AWS Agent Toolkit

We used the AWS CLI v2 Agent Toolkit to install the AWS Amplify skill for Codex. We used its instructions for project initialization, the frontend-only hosting configuration and the production deployment. The repository contains the resulting [Amplify Gen 3 configuration](amplify.jsonc) and [Vite and Astro build command](package.json).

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
