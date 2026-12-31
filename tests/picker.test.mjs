import test from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { act, createElement as h } from "react";
import { createRoot } from "react-dom/client";
import { createServer } from "vite";

test("Themed picker keeps focus, skips disabled options and stays in the current dialog", async (t) => {
  const server = await createServer({
    server: { middlewareMode: true, hmr: false, watch: null },
    optimizeDeps: { noDiscovery: true },
  });
  t.after(() => server.close());
  const { Picker } = await server.ssrLoadModule("/src/Picker.tsx");
  const { window } = new JSDOM("<dialog open><label></label><input></dialog>");
  const { document, Element, HTMLElement, Node, KeyboardEvent } = window;
  Object.assign(globalThis, {
    window,
    document,
    Element,
    HTMLElement,
    Node,
    getComputedStyle: window.getComputedStyle.bind(window),
    IS_REACT_ACT_ENVIRONMENT: true,
    ResizeObserver: class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  });
  // jsdom doesn't lay out a viewport or elements.
  Object.defineProperties(document.documentElement, {
    clientWidth: { value: 320 },
    clientHeight: { value: 568 },
  });
  const root = createRoot(document.querySelector("label"));
  const changes = [];
  const options = [
    {
      group: "Diagnosis view",
      value: "group:arthritis",
      label: "Arthritis · 0 linked · 1 background",
    },
    { group: "Medication view", value: 0, label: "Atorvastatin, Oral pill" },
    {
      group: "Medication view",
      value: 1,
      label: "Unavailable",
      disabled: true,
    },
    { group: "Medication view", value: 2, label: "Metformin" },
  ];
  await act(async () =>
    root.render(
      h(Picker, {
        label: "Medication or diagnosis view",
        options,
        value: 0,
        onChange: (value) => changes.push(value),
      }),
    ),
  );
  const button = document.querySelector('[role="combobox"]');
  button.getBoundingClientRect = () => new window.DOMRect(8, 45, 240, 40);
  const key = async (key, target = button) => {
    const event = new KeyboardEvent("keydown", {
      key,
      bubbles: true,
      cancelable: true,
    });
    await act(async () => target.dispatchEvent(event));
    return event.defaultPrevented;
  };
  const active = () =>
    document.getElementById(button.getAttribute("aria-activedescendant"));
  assert.equal(button.textContent, "Atorvastatin, Oral pill");
  await act(async () => button.click());
  const menu = document.querySelector('dialog > [role="listbox"]');
  assert.equal(menu.id, button.getAttribute("aria-controls"));
  assert.equal(document.activeElement, button);
  assert.deepEqual(
    [...menu.querySelectorAll(".pickerGroup")].map((el) => el.textContent),
    ["Diagnosis view", "Medication view"],
  );
  assert.equal(active().getAttribute("aria-selected"), "true");
  await act(async () => menu.querySelector('[aria-disabled="true"]').click());
  await key("ArrowDown");
  assert.equal(active().textContent, "Metformin");
  await key("Enter");
  assert.deepEqual(changes, ["2"]);
  assert.equal(document.activeElement, button);
  assert.equal(button.getAttribute("aria-expanded"), "false");
  await key(" ");
  await key("Home");
  assert.match(active().textContent, /Arthritis/);
  assert.equal(await key("Escape"), true);
  assert.equal(button.getAttribute("aria-expanded"), "false");
  await key("m");
  assert.equal(active().textContent, "Metformin");
  assert.equal(await key("Tab"), false);
  assert.equal(button.getAttribute("aria-expanded"), "false");
  await act(async () => button.click());
  await act(async () => document.querySelector("input").focus());
  assert.equal(button.getAttribute("aria-expanded"), "false");
  await act(async () => button.click());
  await act(async () => document.querySelector('[role="option"]').click());
  assert.deepEqual(changes, ["2", "group:arthritis"]);

  const { DiagnosisField } = await server.ssrLoadModule(
    "/src/MedicationDetails.tsx",
  );
  const { default: drugs, entry } =
    await server.ssrLoadModule("/src/science.ts");
  const medication = entry(drugs.find((d) => d.name === "Metformin"));
  await act(async () =>
    root.render(
      h(DiagnosisField, {
        entry: { ...medication, diagnosis: "type2" },
        advanced: true,
        change: (value) => changes.push(value),
      }),
    ),
  );
  const diagnosis = document.querySelector('[role="combobox"]');
  diagnosis.getBoundingClientRect = button.getBoundingClientRect;
  await act(async () => diagnosis.click());
  const linked = document.querySelector('[aria-selected="true"]');
  assert.equal(
    linked.getAttribute("aria-label"),
    "Linked pathways: Type 2 diabetes",
  );
  assert.match(
    document.querySelector('[role="listbox"]').textContent,
    /Background only, no verified use/,
  );
  await key("Home", diagnosis);
  for (const letter of "type 1") await key(letter, diagnosis);
  assert.equal(diagnosis.getAttribute("aria-expanded"), "true");
  assert.match(
    document.querySelector("[data-active]").textContent,
    /Type 1 diabetes/,
  );
  assert.deepEqual(changes, ["2", "group:arthritis"]);
  await key("Enter", diagnosis);
  assert.equal(changes.at(-1), "type1");
  await act(async () => diagnosis.click());
  await act(async () =>
    document.body.dispatchEvent(
      new window.Event("pointerdown", { bubbles: true }),
    ),
  );
  assert.equal(diagnosis.getAttribute("aria-expanded"), "false");
  await act(async () => diagnosis.click());
  await act(async () => document.querySelector('[role="option"]').click());
  assert.deepEqual(changes, ["2", "group:arthritis", "type1", undefined]);
  await act(async () => root.unmount());
  window.close();
});
