import { useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronRight,
  Clock3,
  HeartPulse,
  Search,
  TriangleAlert,
} from "lucide-react";
import { drugKey, type LibraryData } from "./atlas";
import { useHealth } from "./Health";
import { searchConditions } from "./conditions";
import { deliveryRoute, routeName } from "./delivery";
import { topics } from "./diagnosisTopics";
import { diagnosisDirectory, indication } from "./indications";
import {
  halfLife,
  maxUnits,
  multiUnit,
  riskExample,
  scenarioUnit,
  validUnits,
} from "./scenario";
import type { Drug, Entry } from "./science";

const units = (s: string) =>
  s
    .replace(/\bml\b/gi, "mL")
    .replace(/\b(mg|mcg|g)\b/gi, (m) => m.toLowerCase());

export function FormLabel({ drug }: { drug: Drug }) {
  const product = drug.selection?.product;
  if (!product)
    return (
      <span className="formLabel">
        <b>{drug.name}</b>
        <small>Guided example, {routeName(deliveryRoute(drug))}</small>
      </span>
    );
  const [code, raw, form, strength] = product;
  const description = raw.replace(/\s*\[[^\]]+\]$/, "");
  const volume = description.match(/^[\d.]+ ML\b/i)?.[0];
  const brand = raw.match(/\[([^\]]+)\]$/)?.[1];
  const details = description
    .replace(/^[\d.]+ ML /i, "")
    .replace(/^\d+ HR /i, "")
    .split(/\s+(?=\d+(?:\.\d+)?\s)/)[0];
  const complex =
    drug.selection!.ids.length !== 1 ||
    strength === "mixed" ||
    /\b(HR|pack)\b/i.test(raw);
  return (
    <span className="formLabel" title={raw}>
      <b>
        {complex ? units(description) : units(details || drug.name)}
        {brand && <em>{brand}</em>}
      </b>
      <small>
        {!complex && strength && <strong>{units(strength)}</strong>}
        {form}
        {volume && !complex && ", " + units(volume)}
        <span>RxCUI {code}</span>
      </small>
    </span>
  );
}

export function FormSelector({
  drug,
  choices,
  used,
  change,
}: {
  drug: Drug;
  choices: Drug[];
  used: (d: Drug) => boolean;
  change: (d: Drug) => void;
}) {
  const [expanded, open] = useState(false);
  const [query, search] = useState("");
  const toggle = useRef<HTMLButtonElement>(null);
  const matches = useMemo(() => {
    const words = query.toLowerCase().trim().split(/\s+/);
    return choices.filter((d) => {
      const text = [d.name, d.aliases, ...(d.selection?.product ?? [])]
        .join(" ")
        .toLowerCase();
      return words.every((word) => text.includes(word));
    });
  }, [query, choices]);
  const close = () => {
    open(false);
    search("");
    toggle.current?.focus({ preventScroll: true });
  };
  if (choices.length === 1)
    return drug.selection ? (
      <div className="oneForm">
        <FormLabel drug={drug} />
      </div>
    ) : null;
  return (
    <div
      className="formPicker"
      onKeyDown={(e) => {
        if (e.key === "Escape" && expanded) {
          e.preventDefault();
          e.stopPropagation();
          close();
        }
      }}
    >
      <button
        type="button"
        ref={toggle}
        aria-label="Product and form"
        aria-expanded={expanded}
        onClick={() => (expanded ? close() : open(true))}
      >
        <FormLabel drug={drug} />
        <ChevronDown size={16} />
      </button>
      {expanded && (
        <div className="formOptions">
          <label>
            <Search size={16} />
            <input
              autoFocus
              type="search"
              aria-label="Filter formulations"
              placeholder="Filter by brand, strength or form"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <div role="group" aria-label="Formulations">
            {matches.map((d) => (
              <button
                type="button"
                key={drugKey(d)}
                disabled={used(d)}
                aria-pressed={drugKey(d) === drugKey(drug)}
                onClick={() => {
                  if (drugKey(d) !== drugKey(drug)) change(d);
                  close();
                }}
              >
                <FormLabel drug={d} />
                {drugKey(d) === drugKey(drug) && <Check size={16} />}
              </button>
            ))}
            {!matches.length && <p role="status">No matching formulation.</p>}
          </div>
        </div>
      )}
    </div>
  );
}

export function HalfLife({ drug }: { drug: Drug }) {
  const estimate = halfLife(drug, useHealth().atlas?.library);
  return (
    <div className="halfLife">
      <Clock3 size={14} /> Half-life
      {estimate ? (
        <a
          href={estimate.source}
          title={estimate.note}
          rel="noreferrer"
          target="_blank"
        >
          {estimate.value} ↗
        </a>
      ) : (
        <span>Unavailable for this form</span>
      )}
      {estimate && <small>{estimate.note}</small>}
    </div>
  );
}

export function DiagnosisField({
  entry,
  advanced,
  change,
}: {
  entry: Entry;
  advanced: boolean;
  change: (id?: string) => void;
}) {
  const { supported, other } = useMemo(() => {
    const ordered = searchConditions("", advanced);
    const supported = ordered.filter((c) => indication(entry.drug, c.id));
    return { supported, other: ordered.filter((c) => !supported.includes(c)) };
  }, [entry.drug, advanced]);
  const link = indication(entry.drug, entry.diagnosis);
  return (
    <label className="diagnosisField">
      <span>
        Diagnosis <small>Optional, journey only</small>
      </span>
      <select
        aria-label={"Diagnosis for " + entry.drug.name}
        value={entry.diagnosis ?? ""}
        onChange={(e) => change(e.target.value || undefined)}
      >
        <option value="">General journey</option>
        {!!supported.length && (
          <optgroup label="Linked pathways">
            {supported.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </optgroup>
        )}
        <optgroup label="Background only, no verified use">
          {other.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}, background
            </option>
          ))}
        </optgroup>
      </select>
      {entry.diagnosis && (
        <span className="linkScope" role="status">
          {link ? (
            <a href={link.source} target="_blank" rel="noreferrer">
              {link.role} ↗
            </a>
          ) : (
            "Background only. No verified use for this pairing."
          )}
        </span>
      )}
    </label>
  );
}

export function DiagnosisBrowser({
  standalone = false,
  library,
  advanced,
  used,
  select,
}: {
  library?: LibraryData;
  standalone?: boolean;
  advanced: boolean;
  used: (d: Drug) => boolean;
  select: (d: Drug, diagnosis: string) => void;
}) {
  const [id, choose] = useState("");
  const [query, filter] = useState("");
  const [limit, more] = useState(30);
  const [background, compare] = useState(false);
  const [conditionQuery, search] = useState("");
  const options = useMemo(
    () => searchConditions(conditionQuery, advanced),
    [advanced, conditionQuery],
  );
  const directory = useMemo(
    () => (id ? diagnosisDirectory(library, advanced) : undefined),
    [id, library, advanced],
  );
  const linked = directory?.linked.get(id) ?? [];
  const matches = useMemo(() => {
    if (!directory) return [];
    const tokens = query.trim().toLowerCase().split(/\s+/);
    const choices = background
      ? directory.all
      : (directory.linked.get(id) ?? []);
    return choices.filter((d) => {
      const text = [
        d.name,
        d.aliases,
        routeName(deliveryRoute(d)),
        d.selection?.product[0],
        d.selection?.product[3],
        ...(d.selection?.ids.map((k) => library?.ingredients[k]) ?? []),
      ]
        .join(" ")
        .toLowerCase();
      return (
        tokens.every((k) => text.includes(k)) &&
        (!background || !indication(d, id))
      );
    });
  }, [directory, library, background, id, query]);
  function reset() {
    filter("");
    more(30);
  }
  function pick(next: string) {
    choose(next);
    compare(false);
    reset();
  }

  const content = (
    <>
      {!id ? (
        <>
          <label className="setupSearch">
            <Search size={19} />
            <input
              type="search"
              aria-label="Search diagnoses"
              placeholder="Search diagnoses"
              value={conditionQuery}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <div
            className="diagnosisList"
            key={conditionQuery}
            aria-label="Diagnoses"
            role="group"
          >
            {options.map((c) => (
              <button type="button" key={c.id} onClick={() => pick(c.id)}>
                {c.name}
                <ChevronRight size={16} />
              </button>
            ))}
            {!options.length && (
              <p role="status">No matching diagnoses. Try another name.</p>
            )}
          </div>
        </>
      ) : (
        <button
          className="selectedDiagnosis"
          type="button"
          onClick={() => pick("")}
        >
          <b>{options.find((c) => c.id === id)?.name}</b>
          <span>Change</span>
        </button>
      )}
      {id && (
        <>
          <small>{topics[id].summary}</small>
          <div className="pathTabs">
            <button
              type="button"
              aria-pressed={!background}
              onClick={() => {
                compare(false);
                reset();
              }}
            >
              Linked ({linked.length})
            </button>
            <button
              type="button"
              aria-pressed={background}
              onClick={() => {
                compare(true);
                reset();
              }}
            >
              Background only
            </button>
          </div>
          <small>
            {background
              ? "Study the condition and medication separately. These products have no verified use here."
              : "Choose a pathway to explore. Uses can depend on subtype, severity and formulation."}
          </small>
          {!library && !linked.length && (
            <p role="status">
              The medication directory is needed for these pathways.
            </p>
          )}
          {(background || linked.length > 6) && (
            <input
              type="search"
              aria-label="Filter linked medications"
              placeholder="Medication, form, strength or RxCUI"
              value={query}
              onChange={(e) => {
                filter(e.target.value);
                more(30);
              }}
            />
          )}
          <div className="linkedDrugs" key={id + query + background}>
            {library && !matches.length && (
              <p role="status">No matching medication in this list.</p>
            )}
            {matches.slice(0, limit).map((d) => (
              <button
                key={drugKey(d)}
                type="button"
                disabled={used(d)}
                onClick={() => select(d, id)}
              >
                <span className="pathChoice">
                  <b>
                    {d.name}, {routeName(deliveryRoute(d))}
                    {!d.selection && ", Guided"}
                  </b>
                  {d.selection && (
                    <small>
                      {units(d.selection.product[1])}, {drugKey(d)}
                    </small>
                  )}
                  {!background && <small>{indication(d, id)?.role}</small>}
                </span>
                {used(d) ? "In plan" : <ChevronRight size={15} />}
              </button>
            ))}
            {matches.length > limit && (
              <button type="button" onClick={() => more(limit + 30)}>
                Show more ({matches.length - limit} remaining)
              </button>
            )}
          </div>
        </>
      )}
    </>
  );
  return !standalone ? (
    <details className="byDiagnosis">
      <summary>
        <HeartPulse size={16} /> Start with a diagnosis{" "}
        <ChevronDown size={15} />
      </summary>
      {content}
    </details>
  ) : (
    <div className="byDiagnosis">{content}</div>
  );
}
export function Quantity({
  entry,
  change,
}: {
  entry: Entry;
  change: (n: number) => void;
}) {
  const unit = scenarioUnit(entry.drug);
  if (!unit) return null;
  return (
    <>
      <label className="scenarioUnits">
        {unit === "pill" ? "Pills per event" : "Simulated events at once"}
        <input
          type="number"
          inputMode="numeric"
          min={1}
          max={maxUnits}
          step={1}
          required
          value={entry.units === 0 ? "" : (entry.units ?? 1)}
          onChange={(e) => change(+e.target.value)}
          onFocus={(e) => e.target.select()}
        />
      </label>
      {!validUnits(entry.units ?? 1) && (
        <small role="alert">Enter a whole number from 1 to {maxUnits}.</small>
      )}
      {multiUnit(entry) && <RiskNotice entry={entry} />}
    </>
  );
}

export function RiskNotice({
  entry,
  compact = false,
}: {
  entry: Entry;
  compact?: boolean;
}) {
  const risk = riskExample(entry.drug);
  return (
    <div className="scenarioRisk" role="alert">
      <b>
        <TriangleAlert size={15} /> {entry.units}× simulation, Possible overdose
      </b>
      {!compact && (
        <>
          For education only. This quantity could be dangerous. The journey
          shows the pathway only. It cannot estimate blood levels, harm or a
          safe dose.
          {risk && (
            <a href={risk.source} target="_blank" rel="noreferrer">
              {risk.message} ↗
            </a>
          )}
          <a
            href="https://www.poison.org/first-aid-for-poisonings"
            target="_blank"
            rel="noreferrer"
          >
            Possible real overdose? Contact Poison Control immediately ↗
          </a>
        </>
      )}
    </div>
  );
}
