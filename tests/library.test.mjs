import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { act, createElement as h } from "react";
import { createServer } from "vite";
import { blankModel } from "../src/modelStorage.ts";
import { read } from "./fixtures.mjs";

test("The same medication list opens sample scenarios and exact formulations", async (t) => {
  const server = await createServer({
    server: { middlewareMode: true, ws: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => server.close());
  const { window } = new JSDOM("<dialog open></dialog>");
  const { document } = window;
  Object.assign(globalThis, {
    window,
    document,
    IS_REACT_ACT_ENVIRONMENT: true,
  });
  const { createRoot } = await import("react-dom/client");
  const { Library } = await server.ssrLoadModule("/src/Explorer.tsx");
  const { HealthProvider } = await server.ssrLoadModule("/src/Health.tsx");
  const dialog = document.querySelector("dialog");
  dialog.scrollTo = () => {};
  const root = createRoot(dialog);
  t.after(async () => {
    await act(async () => root.unmount());
    window.close();
  });
  const library = read("library");
  const selected = [];
  async function show(initialQuery, temporary = false, list = []) {
    await act(async () =>
      root.render(
        h(
          HealthProvider,
          {
            advanced: false,
            profile: blankModel.profile,
            list,
            images: {},
            interactions: [],
          },
          h(Library, {
            key: initialQuery,
            state: { atlas: { library } },
            initialQuery,
            temporary,
            list,
            add: (d) => selected.push(d),
          }),
        ),
      ),
    );
    assert.doesNotMatch(dialog.textContent, /Guided|RxTerms|directory entries/);
  }
  const result = (pattern) =>
    [...dialog.querySelectorAll("button.result")].find((button) =>
      pattern.test(button.textContent),
    );
  const click = async (button) => act(async () => button.click());
  await show("metformin");
  assert.match(dialog.textContent, /Start with a diagnosis/);
  assert.ok(result(/metFORMIN XR/));
  await click(result(/^MetforminOral pill/));
  const product = dialog.querySelector(".product");
  const code = product
    .querySelector(".formLabel")
    .textContent.match(/RxCUI (\d+)/)[1];
  await click(product);
  assert.equal(selected[0].selection.product[0], code);
  await click(result(/Sample scenario/));
  assert.equal(selected[1].name, "Metformin");
  assert.equal(selected[1].selection, undefined);
  await click(dialog.querySelector("button.link"));
  assert.equal(dialog.querySelector("input").value, "metformin");

  await show("gabapentin", true);
  assert.doesNotMatch(dialog.textContent, /Start with a diagnosis/);
  await click(result(/^GabapentinOral pill/));
  await click(dialog.querySelector(".product"));
  assert.equal(selected[2].selection.display, "Gabapentin (Oral Pill)");
  await show("Gabapentin", true, [{ drug: selected[2] }]);
  await click(result(/^GabapentinOral pill/));
  assert.ok(dialog.querySelector(".product").disabled);
  await show("retatrutide");
  await click(result(/Research only/));
  assert.equal(selected[3].name, "Retatrutide");
});
