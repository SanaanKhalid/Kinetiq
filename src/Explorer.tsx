import { Specimen } from "./Specimen";
import { useHealth } from "./Health";
import { useEffect, useMemo, useState } from "react";
import {
  ChevronRight,
  ChevronLeft,
  ExternalLink,
  Plus,
  Search,
  Check,
  FlaskConical,
  Network,
  Route,
  Clock3,
  TriangleAlert,
} from "lucide-react";
import { regionOf } from "./delivery";
import drugs, { label, time, type Drug, type Entry } from "./science.ts";
import {
  activeNames,
  pairRisks,
  tabletModel,
  directoryDrug,
  drugKey,
  events,
  festURL,
  guidedMatch,
  hasEvidence,
  ids,
  matchKinds,
  pairKey,
  routeText,
  routeView,
  searchTerms,
  simpleName,
  us,
  type Assessment,
  type Atlas,
  type EvidenceRow,
  type LibraryData,
  type Term,
  type Selection,
} from "./atlas.ts";

export function Link({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a target="_blank" rel="noreferrer" href={href}>
      {children}
      <ExternalLink size={13} />
    </a>
  );
}
export async function data<T>(file: string): Promise<T> {
  const r = await fetch("/data/" + file + ".json");
  if (!r.ok) throw Error(file);
  return r.json();
}
export function useAtlas() {
  const [atlas, set] = useState<Atlas | null>(null);
  const [failed, fail] = useState(false);
  const [nonce, refresh] = useState(0);
  useEffect(() => {
    let live = true;
    fail(false);
    Promise.all([
      data<LibraryData>("library"),
      data<Atlas["evidence"]>("evidence"),
      data<LibraryData["mechanisms"]>("mechanisms").catch(() => undefined),
      data<LibraryData["actions"]>("actions").catch(() => undefined),
    ])
      .then(([library, evidence, mechanisms, actions]) => {
        library.mechanisms = mechanisms;
        if (actions?.index && Array.isArray(actions.groups))
          library.actions = actions;
        if (library.terms.length !== 9422 || !evidence.report?.pairs)
          throw Error("incomplete");
        if (live) set({ library, evidence });
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [nonce]);
  return { atlas, failed, retry: () => refresh((n) => n + 1) };
}
type State = ReturnType<typeof useAtlas>;
export function Status({ state }: { state: State }) {
  if (state.atlas) return null;
  return (
    <p className="warning" role="status">
      {state.failed ? (
        <>
          Directory and ingredient checks unavailable.{" "}
          <button className="link" onClick={state.retry}>
            Try again
          </button>
        </>
      ) : (
        "Loading directory and interaction evidence…"
      )}
    </p>
  );
}
function Products({
  term,
  list,
  lib,
  add,
  back,
}: {
  term: Term;
  list: Entry[];
  lib: LibraryData;
  add: (d: Drug) => void;
  back: () => void;
}) {
  const [query, find] = useState("");
  const [name, ingredients, route, forms] = term;
  const filtered = [...forms]
    .sort(
      (a, b) =>
        a[2].localeCompare(b[2]) ||
        a[3].localeCompare(b[3], "en", { numeric: true }),
    )
    .filter((p) =>
      (p[1] + " " + p[2] + " " + p[3] + " " + p[0])
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
    );
  return (
    <>
      <button className="link" onClick={back}>
        <ChevronLeft size={15} /> Search results
      </button>
      <h3>{name}</h3>
      <p>{ingredients.map((x) => lib.ingredients[x]).join(" + ")}</p>
      <div className="help">
        Select a product to track on the timeline. Strength describes the
        product. It is not a suggested dose.
      </div>
      {forms.length > 6 && (
        <div className="search">
          <Search size={17} />
          <input
            aria-label="Filter products"
            placeholder="Filter by form, strength or RxCUI"
            value={query}
            onChange={(e) => find(e.target.value)}
          />
        </div>
      )}
      <div className="subheading">
        {filtered.length} products · {route}
      </div>
      {filtered.map((p) => {
        const used = list.some((e) => drugKey(e.drug) === p[0]);
        return (
          <button
            key={p[0]}
            className="row result product"
            disabled={used}
            onClick={() => add(directoryDrug(term, p))}
          >
            <span className="grow">
              <b>
                {p[2]}
                {p[3] && p[3] !== "mixed" ? " · " + p[3] : ""}
              </b>
              <small>{p[1]}</small>
              <small className="meta">
                RxCUI {p[0]} ·{" "}
                {p[4]
                  ? p[4] + " label" + (p[4] === 1 ? "" : "s")
                  : "No direct label"}
                {tabletModel(directoryDrug(term, p)) ? " · Guided match" : ""}
              </small>
            </span>
            {used ? <Check size={16} /> : <Plus size={17} />}
          </button>
        );
      })}
      {!filtered.length && (
        <p>No matching product. Try a different strength or form.</p>
      )}
    </>
  );
}
export function Library({
  state,
  list,
  add,
  initialQuery,
  initialTerm,
}: {
  state: State;
  list: Entry[];
  add: (d: Drug) => void;
  initialQuery: string;
  initialTerm?: Term;
}) {
  const { images } = useHealth();
  const [query, search] = useState(initialQuery);
  const [tab, switchTab] = useState(initialQuery ? "directory" : "guided");
  const [selected, choose] = useState<Term | null>(initialTerm ?? null);
  const [limit, more] = useState(40);
  const lib = state.atlas?.library;
  const q = query.trim().toLowerCase();
  const guided = drugs.filter((d) =>
    (d.name + " " + d.aliases + " " + d.category).toLowerCase().includes(q),
  );
  const terms = useMemo(
    () => (lib ? searchTerms(lib, query) : []),
    [lib, query],
  );
  const toTop = () => document.querySelector("dialog")?.scrollTo(0, 0);
  const dir = tab === "directory" || (tab === "auto" && guided.length === 0);
  if (selected && lib)
    return (
      <Products
        term={selected}
        list={list}
        lib={lib}
        add={add}
        back={() => {
          choose(null);
          toTop();
        }}
      />
    );
  return (
    <>
      <div className="search">
        <Search size={18} />
        <input
          autoFocus
          aria-label="Search medications"
          placeholder="Search by drug or brand name"
          value={query}
          onChange={(e) => {
            search(e.target.value);
            more(40);
            if (tab !== "directory") switchTab("auto");
          }}
        />
      </div>
      <div className="choice">
        <button aria-pressed={!dir} onClick={() => switchTab("guided")}>
          Guided ({guided.length})
        </button>
        <button aria-pressed={dir} onClick={() => switchTab("directory")}>
          RxTerms ({lib ? terms.length.toLocaleString("en-US") : "…"})
        </button>
      </div>
      <Status state={state} />
      {!dir ? (
        <>
          <p>
            Explore kinetic curves and organ effects where available. For a
            specific strength or formulation, open RxTerms.
          </p>
          {guided.map((d) => {
            const used = list.some((m) => m.drug === d);
            return (
              <button
                className="row result"
                key={d.name}
                onClick={() => add(d)}
                disabled={used}
              >
                <Specimen className="medImage" drug={d} images={images} />
                <span className="grow">
                  <b>{d.name}</b>
                  <small>
                    {d.aliases} · {d.category} ·{" "}
                    {d.category === "Investigational"
                      ? "Research only"
                      : d.half
                        ? "Curve + organs"
                        : "Mechanism"}
                  </small>
                </span>
                {used ? <Check size={17} /> : <Plus size={17} />}
              </button>
            );
          })}
          {terms.length > 0 && (
            <button
              className="primary"
              onClick={() => {
                switchTab("directory");
                toTop();
              }}
            >
              See {terms.length.toLocaleString("en-US")} directory entries
            </button>
          )}
          {!guided.length && !terms.length && <p>No matching entries.</p>}
        </>
      ) : (
        <>
          <p>
            Choose an entry for its product options, route, timeline and
            ingredient checks. Products marked Guided match can use a reference
            curve.
          </p>
          {terms.slice(0, limit).map((t) => (
            <button
              className="row result"
              key={t[0]}
              onClick={() => {
                choose(t);
                toTop();
              }}
            >
              <Specimen
                className="medImage"
                drug={directoryDrug(t, t[3][0])}
                images={images}
              />
              <span className="grow">
                <b>{simpleName(t[0])}</b>
                <small>
                  {t[2]} · {t[3].length} product{t[3].length === 1 ? "" : "s"} ·{" "}
                  {t[1].length} ingredient{t[1].length === 1 ? "" : "s"}
                </small>
              </span>
              <ChevronRight size={16} />
            </button>
          ))}
          {!terms.length && lib && (
            <p>No matching entry. Try an ingredient or a brand name.</p>
          )}
          {terms.length > limit && (
            <button className="primary" onClick={() => more(limit + 50)}>
              Show more
            </button>
          )}
        </>
      )}
    </>
  );
}
export function ProductCard({ drug, l }: { drug: Drug; l: LibraryData }) {
  const s = drug.selection!;
  return (
    <div className="productCard">
      <b>{s.display}</b>
      <p>{s.product[1]}</p>
      <small>
        RxCUI {s.product[0]} · {s.product[2]}
      </small>
      <div className="pills">
        {activeNames(drug, l).map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
    </div>
  );
}
export function Pharmacology({
  s,
  lib,
  full = false,
}: {
  s: Selection;
  lib: LibraryData;
  full?: boolean;
}) {
  const refs = lib.classes?.byProduct[s.product[0]];
  if (!refs?.length) return null;
  return (
    <section className="pharmacology">
      <b>{full ? "FDA pharmacologic classifications" : "How it works"}</b>
      {refs.map(([i, position]) => {
        const [id, version, name, category, mechanism, physiology] =
          lib.classes.rows[i];
        return (
          <div key={id + version}>
            {s.ids.length > 1 && <small>{name.toLowerCase()}</small>}
            {!!category.length && (
              <p>
                <span>Class</span> {category.join(" · ")}
              </p>
            )}
            {!!mechanism.length && (
              <p>
                <span>Mechanism</span> {mechanism.join(" · ")}
              </p>
            )}
            {!!physiology.length && (
              <p>
                <span>Physiologic effect</span> {physiology.join(" · ")}
              </p>
            )}
            {full && (
              <small>
                Index {id} · v{version} · linked label #{position + 1}
              </small>
            )}
          </div>
        );
      })}
      {full && (
        <>
          <p>
            These terms describe ingredient classifications. Effects in a
            particular person and the timing of those effects are unknown. Only
            ingredients with a matching classification are listed.
          </p>
          <Link href="https://dailymed.nlm.nih.gov/dailymed/spl-resources-all-indexing-files.cfm">
            DailyMed pharmacologic class index
          </Link>
        </>
      )}
    </section>
  );
}
type LabelIndex = Record<string, [string, string][]>;
let cached: LabelIndex | undefined;
export function Labels({ selection: s }: { selection: Selection }) {
  const [result, set] = useState(cached?.[s.product[0]]);
  const [failed, fail] = useState(false);
  const [limit, more] = useState(8);
  useEffect(() => {
    if (!s.product[4] || result) return;
    let live = true;
    data<LabelIndex>("labels")
      .then((x) => {
        cached = x;
        if (live) set(x[s.product[0]]);
      })
      .catch(() => {
        if (live) fail(true);
      });
    return () => {
      live = false;
    };
  }, [s]);
  if (!s.product[4])
    return (
      <p>
        No direct DailyMed mapping for this product in this snapshot. A name
        search may show other forms.
      </p>
    );
  if (!result)
    return (
      <p>
        {failed
          ? "Label index unavailable. Try the name search below."
          : "Loading versioned label links…"}
      </p>
    );
  return (
    <details className="references">
      <summary>
        {result.length} DailyMed label{result.length === 1 ? "" : "s"}
      </summary>
      <p>
        One product can have several labelers. Check the exact package and
        revision. Links open the current label.
      </p>
      {result.slice(0, limit).map(([id, v], i) => (
        <div key={id + v} className="term">
          <Link href={label(id)}>
            #{i + 1} · Set {id.slice(0, 8)} · mapped version {v}
          </Link>
        </div>
      ))}
      {result.length > limit && (
        <button className="link" onClick={() => more(limit + 20)}>
          More labels
        </button>
      )}
    </details>
  );
}
export function DirectoryStats({
  e,
  atlas,
  now,
  span,
  go,
  open,
}: {
  e: Entry;
  atlas: Atlas;
  now: number;
  span: number;
  go: (t: number) => void;
  open: (s: string) => void;
}) {
  const s = e.drug.selection!;
  const { count, next, previous } = events(e, now);
  const total = events(e, span).count;
  return (
    <>
      <div className="levelTitle">
        <Clock3 size={14} /> Scheduled events
      </div>
      <div className="chartTop row">
        <strong>{count}</strong>
        <small>of {total} in this view</small>
      </div>
      <div className="eventRail" aria-label="Scheduled events on timeline">
        {Array.from({ length: total }, (_, i) => {
          const h = e.start + i * e.repeat;
          return (
            <i
              key={i}
              style={{ left: (h / span) * 100 + "%" }}
              className={h <= now ? "past" : ""}
            />
          );
        })}
        <div style={{ left: (now / span) * 100 + "%" }} />
      </div>
      <div className="ticks">
        <span>0h</span>
        <span>{time(span)}</span>
      </div>
      <div className="stats">
        <div>
          <small>Last event</small>
          <b>{previous === null ? "—" : time(previous)}</b>
        </div>
        <div>
          <small>Next event</small>
          <b>{next === null ? "—" : time(next)}</b>
        </div>
      </div>
      {next !== null && next <= span && (
        <button className="link" onClick={() => go(next)}>
          Jump to event <ChevronRight size={13} />
        </button>
      )}
      <div className="routeNote">
        <b>
          <Route size={16} />
          {s.route} · {s.product[2]}
        </b>
        <p>
          {regionOf(e)
            ? "Subcutaneous journey · " +
              regionOf(e) +
              " view. Site-specific uptake is not estimated."
            : routeText[routeView(s)]}
        </p>
        <small>Event timing only. No concentration estimate.</small>
      </div>
      <div className="pills">
        {activeNames(e.drug, atlas.library).map((n) => (
          <span key={n}>{n}</span>
        ))}
      </div>
      <Pharmacology s={s} lib={atlas.library} />
      <button className="link" onClick={() => open("Model and sources")}>
        Product and label sources <ExternalLink size={14} />
      </button>
    </>
  );
}
export function Related({
  atlas,
  drug,
  browse,
  guide,
}: {
  atlas: Atlas;
  drug: Drug;
  browse: (n: string) => void;
  guide: (d: Drug) => void;
}) {
  const [query, set] = useState("");
  const matches = useMemo(() => {
    const idList = ids(drug);
    const names = atlas.library.ingredients;
    if (!idList.length) return [];
    return Object.keys(names)
      .filter(
        (j) =>
          !idList.includes(j) &&
          idList.some(
            (i) =>
              atlas.evidence.index[pairKey(i, j)] ||
              us.has(pairKey(names[i].toLowerCase(), names[j].toLowerCase())),
          ),
      )
      .map((j) => names[j])
      .sort((a, b) => a.localeCompare(b));
  }, [atlas, drug]);
  const reference = guidedMatch(drug);
  const filtered = matches.filter((x) =>
    x.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <>
      {drug.selection && !tabletModel(drug) && reference && (
        <button className="guidedLink" onClick={() => guide(reference)}>
          <FlaskConical size={16} />
          Explore separate {reference.name} example
        </button>
      )}
      <details className="pairBrowser">
        <summary>
          <Network size={17} />
          <h2>Interaction index</h2>
          <span className="count">{matches.length}</span>
          <ChevronRight size={16} />
        </summary>
        <p className="muted">
          {matches.length
            ? "Related ingredients, including group and indirect evidence. Choose one to find products."
            : "No indexed ingredients for this selection. This does not establish safety."}
        </p>
        {matches.length > 6 && (
          <div className="search compact">
            <Search size={15} />
            <input
              aria-label="Filter related ingredients"
              value={query}
              onChange={(e) => set(e.target.value)}
              placeholder="Find an ingredient"
            />
          </div>
        )}
        {filtered.slice(0, query ? 40 : 6).map((n) => (
          <button key={n} className="row related" onClick={() => browse(n)}>
            <Network size={14} />
            <span className="grow">{n}</span>
            <ChevronRight size={14} />
          </button>
        ))}
        {!filtered.length && query && <small>No indexed match.</small>}
      </details>
    </>
  );
}
function Reference({ row }: { row: EvidenceRow }) {
  const [id, kind, concern, multiple, condition, finding, pubs, topics] = row;
  return (
    <div className="reference">
      <div className="pills">
        <span>{matchKinds[kind]}</span>
        {multiple && <span>Group record</span>}
        {condition && <span>Conditional</span>}
      </div>
      <b>{topics.join(" · ")}</b>
      <p>
        {concern === 1
          ? "The source flags this combination for avoidance in the circumstances it describes."
          : concern === 2
            ? "The source flags precautions for this combination."
            : "The source discusses this combination without recommending specific action in the described context."}
      </p>
      {condition && (
        <small>
          Restricted to particular circumstances. Applicability to this scenario
          is unknown.
        </small>
      )}
      {multiple && (
        <small>Evidence may concern another member of the listed group.</small>
      )}
      {kind === 4 && (
        <small>
          The source relies on indirect evidence. This pair may not have been
          studied directly.
        </small>
      )}
      <details className="references">
        <summary>Source record and references</summary>
        <div lang="nb">
          {condition && <p>{condition}</p>}
          <p>{finding}</p>
        </div>
        <small>Norwegian source text · FEST record {id}</small>
        <Link href={festURL}>FEST 2.5.1 data</Link>
        {pubs.map((p) => (
          <Link key={p} href={"https://pubmed.ncbi.nlm.nih.gov/" + p + "/"}>
            PubMed {p}
          </Link>
        ))}
      </details>
    </div>
  );
}
const title = (d: Drug) =>
  d.selection ? d.selection.display + " · " + d.selection.product[0] : d.name;
function IndexCoverage({ atlas }: { atlas: Atlas }) {
  const { report, index } = atlas.evidence;
  const count = (n: number) => n.toLocaleString("en-US");
  const extra = useMemo(() => {
    const names = new Map(
      Object.entries(atlas.library.ingredients).map(([id, name]) => [
        name.toLowerCase(),
        id,
      ]),
    );
    return [...us.keys()].filter((key) => {
      const [x, y] = key.split(":").map((n) => names.get(n));
      return x && y && !index[pairKey(x, y)];
    }).length;
  }, [atlas, index]);
  return (
    <details className="references">
      <summary>
        How to read the {count(report.pairs + extra)} indexed ingredient pairs
      </summary>
      <p>
        The Norwegian Medical Products Agency’s{" "}
        <Link href={festURL}>FEST snapshot</Link> from {report.date} supplies{" "}
        {count(report.pairs)} pairs.
      </p>
      <p>
        {count(report.studyOrCasePairs)} link to a study or case report, often
        for a drug group. Of these,{" "}
        {count(report.singleSubstanceUnconditionalStudyOrCasePairs)} have a
        record that names only the two substances and lists no special
        condition.
      </p>
      <p>
        {count(report.onlyIndirectPairs)} rely only on indirect evidence in
        FEST. Labels, FDA warnings and research add {count(extra)} more pairs,
        including class warnings.
      </p>
      <p>
        Each pair counts once. Evidence can be limited to certain forms or
        circumstances. English topic tags summarize the original Norwegian text.
        The index is incomplete and has no clinical validation.
      </p>
      <Link href="/credits.txt">Data credits</Link>
    </details>
  );
}
export function Interactions({
  state,
  results,
  drug,
  add,
}: {
  state: State;
  results: Assessment[];
  drug: Drug;
  add: () => void;
}) {
  const count = results.filter(hasEvidence).length;
  const shared = results.filter((p) => p.shared.length).length;
  const [filter, set] = useState(false);
  const { list, explore } = useHealth();
  return (
    <>
      <Status state={state} />
      <p>
        Checks ingredients across products, even when scheduled apart. Dose,
        route, pack schedules and individual risk are not assessed. Findings do
        not change the curves.
      </p>
      {!results.length ? (
        <p>Add a second medication to compare it with {drug.name}.</p>
      ) : (
        <>
          <div className="help">
            {count} of {results.length}{" "}
            {results.length === 1 ? "pair has" : "pairs have"} indexed evidence.{" "}
            {shared > 0 && shared + " share ingredients. "}An unknown result
            never means safe. Ask a pharmacist before combining medicines.
          </div>
          {results.length > 3 && (
            <button className="link" onClick={() => set(!filter)}>
              {filter
                ? "Show all pairs"
                : "Only evidence and shared ingredients"}
            </button>
          )}
          {[...results]
            .sort(
              (a, b) =>
                Number(hasEvidence(b) || !!b.shared.length) -
                Number(hasEvidence(a) || !!a.shared.length),
            )
            .map((p) => {
              if (filter && !hasEvidence(p) && !p.shared.length) return null;
              return (
                <article key={drugKey(p.first) + "|" + drugKey(p.second)}>
                  <b>
                    {title(p.first)} + {title(p.second)}
                  </b>
                  {!!p.shared.length && (
                    <div className="warning">
                      <TriangleAlert size={16} /> Shared ingredient ·{" "}
                      {p.shared.join(", ")}. Check for duplicate exposure.
                    </div>
                  )}
                  {p.note && <p>{p.note}</p>}
                  {explore &&
                    pairRisks(p).map((r, i) => (
                      <div key={i} className="pairInspect">
                        <p>{r.note}</p>
                        <button
                          type="button"
                          onClick={() =>
                            explore(
                              list.findIndex((e) => e.drug === p.first),
                              r.organ,
                            )
                          }
                        >
                          <TriangleAlert size={14} />
                          View risk area · {r.organ}
                        </button>{" "}
                        <Link href={r.source}>Source</Link>
                      </div>
                    ))}
                  {p.study && (
                    <div className="comparison">
                      <small>Acetaminophen peak in the study</small>
                      <div>
                        <span>Baseline</span>
                        <i style={{ width: "100%" }} />
                        <b>100%</b>
                      </div>
                      <div>
                        <span>First dose</span>
                        <i style={{ width: "50%" }} />
                        <b>50%</b>
                      </div>
                      <small>Median time to peak increased by 1 hour.</small>
                    </div>
                  )}
                  {p.source && <Link href={p.source}>Read evidence</Link>}
                  {p.matches.map((m) => (
                    <div key={m.left + "|" + m.right} className="match">
                      <div className="subheading">
                        {m.left} + {m.right}
                      </div>
                      {m.citations
                        .filter((c) => c.source !== p.source)
                        .map((c) => (
                          <div key={c.source + c.note}>
                            <small>
                              Label, class warning or research · applicability
                              varies
                            </small>
                            <p>{c.note}</p>
                            <Link href={c.source}>Read source</Link>
                          </div>
                        ))}
                      {m.rows.map((r) => (
                        <Reference row={r} key={r[0]} />
                      ))}
                    </div>
                  ))}
                  {!hasEvidence(p) && state.atlas && (
                    <p>
                      Unknown · No interaction evidence for this pair in
                      Kinetiq. Safety is undetermined.
                    </p>
                  )}
                  {hasEvidence(p) && p.unknown > 0 && (
                    <small>
                      Unknown for {p.unknown} additional ingredient combination
                      {p.unknown === 1 ? "" : "s"}.
                    </small>
                  )}
                </article>
              );
            })}
        </>
      )}
      {state.atlas && <IndexCoverage atlas={state.atlas} />}
      <button className="primary" onClick={add}>
        Add medication
      </button>
    </>
  );
}
