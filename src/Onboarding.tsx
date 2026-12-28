import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Layers,
  Pill,
  Play,
  Rotate3D,
  Search,
  ShieldCheck,
  Syringe,
  X,
} from "lucide-react";
import { defaultProfile, inject, type Drug, type Profile } from "./science";
import { ConditionButton } from "./Health";
import { peptideExamples, suggestedTerms, routeName } from "./delivery";
import {
  directoryDrug,
  drugKey,
  searchTerms,
  simpleName,
  type LibraryData,
  type Term,
} from "./atlas";
import { oralForm } from "./journey";
import {
  backgrounds,
  displayMeasurements,
  emptyInput,
  exampleName,
  findExamples,
  inputLimits,
  readMeasurements,
  type Input,
} from "./setup";

import { JourneyPlan, type Plan } from "./JourneyPlan";

export type SetupStep = "medication" | "route" | "profile";

export function SetupProgress({ step }: { step: SetupStep }) {
  const active = ["medication", "route", "profile"].indexOf(step);
  return (
    <ol className="setupProgress" aria-label="Simulation setup">
      {["Medication", "Route", "Body profile"].map((label, i) => (
        <li key={label} aria-current={active === i ? "step" : undefined}>
          <span>{active > i ? <Check size={14} /> : i + 1}</span>
          {label}
        </li>
      ))}
    </ol>
  );
}

export function RaceField({
  value,
  change,
}: {
  value: string;
  change: (value: string) => void;
}) {
  return (
    <div className="raceField">
      <label htmlFor="race">
        Race or ethnicity <small>Optional</small>
      </label>
      <input
        className="race"
        id="race"
        list="races"
        autoComplete="off"
        value={value === "Unspecified" ? "" : value}
        placeholder="Select or describe"
        maxLength={48}
        onChange={(e) => change(e.target.value || "Unspecified")}
      />
      <datalist id="races">
        {backgrounds.map((r) => (
          <option key={r} value={r} />
        ))}
      </datalist>
    </div>
  );
}

function Specimen({
  drug,
  images,
}: {
  drug: Drug;
  images: Record<string, string>;
}) {
  const form = oralForm(drug);
  const shape = inject(drug)
    ? "Injection"
    : form === "particles"
      ? "Particles"
      : form === "capsule"
        ? "Capsule"
        : drug.name === "Acetaminophen" && !drug.selection
          ? "Caplet"
          : "Tablet";
  const Icon = inject(drug) ? Syringe : Pill;
  return images[shape] ? (
    <img src={images[shape]} alt="" />
  ) : (
    <Icon size={22} />
  );
}

type Props = {
  step: SetupStep;
  plan: Plan;
  adding: boolean;
  existing: boolean;
  drug: Drug;
  select: (drug: Drug) => void;
  browse: (query: string, term?: Term) => void;
  library?: LibraryData;
  images: Record<string, string>;
  profile: Profile;
  update: (value: Profile) => void;
  back: () => void;
  start: () => void;
  status: string;
};

export function Onboarding({
  step,
  plan,
  adding,
  existing,
  drug,
  select,
  browse,
  library,
  images,
  profile,
  update,
  back,
  start,
  status,
}: Props) {
  const [query, search] = useState("");
  const [us, setUS] = useState(false);
  const [input, edit] = useState(() =>
    existing ? displayMeasurements(profile, false) : emptyInput,
  );
  const [peptides, showPeptides] = useState(false);
  const [counts, setCounts] = useState<Record<string, string>>({});
  const heading = useRef<HTMLHeadingElement>(null);
  const choosing = step === "medication";
  const q = query.trim();
  const planning = step === "route";
  const glpOnly = /^glp[- ]?1s?$/i.test(q);
  const examples = useMemo(
    () =>
      (!q && peptides) || glpOnly
        ? peptideExamples(library, glpOnly)
        : findExamples(q),
    [q, peptides, glpOnly, library],
  );
  const used = (d: Drug) =>
    plan.list.some(
      (m, i) => (adding || i !== plan.index) && drugKey(m.drug) === drugKey(d),
    );
  const terms = useMemo(
    () =>
      choosing && q && library ? suggestedTerms(searchTerms(library, q)) : [],
    [choosing, library, q],
  );
  function selectTerm(term: Term) {
    const products = [...term[3]].sort((a, b) =>
      a[3].localeCompare(b[3], "en", { numeric: true }),
    );
    const product =
      products.find((p) => p[0] === q) ??
      products.find((p) => !used(directoryDrug(term, p)));
    if (product && !used(directoryDrug(term, product)))
      select(directoryDrug(term, product));
    else browse(q, term);
  }
  const limits = inputLimits(us, input.feet);
  const [name, alias] = exampleName(drug);
  useLayoutEffect(() => {
    if (choosing) search("");
    heading.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  }, [step]);

  function changeField(key: keyof Input, value: string) {
    const next = { ...input, [key]: value };
    edit(next);
    const field = key === "feet" ? "height" : key;
    const measured = readMeasurements(next, us)[field];
    if (measured !== undefined) update({ ...profile, [field]: measured });
  }
  function switchUnits(value: boolean) {
    if (us === value) return;
    // Avoid accumulating rounding errors when toggling between units.
    const valid = readMeasurements(input, us);
    edit(
      displayMeasurements(
        {
          weight: valid.weight && profile.weight,
          height: valid.height && profile.height,
          age: valid.age,
        },
        value,
      ),
    );
    setUS(value);
  }

  const numeric = (key: keyof Input, label: string, unit: string) => {
    const [min, max] = limits[key];
    const integer = key === "age" || key === "feet";
    return (
      <span className="numeric">
        <input
          type="number"
          required
          inputMode={integer ? "numeric" : "decimal"}
          step={integer ? 1 : 0.1}
          aria-label={label}
          min={min}
          max={max}
          value={input[key]}
          placeholder={min + "–" + max}
          onChange={(e) => changeField(key, e.target.value)}
        />
        <span>{unit}</span>
      </span>
    );
  };

  return (
    <>
      <div className={"setupPane" + (planning ? " planning" : "")}>
        <div className="setupTitle">
          {(!choosing || adding) && (
            <button className="setupBack" onClick={back}>
              <ArrowLeft size={15} />{" "}
              {planning ? "Change medication" : "Back to journey"}
            </button>
          )}
          <h1 ref={heading} tabIndex={-1}>
            {choosing
              ? adding
                ? "Add medication"
                : "Select medication"
              : planning
                ? "Plan your journey"
                : "Build your model"}
          </h1>
          {choosing ? (
            <p>Choose a medication to follow through the body.</p>
          ) : planning ? (
            <p>
              {plan.list.length > 1
                ? "Each journey plays in order. Select a medication to edit its route."
                : "Choose how the medication enters the body."}
            </p>
          ) : (
            <div className="setupChosen">
              <Specimen drug={drug} images={images} />
              <b>{name}</b>
              <span>
                {plan.list.length > 1
                  ? "+ " + (plan.list.length - 1) + " more · Plays in order"
                  : drug.selection
                    ? [alias, drug.selection.product[3]]
                        .filter(Boolean)
                        .join(" · ")
                    : alias}
              </span>
            </div>
          )}
        </div>
        {choosing ? (
          <>
            <form
              className="setupSearch"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                if (q && examples.length && !used(examples[0]))
                  select(examples[0]);
                else if (terms.length === 1) selectTerm(terms[0]);
                else browse(q);
              }}
            >
              <Search size={20} />
              <input
                type="search"
                aria-label="Search medications"
                value={query}
                placeholder="Search by medication or brand name"
                autoComplete="off"
                onChange={(e) => search(e.target.value)}
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => search("")}
                >
                  <X size={17} />
                </button>
              )}
            </form>
            <div className="setupLine">
              {q ? (
                <h2>Search results</h2>
              ) : (
                <div className="exampleTabs">
                  <button
                    aria-pressed={!peptides}
                    onClick={() => showPeptides(false)}
                  >
                    Featured
                  </button>
                  <button
                    aria-pressed={peptides}
                    onClick={() => showPeptides(true)}
                  >
                    Peptides
                  </button>
                </div>
              )}
              <button onClick={() => browse(q)}>
                Full library <ArrowRight size={15} />
              </button>
            </div>
            <div className="setupResults">
              {examples.map((d) => {
                const [title, subtitle] = exampleName(d);
                const ingredients = d.selection?.ids
                  .map((id) => library?.ingredients[id])
                  .join(" + ");
                return (
                  <button
                    disabled={used(d)}
                    key={d.name}
                    onClick={() => select(d)}
                  >
                    <Specimen drug={d} images={images} />
                    <span>
                      <b>{title}</b>
                      <small>
                        {d.category === "Investigational"
                          ? "Research only"
                          : ingredients === title.toLowerCase()
                            ? "GLP-1 · Injection"
                            : ingredients || subtitle}
                      </small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                );
              })}
              {terms.slice(0, Math.max(2, 10 - examples.length)).map((t) => (
                <button key={t[0]} onClick={() => selectTerm(t)}>
                  <Layers size={20} />
                  <span>
                    <b>{simpleName(t[0])}</b>
                    <small>
                      {routeName(t[2])} · {t[3].length}{" "}
                      {t[3].length === 1 ? "product" : "products"}
                    </small>
                  </span>
                  <ChevronRight size={16} />
                </button>
              ))}
            </div>
            {!examples.length && !terms.length && (
              <p role="status">
                {library
                  ? "No results. Try a different name or spelling."
                  : "Open the full library to check directory availability."}
              </p>
            )}
            <p className="setupNote">
              <ShieldCheck size={16} /> For education only. These examples can’t
              predict your response.
            </p>
          </>
        ) : planning ? (
          <JourneyPlan
            plan={plan}
            library={library}
            counts={counts}
            setCounts={setCounts}
          />
        ) : (
          <form
            className="setupProfile"
            autoComplete="off"
            onSubmit={(e) => {
              e.preventDefault();
              if (!status) start();
            }}
          >
            <div className="setupLine">
              <div
                className="segments"
                role="group"
                aria-label="Measurement units"
              >
                <button
                  type="button"
                  aria-pressed={!us}
                  onClick={() => switchUnits(false)}
                >
                  Metric
                </button>
                <button
                  type="button"
                  aria-pressed={us}
                  onClick={() => switchUnits(true)}
                >
                  US
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  edit(displayMeasurements(defaultProfile, us));
                  update({ ...defaultProfile, conditions: profile.conditions });
                }}
              >
                Use sample profile
              </button>
            </div>
            <div className="measureGrid">
              <label>
                Weight{numeric("weight", "Weight", us ? "lb" : "kg")}
              </label>
              <label>Age{numeric("age", "Age", "years")}</label>
              <div className="setupHeight">
                <span>Height</span>
                <div>
                  {us && numeric("feet", "Height in feet", "ft")}
                  {numeric(
                    "height",
                    us ? "Height in inches" : "Height",
                    us ? "in" : "cm",
                  )}
                </div>
              </div>
              <div className="bodyType">
                <span>Body model</span>
                <div className="segments" role="group" aria-label="Body model">
                  {(["Male", "Female"] as const).map((sex) => (
                    <button
                      type="button"
                      key={sex}
                      aria-pressed={profile.sex === sex}
                      onClick={() => update({ ...profile, sex })}
                    >
                      {sex}
                    </button>
                  ))}
                </div>
              </div>
              <RaceField
                value={profile.race}
                change={(race) => update({ ...profile, race })}
              />
            </div>
            <ConditionButton />
            <p className="setupNote">
              <ShieldCheck size={16} />
              Your profile stays in this tab. Measurements change the
              illustration only. The simulator doesn’t use race to predict how a
              drug works.
            </p>
            <button className="setupStart" disabled={!!status} type="submit">
              <Play size={17} fill="currentColor" /> Start simulation
            </button>
            {status && <p role="status">{status}</p>}
          </form>
        )}
      </div>
      <div className="previewHint">
        <Rotate3D size={18} /> Drag to rotate
      </div>
    </>
  );
}
