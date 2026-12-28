import { defaultProfile, tones, type Profile } from "./science.ts";
import {
  conditions,
  statusOptions,
  severityOptions,
  type Condition,
} from "./conditions.ts";
import { atlasParts } from "./scene/anatomy.ts";
import {
  displayMeasurements,
  emptyInput,
  readMeasurements,
  type Input,
} from "./setup.ts";

export const modelKey = "kinetiq.model.v1";
export type Model = { profile: Profile; us: boolean; input: Input };
export const blankModel: Model = {
  profile: defaultProfile,
  us: false,
  input: emptyInput,
};

// Metric values drive the atlas. Keep exact US entries where converting back
// would round differently (e.g. 150 lb -> 68 kg -> 149.9 lb).
export function modelInput(
  profile: Profile,
  us: boolean,
  input?: Input,
): Input {
  const fields = displayMeasurements(profile, us);
  if (!us || !input) return fields;
  const measured = readMeasurements(input, true);
  if (measured.weight === profile.weight) fields.weight = input.weight;
  if (measured.height === profile.height) {
    fields.feet = input.feet;
    fields.height = input.height;
  }
  return fields;
}

export function completeModel({ input, us }: Model) {
  const { weight, height, age } = readMeasurements(input, us);
  return weight !== undefined && height !== undefined && age !== undefined;
}

function restoreCondition(value: unknown): Condition | undefined {
  const base = baseCondition(value);
  if (!base || !value || typeof value !== "object") return base;
  const status = statusOptions.find(
    (s) => "status" in value && value.status === s,
  );
  const severity = severityOptions.find(
    (s) => "severity" in value && value.severity === s,
  );
  const notes =
    "notes" in value && typeof value.notes === "string"
      ? value.notes.slice(0, 180)
      : "";
  return {
    ...base,
    ...(status && { status }),
    ...(severity && { severity }),
    ...(notes && { notes }),
  };
}
function baseCondition(value: unknown): Condition | undefined {
  if (value && typeof value === "object" && "preset" in value)
    return conditions.find((c) => c.id === value.preset);
  if (typeof value === "string") return conditions.find((c) => c.id === value);
  if (
    !value ||
    typeof value !== "object" ||
    !("name" in value) ||
    typeof value.name !== "string"
  )
    return;
  const name = value.name.trim();
  if (!name || name.length > 70) return;
  const organ = atlasParts.find(
    (part) => "organ" in value && value.organ === part,
  );
  return { id: "custom:" + name.toLowerCase(), name, organ };
}

// Only persist preset IDs. Always use current catalog names and organ mappings.
export function encodeModel({ profile, us, input }: Model) {
  const { age, weight, height, sex, race, tone } = profile;
  return JSON.stringify({
    age,
    weight,
    height,
    sex,
    race,
    tone,
    us,
    imperial: us ? modelInput(profile, true, input) : undefined,
    conditions: profile.conditions.map(
      ({ id, name, organ, status, severity, notes }) =>
        id.startsWith("custom:")
          ? { name, organ, status, severity, notes }
          : status || severity || notes
            ? { preset: id, status, severity, notes }
            : id,
    ),
  });
}

export function decodeModel(text: string | null): Model | undefined {
  if (!text) return;
  try {
    const {
      age,
      weight,
      height,
      sex,
      race,
      tone,
      us,
      conditions: stored,
      imperial,
    } = JSON.parse(text);
    if (
      typeof us !== "boolean" ||
      (sex !== "Male" && sex !== "Female") ||
      typeof race !== "string" ||
      race.length > 48 ||
      !tones.includes(tone) ||
      !Array.isArray(stored)
    )
      return;
    const valid = readMeasurements(
      {
        age: String(age),
        weight: String(weight),
        height: String(height),
        feet: "",
      },
      false,
    );
    if (
      !valid.age ||
      !valid.weight ||
      !valid.height ||
      valid.age !== age ||
      valid.height !== height ||
      valid.weight !== weight
    )
      return;
    const selected = new Map<string, Condition>();
    for (const value of stored) {
      const condition = restoreCondition(value);
      if (condition) selected.set(condition.id, condition);
    }
    const profile: Profile = {
      age,
      weight,
      height,
      sex,
      race,
      tone,
      conditions: [...selected.values()],
    };
    const entry =
      imperial &&
      ["weight", "feet", "height", "age"].every(
        (k) =>
          typeof imperial[k] === "string" && /^\d+(\.\d+)?$/.test(imperial[k]),
      )
        ? imperial
        : undefined;
    return { profile, us, input: modelInput(profile, us, entry) };
  } catch {
    return;
  }
}
