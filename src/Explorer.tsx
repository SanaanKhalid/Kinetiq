import { DiagnosisBrowser, FormLabel } from "./MedicationDetails";
import { Specimen } from "./Specimen";
import { useHealth } from "./Health";
import { interactionReferences } from "./conditions";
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
  TriangleAlert,
} from "lucide-react";
import { label, type Drug, type Entry } from "./science.ts";
import { deliveryRoute, routeName } from "./delivery";
import {
  activeNames,
  pairRisks,
  tabletModel,
  directoryDrug,
  drugKey,
  festURL,
  guidedMatch,
  hasEvidence,
  ids,
  matchKinds,
  pairKey,
  searchMedications,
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
      data<LibraryData["halfLives"]>("half-lives").catch(() => undefined),
    ])
      .then(([library, evidence, mechanisms, actions, halfLives]) => {
        library.halfLives = halfLives;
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
          Full medication library and ingredient checks unavailable.{" "}
          <button className="link" onClick={state.retry}>
            Try again
          </button>
        </>
      ) : (
        "Loading medications and interaction evidence…"
      )}
    </p>
  );
}
function ExampleChoice({
  drug,
  list,
  add,
}: {
  drug: Drug;
  list: Entry[];
  add: (d: Drug) => void;
}) {
  const { images } = useHealth();
  const used = list.some((e) => drugKey(e.drug) === drugKey(drug));
  return (
    <button className="row result" onClick={() => add(drug)} disabled={used}>
      <Specimen className="medImage" drug={drug} images={images} />
      <span className="grow">
        <b>{drug.name}</b>
        <small>
          {routeName(deliveryRoute(drug))} · {drug.aliases} ·{" "}
          {drug.category === "Investigational"
            ? "Research only"
            : "Sample scenario"}
        </small>
      </span>
      {used ? <Check size={17} /> : <Plus size={17} />}
    </button>
  );
}
function Products({
  term,
  example,
  list,
  lib,
  add,
  back,
}: {
  term: Term;
  example?: Drug;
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
      <h3>
        {simpleName(name)} · {routeName(route)}
      </h3>
      <p>{ingredients.map((x) => lib.ingredients[x]).join(" + ")}</p>
      <div className="help">
        Choose a formulation for the journey. Strength describes the product,
        not a recommended dose.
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
      {example && !query.trim() && (
        <ExampleChoice drug={example} list={list} add={add} />
      )}
      {filtered.map((p) => {
        const used = list.some((e) => drugKey(e.drug) === p[0]);
        const drug = directoryDrug(term, p);
        return (
          <button
            key={p[0]}
            className="row result product"
            disabled={used}
            onClick={() => add(drug)}
          >
            <span className="grow">
              <FormLabel drug={drug} />
              <small className="meta">
                {p[4]
                  ? p[4] + " label" + (p[4] === 1 ? "" : "s")
                  : "No direct label"}
                {tabletModel(drug) ? " · Reference timing available" : ""}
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
  temporary = false,
  state,
  list,
  add,
  initialQuery,
  initialTerm,
}: {
  temporary?: boolean;
  state: State;
  list: Entry[];
  add: (d: Drug, diagnosis?: string) => void;
  initialQuery: string;
  initialTerm?: Term;
}) {
  const { images, advanced } = useHealth();
  const [query, search] = useState(initialQuery);
  const [selected, choose] = useState<Term | null>(initialTerm ?? null);
  const [limit, more] = useState(40);
  const lib = state.atlas?.library;
  const results = useMemo(
    () => searchMedications(lib, query, advanced),
    [lib, query, advanced],
  );
  const toTop = () => document.querySelector("dialog")?.scrollTo(0, 0);
  if (selected && lib)
    return (
      <Products
        term={selected}
        example={results.find((r) => r.term === selected)?.example}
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
          }}
        />
      </div>
      {!temporary && (
        <DiagnosisBrowser
          library={lib}
          advanced={advanced}
          used={(d) => list.some((e) => drugKey(e.drug) === drugKey(d))}
          select={add}
        />
      )}
      <Status state={state} />
      {results.slice(0, limit).map(({ term, example }) => {
        if (!term)
          return (
            <ExampleChoice
              key={example.name}
              drug={example}
              list={list}
              add={add}
            />
          );
        const [name, ingredients, route, products] = term;
        const exampleAvailable =
          example && !list.some((e) => drugKey(e.drug) === drugKey(example));
        const unavailable =
          !exampleAvailable &&
          products.every(([code]) =>
            list.some((e) => drugKey(e.drug) === code),
          );
        return (
          <button
            className="row result"
            key={name}
            disabled={unavailable}
            onClick={() => {
              choose(term);
              toTop();
            }}
          >
            <Specimen
              className="medImage"
              drug={directoryDrug(term, products[0])}
              images={images}
            />
            <span className="grow">
              <b>{example?.name ?? simpleName(name)}</b>
              <small>
                {routeName(route)} · {products.length} product
                {products.length === 1 ? "" : "s"}
                {ingredients.length > 1 &&
                  ` · ${ingredients.length} ingredients`}
              </small>
            </span>
            {unavailable ? <Check size={16} /> : <ChevronRight size={16} />}
          </button>
        );
      })}
      {!results.length && lib && (
        <p role="status">
          No matching medication. Try an ingredient or a brand name.
        </p>
      )}
      {results.length > limit && (
        <button className="primary" onClick={() => more(limit + 50)}>
          Show more
        </button>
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
        RxCUI {s.product[0]}, {s.product[2]}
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
                <span>Class</span> {category.join(", ")}
              </p>
            )}
            {!!mechanism.length && (
              <p>
                <span>Mechanism</span> {mechanism.join(", ")}
              </p>
            )}
            {!!physiology.length && (
              <p>
                <span>Physiologic effect</span> {physiology.join(", ")}
              </p>
            )}
            {full && (
              <small>
                Index {id} v{version}, linked label #{position + 1}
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
            #{i + 1}, Set {id.slice(0, 8)}, mapped version {v}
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
      <b>{topics.join(", ")}</b>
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
        <small>Norwegian source text, FEST record {id}</small>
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
  d.selection ? d.selection.display + ", " + d.selection.product[0] : d.name;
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
  const { list, explore, data, retry } = useHealth();
  const library = state.atlas?.library;
  const searchLabels =
    results.length > 0 && list.some(({ drug }) => drug.selection?.product[4]);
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
          {searchLabels &&
            !data &&
            (data === null ? (
              <p>
                Label text search unavailable.{" "}
                <button onClick={retry}>Retry</button>
              </p>
            ) : (
              <p>Checking label text…</p>
            ))}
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
                      <TriangleAlert size={16} /> Shared ingredient,{" "}
                      {p.shared.join(", ")}. Check for duplicate exposure.
                    </div>
                  )}
                  {p.note && <p>{p.note}</p>}
                  {data &&
                    library &&
                    [p.first, p.second].map((from, i) => {
                      const refs = interactionReferences(
                        from,
                        i ? p.first : p.second,
                        data,
                        library,
                      );
                      if (!refs.length) return null;
                      return (
                        <details key={i} className="labelSources">
                          <summary>
                            {title(from)} · Drug Interactions text matches
                          </summary>
                          <p>
                            Name matches only, not additional warnings. The
                            label may describe no effect or a different
                            formulation. Check the full context; revisions may
                            differ.
                          </p>
                          {refs.map(({ name, source, version }) => (
                            <Link key={name} href={source}>
                              {name} · indexed v{version}
                            </Link>
                          ))}
                        </details>
                      );
                    })}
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
                          View risk area, {r.organ}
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
                              Label, class warning or research, applicability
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
                      Unknown. No interaction evidence for this pair in Kinetiq.
                      Safety is undetermined.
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
