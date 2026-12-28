import { readFileSync } from "node:fs";

export function read(name) {
  return JSON.parse(
    readFileSync(new URL("../public/data/" + name + ".json", import.meta.url)),
  );
}

export function loadLibrary() {
  const library = read("library");
  library.actions = read("actions");
  library.mechanisms = read("mechanisms");
  return library;
}
