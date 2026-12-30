import { orderDrugs } from "./atlas.ts";
import drugs, { type Drug, type Profile } from "./science.ts";

// A mix of guided journeys, including tablets, a capsule and an injection.
export const featured = orderDrugs(
  [
    "Acetaminophen",
    "Ibuprofen",
    "Semaglutide",
    "Metformin",
    "Atorvastatin",
    "Omeprazole",
    "Sertraline",
    "Amlodipine",
    "Lisinopril",
    "Levothyroxine",
  ].map((name) => drugs.find((drug) => drug.name === name)!),
  false,
);

export function findExamples(text: string) {
  const query = text.trim().toLowerCase();
  if (!query) return featured;
  return orderDrugs(
    drugs.filter((drug) =>
      [drug.name, drug.aliases, drug.category].some((s) =>
        s.toLowerCase().includes(query),
      ),
    ),
    false,
  );
}

export function exampleName(drug: Drug) {
  if (drug.selection) return [drug.name, drug.selection.route];
  if (drug.name === "Acetaminophen") return ["Tylenol", drug.name];
  const alias = drug.aliases.split(" · ");
  return [drug.name, drug.name === "Omeprazole" ? alias[1] : alias[0]];
}

export const profileFields = [
  ["weight", "Weight", 40, 160, "kg"],
  ["age", "Age", 18, 90, "years"],
  ["height", "Height", 140, 210, "cm"],
] as const;
export const backgrounds = [
  "Asian",
  "Black",
  "Hispanic or Latino",
  "Indigenous",
  "Middle Eastern or North African",
  "Pacific Islander",
  "White",
  "Multiracial",
];

export type Measurements = Pick<Profile, "weight" | "height" | "age">;
export type Input = {
  weight: string;
  age: string;
  height: string;
  feet: string;
};
export const emptyInput: Input = { weight: "", height: "", feet: "", age: "" };
const kgPerPound = 0.45359237;
const cmPerInch = 2.54;
const tenth = (value: number) => Math.round(value * 10) / 10;
const [, , minWeight, maxWeight] = profileFields[0];
const [, , minAge, maxAge] = profileFields[1];
const [, , minHeight, maxHeight] = profileFields[2];

export function inputLimits(us: boolean, feet: string) {
  const inches = Number(feet) * 12;
  const feetLimits = [
    Math.floor(minHeight / cmPerInch / 12),
    Math.floor(maxHeight / cmPerInch / 12),
  ];
  const hasFeet = +feet >= feetLimits[0] && +feet <= feetLimits[1];
  return {
    weight: us
      ? [tenth(minWeight / kgPerPound), tenth(maxWeight / kgPerPound)]
      : [minWeight, maxWeight],
    age: [minAge, maxAge],
    feet: feetLimits,
    height: us
      ? [
          hasFeet ? Math.max(0, tenth(minHeight / cmPerInch - inches)) : 0,
          hasFeet
            ? Math.min(11.9, tenth(maxHeight / cmPerInch - inches))
            : 11.9,
        ]
      : [minHeight, maxHeight],
  };
}

export function displayMeasurements(
  values: Partial<Measurements>,
  us: boolean,
): Input {
  const { height, weight, age } = values;
  const inches = height ? tenth(height / cmPerInch) : 0;
  return {
    weight: weight ? String(us ? tenth(weight / kgPerPound) : weight) : "",
    age: age ? String(age) : "",
    feet: us && height ? String(Math.floor(inches / 12)) : "",
    height: height ? String(us ? tenth(inches % 12) : height) : "",
  };
}

// Only complete, in-range fields can change the preview. Keep all model
// measurements in metric units, including when switching display units.
export function readMeasurements(
  input: Input,
  us: boolean,
): Partial<Measurements> {
  const limits = inputLimits(us, input.feet);
  const valid = (key: keyof Input) => {
    const n = Number(input[key]);
    return (
      input[key] !== "" &&
      n >= limits[key][0] &&
      n <= limits[key][1] &&
      (key === "age" || key === "feet" ? Number.isInteger(n) : n === tenth(n))
    );
  };
  const result: Partial<Measurements> = {};
  if (valid("weight"))
    result.weight = us ? tenth(+input.weight * kgPerPound) : +input.weight;
  if (valid("age")) result.age = +input.age;
  if (valid("height") && (!us || valid("feet"))) {
    result.height = us
      ? Math.max(
          minHeight,
          Math.min(
            maxHeight,
            tenth((+input.feet * 12 + +input.height) * cmPerInch),
          ),
        )
      : +input.height;
  }
  return result;
}
