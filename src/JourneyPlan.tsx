import {
  FormSelector,
  HalfLife,
  DiagnosisField,
  Quantity,
} from "./MedicationDetails";
import { validUnits } from "./scenario";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  MapPin,
  Network,
  Plus,
  ShieldAlert,
  Trash2,
  TriangleAlert,
} from "lucide-react";
import { drugKey, type LibraryData } from "./atlas";
import {
  commonRoute,
  deliveryRoute,
  regionOf,
  regions,
  routeName,
  variants,
  type Region,
} from "./delivery";
import { conditions } from "./conditions";
import { journey } from "./journey";
import { exampleName } from "./setup";
import type { Drug, Entry } from "./science";

export type Plan = {
  advanced: boolean;
  quantity: (n: number) => void;
  index: number;
  list: Entry[];
  choose: (i: number) => void;
  change: (d: Drug) => void;
  pair: (id?: string) => void;
  locate: (site: Region) => void;
  remove: () => void;
  temporary: boolean;
  add: (temporary?: boolean) => void;
  checks: () => void;
  known: number;
  libraryFailed: boolean;
  next: () => void;
};
export function JourneyPlan({
  plan,
  library,
  counts,
  setCounts,
}: {
  plan: Plan;
  library?: LibraryData;
  counts: Record<string, string>;
  setCounts: (counts: Record<string, string>) => void;
}) {
  const { index, list, change, advanced } = plan;
  const item = list[index],
    drug = item.drug,
    key = drugKey(drug);
  const site = regionOf(item);
  const route = deliveryRoute(drug);
  const routes = useMemo(() => variants(drug, library), [drug, library]);
  const choices = routes.get(route)!;
  const chapters = useMemo(
    () => journey(drug, library, site, { diagnosis: item.diagnosis, advanced }),
    [drug, library, site, item.diagnosis, advanced],
  );
  const temporaryIndex = list.findIndex((e) => e.temporary);
  const regularCount = list.length - Number(temporaryIndex >= 0);
  const isResearch = drug.category === "Investigational";
  const [stopped, stop] = useState(false);
  const used = (d: Drug) =>
    list.some((m, i) => i !== index && drugKey(m.drug) === drugKey(d));
  const units = list
    .filter(({ drug }) => deliveryRoute(drug) === "Oral Pill")
    .map(({ drug }) => Number(counts[drugKey(drug)] ?? 1));
  const invalid = advanced
    ? list.some((e) => !validUnits(e.units ?? 1))
    : units.some((n) => !Number.isInteger(n) || n < 1);
  const outside = !advanced && units.some((n) => n > 1);
  const chooseRoute = (r: string) => {
    if (r === route) return;
    const available = routes.get(r)?.filter((d) => !used(d)) ?? [];
    const candidate =
      available.find((d) => d.name === drug.name) ?? available[0];
    if (candidate) change(candidate);
  };
  if (stopped && outside)
    return (
      <div className="safetyStop" role="alert">
        <ShieldAlert size={34} />
        <h2>Simulation stopped</h2>
        <p>
          {list
            .map(
              ({ drug }) =>
                exampleName(drug)[0] +
                (deliveryRoute(drug) === "Oral Pill"
                  ? " × " + (counts[drugKey(drug)] ?? 1)
                  : ""),
            )
            .join(" + ")}
        </p>
        <p>
          This scenario exceeds the single-unit model. Kinetiq can’t predict
          overdose, survival or a safe amount.
        </p>
        <p>
          If someone may have taken too much, contact a poison center
          immediately. In the US, call{" "}
          <a href="tel:18002221222">1-800-222-1222</a>. For trouble breathing,
          seizures, collapse or inability to wake, call emergency services now.
        </p>
        <a
          href="https://www.poison.org/first-aid-for-poisonings"
          target="_blank"
          rel="noreferrer"
        >
          Poison Control guidance
        </a>
        <button
          className="setupStart"
          onClick={() => {
            setCounts({});
            stop(false);
          }}
        >
          Reset quantities
        </button>
      </div>
    );
  const options = Array.from(routes.keys());
  return (
    <div className="planner">
      <div className="setupLine">
        <h2>
          Long-term <span>{regularCount}</span>
        </h2>
        <button onClick={() => plan.add()}>
          <Plus size={16} />
          Add medication
        </button>
      </div>
      <div className="roster">
        {list.map(
          ({ drug: d, units, diagnosis, temporary }, i) =>
            !temporary && (
              <button
                key={drugKey(d)}
                aria-pressed={i === index}
                onClick={() => plan.choose(i)}
              >
                <span>
                  {temporaryIndex >= 0 && i > temporaryIndex ? i : i + 1}
                </span>
                {exampleName(d)[0]}
                {diagnosis &&
                  " · " + conditions.find((c) => c.id === diagnosis)?.name}
                {list.some(
                  (other, j) => i !== j && other.drug.name === d.name,
                ) && ", " + routeName(deliveryRoute(d))}
                {advanced
                  ? units !== undefined && units !== 1 && <em>×{units}</em>
                  : counts[drugKey(d)] &&
                    counts[drugKey(d)] !== "1" && (
                      <em>×{counts[drugKey(d)]}</em>
                    )}
              </button>
            ),
        )}
        {!item.temporary && regularCount > 1 && (
          <button
            className="discard"
            aria-label={"Remove " + drug.name}
            onClick={plan.remove}
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>
      {!item.temporary && (
        <DiagnosisField entry={item} advanced={advanced} change={plan.pair} />
      )}
      <section className="trial">
        <div className="setupLine">
          <h2>Short-term scenario</h2>
          {temporaryIndex < 0 ? (
            <button onClick={() => plan.add(true)}>
              <Plus size={16} /> Try medication
            </button>
          ) : (
            <button
              onClick={() =>
                item.temporary ? plan.remove() : plan.choose(temporaryIndex)
              }
            >
              {item.temporary ? "Remove" : "Edit"}{" "}
              {list[temporaryIndex].drug.name}
            </button>
          )}
        </div>
        <p>
          Try one event alongside the plan, without a diagnosis. No warning does
          not mean it’s safe. Check with a doctor or pharmacist first.
        </p>
      </section>
      {list.length > 1 && (
        <button className="reviewPairs" onClick={plan.checks}>
          <Network size={16} />
          {plan.known
            ? plan.known +
              (plan.known === 1 ? " pair to review" : " pairs to review")
            : "Check interactions"}
          <ArrowRight size={14} />
        </button>
      )}
      <div className="setupLine">
        <h2>
          {drug.name} · {item.temporary ? "Short-term" : "Route"}{" "}
          {commonRoute(drug) === route && options.length > 1 && (
            <span title="Most common mapped form in the 2024 US prescription survey">
              Most common
            </span>
          )}
        </h2>
        <small>About {chapters.reduce((n, s) => n + s.seconds, 0)} sec</small>
      </div>
      {options.length <= 4 ? (
        <div className="routePills">
          {options.map((r) => (
            <button
              key={r}
              aria-pressed={route === r}
              disabled={routes.get(r)!.every(used)}
              onClick={() => chooseRoute(r)}
            >
              {route === r && <Check size={15} />}
              {routeName(r)}
            </button>
          ))}
        </div>
      ) : (
        <div className="planSelect">
          <select
            aria-label="Route"
            value={route}
            onChange={(e) => chooseRoute(e.target.value)}
          >
            {options.map((r) => (
              <option key={r} value={r} disabled={routes.get(r)!.every(used)}>
                {routeName(r)}
              </option>
            ))}
          </select>
          <ChevronDown size={16} />
        </div>
      )}
      {!library && (
        <p role="status">
          {plan.libraryFailed
            ? "Other products and routes are unavailable. Open the full library to retry."
            : "Loading other products and routes…"}
        </p>
      )}
      <FormSelector
        key={key}
        drug={drug}
        choices={choices}
        used={used}
        change={change}
      />
      <HalfLife drug={drug} />
      <details className="setupDetails">
        <summary>
          Options
          <ChevronDown size={17} />
        </summary>
        {site && (
          <>
            <div className="setupLine">
              <h2>{isResearch ? "Research view" : "Injection region"}</h2>
              <small>Camera location</small>
            </div>
            <div className="routePills regions">
              {regions.map((r) => (
                <button
                  key={r}
                  aria-pressed={r === site}
                  onClick={() => plan.locate(r)}
                >
                  <MapPin size={15} />
                  {r}
                </button>
              ))}
            </div>
          </>
        )}
        {!advanced && route === "Oral Pill" && (
          <div className="unitChoice">
            <label htmlFor="units">How many pills</label>
            <input
              type="number"
              id="units"
              min={1}
              step={1}
              inputMode="numeric"
              value={counts[key] ?? "1"}
              onChange={(e) => setCounts({ ...counts, [key]: e.target.value })}
            />
          </div>
        )}
      </details>
      {advanced && <Quantity entry={item} change={plan.quantity} />}
      <p className={"setupNote" + (outside || isResearch ? " caution" : "")}>
        {outside || isResearch ? (
          <TriangleAlert size={17} />
        ) : (
          <MapPin size={16} />
        )}
        {invalid
          ? "Enter a positive whole number for each medication."
          : outside
            ? "This scenario is outside the model. Review it before continuing."
            : isResearch
              ? "Retatrutide is investigational. No dosing or technique is shown."
              : site
                ? "The region only changes the camera view."
                : route === "Injectable"
                  ? "Injection sites appear only where supported."
                  : "For education only. Products and strengths may vary."}
      </p>
      <button
        className="setupStart"
        disabled={invalid}
        onClick={outside ? () => stop(true) : plan.next}
      >
        {outside ? "Review scenario" : "Continue"} <ArrowRight size={17} />
      </button>
    </div>
  );
}
