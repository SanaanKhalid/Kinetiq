import { DiagnosisBrowser, DiagnosisField } from "./MedicationDetails";
import { Specimen } from "./Specimen";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Pill,
  ChevronDown,
  ChevronRight,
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

export type SetupStep =
  | "start"
  | "guided"
  | "pair"
  | "medication"
  | "diagnosis"
  | "route"
  | "profile";
const featuredCount = 6;
const setupTabs = [
  ["start", "Medication"],
  ["route", "Plan"],
  ["profile", "Body profile"],
] as const;

export function SetupProgress({
  step,
  go,
}: {
  step: SetupStep;
  go: (step: SetupStep) => void;
}) {
  const active = step === "profile" ? 2 : step === "route" ? 1 : 0;
  return (
    <ol className="setupProgress" aria-label="Simulation setup">
      {setupTabs.map(([key, label], i) => (
        <li key={key} aria-current={active === i ? "step" : undefined}>
          {i < active || (i === 0 && step !== "start") ? (
            <button type="button" onClick={() => go(key)}>
              {label}
            </button>
          ) : (
            label
          )}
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
  const [open, setOpen] = useState(false);
  const field = useRef<HTMLInputElement>(null);
  const text = value === "Unspecified" ? "" : value;
  const suggestions = (query: string) =>
    backgrounds.filter((name) =>
      name.toLowerCase().includes(query.trim().toLowerCase()),
    );
  const choices = suggestions(text);
  function close() {
    setOpen(false);
    field.current?.focus({ preventScroll: true });
  }
  return (
    <div
      className="raceField"
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          event.preventDefault();
          event.stopPropagation();
          close();
        }
      }}
    >
      <label htmlFor="race">
        Race or ethnicity <small>Optional</small>
      </label>
      <div className="raceEntry">
        <input
          ref={field}
          className="race"
          id="race"
          autoComplete="off"
          value={text}
          placeholder="Select or describe"
          maxLength={48}
          onChange={(e) => {
            const next = e.target.value;
            change(next || "Unspecified");
            setOpen(
              !!next &&
                !backgrounds.includes(next) &&
                suggestions(next).length > 0,
            );
          }}
        />
        <button
          type="button"
          aria-label="Race or ethnicity suggestions"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          <ChevronDown size={16} />
        </button>
      </div>
      {open && (
        <div className="raceChoices">
          {(choices.length && !backgrounds.includes(text)
            ? choices
            : backgrounds
          ).map((name) => (
            <button
              type="button"
              key={name}
              aria-pressed={name === text}
              onClick={() => {
                change(name);
                close();
              }}
            >
              {name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

type Props = {
  chooseMode: (advanced: boolean) => void;
  step: SetupStep;
  plan: Plan;
  adding: boolean;
  model: ModelSettings;
  drug: Drug;
  select: (drug: Drug, diagnosis?: string) => void;
  browse: (query: string, term?: Term) => void;
  library?: LibraryData;
  images: Record<string, string>;
  go: (step: SetupStep) => void;
  start: () => void;
  status: string;
};

export function Onboarding({
  chooseMode,
  step,
  plan,
  adding,
  model,
  drug,
  select,
  browse,
  library,
  images,
  go,
  start,
  status,
}: Props) {
  const { advanced } = plan;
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
  const choosing = step === "medication" || step === "guided";
  const tutorial = step === "guided" || step === "pair";
  const first = step === "start";
  const q = query.trim();
  const featured = !q && !peptides;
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
      choosing && q && library
        ? suggestedTerms(searchTerms(library, q, advanced))
        : [],
    [choosing, library, q, advanced],
  );
  const suggestions = terms.slice(0, Math.max(2, 10 - examples.length));
  const byProduct = new Map(
    suggestions.map((t) => [directoryDrug(t, t[3][0]), t]),
  );
  const resultsList = orderDrugs([...examples, ...byProduct.keys()], advanced);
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
          aria-describedby={"range-" + key}
          onChange={(e) => changeField(key, e.target.value)}
        />
        <span>{unit}</span>
        <small className="rangeHint" id={"range-" + key}>
          {min}–{max} {unit}
        </small>
      </span>
    );
  };

  return (
    <>
      <div
        key={step}
        className={"setupPane" + (planning ? " planning" : "")}
        data-step={step}
      >
        <div className="setupTitle">
          {(!first || adding) && (
            <button
              className="setupBack"
              onClick={() =>
                go(
                  step === "pair"
                    ? "guided"
                    : planning
                      ? "medication"
                      : adding || step === "profile"
                        ? "route"
                        : "start",
                )
              }
            >
              <ArrowLeft size={15} />
              {planning
                ? "Change selection"
                : adding || plan.temporary || step === "profile"
                  ? "Back to journey"
                  : "Back"}
            </button>
          )}
          <h1 ref={heading} tabIndex={-1}>
            {first
              ? "Explore medications"
              : step === "pair"
                ? "What is " + drug.name + " for?"
                : choosing
                  ? plan.temporary
                    ? "Try a short-term medication"
                    : "Select medication"
                  : step === "diagnosis"
                    ? "Select diagnosis"
                    : planning
                      ? "Review your plan"
                      : "Build your model"}
          </h1>
          {first ? (
            <p>
              Start with long-term medications for conditions like heart
              disease, high cholesterol or diabetes. You can try a short-term
              medication later.
            </p>
          ) : tutorial ? (
            <p>
              {step === "guided"
                ? "1 of 2 · Search for the name on a medication bottle or choose an example. You’ll link a condition next."
                : "2 of 2 · Choose a diagnosis to see how this medication relates to it. You can link several medications to the same diagnosis, or leave it blank."}
            </p>
          ) : step === "diagnosis" ? (
            <p>Find a condition, then choose a medicine to follow.</p>
          ) : choosing ? (
            <p>
              {plan.temporary
                ? "One simulated event alongside your long-term plan. No diagnosis needed."
                : "Choose a medication to follow through the body."}
            </p>
          ) : planning ? (
            <p>
              Select a medication to edit its diagnosis, route and formulation.
            </p>
          ) : (
            <div className="setupChosen">
              <Specimen drug={drug} images={images} />
              <b>{name}</b>
              <span>
                {plan.list.length > 1
                  ? "+ " +
                    (plan.list.length - 1) +
                    (advanced ? " more" : " more. Plays in order")
                  : drug.selection
                    ? [alias, drug.selection.product[3]]
                        .filter(Boolean)
                        .join(", ")
                    : alias}
              </span>
            </div>
          )}
        </div>
        {first && !adding && (
          <div className="modeChoice">
            <div
              className="segments"
              role="group"
              aria-label="Journey mode"
              aria-describedby="modeHelp"
            >
              {[false, true].map((enabled) => (
                <button
                  key={String(enabled)}
                  type="button"
                  aria-pressed={advanced === enabled}
                  onClick={() => {
                    if (enabled === advanced) return;
                    setCounts({});
                    chooseMode(enabled);
                  }}
                >
                  {enabled ? "Advanced" : "Simplified"}
                </button>
              ))}
            </div>
            <p id="modeHelp">
              Simplified uses plain language. Advanced covers cell signaling and
              biochemical reactions. It’s best suited for doctors, pharmacists,
              researchers, and educators.
            </p>
          </div>
        )}
        {first ? (
          <div className="startChoices">
            <button type="button" onClick={() => go("guided")}>
              <Pill />
              <span>Start simulation</span>
              <ArrowRight />
            </button>
            <button
              type="button"
              className="skipGuide"
              onClick={() => go("medication")}
            >
              Skip tutorial and enter medications
            </button>
          </div>
        ) : step === "pair" ? (
          <div className="planner">
            <DiagnosisField
              entry={plan.list[plan.index]}
              advanced={advanced}
              change={plan.pair}
            />
            <button className="setupStart" onClick={() => go("route")}>
              {plan.list[plan.index].diagnosis
                ? "Review plan"
                : "Continue without a diagnosis"}{" "}
              <ArrowRight size={17} />
            </button>
          </div>
        ) : step === "diagnosis" ? (
          <DiagnosisBrowser
            standalone
            library={library}
            advanced={advanced}
            used={used}
            select={select}
          />
        ) : choosing ? (
          <>
            <form
              className="setupSearch"
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                const firstResult =
                  q &&
                  results.current?.querySelector<HTMLButtonElement>(
                    "button:enabled:not([hidden])",
                  );
                if (firstResult) firstResult.click();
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
            <div
              id="examples"
              ref={results}
              className={
                featured ? "setupResults featuredGrid" : "setupResults"
              }
            >
              {resultsList.map((d, i) => {
                const term = byProduct.get(d);
                if (term)
                  return (
                    <button key={term[0]} onClick={() => selectTerm(term)}>
                      <Specimen drug={d} images={images} />
                      <span>
                        <b>{simpleName(term[0])}</b>
                        <small>
                          {routeName(term[2])}, {term[3].length}{" "}
                          {term[3].length === 1 ? "product" : "products"}
                        </small>
                      </span>
                      <ChevronRight size={16} />
                    </button>
                  );
                const [title, subtitle] =
                  advanced && d.name === "Acetaminophen"
                    ? [d.name, "Tylenol"]
                    : exampleName(d);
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
                            ? "GLP-1, Injection"
                            : ingredients || subtitle}
                      </small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                );
              })}
            </div>
            {!examples.length && !terms.length && (
              <p role="status">
                {library
                  ? "No results. Try a different name or spelling."
                  : "Open the full library to check whether medications have loaded."}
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
            {!plan.temporary && (
              <button
                className="setupBack"
                type="button"
                onClick={() => go("diagnosis")}
              >
                Browse by diagnosis <ArrowRight size={15} />
              </button>
            )}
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
            <div className="otherConditions">
              <h2>Any other conditions, even without medication?</h2>
              <p>
                Include kidney or liver disease. We’ll check each medication for
                known warnings, not predict your organ function or change the
                example curves.
              </p>
              <ConditionButton />
            </div>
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
            </div>
            <details className="setupDetails">
              <summary>
                Optional details <ChevronDown size={17} />
              </summary>
              <RaceField
                value={profile.race}
                change={(race) => update({ ...profile, race })}
              />
              <RememberModel memory={model.memory} />
            </details>
            <p className="setupNote">
              <ShieldCheck size={16} />
              Measurements change the illustration only. Race doesn’t affect the
              simulation.
            </p>
            <button className="setupStart" disabled={!!status} type="submit">
              Start simulation <ArrowRight size={17} />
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
