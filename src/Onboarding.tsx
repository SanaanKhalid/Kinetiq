import { DiagnosisBrowser } from "./MedicationDetails";
import { Specimen } from "./Specimen";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Play,
  Rotate3D,
  Search,
  ShieldCheck,
  X,
} from "lucide-react";
import { defaultProfile, type Drug } from "./science";
import { RememberModel, type ModelSettings } from "./ModelMemory";
import { ConditionButton } from "./Health";
import { peptideExamples, suggestedTerms, routeName } from "./delivery";
import {
  directoryDrug,
  drugKey,
  searchTerms,
  orderDrugs,
  simpleName,
  type LibraryData,
  type Term,
} from "./atlas";
import {
  backgrounds,
  displayMeasurements,
  exampleName,
  findExamples,
  inputLimits,
  readMeasurements,
  type Input,
} from "./setup";

import { JourneyPlan, type Plan } from "./JourneyPlan";

export type SetupStep = "medication" | "route" | "profile";
const featuredCount = 6;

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

type Props = {
  step: SetupStep;
  plan: Plan;
  adding: boolean;
  model: ModelSettings;
  drug: Drug;
  select: (drug: Drug, diagnosis?: string) => void;
  browse: (query: string, term?: Term) => void;
  library?: LibraryData;
  images: Record<string, string>;
  back: () => void;
  start: () => void;
  status: string;
};

export function Onboarding({
  step,
  plan,
  adding,
  model,
  drug,
  select,
  browse,
  library,
  images,
  back,
  start,
  status,
}: Props) {
  const [query, search] = useState("");
  const { profile, us, input, save: update } = model;
  const [peptides, showPeptides] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [counts, setCounts] = useState<Record<string, string>>({});
  const heading = useRef<HTMLHeadingElement>(null);
  const results = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    // The newly revealed options precede the disclosure in tab order.
    if (expanded) {
      results.current
        ?.querySelector<HTMLButtonElement>(".extraExample:enabled")
        ?.focus({ preventScroll: true });
      results.current?.scrollIntoView({ block: "nearest" });
    }
  }, [expanded]);
  const choosing = step === "medication";
  const q = query.trim();
  const featured = !q && !peptides;
  const planning = step === "route";
  const glpOnly = /^glp[- ]?1s?$/i.test(q);
  const examples = useMemo(
    () =>
      (!q && peptides) || glpOnly
        ? orderDrugs(peptideExamples(library, glpOnly), false)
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
    const field = key === "feet" ? "height" : key;
    const measured = readMeasurements(next, us)[field];
    update(
      measured === undefined ? profile : { ...profile, [field]: measured },
      next,
    );
  }
  function switchUnits(value: boolean) {
    if (us === value) return;
    // Avoid accumulating rounding errors when toggling between units.
    const valid = readMeasurements(input, us);
    update(
      profile,
      displayMeasurements(
        {
          weight: valid.weight && profile.weight,
          height: valid.height && profile.height,
          age: valid.age,
        },
        value,
      ),
      value,
    );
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
            <DiagnosisBrowser
              advanced={false}
              library={library}
              used={used}
              select={select}
            />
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
            <div
              id="examples"
              ref={results}
              className={
                featured ? "setupResults featuredGrid" : "setupResults"
              }
            >
              {examples.map((d, i) => {
                const [title, subtitle] = exampleName(d);
                const extra = featured && i >= featuredCount;
                const ingredients = d.selection?.ids
                  .map((id) => library?.ingredients[id])
                  .join(" + ");
                return (
                  <button
                    className={extra ? "extraExample" : undefined}
                    hidden={extra && !expanded}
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
                  <Specimen drug={directoryDrug(t, t[3][0])} images={images} />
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
            <div className="exampleFooter">
              <p className="setupNote">
                <ShieldCheck size={16} /> For education only. These examples
                can’t predict your response.
              </p>
              {featured && examples.length > featuredCount && (
                <button
                  type="button"
                  aria-controls="examples"
                  aria-expanded={expanded}
                  onClick={() => setExpanded(!expanded)}
                >
                  {expanded
                    ? "Show fewer"
                    : "Show " + (examples.length - featuredCount) + " more"}
                </button>
              )}
            </div>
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
                  update(
                    { ...defaultProfile, conditions: profile.conditions },
                    displayMeasurements(defaultProfile, us),
                  );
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
            <RememberModel memory={model.memory} />
            <p className="setupNote">
              <ShieldCheck size={16} />
              Measurements change the illustration only. Race doesn’t affect the
              simulation.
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
