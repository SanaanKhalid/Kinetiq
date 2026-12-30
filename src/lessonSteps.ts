import { label } from "./science.ts";

export const lessonTitle = "Semaglutide · Type 2 diabetes";
export const oralLabel = label("27f15fac-7d98-4114-a2ec-92494a91da98");
export const injectionLabel = label("42bdd912-2393-44c4-b7e0-47672ca28991");
const channels = "https://pmc.ncbi.nlm.nih.gov/articles/PMC8935893/";
const incretin = "https://pmc.ncbi.nlm.nih.gov/articles/PMC3556522/";

export const signals = [
  {
    name: "Glucose",
    title: "Glucose powers the trigger",
    text: "After a meal, a pancreatic beta cell metabolizes glucose. Glycolysis and mitochondrial oxidation raise the ratio of ATP to ADP. ATP is both an energy carrier and a signal of fuel availability.",
    source: channels,
  },
  {
    name: "KATP → Ca²⁺",
    title: "An electrical change lets calcium in",
    text: "ATP-sensitive potassium channels (KATP) close. Less K⁺ leaves, so the membrane becomes less negative. Voltage-gated calcium channels open and Ca²⁺ enters the cell.",
    source: channels,
  },
  {
    name: "GLP-1 receptor",
    title: "A receptor senses semaglutide",
    text: "Semaglutide is an agonist: it binds and activates the GLP-1 receptor, mimicking a gut hormone. In beta cells this amplifies insulin secretion when glucose is elevated.",
    source: injectionLabel,
  },
  {
    name: "cAMP",
    title: "A second messenger amplifies the signal",
    text: "The activated receptor signals through the G protein Gs. Adenylyl cyclase converts ATP to cyclic AMP (cAMP). This intracellular messenger activates protein kinase A and Epac2, helping prepare insulin granules for release.",
    source: incretin,
  },
  {
    name: "Insulin release",
    title: "The two signals converge",
    text: "Calcium triggers insulin-filled granules to fuse with the cell membrane (exocytosis). With glucose elevated, GLP-1 signaling can amplify this release. In type 2 diabetes, insulin resistance and impaired beta-cell function can limit the response.",
    source: incretin,
  },
] as const;

export const routes = [
  {
    name: "Entry",
    oral: "The tablet travels down the esophagus to the stomach.",
    injection:
      "The solution enters tissue beneath the skin, bypassing the digestive tract.",
  },
  {
    name: "Absorption",
    oral: "The absorption enhancer SNAC helps a small fraction cross the stomach lining. Food and water can affect uptake.",
    injection:
      "Semaglutide gradually moves from the injection site into circulation. It does not need to cross the stomach lining.",
  },
  {
    name: "Blood",
    oral: "Absorbed semaglutide binds extensively to albumin in plasma.",
    injection:
      "After uptake, the same reversible albumin binding slows clearance.",
  },
  {
    name: "Action",
    oral: "Semaglutide activates GLP-1 receptors, amplifying glucose-dependent insulin release.",
    injection:
      "The same receptor mediates this effect. A different route changes exposure, not the molecular target.",
  },
] as const;

export function prediction(step: number, enabled: boolean) {
  if (!enabled) return;
  if (step === 3)
    return {
      prompt: "What changes when semaglutide activates the GLP-1 receptor?",
      options: ["cAMP increases", "Calcium channels permanently close"],
      correct: 0,
    };
  if (step === 4)
    return {
      prompt: "What happens to the insulin response when glucose is elevated?",
      options: ["Glucose no longer matters", "The response can be amplified"],
      correct: 1,
    };
}

export type Chapter = { compare: boolean; step: number; enabled: boolean };

export function lessonLink(
  origin: string,
  { compare, step, enabled }: Chapter,
) {
  const url = new URL("/simulator", origin);
  const view = compare ? "routes" : enabled ? "cell" : "baseline";
  url.hash = `semaglutide-type2/${view}/${step + 1}`;
  return url.href;
}

export function readLesson(hash: string): Chapter | undefined {
  const match = /^#semaglutide-type2\/(routes|cell|baseline)\/([1-5])$/.exec(
    hash,
  );
  if (!match) return;
  const compare = match[1] === "routes";
  const enabled = match[1] !== "baseline";
  const step = Number(match[2]) - 1;
  if (compare && step >= routes.length) return;
  if (!enabled && (step === 2 || step === 3)) return;
  return { compare, enabled, step };
}
