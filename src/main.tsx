import React, { useEffect, useState, useMemo, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Volume2,
  VolumeX,
  Download,
  Activity,
  BookOpen,
  Box,
  ChevronDown,
  ChevronRight,
  CircleHelp,
  ExternalLink,
  Info,
  Network,
  Pause,
  Pencil,
  Play,
  Plus,
  Pill,
  RotateCcw,
  Search,
  ShieldCheck,
  SkipBack,
  Syringe,
  Trash2,
  UserRound,
  X,
  CalendarDays,
  Clock3,
  ArrowUpRight,
  Check,
  ChartSpline,
  ScanHeart,
  SlidersHorizontal,
  StepForward,
} from "lucide-react";
import drugs, {
  openingExample as initial,
  modelRates,
  curveCSV,
  type Profile,
  type Location,
  type Drug,
  type Entry,
  entry,
  makeCurve,
  spans,
  spanLabels,
  inject,
  tones,
} from "./science.ts";
import {
  Library,
  ProductCard,
  Labels,
  DirectoryStats,
  Pharmacology,
  Related,
  Interactions,
  useAtlas,
} from "./Explorer";
import {
  assess,
  pairRisks,
  hasEvidence,
  drugKey,
  guidedMatch,
  routeView,
  tabletModel,
  events,
  type Term,
} from "./atlas.ts";
import { Body, type Mode } from "./Body";
import type { AtlasPart } from "./scene/anatomy";
import "@fontsource-variable/inter/index.css";
import { journeySources, isCapsule, oralForm } from "./journey";
import "./style.css";
import "./experience.css";
import {
  Onboarding,
  RaceField,
  SetupProgress,
  type SetupStep,
} from "./Onboarding";
import { profileFields } from "./setup";
import "./onboarding.css";
import { deliverySources, modelEntry, regionOf, type Region } from "./delivery";
import "./plan.css";
import "./advanced.css";
import "./journeyView.css";
import { HealthProvider, ConditionButton } from "./Health";
import { RememberModel, useModel, type ModelSettings } from "./ModelMemory";
import "./health.css";

const hours = (value: number) =>
  value >= 48 ? +(value / 24).toFixed(1) + " days" : value + " h";
const color = ["#55eddb", "#bf9dff", "#ffb36c", "#7bb8ff", "#fc8fc4"];
const routes = (d: Drug) =>
  d.selection?.route ?? (inject(d) ? "Injection" : "Oral");
function MedIcon({ drug }: { drug: Drug }) {
  const Icon = inject(drug) ? Syringe : Pill;
  return (
    <span className={"symbol " + (inject(drug) ? "inject" : "")}>
      <Icon size={22} />
    </span>
  );
}

function specimen({ drug, dose }: Entry) {
  if (inject(drug)) return "Injection";
  const form = oralForm(drug);
  if (form === "particles") return "Particles";
  if (form === "capsule") return "Capsule";
  return drug.name === "Acetaminophen" && dose === 500 ? "Caplet" : "Tablet";
}

// The model clock can span a year. Keep minute boundaries and delayed
// sample events consistent across the plot, transport and event list.
function clock(h: number) {
  const minutes = Math.floor(h * 60 + 1e-8);
  const hh = String(Math.floor(minutes / 60) % 24).padStart(2, "0");
  const mm = String(minutes % 60).padStart(2, "0");
  return (
    (minutes >= 1440 ? Math.floor(minutes / 1440) + "d " : "") +
    hh +
    "h " +
    mm +
    "m"
  );
}
function Select({
  value,
  onChange,
  label,
  children,
}: {
  value: string | number;
  onChange: (v: string) => void;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div className="select">
      <select
        aria-label={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {children}
      </select>
      <ChevronDown size={15} />
    </div>
  );
}
function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = ref.current!;
    element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="modal">
        <header>
          <h2>{title}</h2>
          <button aria-label="Close" onClick={close}>
            <X />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
function ProfileEditor({
  value,
  apply,
  memory,
}: {
  value: Profile;
  apply: (v: Profile) => void;
  memory: ModelSettings["memory"];
}) {
  const [draft, edit] = useState(value);
  const change = (values: Partial<Profile>) => edit({ ...draft, ...values });
  const [fields, setFields] = useState<Record<string, string>>({});
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        apply(draft);
      }}
    >
      <label>Body model</label>
      <div className="choice">
        {(["Male", "Female"] as const).map((sex) => (
          <button
            key={sex}
            type="button"
            aria-pressed={draft.sex === sex}
            onClick={() => change({ sex })}
          >
            <UserRound size={17} />
            {sex}
          </button>
        ))}
      </div>
      {profileFields.map(([key, title, min, max, unit]) => (
        <div key={key} className="rangeRow">
          <label>
            {title}
            <strong>
              <input
                type="number"
                aria-label={title + " in " + unit}
                required
                min={min}
                max={max}
                step={key === "age" ? 1 : 0.1}
                value={fields[key] ?? draft[key]}
                onChange={(e) => {
                  const value = e.currentTarget.value;
                  setFields({ ...fields, [key]: value });
                  if (e.currentTarget.validity.valid)
                    change({ [key]: Number(value) });
                }}
              />{" "}
              {unit}
            </strong>
          </label>
          <input
            type="range"
            aria-label={title}
            min={min}
            max={max}
            step={key === "age" ? 1 : 0.1}
            value={draft[key]}
            onChange={(e) => {
              setFields({ ...fields, [key]: e.target.value });
              change({ [key]: Number(e.target.value) });
            }}
          />
        </div>
      ))}
      <RaceField value={draft.race} change={(race) => change({ race })} />
      <label>
        Skin tone <small>Surface view</small>
      </label>
      <div className="tones">
        {tones.map((tone, i) => (
          <button
            type="button"
            aria-label={"Skin tone " + (i + 1)}
            key={tone}
            style={{ background: tone }}
            aria-pressed={draft.tone === tone}
            onClick={() => change({ tone })}
          >
            {draft.tone === tone && <Check size={17} />}
          </button>
        ))}
      </div>
      <ConditionButton draft={draft} change={edit} />
      <RememberModel memory={memory} editing />
      <p>
        Height sets the upright scale. Weight approximates body shape and age
        adjusts posture. This is an illustration. Profile settings do not change
        drug curves.
      </p>
      <button className="primary">Apply profile</button>
    </form>
  );
}
function Source({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a href={href} target="_blank" rel="noreferrer">
      {children}
      <ExternalLink size={13} />
    </a>
  );
}
function ModelDetails({ item, span }: { item: Entry; span: number }) {
  const rates = useMemo(() => modelRates(item.drug), [item.drug]);
  if (!rates?.absorption) return null;
  function download() {
    const csv = curveCSV(item, span);
    if (!csv) return;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download =
      "kinetiq-" +
      item.drug.name.toLowerCase().replaceAll(" ", "-") +
      "-illustration.csv";
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  return (
    <details className="parameters">
      <summary>Model parameters &amp; export</summary>
      <div className="stats">
        <div>
          <small>Absorption (kₐ)</small>
          <b>{rates.absorption.toPrecision(3)} h⁻¹</b>
        </div>
        <div>
          <small>Elimination (kₑ)</small>
          <b>{rates.elimination.toPrecision(3)} h⁻¹</b>
        </div>
      </div>
      <p>
        Calculated from the example peak time and half-life. The CSV contains
        the relative curve for this schedule and time window. Individual plasma
        concentrations are unknown.
      </p>
      <button className="link" onClick={download}>
        <Download size={15} />
        Export curve as CSV
      </button>
    </details>
  );
}
function Chart({
  item,
  span,
  now,
  setNow,
  accent,
}: {
  item: Entry;
  span: number;
  now: number;
  setNow: (v: number) => void;
  accent: string;
}) {
  const curve = useMemo(() => makeCurve(item), [item]);
  const { path, max } = useMemo(() => {
    const steps = Math.min(5000, Math.max(330, span * 3));
    // Include dose boundaries and peaks even when the axis spans an entire year.
    const grid = new Set(
      Array.from({ length: steps + 1 }, (_, i) => (i * span) / steps),
    );
    for (let h = item.start; h <= span; h += item.repeat || span + 1) {
      grid.add(h);
      if (h > 0 && !item.drug.peak) grid.add(h - 0.001);
      if (h + item.drug.peak <= span) grid.add(h + item.drug.peak);
    }
    const samples = Array.from(grid).sort((a, b) => a - b);
    const levels = samples.map(curve);
    const max = Math.max(...levels);
    const path = levels
      .map(
        (y, i) =>
          (i ? "L" : "M") +
          ((samples[i] / span) * 300).toFixed(2) +
          " " +
          (100 - (88 * y) / (max || 1)).toFixed(2),
      )
      .join(" ");
    return { path, max };
  }, [curve, span, item]);
  const level = curve(now);
  const x = (now / span) * 300;
  const y = 100 - (88 * level) / (max || 1);
  const [cursor, inspect] = useState<number | null>(null);
  const pointerTime = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return Math.max(
      0,
      Math.min(span, ((e.clientX - rect.left) / rect.width) * span),
    );
  };
  const reading = cursor === null ? null : cursor * span;
  const firstPeak = item.start + item.drug.peak;
  return (
    <div className="chart">
      <div className="row chartTop">
        <strong>
          {level.toFixed(2)}
          <em>×</em>
        </strong>
        <small>reference peak</small>
        {item.drug.peak > 0 &&
          firstPeak <= span &&
          (!item.repeat || item.repeat > item.drug.peak) && (
            <button className="peakLink" onClick={() => setNow(firstPeak)}>
              <ChartSpline size={14} />{" "}
              {item.repeat ? "First peak" : "Go to peak"}
            </button>
          )}
      </div>
      <div className="chartPlot">
        <span className="plotScale" aria-hidden="true">
          <span>{(max || 1).toFixed(2)}×</span>
          <span>{((max || 1) / 2).toFixed(2)}×</span>
          <span>0</span>
        </span>
        <svg
          viewBox="0 0 300 106"
          preserveAspectRatio="none"
          onPointerDown={(e) => {
            if (e.button !== 0) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            inspect(null);
            setNow(pointerTime(e));
          }}
          onPointerMove={(e) => {
            if (e.currentTarget.hasPointerCapture(e.pointerId))
              setNow(pointerTime(e));
            else if (e.pointerType === "mouse") inspect(pointerTime(e) / span);
          }}
          onPointerLeave={() => inspect(null)}
          onPointerCancel={() => inspect(null)}
          role="slider"
          tabIndex={0}
          aria-label={
            (item.drug.peak ? "Relative plasma level" : "Illustrative decay") +
            " over time"
          }
          aria-valuemin={0}
          aria-valuemax={span}
          aria-valuenow={now}
          aria-valuetext={
            clock(now) + ", " + level.toFixed(2) + " times the reference peak"
          }
          onKeyDown={(e) => {
            const step = e.shiftKey ? span / 10 : span / 100;
            const keys: Record<string, number> = {
              ArrowRight: now + step,
              ArrowUp: now + step,
              ArrowLeft: now - step,
              ArrowDown: now - step,
              Home: 0,
              End: span,
            };
            if (!Object.hasOwn(keys, e.key)) return;
            e.preventDefault();
            inspect(null);
            setNow(Math.min(span, Math.max(0, keys[e.key])));
          }}
        >
          <defs>
            <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
              <stop stopColor={accent} stopOpacity=".36" />
              <stop offset="1" stopColor={accent} stopOpacity=".025" />
            </linearGradient>
          </defs>
          {[12, 34, 56, 78, 100].map((h) => (
            <path
              key={h}
              stroke="#8eb6d84d"
              strokeDasharray={h === 100 ? undefined : "3 4"}
              d={"M0 " + h + "H300"}
            />
          ))}
          <path d={path + " L300 100H0Z"} fill="url(#area)" />
          <path
            d={path}
            fill="none"
            stroke={accent}
            strokeWidth="2.4"
            vectorEffect="non-scaling-stroke"
            strokeLinejoin="round"
          />
          <path d={"M" + x + " 4V100"} stroke={accent} strokeDasharray="3 3" />
          {cursor !== null && (
            <path
              d={"M" + cursor * 300 + " 4V100"}
              stroke="#d6edff"
              strokeDasharray="3 3"
            />
          )}
        </svg>
        <i
          aria-hidden="true"
          className="plotCursor"
          style={{
            left: x / 3 + "%",
            top: (y / 106) * 100 + "%",
            color: accent,
          }}
        />
        {cursor !== null && reading !== null && (
          <span
            className="plotTip"
            style={{ left: "clamp(72px," + cursor * 100 + "%,100% - 72px)" }}
          >
            {clock(reading)} · {curve(reading).toFixed(2)}×
          </span>
        )}
      </div>
      <div className="ticks">{ticks(span, 4)}</div>
    </div>
  );
}
function ticks(span: number, n: number) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const amount = (i / n) * span;
    return (
      <span key={i}>
        {i === 0
          ? "0"
          : span === 24
            ? amount + "h"
            : span === 672
              ? +(amount / 168).toFixed(1) + "w"
              : +(amount / 24).toFixed(1) + "d"}
      </span>
    );
  });
}
function App() {
  const state = useAtlas();
  const [setup, setSetup] = useState<SetupStep | null>("medication");
  const [adding, setAdding] = useState(false);
  const [selectedTerm, setSelectedTerm] = useState<Term>();
  const [advanced, setAdvanced] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const [audio, setAudio] = useState(false);
  const toggleAudio = () => setAudio((v) => !v);
  const [searchFor, initialSearch] = useState("");
  const model = useModel();
  const { profile } = model;
  const [list, assign] = useState<Entry[]>([initial]);
  const [index, pick] = useState(0);
  const [mode, setMode] = useState<Mode>("Anatomy");
  const [focus, select] = useState<AtlasPart | null>(null);
  const [pane, setPane] = useState<"model" | "plan" | "insights">("model");
  const [now, move] = useState(0);
  const [span, horizon] = useState(24);
  const [playing, play] = useState(false);
  const [speed, pace] = useState(1);
  const [dialog, show] = useState("");
  const [thumbs, images] = useState<Record<string, string>>({});
  const [resetId, reload] = useState(0);
  const [changes, edit] = useState<Entry>(initial);
  const [replace, swap] = useState(false);
  const [solo, startSolo] = useState(false);
  const item = list[index];
  const drug = item.drug;
  const viewItem = useMemo(() => {
    const ref = tabletModel(drug);
    if (!ref || (item.repeat && item.repeat !== ref.drug.interval)) return item;
    return { ...item, ...ref };
  }, [item, drug]);
  const example = viewItem.drug;
  const { next } = events(item, now);
  const eventCount = events(item, span).count;
  const peptide =
    drug.selection?.route === "Injectable" ? guidedMatch(drug) : undefined;
  const sites = Object.keys(example.sites) as Location[];
  const interactions = useMemo(
    () => assess(list, state.atlas),
    [list, state.atlas],
  );
  const known = interactions.filter(
    (p) => hasEvidence(p) || p.shared.length > 0,
  ).length;
  const curve = useMemo(() => makeCurve(viewItem), [viewItem]);
  const active = now >= item.start;
  const level = active && example.half === 0 ? 1 : curve(now);
  useEffect(() => {
    document.querySelector(".rightPanel")?.scrollTo(0, 0);
    document
      .querySelector(".medCard.current")
      ?.scrollIntoView({ block: "nearest" });
  }, [drug]);
  function seek(value: number) {
    move(value);
    play(false);
  }
  function open(name: string) {
    show(name);
    play(false);
  }
  function choose(i: number) {
    pick(i);
    select(null);
    setMode("Anatomy");
  }
  function switchMedication(d: Drug, preserveSite = false) {
    const value = modelEntry(d);
    if (preserveSite && item.site) value.site = item.site;
    assign(list.map((e, i) => (i === index ? value : e)));
    choose(index);
    seek(0);
    const duration = (tabletModel(d)?.drug ?? d).half >= 13 ? 168 : 24;
    horizon(list.length > 1 ? Math.max(span, duration) : duration);
    show("");
  }
  function selectExample(d: Drug) {
    if (adding) {
      assign([...list, modelEntry(d)]);
      choose(list.length);
      seek(0);
      if ((tabletModel(d)?.drug ?? d).half >= 13) horizon(Math.max(168, span));
      setAdding(false);
      show("");
    } else switchMedication(d);
    setSetup("route");
  }
  function editJourney(addNew = false) {
    play(false);
    choose(index);
    setAdding(addNew);
    setSetup(addNew ? "medication" : "route");
    show("");
  }
  function locate(site: Region) {
    assign(list.map((e, i) => (i === index ? { ...e, site } : e)));
  }
  function prepare(d: Drug) {
    play(false);
    const newEntry = entry(d);
    edit(newEntry);
    show("Medication settings");
  }
  function add() {
    initialSearch("");
    swap(false);
    startSolo(false);
    open("Medication library");
  }
  function apply() {
    if (solo && !replace) {
      assign([changes]);
      choose(0);
    } else if (replace) {
      if (drug !== changes.drug) select(null);
      assign(list.map((e, i) => (i === index ? changes : e)));
    } else {
      assign([...list, changes]);
      choose(list.length);
    }
    const profile = tabletModel(changes.drug)?.drug ?? changes.drug;
    const length = profile.half > 0 && profile.half < 13 ? 24 : 168;
    const newSpan = spans.find((s) => s >= changes.start + length) ?? 8760;
    horizon(newSpan);
    seek(Math.min(newSpan, changes.start + (profile.peak || 1) * 0.75));
    show("");
  }
  function reset() {
    model.reset();
    assign([initial]);
    choose(0);
    seek(0);
    horizon(24);
    pace(1);
    setPane("model");
    reload((i) => i + 1);
    show("");
  }
  useEffect(() => {
    if (!playing) return;
    let previous = performance.now();
    const timer = setInterval(() => {
      const t = performance.now();
      const delta = ((t - previous) / 24000) * speed * span;
      previous = t;
      move((h) => Math.min(h + delta, span));
    }, 40);
    return () => clearInterval(timer);
  }, [playing, speed, span]);
  useEffect(() => {
    if (now >= span) play(false);
  }, [now, span]);
  const chooseOrgan = (s: Location | null) => {
    select(s === focus ? null : s);
    setMode("Anatomy");
    setPane("model");
  };
  const ui = (
    <div
      className={
        "app " +
        (advanced ? "advanced" : "simple") +
        (overlay ? " overlay" : "") +
        (setup ? " settingUp" : "") +
        (setup === "route" ? " planningRoute" : "")
      }
    >
      <header className="top" inert={overlay}>
        <div className="brand">
          <img src="/mark.svg" alt="" />
          Kinetiq
        </div>
        {setup && <SetupProgress step={setup} />}
        <nav>
          <button
            className="selected"
            onClick={() => {
              show("");
              setPane("model");
              document
                .querySelector(".stage")
                ?.scrollIntoView({ block: "nearest" });
            }}
          >
            <Box />
            Simulator
          </button>
          <button onClick={advanced ? add : () => open("Change medication")}>
            <BookOpen />
            Drug library
          </button>
          <button onClick={() => open("Interactions")}>
            <Network />
            Interactions{known > 0 && <span className="count">{known}</span>}
          </button>
        </nav>
        <div className="rightActions">
          <button
            className="advancedToggle"
            role="switch"
            aria-checked={advanced}
            aria-label="Advanced mode"
            onClick={() => {
              play(false);
              select(null);
              setSetup(null);
              if (!model.memory.complete) model.apply(profile);
              setAdding(false);
              setPane("model");
              setAdvanced(!advanced);
            }}
          >
            Advanced<span> mode</span>
            <i />
          </button>
          {!setup && !advanced && (
            <button
              aria-label="Edit model profile"
              title="Edit model profile"
              onClick={() => open("Edit model profile")}
            >
              <UserRound />
            </button>
          )}
          <button
            aria-label={audio ? "Mute sound" : "Enable sound"}
            title={audio ? "Mute sound" : "Enable sound"}
            onClick={toggleAudio}
          >
            {audio ? <Volume2 /> : <VolumeX />}
          </button>
          <button
            onClick={() => open("How it works")}
            aria-label="How it works"
          >
            <CircleHelp />
          </button>
          {advanced && (
            <button
              className="reset"
              onClick={() => open("Reset simulation")}
              aria-label="Reset"
            >
              <RotateCcw />
              <span>Reset</span>
            </button>
          )}
        </div>
      </header>
      <main data-pane={pane}>
        {advanced && (
          <aside
            className="leftPanel"
            aria-label="Simulation plan"
            inert={overlay}
          >
            <section>
              <div className="row sectionTitle">
                <h2>Model profile</h2>
                <button
                  className="edit"
                  onClick={() => open("Edit model profile")}
                >
                  <Pencil size={14} />
                  Edit
                </button>
              </div>
              <div className="profile row">
                <div className="portrait">
                  <UserRound size={25} />
                </div>
                <div>
                  <b>
                    {profile.sex}, {profile.age} years
                  </b>
                  <span>
                    {profile.height} cm <i /> {profile.weight} kg
                  </span>
                  {profile.race !== "Unspecified" && (
                    <small>{profile.race}</small>
                  )}
                </div>
              </div>
              <ConditionButton />
            </section>
            <section className="medSection">
              <div className="row sectionTitle">
                <h2>Medications</h2>
                <span className="count">{list.length}</span>
              </div>
              {list.map((e, i) => (
                <div
                  key={drugKey(e.drug)}
                  className={"medCard " + (i === index ? "current" : "")}
                  style={
                    {
                      "--drug-color": color[i % color.length],
                    } as React.CSSProperties
                  }
                >
                  <button
                    className="row medTop"
                    aria-label={"Select " + e.drug.name}
                    aria-pressed={i === index}
                    onClick={() => choose(i)}
                  >
                    {thumbs[specimen(e)] ? (
                      <img
                        className="medImage"
                        src={thumbs[specimen(e)]}
                        alt=""
                      />
                    ) : (
                      <MedIcon drug={e.drug} />
                    )}
                    <span className="grow">
                      <b>{e.drug.name}</b>
                      <small>
                        {e.drug.category === "Investigational"
                          ? "Investigational"
                          : e.drug.selection
                            ? e.drug.selection.route +
                              " · " +
                              e.drug.selection.product[3] +
                              " · " +
                              e.drug.selection.product[0]
                            : routes(e.drug) + " · " + e.drug.category}
                      </small>
                    </span>
                    <span
                      className="dot"
                      style={{ background: color[i % color.length] }}
                    />
                  </button>
                  {index === i ? (
                    <>
                      {e.drug.selection ? (
                        <div className="schedule">
                          <label>Example timing</label>
                          <Select
                            label="Frequency"
                            value={e.repeat}
                            onChange={(v) =>
                              assign(
                                list.map((a) =>
                                  a === e ? { ...a, repeat: +v } : a,
                                ),
                              )
                            }
                          >
                            <option value="0">Once</option>
                            <option value="24">Daily</option>
                            <option value="168">Weekly</option>
                          </Select>
                        </div>
                      ) : (
                        <div className="row fields">
                          <div>
                            <label>Dose</label>
                            {e.drug.doses.length > 1 ? (
                              <Select
                                label="Dose"
                                value={e.dose}
                                onChange={(v) =>
                                  assign(
                                    list.map((a) =>
                                      a === e ? { ...a, dose: +v } : a,
                                    ),
                                  )
                                }
                              >
                                {e.drug.doses.map((v) => (
                                  <option key={v} value={v}>
                                    {v} {e.drug.unit ?? "mg"}
                                  </option>
                                ))}
                              </Select>
                            ) : (
                              <b>
                                {e.drug.doses.length
                                  ? e.dose + " " + (e.drug.unit ?? "mg")
                                  : e.drug.half
                                    ? "Study"
                                    : "N/A"}
                              </b>
                            )}
                          </div>
                          <div>
                            <label>Frequency</label>
                            {e.drug.interval && e.drug.doses.length ? (
                              <Select
                                label="Frequency"
                                value={e.repeat}
                                onChange={(v) =>
                                  assign(
                                    list.map((a) =>
                                      a === e ? { ...a, repeat: +v } : a,
                                    ),
                                  )
                                }
                              >
                                <option value={e.drug.interval}>
                                  {e.drug.interval === 168 ? "Weekly" : "Daily"}
                                </option>
                                <option value={0}>Once</option>
                              </Select>
                            ) : (
                              <b>
                                {e.repeat
                                  ? "Weekly"
                                  : e.drug.half
                                    ? "Once"
                                    : "N/A"}
                              </b>
                            )}
                          </div>
                        </div>
                      )}
                      <div className="row settings">
                        <button
                          onClick={() => {
                            swap(true);
                            edit(item);
                            open("Medication settings");
                          }}
                        >
                          <Clock3 size={14} />
                          Starts at {clock(e.start)} <ChevronRight size={14} />
                        </button>
                        {list.length > 1 && (
                          <button
                            aria-label={"Remove " + e.drug.name}
                            onClick={() => {
                              assign(list.filter((a) => a !== e));
                              choose(0);
                            }}
                          >
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </>
                  ) : (
                    <small className="condensed">
                      {e.drug.doses.length
                        ? e.dose + " " + (e.drug.unit ?? "mg") + " · "
                        : ""}
                      {clock(e.start)} start
                    </small>
                  )}
                </div>
              ))}
              <button className="add" onClick={add}>
                <Plus size={17} />
                Add medication
              </button>
              {list.length > 1 && (
                <button
                  className="check row"
                  onClick={() => open("Interactions")}
                >
                  <Network size={17} />
                  {known
                    ? known +
                      (known === 1 ? " pair to review" : " pairs to review")
                    : "Review unknown pairs"}{" "}
                  <ChevronRight size={16} />
                </button>
              )}
            </section>
            {state.atlas && (
              <section className="interactionIndex">
                <Related
                  key={drugKey(drug)}
                  atlas={state.atlas}
                  drug={drug}
                  browse={(n) => {
                    add();
                    initialSearch(n);
                  }}
                  guide={(d) => {
                    const found = list.findIndex((x) => x.drug === d);
                    if (found !== -1) {
                      choose(found);
                      return;
                    }
                    swap(false);
                    startSolo(false);
                    prepare(d);
                  }}
                />
              </section>
            )}
            <div className="asideNote">
              <ShieldCheck size={19} />
              <div>
                <b>For education only</b>
                <p>
                  Use sample profiles to explore how medicines work. Consult a
                  pharmacist for personal advice.
                </p>
              </div>
            </div>
          </aside>
        )}
        <Body
          key={resetId}
          setup={
            setup
              ? (start, status) => (
                  <Onboarding
                    step={setup}
                    model={model}
                    adding={adding}
                    plan={{
                      list,
                      index,
                      known,
                      libraryFailed: state.failed,
                      choose,
                      locate,
                      change: (d) => switchMedication(d, true),
                      add: () => editJourney(true),
                      checks: () => open("Interactions"),
                      remove: () => {
                        assign(list.filter((_, i) => i !== index));
                        choose(Math.max(0, index - 1));
                      },
                      next: () => {
                        choose(0);
                        setSetup("profile");
                      },
                    }}
                    drug={drug}
                    select={selectExample}
                    browse={(query, term) => {
                      initialSearch(query);
                      setSelectedTerm(term);
                      open("Select medication");
                    }}
                    library={state.atlas?.library}
                    images={thumbs}
                    back={() => {
                      setAdding(false);
                      setSetup(setup === "route" ? "medication" : "route");
                    }}
                    start={() => {
                      setSetup(null);
                      start();
                    }}
                    status={status}
                  />
                )
              : undefined
          }
          site={regionOf(item)}
          planning={setup === "route"}
          locate={locate}
          playlist={{ list, index, choose }}
          editJourney={editJourney}
          pause={() => play(false)}
          simple={!advanced}
          name={drug.name}
          drug={example}
          form={
            drug.selection?.product[2] ??
            (inject(drug)
              ? "Injection"
              : isCapsule(drug)
                ? "Oral capsule"
                : "Oral tablet")
          }
          dose={
            drug.selection?.product[3] ??
            (drug.doses.length ? item.dose + " " + (drug.unit ?? "mg") : "")
          }
          library={state.atlas?.library}
          images={thumbs}
          sources={() => open("Model and sources")}
          overlay={setOverlay}
          {...{ audio, toggleAudio }}
          directory={
            example.selection ? routeView(example.selection) : undefined
          }
          {...{ profile, mode, sites, focus, level, setMode, select }}
          active={playing && active}
          elapsed={now - item.start}
          oral={!inject(drug)}
          thumbs={images}
        />
        {advanced && (
          <aside
            className="rightPanel"
            aria-label="Simulation insights"
            inert={overlay}
          >
            <section>
              <div className="row sectionTitle">
                <h2>Simulation insights</h2>
                <Activity size={20} />
              </div>
              <div className="drugName">
                <i
                  className="dot"
                  style={{ background: color[index % color.length] }}
                />
                {drug.name}
              </div>
              {item.start > span && (
                <button
                  className="guidedLink extendWindow"
                  onClick={() => {
                    horizon(
                      spans.find((s) => s > item.start) ??
                        spans[spans.length - 1],
                    );
                    seek(item.start);
                  }}
                >
                  <Clock3 size={16} />
                  <span>
                    Starts after this window. Show the first event at{" "}
                    {clock(item.start)}.
                  </span>
                  <ChevronRight size={15} />
                </button>
              )}
              {example.selection && state.atlas ? (
                <DirectoryStats
                  e={item}
                  atlas={state.atlas}
                  now={now}
                  span={span}
                  go={seek}
                  open={open}
                />
              ) : example.half > 0 ? (
                <>
                  {drug.selection && (
                    <small className="curveNotice">
                      Guided match · one {viewItem.dose} {example.unit ?? "mg"}{" "}
                      unit per example event
                    </small>
                  )}
                  <div className="levelTitle">
                    {example.peak
                      ? "Relative plasma level"
                      : "Illustrative decay"}
                    <button
                      aria-label="How the model works"
                      onClick={() => open("Model and sources")}
                    >
                      <Info size={14} />
                    </button>
                  </div>
                  <Chart
                    key={drugKey(drug)}
                    item={viewItem}
                    span={span}
                    now={now}
                    setNow={seek}
                    accent={color[index % color.length]}
                  />
                  <div className="stats">
                    <div>
                      <small>Half-life</small>
                      <b>~{hours(example.half)}</b>
                    </div>
                    <div>
                      <small>{example.peak ? "Time to peak" : "Status"}</small>
                      <b>
                        {example.peak
                          ? "~" + hours(example.peak)
                          : "In research"}
                      </b>
                    </div>
                  </div>
                  <ModelDetails item={viewItem} span={span} />
                </>
              ) : (
                <p>
                  Mechanism and interaction notes only. This entry has no
                  exposure curve.
                </p>
              )}
            </section>
            {(profile.conditions.length > 0 ||
              interactions.some(
                (p) =>
                  (p.first === drug || p.second === drug) &&
                  pairRisks(p).length,
              )) && (
              <section>
                <h2>Condition review</h2>
                <ConditionButton variant="insights" />
              </section>
            )}
            {!example.selection && (
              <section className="sites">
                <div className="row sectionTitle">
                  <h2>Organ activity</h2>
                  <ScanHeart size={19} />
                </div>
                {sites.map((site) => (
                  <button
                    key={site}
                    className={
                      "row organ " + (focus === site ? "highlight" : "")
                    }
                    onClick={() => chooseOrgan(site)}
                    aria-pressed={focus === site}
                  >
                    <span className="organPic">
                      {thumbs[site] ? (
                        <img src={thumbs[site]} alt="" />
                      ) : (
                        <Activity />
                      )}
                    </span>
                    <span className="grow">
                      <b>{site}</b>
                      <small>{example.sites[site]}</small>
                    </span>
                    <ChevronRight size={16} />
                  </button>
                ))}
                <button
                  className="link"
                  onClick={() => open("Model and sources")}
                >
                  Model and sources <ArrowUpRight size={16} />
                </button>
              </section>
            )}
          </aside>
        )}
        {advanced && (
          <div
            className="paneSwitch"
            role="group"
            aria-label="Advanced views"
            inert={overlay}
          >
            <button
              aria-pressed={pane === "plan"}
              onClick={() => setPane("plan")}
            >
              <SlidersHorizontal size={16} /> Plan
            </button>
            <button
              aria-pressed={pane === "model"}
              onClick={() => setPane("model")}
            >
              <Box size={16} /> 3D model
            </button>
            <button
              aria-pressed={pane === "insights"}
              onClick={() => setPane("insights")}
            >
              <Activity size={16} /> Insights
            </button>
          </div>
        )}
      </main>
      {advanced && (
        <footer inert={overlay}>
          <div className="row playback">
            <button aria-label="Rewind" onClick={() => seek(0)}>
              <SkipBack size={17} fill="currentColor" />
            </button>
            <button
              className="play"
              aria-label={playing ? "Pause" : "Play"}
              onClick={() => {
                if (now >= span) move(0);
                play(!playing);
              }}
            >
              {playing ? (
                <Pause size={19} fill="currentColor" />
              ) : (
                <Play size={19} fill="currentColor" />
              )}
            </button>
            <button
              aria-label="Next scheduled event"
              title={
                next !== null && next <= span
                  ? "Next event at " + clock(next)
                  : "No later event in this window"
              }
              disabled={next === null || next > span}
              onClick={() => next !== null && next <= span && seek(next)}
            >
              <StepForward size={17} fill="currentColor" />
            </button>
            <Select label="Speed" value={speed} onChange={(v) => pace(+v)}>
              {[0.25, 0.5, 1, 2, 4].map((v) => (
                <option key={v} value={v}>
                  {v}×
                </option>
              ))}
            </Select>
          </div>
          <div className="timeline">
            <div className="row timelineSummary">
              <b>Simulation timeline</b>
              <i
                className="dot"
                style={{ background: color[index % color.length] }}
              />
              <span>{drug.name}</span>
              <strong>{clock(now)}</strong>
            </div>
            <div className="timeTrack">
              <input
                type="range"
                min={0}
                max={span}
                step={0.01}
                value={now}
                aria-label="Simulation time in hours"
                aria-valuetext={clock(now)}
                onChange={(e) => seek(+e.target.value)}
                style={{
                  background:
                    "linear-gradient(90deg,#55eddb " +
                    (now / span) * 100 +
                    "%,#304561 0%) center / 100% 4px no-repeat",
                }}
              />
              {eventCount > 0 && eventCount <= 52 && (
                <div className="eventTicks" aria-hidden="true">
                  {Array.from({ length: eventCount }, (_, i) => (
                    <i
                      key={i}
                      style={{
                        left:
                          ((item.start + i * item.repeat) / span) * 100 + "%",
                        background: color[index % color.length],
                      }}
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="ticks">
              {ticks(span, span === 168 ? 7 : span === 24 ? 6 : 4)}
            </div>
          </div>
          <div className="duration">
            <CalendarDays size={17} />
            <Select
              label="Duration"
              value={span}
              onChange={(v) => {
                horizon(+v);
                seek(Math.min(+v, now));
              }}
            >
              {spans.map((s, i) => (
                <option value={s} key={s}>
                  {spanLabels[i]}
                </option>
              ))}
            </Select>
          </div>
        </footer>
      )}
      {dialog && (
        <Dialog key={dialog} title={dialog} close={() => show("")}>
          {dialog === "Edit model profile" && (
            <ProfileEditor
              value={profile}
              memory={model.memory}
              apply={(p) => {
                model.apply(p);
                select(null);
                if (p.tone !== profile.tone) setMode("Surface");
                show("");
              }}
            />
          )}
          {dialog === "Select medication" && (
            <Library
              state={state}
              list={adding ? list : list.filter((_, i) => i !== index)}
              add={selectExample}
              initialQuery={searchFor}
              initialTerm={selectedTerm}
            />
          )}
          {dialog === "Change medication" && (
            <>
              {list.length > 1 && (
                <>
                  <h3>In this scenario</h3>
                  {list.map((item, i) => (
                    <button
                      className="row result"
                      key={drugKey(item.drug)}
                      onClick={() => {
                        choose(i);
                        show("");
                      }}
                    >
                      <MedIcon drug={item.drug} />
                      <span className="grow">{item.drug.name}</span>
                      {i === index && <Check size={18} />}
                    </button>
                  ))}
                  <h3>Replace {drug.name}</h3>
                </>
              )}
              <Library
                state={state}
                list={list}
                add={selectExample}
                initialQuery=""
              />
            </>
          )}
          {dialog === "Medication library" && (
            <Library
              state={state}
              initialQuery={searchFor}
              list={list}
              add={prepare}
            />
          )}
          {dialog === "Medication settings" && (
            <>
              <div className="row result">
                <MedIcon drug={changes.drug} />
                <div>
                  <b>{changes.drug.name}</b>
                  <small>
                    {changes.drug.category} · {routes(changes.drug)}
                  </small>
                </div>
              </div>
              {changes.drug.selection && state.atlas && (
                <>
                  <ProductCard drug={changes.drug} l={state.atlas.library} />
                  <label>Example timing</label>
                  <Select
                    label="Repeat"
                    value={changes.repeat}
                    onChange={(v) => edit({ ...changes, repeat: +v })}
                  >
                    <option value="0">Once</option>
                    <option value="24">Daily</option>
                    <option value="168">Weekly</option>
                  </Select>
                  <p>
                    Track schedule events and check ingredients. These intervals
                    are for illustration only.{" "}
                    {tabletModel(changes.drug)
                      ? "A reference curve is available for matching sample schedules."
                      : "This product has no matching concentration curve."}
                  </p>
                </>
              )}
              {changes.drug.category === "Investigational" && (
                <p>
                  Investigational compound. The research illustration uses a
                  six-day half-life and arbitrary units. Doses, absorption and
                  interactions are unmodeled.
                </p>
              )}
              {changes.drug.doses.length > 0 && (
                <>
                  <label>Example dose</label>
                  <Select
                    value={changes.dose}
                    label="Example dose"
                    onChange={(v) => edit({ ...changes, dose: +v })}
                  >
                    {changes.drug.doses.map((v) => (
                      <option value={v} key={v}>
                        {v} {changes.drug.unit ?? "mg"}
                      </option>
                    ))}
                  </Select>
                  <label>Frequency</label>
                  <Select
                    label="Repeat"
                    value={changes.repeat}
                    onChange={(v) => edit({ ...changes, repeat: +v })}
                  >
                    <option value="0">Once</option>
                    {changes.drug.interval > 0 && (
                      <option value={changes.drug.interval}>
                        {changes.drug.interval === 168 ? "Weekly" : "Daily"}
                      </option>
                    )}
                  </Select>
                </>
              )}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  apply();
                }}
              >
                <label htmlFor="start">
                  Start time in hours from the beginning
                </label>
                <input
                  id="start"
                  className="race"
                  type="number"
                  required
                  min={0}
                  max={8759}
                  step={0.5}
                  value={changes.start}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => edit({ ...changes, start: +e.target.value })}
                />
                {!replace && (
                  <label className="solo">
                    <input
                      type="checkbox"
                      checked={solo}
                      onChange={(event) => startSolo(event.target.checked)}
                    />
                    Start a new scenario with only this medication
                  </label>
                )}
                <p>
                  Sample schedules illustrate timing. Check the Interactions tab
                  for documented pair effects.
                </p>
                <button className="primary">
                  {replace
                    ? "Save changes"
                    : solo
                      ? "Start new scenario"
                      : "Add to simulation"}
                </button>
              </form>
            </>
          )}
          {dialog === "Interactions" && (
            <>
              <ConditionButton />
              <Interactions
                state={state}
                results={interactions}
                drug={drug}
                add={advanced ? add : () => editJourney(true)}
              />
            </>
          )}
          {dialog === "Model and sources" && (
            <>
              {drug.selection && state.atlas ? (
                <>
                  <ProductCard drug={drug} l={state.atlas.library} />
                  <p>
                    RxTerms, December 2026. Scheduled markers are illustrative.
                    A label match alone does not establish an interaction or a
                    kinetic model.
                  </p>
                  {example !== drug && (
                    <>
                      <h3>{example.name} reference curve</h3>
                      <p>
                        This illustrative curve uses one {viewItem.dose}{" "}
                        {example.unit ?? "mg"} unit per event. The ingredient,
                        form and amount match a guided example. Specific
                        manufacturers and individuals can differ. One reference
                        peak corresponds to {example.doses[0]}{" "}
                        {example.unit ?? "mg"} in the simplified model. Changing
                        the schedule can switch to event tracking only.
                      </p>
                      <Source href={example.source}>
                        Reference study or label
                      </Source>
                    </>
                  )}
                  {peptide?.category === "Peptide" && (
                    <>
                      <p>
                        The tour uses the {peptide.name} injection example. The
                        schedule tracks events only.
                      </p>
                      <Source href={peptide.source}>
                        {peptide.name} reference label
                      </Source>
                    </>
                  )}
                  <Pharmacology
                    full
                    s={drug.selection}
                    lib={state.atlas.library}
                  />
                  <Labels key={drugKey(drug)} selection={drug.selection} />
                  <div className="term">
                    <Source href={drug.source}>Search DailyMed by name</Source>
                  </div>
                  <Source href="https://lhncbc.nlm.nih.gov/MOR/RxTerms/">
                    RxTerms data
                  </Source>
                </>
              ) : (
                <>
                  <h3>{drug.name}</h3>
                  <p>
                    {drug.half === 0
                      ? "Mechanism only."
                      : drug.peak
                        ? "A simplified model estimates absorption and elimination with a representative peak time and half-life. 1× is the estimated peak of one " +
                          (drug.name === "Semaglutide" ? 1 : drug.doses[0]) +
                          " " +
                          (drug.unit ?? "mg") +
                          " dose. Repeated doses add together."
                        : "Investigational. An exponential illustration assumes instant input of one arbitrary unit each week. Real absorption is unknown here."}
                  </p>
                  {drug.name === "Acetaminophen" && (
                    <p>
                      Timing comes from a small study of a 1,000 mg tablet in
                      eight adult men. The illustrative amounts here assume
                      linear scaling.
                    </p>
                  )}
                  <p>
                    Curves are independent teaching examples. Organ colors show
                    relevant sites. They cannot quantify tissue exposure,
                    predict outcomes or establish safety.
                  </p>
                  <Source href={drug.source}>Medication evidence</Source>
                  {drug.pdb && (
                    <>
                      <h3>Receptor structures</h3>
                      <p>
                        Open the experimental 3D structures in the Protein Data
                        Bank.
                      </p>
                      {drug.pdb.map((id, i) => (
                        <div key={id} className="term">
                          <Source href={"https://www.rcsb.org/3d-view/" + id}>
                            {["GLP-1", "GIP", "Glucagon"][i]} receptor · {id}
                          </Source>
                        </div>
                      ))}
                    </>
                  )}
                  {drug.category === "Investigational" && (
                    <Source href="https://www.fda.gov/drugs/drug-alerts-and-statements/fdas-concerns-unapproved-glp-1-drugs-used-weight-loss">
                      FDA status
                    </Source>
                  )}
                </>
              )}
              <h3>Dose journey</h3>
              <p>
                These scenes illustrate a route and selected sites of interest.
                Steps may overlap in the body. Chapter length, color, particle
                count and size do not measure time, exposure or response. This
                simulator is for education only.
              </p>
              {journeySources
                .slice(0, example.name === "Acetaminophen" ? 5 : 3)
                .map(([title, url]) => (
                  <div key={url} className="term">
                    <Source href={url}>{title}</Source>
                  </div>
                ))}
              <h3>Delivery and peptide journeys</h3>
              <p>
                Region markers are illustrative. The receptor is a schematic,
                not a structural model. A medication’s route can change its
                journey without providing an exposure curve.
              </p>
              {deliverySources.map(([title, url]) => (
                <div className="term" key={url}>
                  <Source href={url}>{title}</Source>
                </div>
              ))}
              <h3>3D anatomy</h3>
              <p>
                Adapted from BodyParts3D and the Human Reference Atlas via Human
                Atlas. Internal structures are representative across profiles.
              </p>
              <Source href="/credits.txt">Credits and licenses</Source>
            </>
          )}
          {dialog === "How it works" && (
            <>
              <h3>Start a simulation</h3>
              <p>
                Select a medication, choose a route and, where available, tap a
                region on the body. Add medication queues another journey. Check
                interactions to review pairs. Enter an adult profile or use the
                sample and choose Start simulation. Add health conditions for an
                optional medication label review. Amber highlights flag
                warnings. These checks cannot predict a personal response or
                measure injury.
              </p>
              <h3>Explore the body</h3>
              <p>
                Drag to rotate. Zoom to pan vertically or use Shift and drag.
                Select an organ to isolate it. Switch between translucent
                anatomy, X-ray and a surface model.
              </p>
              <h3>Explore time</h3>
              <p>
                Choose Follow dose to travel with a medication. Use 1 for
                Cinematic, 2 for First person and 3 for Whole body. Drag to look
                around. Tap the body map to explore a location or press M to
                toggle it. Journey settings also offer spoken introductions and
                haptics on supported devices. Drag the body to rotate it and
                pinch or scroll to zoom. Timeline-only stages have no specific
                location to highlight. Select a stage or use the arrows to
                change stages, H to hide or show controls and Escape to leave.
                Switch medications at the top or let the journeys play in order.
                Each plays separately. The simulation cannot predict combined
                effects. Gold particles mark the route. Journey time is
                independent of the model clock. If reduced motion is enabled,
                press Play to begin.
              </p>
              <h3>Advanced mode</h3>
              <p>
                Turn on Advanced mode to edit the profile, compare schedules,
                view supporting evidence and inspect the exposure model. Play or
                drag the timeline. Change the duration to see repeated doses
                accumulate. Colored particles illustrate the route. Select a
                medication to inspect its own curve.
              </p>
              <h3>Try a comparison</h3>
              <p>
                Start a new scenario with tirzepatide. Add acetaminophen, then
                open Interactions to see how a study’s findings changed between
                the first dose and week four.
              </p>
              <p>
                Choose RxTerms to track any of the 9,422 directory entries.
                Select a product for its schedule and ingredient checks. A
                matching Guided example can provide a curve and organ effects
                for selected forms and strengths. The interaction index includes
                group and indirect matches.
              </p>
              <button
                className="primary"
                onClick={() => open("Model and sources")}
              >
                View model and sources
              </button>
            </>
          )}
          {dialog === "Reset simulation" && (
            <>
              <p>
                Restore the default profile and one acetaminophen example? This
                clears the current scenario.
                {model.memory.enabled &&
                  " This also removes the saved model from this browser."}
              </p>
              <button className="primary" onClick={reset}>
                Reset simulation
              </button>
            </>
          )}
        </Dialog>
      )}
    </div>
  );
  return (
    <HealthProvider
      advanced={advanced}
      interactions={interactions}
      profile={profile}
      save={model.save}
      list={list}
      index={index}
      images={thumbs}
      pause={() => play(false)}
      explore={
        setup
          ? undefined
          : (i, organ) => {
              choose(i);
              select(organ);
              setPane("model");
              show("");
            }
      }
    >
      {ui}
    </HealthProvider>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
