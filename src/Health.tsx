import { Picker } from "./Picker";
import { indication, diagnosisDirectory } from "./indications";
import { planWarnings, type PlanWarning } from "./planWarnings";
import { drugKey, assess, type Atlas } from "./atlas";
import { deliveryRoute, modelEntry, routeName } from "./delivery";
import { pairRisks, type Assessment, type PairRisk } from "./atlas";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import {
  BookOpen,
  Check,
  ChevronRight,
  ClipboardList,
  ExternalLink,
  HeartPulse,
  Info,
  Plus,
  ScanHeart,
  Search,
  TriangleAlert,
  X,
} from "lucide-react";
import type { Entry, Profile } from "./science";
import { atlasParts, type AtlasPart } from "./scene/anatomy";
import {
  reviewDrug,
  reviewConditions,
  statusOptions,
  severityOptions,
  searchConditions,
  type Condition,
  type ConditionData,
  type Finding,
} from "./conditions";

type Explore = (i: number, organ: AtlasPart) => void;
type Context = {
  profile: Profile;
  atlas: Atlas | null;
  updatePlan: (entries: Entry[]) => void;
  save: (value: Profile) => void;
  list: Entry[];
  index: number;
  data?: ConditionData | null;
  images: Record<string, string>;
  reports: Finding[][];
  risks: PairRisk[][];
  warnings: PlanWarning[];
  advanced: boolean;
  open: () => void;
  retry: () => void;
  explore?: Explore;
};
const Health = createContext<Context | null>(null);
export const useHealth = () => useContext(Health)!;

export function HealthProvider({
  interactions,
  advanced,
  atlas,
  updatePlan,
  profile,
  save,
  list,
  index,
  images,
  explore,
  pause,
  children,
}: Pick<
  Context,
  | "profile"
  | "save"
  | "list"
  | "index"
  | "images"
  | "explore"
  | "atlas"
  | "updatePlan"
> & {
  interactions: Assessment[];
  advanced: boolean;
  pause: () => void;
  children: ReactNode;
}) {
  const [data, setData] = useState<ConditionData | null>();
  const selected = useMemo(
    () => reviewConditions(profile.conditions, list),
    [profile.conditions, list],
  );
  const [request, load] = useState(0);
  const needsLabels =
    selected.length > 0 ||
    (list.length > 1 && list.some(({ drug }) => drug.selection?.product[4]));
  useEffect(() => {
    if (needsLabels && !request) load(1);
  }, [needsLabels, request]);
  useEffect(() => {
    if (!request) return;
    const controller = new AbortController();
    fetch("/data/condition-labels.json", { signal: controller.signal })
      .then((r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((value) => {
        if (
          !value?.index ||
          !Array.isArray(value.groups) ||
          !value.sections ||
          !value.sources
        )
          throw Error();
        if (!controller.signal.aborted) setData(value);
      })
      .catch(() => {
        if (!controller.signal.aborted) setData(null);
      });
    return () => controller.abort();
  }, [request]);
  const reports = useMemo(
    () => list.map((e) => reviewDrug(e.drug, selected, data)),
    [selected, list, data],
  );
  const warnings = useMemo(
    () => planWarnings(list, interactions, reports),
    [list, interactions, reports],
  );
  const risks = useMemo(
    () =>
      list.map(({ drug }) =>
        interactions
          .filter((p) => p.first === drug || p.second === drug)
          .flatMap(pairRisks),
      ),
    [list, interactions],
  );
  return (
    <Health.Provider
      value={{
        profile,
        atlas,
        updatePlan,
        save,
        list,
        index,
        images,
        explore,
        data,
        reports,
        risks,
        warnings,
        advanced,
        open: () => {
          pause();
          if (!request) load(1);
        },
        retry: () => {
          setData(undefined);
          load((n) => n + 1);
        },
      }}
    >
      {children}
    </Health.Provider>
  );
}

function FindingCard({
  item,
  inspect,
  changed,
}: {
  item: Finding;
  inspect?: () => void;
  changed: boolean;
}) {
  const { advanced } = useHealth();
  const { condition, kind, headline, message, source, citation } = item;
  const Icon =
    kind === "warning" ? TriangleAlert : kind === "reference" ? BookOpen : Info;
  return (
    <section className="finding" data-kind={kind}>
      <span>
        <Icon size={15} />
        {headline}
      </span>
      <h4>{condition.name}</h4>
      <p>{message}</p>
      {advanced && item.evidence && (
        <div className="sourceContext">Label match, {item.evidence}</div>
      )}
      <div className="findingLinks">
        {source && (
          <a href={source} rel="noopener noreferrer" target="_blank">
            {citation}
            <ExternalLink size={13} />
          </a>
        )}
        {item.productLabel && (
          <a
            href={item.productLabel.source}
            rel="noopener noreferrer"
            target="_blank"
          >
            {item.productLabel.citation}
            <ExternalLink size={13} />
          </a>
        )}
        {inspect && (
          <button type="button" onClick={inspect}>
            <ScanHeart size={14} />
            {changed ? "Save & view" : "View"}{" "}
            {item.riskOrgan ?? condition.organ} in 3D
          </button>
        )}
      </div>
    </section>
  );
}

type PlanDraft = { list: Entry[]; updatePlan: (list: Entry[]) => void };

function HealthSheet({
  planDraft,
  selected,
  apply,
  cancel,
  allowExplore,
  initialReview,
  inspect,
}: {
  planDraft?: PlanDraft;
  selected: Condition[];
  apply: (conditions: Condition[]) => void;
  cancel: () => void;
  allowExplore: boolean;
  initialReview: boolean;
  inspect?: Explore;
}) {
  const ctx = useHealth();
  const { index, images, data, explore, retry, advanced, atlas } = ctx;
  const { list: original, updatePlan } = planDraft ?? ctx;
  const library = atlas?.library;
  const [list, setList] = useState(original);
  const directory = useMemo(
    () => diagnosisDirectory(library, advanced),
    [library, advanced],
  );
  const commit = () => {
    if (list !== original) updatePlan(list);
    apply(draft);
  };
  const [draft, choose] = useState(selected);
  const update = (id: string, patch: Partial<Condition>) =>
    choose((prev) => prev.map((c) => (c.id === id ? { ...c, ...patch } : c)));
  const [query, search] = useState("");
  const [part, region] = useState<AtlasPart | "">("");
  const [review, showReview] = useState(initialReview);
  const ref = useRef<HTMLDialogElement>(null);
  const results = searchConditions(query, advanced);
  const reviewing = useMemo(() => reviewConditions(draft, list), [draft, list]);
  const reports = useMemo(
    () => list.map((e) => reviewDrug(e.drug, reviewing, data)),
    [reviewing, list, data],
  );
  const all = reports.flat();
  const warnings = all.filter((r) => r.kind === "warning").length;
  const risks = useMemo(
    () =>
      assess(list, atlas).flatMap((pair) =>
        pairRisks(pair).map((risk) => ({
          ...risk,
          index: list.findIndex((entry) => entry.drug === pair.first),
        })),
      ),
    [list, atlas],
  );
  const alerts = warnings + risks.length;
  const refs = all.filter((r) => r.kind === "reference").length;
  const present = (c: Condition) => draft.some((d) => d.id === c.id);
  const toggle = (c: Condition) => {
    if (present(c) && list.some((e) => e.diagnosis === c.id)) {
      setList(
        list.flatMap((e) => {
          if (e.diagnosis !== c.id) return [e];
          // Undo a new addition when its diagnosis is removed in this draft.
          const saved = original.find((old) => old.drug === e.drug);
          return saved ? [{ ...e, diagnosis: saved.diagnosis }] : [];
        }),
      );
    }
    choose(present(c) ? draft.filter((d) => d.id !== c.id) : [...draft, c]);
  };
  const name = query.trim();
  const canAdd =
    name &&
    !draft.some((c) => c.name.toLowerCase() === name.toLowerCase()) &&
    !results.some((c) =>
      [c.name, ...c.terms, ...(c.aliases ?? [])].some(
        (s) => s.toLowerCase() === name.toLowerCase(),
      ),
    );
  const inspectOrgan = inspect ?? explore;
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return createPortal(
    <dialog
      className="healthSheet"
      aria-label="Health conditions"
      ref={ref}
      onCancel={(e) => {
        e.stopPropagation();
        cancel();
      }}
      onClick={(e) => {
        e.stopPropagation();
        if (e.target === ref.current) cancel();
      }}
    >
      <div className={"healthSheetContent" + (review ? " reviewing" : "")}>
        <header>
          <div className="healthIcon">
            <HeartPulse />
          </div>
          <div>
            <h2>Health conditions</h2>
            <p>Included if you choose to remember this model.</p>
          </div>
          <button
            type="button"
            aria-label="Close health conditions"
            onClick={cancel}
          >
            <X size={21} />
          </button>
        </header>
        <div className="healthTabs">
          <button
            type="button"
            aria-pressed={!review}
            onClick={() => showReview(false)}
          >
            Conditions, {draft.length}
          </button>
          <button
            type="button"
            aria-pressed={review}
            onClick={() => showReview(true)}
          >
            Medication review{alerts > 0 && <b>{alerts}</b>}
          </button>
        </div>
        <div className="healthPanels">
          <div className="conditionSelect">
            <div className="healthSearch">
              <Search size={17} />
              <input
                type="search"
                maxLength={70}
                aria-label="Search conditions"
                placeholder="Search by condition or organ"
                autoComplete="off"
                spellCheck={false}
                value={query}
                onChange={(e) => search(e.target.value)}
              />
            </div>
            {reviewing.length > draft.length && (
              <p className="healthNotice">
                Also checked from this plan:{" "}
                {reviewing
                  .slice(draft.length)
                  .map((c) => c.name)
                  .join(", ")}
                . To keep a condition in your profile independently, select it
                below.
              </p>
            )}
            {!!draft.length && (
              <div className="selectedConditions">
                {draft.map((c) => (
                  <button
                    type="button"
                    key={c.id}
                    onClick={() => toggle(c)}
                    aria-label={"Remove " + c.name}
                  >
                    {c.name}
                    <X size={13} />
                  </button>
                ))}
              </div>
            )}
            {!!draft.length && (
              <div className="pairChoices">
                {draft.map((c) => {
                  const candidates = (directory.linked.get(c.id) ?? []).filter(
                    (d) => !list.some((e) => drugKey(e.drug) === drugKey(d)),
                  );
                  const compatible = list.filter(
                    (e) => !e.temporary && indication(e.drug, c.id),
                  );
                  const addedHere = (e: Entry) =>
                    e.diagnosis === c.id &&
                    !original.some((old) => old.drug === e.drug);
                  if (!candidates.length && !compatible.length) return null;
                  return (
                    <label key={c.id}>
                      {c.name}, optional pathway
                      <Picker
                        value=""
                        label={"Medication for " + c.name}
                        onChange={(key) => {
                          const add = candidates.find(
                            (d) => drugKey(d) === key,
                          );
                          if (add)
                            setList([
                              ...list,
                              { ...modelEntry(add), diagnosis: c.id },
                            ]);
                          else if (
                            compatible.some(
                              (e) => drugKey(e.drug) === key && addedHere(e),
                            )
                          )
                            setList(
                              list.filter((e) => drugKey(e.drug) !== key),
                            );
                          else
                            setList(
                              list.map((e) =>
                                drugKey(e.drug) === key
                                  ? {
                                      ...e,
                                      diagnosis:
                                        e.diagnosis === c.id ? undefined : c.id,
                                    }
                                  : e,
                              ),
                            );
                        }}
                        options={[
                          {
                            value: "",
                            label: "Choose medication",
                            disabled: true,
                          },
                          ...compatible.map((e) => {
                            const action = addedHere(e)
                              ? "Remove"
                              : e.diagnosis === c.id
                                ? "Unlink"
                                : "Link";
                            return {
                              value: drugKey(e.drug),
                              label:
                                `${action} ${e.drug.name}, ${routeName(deliveryRoute(e.drug))} ${e.drug.selection?.product[3] ?? ""}`.trim(),
                            };
                          }),
                          ...candidates.map((d) => {
                            const product = d.selection
                              ? d.selection.product[1] + ", " + drugKey(d)
                              : "Sample scenario";
                            return {
                              value: drugKey(d),
                              label: `Add ${d.name}, ${routeName(deliveryRoute(d))}, ${product}, ${indication(d, c.id)?.role ?? ""}`,
                            };
                          }),
                        ]}
                      />
                      {compatible
                        .filter((e) => e.diagnosis === c.id)
                        .map((e) => (
                          <small key={drugKey(e.drug)}>
                            ✓ {e.drug.name}, {routeName(deliveryRoute(e.drug))}
                          </small>
                        ))}
                    </label>
                  );
                })}
              </div>
            )}
            <div className="conditionList" key={query}>
              {results.map((c) => (
                <button
                  type="button"
                  aria-label={c.name}
                  aria-pressed={present(c)}
                  key={c.id}
                  onClick={() => toggle(c)}
                >
                  <span className="conditionImage">
                    {c.organ && images[c.organ] ? (
                      <img src={images[c.organ]} alt="" />
                    ) : (
                      <HeartPulse size={18} />
                    )}
                  </span>
                  <span>
                    {c.name}
                    <small>{c.organ ?? "General"}</small>
                  </span>
                  {present(c) ? <Check size={16} /> : <Plus size={16} />}
                </button>
              ))}
              {!results.length && (
                <p>No matching preset. Try another name or add a note below.</p>
              )}
            </div>
            {canAdd && (
              <div className="healthCustom">
                <label>
                  Optional organ for a custom note
                  <Picker
                    label="Organ for custom condition"
                    value={part}
                    onChange={(value) => region(value as AtlasPart | "")}
                    options={[
                      { value: "", label: "Unspecified" },
                      ...atlasParts.map((value) => ({ value, label: value })),
                    ]}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    toggle({
                      id: "custom:" + name.toLowerCase(),
                      name,
                      organ: part || undefined,
                    });
                    search("");
                    region("");
                  }}
                >
                  <Plus size={16} />
                  Add “{name}” as a note
                </button>
                <small>Notes have no automatic label check.</small>
              </div>
            )}
          </div>
          <div className="healthResults">
            <div className="reviewHeading">
              <ClipboardList size={18} />
              Medication review
            </div>
            <p className="healthNotice">
              Highlights mark a potential risk or affected function. They cannot
              predict damage or confirm safety. Review your exact product with a
              clinician or pharmacist before changing a medicine.
            </p>
            {advanced && draft.length > 0 && (
              <section className="conditionHistory">
                <h3>Patient history</h3>
                <p>
                  For context only. These details do not change the label checks
                  or drug curves.
                </p>
                {draft.map((c) => (
                  <details key={c.id}>
                    <summary>
                      {c.name}
                      <span>
                        {[c.status, c.severity].filter(Boolean).join(", ") ||
                          "Add details"}
                      </span>
                    </summary>
                    <div>
                      <label>
                        Status
                        <Picker
                          label="Status"
                          value={c.status ?? ""}
                          onChange={(value) =>
                            update(c.id, {
                              status: statusOptions.find((x) => x === value),
                            })
                          }
                          options={[
                            { value: "", label: "Unspecified" },
                            ...statusOptions.map((value) => ({
                              value,
                              label: value,
                            })),
                          ]}
                        />
                      </label>
                      <label>
                        Severity
                        <Picker
                          label="Severity"
                          value={c.severity ?? ""}
                          onChange={(value) =>
                            update(c.id, {
                              severity: severityOptions.find(
                                (x) => x === value,
                              ),
                            })
                          }
                          options={[
                            { value: "", label: "Unspecified" },
                            ...severityOptions.map((value) => ({
                              value,
                              label: value,
                            })),
                          ]}
                        />
                      </label>
                      <label>
                        History notes
                        <textarea
                          autoComplete="off"
                          spellCheck={false}
                          maxLength={180}
                          rows={2}
                          value={c.notes ?? ""}
                          placeholder="Onset, recent changes or relevant history"
                          onChange={(e) =>
                            update(c.id, { notes: e.currentTarget.value })
                          }
                        />
                      </label>
                    </div>
                  </details>
                ))}
              </section>
            )}
            {risks.length > 0 && (
              <div className="medFindings">
                <h3>Drug interactions</h3>
                {risks.map((r, i) => (
                  <section className="finding" data-kind="warning" key={i}>
                    <span>
                      <TriangleAlert size={15} />
                      Risk area, {r.organ}
                    </span>
                    <h4>{r.pair}</h4>
                    <p>{r.note}</p>
                    <div className="findingLinks">
                      <a
                        href={r.source}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Read source <ExternalLink size={13} />
                      </a>
                      {allowExplore && inspectOrgan && (
                        <button
                          type="button"
                          onClick={() => {
                            commit();
                            inspectOrgan(r.index, r.organ);
                          }}
                        >
                          <ScanHeart size={14} />
                          View {r.organ} in 3D
                        </button>
                      )}
                    </div>
                  </section>
                ))}
              </div>
            )}
            {data === null && (
              <p>
                Label index unavailable.{" "}
                <button type="button" onClick={retry}>
                  Retry
                </button>
              </p>
            )}
            {!reviewing.length ? (
              <div className="healthEmpty">
                <ScanHeart size={36} />
                <h3>Compare with your medications</h3>
                <p>
                  Select one or more conditions to check every medication in
                  your plan.
                </p>
                <button type="button" onClick={() => showReview(false)}>
                  Choose conditions
                </button>
              </div>
            ) : (
              [index, ...list.map((_, i) => i).filter((i) => i !== index)].map(
                (i) => {
                  const { drug } = list[i];
                  return (
                    <div key={i} className="medFindings">
                      <h3>
                        {!drug.selection && drug.name === "Acetaminophen"
                          ? "Tylenol, Acetaminophen"
                          : drug.name}
                      </h3>
                      {drug.selection && (
                        <small>
                          {drug.selection.product[2]},{" "}
                          {drug.selection.product[3]}
                        </small>
                      )}
                      {reports[i].map((item) => {
                        const organ = item.riskOrgan ?? item.condition.organ;
                        return (
                          <FindingCard
                            key={item.condition.id}
                            item={item}
                            changed={draft !== selected}
                            inspect={
                              allowExplore && organ && inspectOrgan
                                ? () => {
                                    commit();
                                    inspectOrgan(i, organ);
                                  }
                                : undefined
                            }
                          />
                        );
                      })}
                    </div>
                  );
                },
              )
            )}
            {data && reviewing.length > 0 && (
              <p className="healthNotice">
                Product references use mapped DailyMed labels from openFDA (
                {data.date}
                {data.supplement && ` and ${data.supplement}`}). Links open the
                latest available label. Named example warnings can use a
                different brand or strength.
              </p>
            )}
          </div>
        </div>
        <footer>
          <span role="status">
            {reviewing.length
              ? warnings
                ? warnings + " label warning" + (warnings === 1 ? "" : "s")
                : refs
                  ? refs + " label reference" + (refs === 1 ? "" : "s")
                  : "See review for coverage"
              : "Optional"}
          </span>
          <button type="button" className="healthSave" onClick={commit}>
            {list !== original ? "Save conditions and plan" : "Save conditions"}{" "}
            <Check size={16} />
          </button>
        </footer>
      </div>
    </dialog>,
    document.body,
  );
}

export function ConditionButton({
  planDraft,
  variant = "profile",
  draft,
  change,
  active,
  beforeOpen,
  inspect,
}: {
  variant?: "profile" | "compact" | "stage";
  planDraft?: PlanDraft;
  draft?: Profile;
  change?: (next: Profile) => void;
  active?: Finding;
  beforeOpen?: () => void;
  inspect?: Explore;
}) {
  const ctx = useHealth();
  const [editing, edit] = useState(false);
  const profile = draft ?? ctx.profile;
  const history = profile.conditions;
  const selected = reviewConditions(history, planDraft?.list ?? ctx.list);
  const short = variant === "stage" || variant === "compact";
  const reports = draft
    ? (planDraft?.list ?? ctx.list).map((entry) =>
        reviewDrug(entry.drug, selected, ctx.data),
      )
    : ctx.reports;
  const plan = variant === "profile" ? reports.flat() : [];
  const first =
    active ??
    (variant === "profile"
      ? (plan.find((f) => f.kind === "warning") ??
        plan.find((f) => f.kind === "reference"))
      : undefined) ??
    reports[ctx.index][0];
  const pair = ctx.risks[ctx.index]?.[0];
  const title =
    pair && !active && variant !== "profile"
      ? "Interaction, " + pair.organ
      : !selected.length
        ? "Add health conditions"
        : variant === "stage" && !active
          ? "Condition review"
          : short
            ? first.condition.name
            : selected.length > 1
              ? selected.length + " health conditions"
              : selected[0].name;
  const warn = first?.kind === "warning" || (!!pair && variant !== "profile");
  const totalWarnings = plan.filter((f) => f.kind === "warning").length;
  const Icon = warn ? TriangleAlert : HeartPulse;
  return (
    <>
      <button
        type="button"
        className={
          "conditionButton health-" + variant + (warn ? " flagged" : "")
        }
        aria-label={
          selected.length
            ? "Review health conditions"
            : pair && variant !== "profile"
              ? "Review interaction risks"
              : "Add health conditions"
        }
        onClick={() => {
          ctx.open();
          beforeOpen?.();
          edit(true);
        }}
      >
        <Icon size={short ? 15 : 19} />
        <span>
          <b>{title}</b>
          {!short && (
            <small>
              {pair && !active && variant !== "profile"
                ? pair.note
                : first
                  ? (totalWarnings > 1
                      ? totalWarnings + " label warnings"
                      : first.headline) + ". Review medications"
                  : "Check medications against your profile"}
            </small>
          )}
        </span>
        {short && first && (!pair || active) && <small>{first.headline}</small>}
        <ChevronRight size={16} />
      </button>
      {editing && (
        <HealthSheet
          planDraft={planDraft}
          selected={history}
          initialReview={
            (!!selected.length || !!pair) && !draft && variant !== "profile"
          }
          apply={(conditions) => {
            (change ?? ctx.save)({ ...profile, conditions });
            edit(false);
          }}
          cancel={() => edit(false)}
          allowExplore={!draft}
          inspect={inspect}
        />
      )}
    </>
  );
}
