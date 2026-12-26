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

## Current deployment in US East (Ohio)

The Mac mini built commit `d91ede9` with Node.js 24 and deployed it using AWS CLI 2.44.8. The query below leaves out account identifiers and role details. It requires access to the owning account. Anyone can open the [public production site](https://kinetiq-dw8h5y.amplify.app) without AWS credentials.

```sh
aws amplifygen3 deployment get --region us-east-2 -e production --id hr4a3ejxu9 --query '{App:AppName,Environment:EnvironmentName,Status:Status,Domain:DomainName,Completed:EndedAt}'
```

```json
{
    "App": "kinetiq",
    "Environment": "production",
    "Status": "SUCCEEDED",
    "Domain": "https://hr4a3ejxu9--kinetiq-dw8h5y.amplify.app",
    "Completed": "2026-12-26T14:27:00.783000-06:00"
}
```
