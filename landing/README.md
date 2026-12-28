# Kinetiq

**From dose to destination.**

This Astro page introduces the [Kinetiq simulator](../README.md). It shows anatomy models and organ colors from the simulator, with a skin glow in the page's colors, with the dose animation and keyboard navigation. Scrolling moves the camera from the whole body to the organs for Research and to the head for About. **Enter simulation** links directly to the simulator. Visitors who prefer reduced motion skip the zoom transition.

![Kinetiq preview](public/social-preview.png)

## Run it

Use Node.js 24 and [install dependencies at the repository root](../README.md#run-locally). Run all commands from that directory.

- Start the simulator with `npm run dev` and Astro with `npm run dev:landing` in a second terminal. Open `http://localhost:4321/`.
- If Vite uses a different address, set `PUBLIC_SIMULATOR_URL` when starting Astro. The default development address is `http://localhost:5173/`.
- For a production preview, run `npm run build` followed by `npm run preview`. Visit `/` on the preview server and select **Enter simulation** to open `/simulator`.

## Files

| File | What it holds |
|---|---|
| `src/pages/index.astro` | Page structure and simulator link |
| `src/style.css` | Layout and type |
| `src/materials.js` | Organ and skin shaders |
| `public/anatomy/` | The three 3D models |
| `src/app.js` | 3D rendering, dose path and interactions |
| `public/inter.ttf` | Typeface and [license](public/Inter-OFL.txt) |
| `public/style-guide.html` | Logo, color, type and motion rules |

## Licenses and credits

- Code and design: MIT, see `LICENSE`.
- 3D anatomy: the models in `public/anatomy/`, a copy of an earlier version of the simulator's atlas, derived from BodyParts3D and the HuBMAP Human Reference Atlas, CC BY 4.0. Not covered by the MIT license. Full attribution: [`../public/credits.txt`](../public/credits.txt).
- Font: Inter, Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter), under the [SIL Open Font License 1.1](https://openfontlicense.org). Not covered by the MIT license.

The organ positions are approximate and have not been medically reviewed.
