# Kinetiq

**From dose to destination.**

This Astro page introduces the [Kinetiq simulator](../README.md). It keeps the original WebGL animation, theme switch and keyboard navigation. **Enter simulation** links directly to the simulator. Visitors who prefer reduced motion skip the zoom transition.

![Kinetiq preview](public/social-preview.png)

## Run it

Use Node.js 24 and [install dependencies at the repository root](../README.md#run-locally). Run all commands from that directory.

- Start the simulator with `npm run dev` and Astro with `npm run dev:landing` in a second terminal. Open `http://localhost:4321/landing/`.
- If Vite uses a different address, set `PUBLIC_SIMULATOR_URL` when starting Astro. The default development address is `http://localhost:5173/`.
- For a production preview, run `npm run build` followed by `npm run preview`. Visit `/landing/` on the preview server and select **Enter simulation** to open `/`.

## Files

| File | What it holds |
|---|---|
| `src/pages/index.astro` | Page structure and simulator link |
| `src/style.css` | Layout and type |
| `src/app.js` | 3D rendering, dose path, theme toggle and interactions |
| `src/model.js` | Packed 3D body mesh |
| `public/inter.ttf` | Typeface and [license](public/Inter-OFL.txt) |
| `public/style-guide.html` | Logo, color, type and motion rules |

## Licenses and credits

- Code and design: MIT, see `LICENSE`.
- 3D body: derived from the [MakeHuman](https://github.com/makehumancommunity/makehuman) base mesh and shape targets, released under [CC0 1.0](https://github.com/makehumancommunity/makehuman/blob/master/LICENSE.md). Not covered by the MIT license.
- Font: Inter, Copyright 2016 The Inter Project Authors (https://github.com/rsms/inter), under the [SIL Open Font License 1.1](https://openfontlicense.org). Not covered by the MIT license.

The organ positions are approximate and have not been medically reviewed.
