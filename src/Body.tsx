import {
  halfLife,
  multiUnit,
  riskExample,
  scenarioUnit,
  validUnits,
} from "./scenario";
import { indication } from "./indications";
import { diagnosisGroups, diagnosisStory } from "./planView";
import { DiagnosisStory } from "./DiagnosisStory";
import { RiskExplanation } from "./RiskExplanation";
import { RiskNotice } from "./MedicationDetails";
import { compoundUrl } from "./targetSites";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  Box,
  ScanLine,
  Clapperboard,
  View,
  PersonStanding,
  UserRound,
  Maximize,
  Minimize,
  Plus,
  Minus,
  Scan,
  Rotate3D,
  Tags,
  Orbit,
  Focus,
  Route,
  X,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  RotateCcw,
  SlidersHorizontal,
  Pill,
  Syringe,
  Layers,
  ShieldCheck,
  Droplets,
  Info,
} from "lucide-react";
import { type LibraryData } from "./atlas";
import {
  regions,
  peptideName,
  deliveryRoute,
  routeName,
  type Region,
} from "./delivery";
import type { Location, Entry } from "./science";
import { journey, locate, oralForm, type Stage } from "./journey";
import {
  createScene,
  modes,
  type Mode,
  type Options,
} from "./scene/atlasScene";
import type { Subject } from "./scene/microShot";
import { soundscape } from "./scene/sound";
import type { AtlasPart } from "./scene/anatomy";
import { OrganMenu } from "./OrganMenu";
import { bodyCue } from "./scene/bodyJourney";
import { JourneyMap, JourneySettings } from "./JourneyTools";
import { ConditionButton, useHealth } from "./Health";
export type { Mode };

const tissueNames: Record<Subject, string> = {
  Liver: "Liver lobule",
  Kidneys: "Glomerulus",
  Brain: "Neuron",
  Pancreas: "Pancreatic islet",
  Lungs: "Alveoli",
  Heart: "Cardiac muscle",
};

type Props = Omit<
  Options,
  | "shot"
  | "body"
  | "imprint"
  | "preview"
  | "nextStage"
  | "firstPerson"
  | "playing"
  | "journeyTime"
  | "upcoming"
  | "movingOrgan"
> & {
  setup?: (start: () => void, status: string) => React.ReactNode;
  playlist: { list: Entry[]; index: number; choose: (i: number) => void };
  locate: (s: Region) => void;
  editJourney: () => void;
  pause: () => void;
  name: string;
  dose: string;
  form: string;
  setMode: (m: Mode) => void;
  thumbs: (data: Record<string, string>) => void;
  images: Record<string, string>;
  library?: LibraryData;
  sources: () => void;
  audio: boolean;
  toggleAudio: () => void;
  overlay: (v: boolean) => void;
};
function duration(n: number) {
  return Math.floor(n / 60) + ":" + String(Math.floor(n % 60)).padStart(2, "0");
}
function startOf(stages: Stage[], index: number) {
  return stages.slice(0, index).reduce((sum, s) => sum + s.seconds, 0);
}
function preview(stage: Stage, shape: string) {
  if (
    stage.condition &&
    stage.highlight &&
    ![
      "Veins",
      "Airways",
      "Esophagus",
      "Lungs",
      "Gallbladder",
      "Spleen",
    ].includes(stage.highlight)
  )
    return stage.highlight;
  if (
    stage.diagram === "plasma" ||
    stage.target?.organ === "Arteries" ||
    stage.target?.organ === "Veins"
  )
    return "Bloodstream";
  if (stage.target) return stage.target.organ ?? "Particles";
  if (stage.diagram) return "Particles";
  if (stage.organ) return stage.organ;
  switch (stage.interior) {
    case "receptor":
      return "Particles";
    case "depot":
      return "Injection";
    case "suspension":
      return stage.title === "Injection" ? "Injection" : "Particles";
    case "passage":
      return shape;
    case "gastric":
      return "Stomach";
    case "villi":
      return "Intestines";
    case "vessel":
      return "Bloodstream";
  }
}
export function Body(props: Props) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<ReturnType<typeof createScene> | null>(null);
  const sound = useRef<ReturnType<typeof soundscape> | null>(null);
  const [expanded, expand] = useState(false);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [spin, rotate] = useState(false);
  const [tags, toggle] = useState(true);
  const [motion, setMotion] = useState<boolean | undefined>();
  const [seconds, seek] = useState<number | null>(null);
  const [camera, setCamera] = useState<"cinematic" | "first" | "whole">(
    "cinematic",
  );
  const [detail, showTissue] = useState<Subject>();
  const [map, showMap] = useState(true);
  const [minimal, hideHud] = useState(false);
  const { index, list, choose } = props.playlist;
  const [groupId, setGroupId] = useState("");
  const groups = useMemo(() => diagnosisGroups(list), [list]);
  const group = groups.get(groupId);
  const story = useMemo(
    () =>
      group &&
      diagnosisStory(group, props.library, !props.simple, props.profile.sex),
    [group, props.library, props.simple, props.profile.sex],
  );
  const whole = !!story || camera === "whole";
  const [running, run] = useState(false);
  const [speed, pace] = useState(1);
  const [status, message] = useState("Loading anatomy…");
  const [hidden, background] = useState(document.hidden);
  const {
    drug,
    mode,
    focus,
    simple,
    images,
    name,
    dose,
    form,
    oral,
    directory,
  } = props;
  const current = list[index];
  const product = current.drug;
  const pair = indication(product, current.diagnosis);
  const estimate = halfLife(product, props.library);
  const multiple = !simple && multiUnit(current);
  const risk = multiple && riskExample(product);
  const invalid = !validUnits(current.units ?? 1);
  const stages = useMemo(
    () =>
      story?.stages ??
      journey(product, props.library, props.site, {
        advanced: !simple,
        diagnosis: current.diagnosis,
      }),
    [story, product, props.library, props.site, simple, current.diagnosis],
  );
  const total = startOf(stages, stages.length);
  const touring = seconds !== null;
  const shot = locate(stages, seconds ?? 0);
  const { reports, explore, risks, advanced, warnings } = useHealth();
  const [review, setReview] = useState<AtlasPart | "all">();
  function reviewWarnings(organ: AtlasPart | "all") {
    props.pause();
    run(false);
    rotate(false);
    setReview(organ);
  }
  const pairs = risks[index];
  const checks = reports[index];
  const warningOrgans = useMemo(
    () => [...new Set(warnings.flatMap((w) => (w.organ ? [w.organ] : [])))],
    [warnings],
  );
  const storyCue = story?.cueAt(shot.index, shot.progress);
  const stageCue = useMemo(
    () =>
      storyCue ??
      bodyCue(stages[shot.index], stages[shot.index + 1], props.profile.sex),
    [storyCue, stages, shot.index, props.profile.sex],
  );
  const body = touring && whole ? stageCue : null;
  const related = checks.find(({ riskOrgan, condition }) => {
    const organ = riskOrgan ?? condition.organ;
    return (
      organ && (touring ? stageCue.targets.includes(organ) : organ === focus)
    );
  });
  const warning = related?.kind === "warning" ? related : undefined;
  const pairRisk = pairs.find((r) =>
    touring ? stageCue.targets.includes(r.organ) : r.organ === focus,
  );
  const { target, combination } = shot.stage;
  const evidence = (combination ?? target)?.details;
  const ref = target ?? shot.stage.reference;
  const diagram = shot.stage.diagram;
  const scope = target?.scope;
  const sourceKind = shot.stage.condition
    ? "Condition background"
    : scope
      ? {
          "multi-tissue": "Across tissues",
          unranked: "Multiple actions",
          uncertain: "Product label",
          origin: "Disease context",
          response: "Downstream effect",
          indication: "Use example",
        }[scope]
      : (target?.level ??
        (shot.stage.phase === "safety"
          ? "Safety context"
          : shot.stage.title === "In the body"
            ? "Label excerpt"
            : ref?.citation.startsWith("DailyMed")
              ? "Label context"
              : "Illustration"));
  const caption =
    body && shot.stage.bodyCaption
      ? shot.stage.bodyCaption
      : shot.stage.caption;
  const finished = seconds !== null && seconds >= total;
  const focusCaption = focus
    ? ((drug.sites as Partial<Record<AtlasPart, string>>)[focus] ??
      stages.find((s) => s.organ === focus)?.caption)
    : undefined;
  const imprint =
    drug.name === "Acetaminophen" && dose === "500 mg" ? "500" : "";
  const shape = !oral
    ? "Injection"
    : directory && oralForm(drug) === "particles"
      ? "Particles"
      : oralForm(drug) === "capsule"
        ? "Capsule"
        : imprint
          ? "Caplet"
          : "Tablet";
  const brand =
    drug.name === "Acetaminophen" && name === "Acetaminophen"
      ? "Tylenol"
      : name;
  const ExampleIcon = !oral
    ? Syringe
    : directory && shape === "Particles"
      ? Droplets
      : Pill;
  const peptide =
    peptideName(drug) ?? (props.site ? "Insulin glargine" : undefined);
  const labels: (Location | "Esophagus")[] = props.setup
    ? ["Brain", "Heart", "Liver", "Intestines"]
    : simple && oral && (!directory || directory === "Digestive tract")
      ? Array.from(
          new Set<Location | "Esophagus">([
            "Brain",
            "Esophagus",
            ...(directory ? [] : ["Liver" as const]),
            "Stomach",
            "Intestines",
            ...props.sites,
          ]),
        ).filter((s) => s !== "Brain" || props.sites.includes(s))
      : props.sites;
  const reduced = useMemo(
    () => window.matchMedia("(prefers-reduced-motion: reduce)"),
    [],
  ).matches;
  // Keep the controls available while paused and during keyboard navigation.
  // The timer only changes the chrome, never the animation clock.
  useEffect(() => {
    const stage = host.current?.parentElement;
    if (!stage || !touring || !running || minimal || reduced) return;
    let timer: number;
    function wake(e?: Event) {
      clearTimeout(timer);
      stage?.classList.remove("idle");
      if (e?.type === "keydown" || e?.type === "focusin") return;
      timer = window.setTimeout(() => stage?.classList.add("idle"), 2800);
    }
    const events = [
      "pointermove",
      "pointerdown",
      "pointerup",
      "wheel",
      "keydown",
      "focusin",
    ];
    events.forEach((name) =>
      window.addEventListener(name, wake, { passive: true }),
    );
    wake();
    return () => {
      clearTimeout(timer);
      stage.classList.remove("idle");
      events.forEach((name) => window.removeEventListener(name, wake));
    };
  }, [touring, running, minimal, reduced]);
  const hasMotion = !!focus;
  const animateOrgan = motion ?? !reduced;
  function switchTrack(i: number) {
    setGroupId("");
    choose(i);
    seek(0);
  }
  function exit() {
    setGroupId("");
    hideHud(false);
    setCamera("cinematic");
    run(false);
    seek(null);
    requestAnimationFrame(() => {
      const previous = returnFocus.current;
      if (previous?.isConnected && previous !== document.body)
        previous.focus({ preventScroll: true });
      else
        host.current?.parentElement
          ?.querySelector<HTMLElement>(".follow,.route")
          ?.focus({ preventScroll: true });
    });
  }
  function start(index = 0) {
    if (status || invalid) return;
    if (props.setup && warningOrgans.length) setCamera("whole");
    returnFocus.current = document.activeElement as HTMLElement;
    props.pause();
    rotate(false);
    seek(startOf(stages, index));
    run(!reduced);
  }
  function skip(direction: number) {
    const index = Math.max(
      0,
      Math.min(stages.length - 1, shot.index + direction),
    );
    seek(startOf(stages, index));
  }
  function togglePlay() {
    if (finished) {
      if (!story && simple && list.length > 1) choose(0);
      seek(0);
    }
    run(finished || !running);
  }
  useEffect(() => {
    if (!running || hidden) return;
    let previous = performance.now(),
      id: number;
    const tick = (now: number) => {
      const dt = Math.min(0.15, (now - previous) * 0.001);
      previous = now;
      seek((s) => (s === null ? null : Math.min(total, s + dt * speed)));
      id = requestAnimationFrame(tick);
    };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }, [running, speed, total, hidden]);
  useEffect(() => {
    if (!finished) return;
    if (!story && simple && running && index + 1 < list.length)
      switchTrack(index + 1);
    else {
      run(false);
      hideHud(false);
    }
  }, [finished, running, index, list.length, simple, story]);
  useEffect(() => {
    const update = () => background(document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  useEffect(() => {
    if (!props.audio) return;
    if (!window.AudioContext) return;
    try {
      sound.current = soundscape();
    } catch {
      // Restricted audio devices can still play the complete visual journey.
      return;
    }
    return () => {
      sound.current?.close();
      sound.current = null;
    };
  }, [props.audio]);
  useEffect(() => {
    sound.current?.sync(
      touring ? shot : null,
      seconds ?? 0,
      running,
      hidden,
      camera,
    );
  });
  useEffect(() => {
    props.overlay(touring || expanded);
    return () => props.overlay(false);
  }, [touring, expanded, props.overlay]);
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      if (e.key === "Escape") {
        if (touring) exit();
        else expand(false);
      }
      if (
        !touring ||
        e.defaultPrevented ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLSelectElement
      )
        return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (!story && e.key === "1") setCamera("cinematic");
      if (!story && e.key === "2") setCamera("first");
      if (!story && e.key === "3") setCamera("whole");
      if (e.key.toLowerCase() === "m") showMap((v) => !v);
      if (e.key.toLowerCase() === "h") hideHud((v) => !v);
      if (e.key === "ArrowRight") skip(1);
      if (e.key === "ArrowLeft") skip(-1);
      if (
        e.code === "Space" &&
        (!(e.target instanceof HTMLButtonElement) ||
          e.target.closest(".cinePlay"))
      ) {
        e.preventDefault();
        togglePlay();
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [touring, running, shot.index, finished, stages]);
  useEffect(() => {
    if (!touring) return;
    const stage = host.current?.parentElement;
    stage
      ?.querySelector('.groupStory [aria-current="step"]')
      ?.scrollIntoView({ block: "nearest" });
    const current = stage?.querySelector<HTMLElement>(
      '.chapters [aria-current="step"]',
    );
    if (!current) return;
    const center = () =>
      current.scrollIntoView({
        behavior: reduced ? "instant" : "smooth",
        block: "nearest",
        inline: "center",
      });
    center();
    window.addEventListener("resize", center);
    return () => window.removeEventListener("resize", center);
  }, [touring, shot.index, index, minimal, reduced]);
  useLayoutEffect(() => {
    try {
      view.current = createScene(
        host.current!,
        (err) => message(err ?? ""),
        props.thumbs,
        showTissue,
      );
    } catch {
      message("Enable WebGL 2 to view the 3D atlas.");
    }
    return () => view.current?.dispose();
  }, []);
  useLayoutEffect(() => {
    view.current?.update({
      ...props,
      warningOrgans,
      simple: simple && !expanded,
      preview: !!props.setup,
      movingOrgan:
        !props.setup && !touring && !hidden && hasMotion && animateOrgan,
      mode: touring ? "Anatomy" : mode,
      imprint,
      shot: touring ? shot : null,
      body,
      nextStage: touring && !body ? stages[shot.index + 1] : undefined,
      firstPerson: !story && camera === "first",
      journeyTime: seconds ?? 0,
      playing: running && !hidden,
      upcoming: body
        ? undefined
        : stages.find(
            (s, i) =>
              s.interior &&
              (touring ? i > shot.index : !props.setup || props.planning),
          )?.interior,
    });
  });
  useEffect(() => view.current?.rotate(spin), [spin]);
  const showDock = !props.setup && ((simple && !expanded) || touring);
  const toggleView = () => expand(!expanded);
  const stageClass =
    "stage" +
    (expanded || touring ? " expanded" : "") +
    (touring ? " touring" : "") +
    (body ? " wholeBody" : "") +
    (showDock ? " withDock" : "") +
    (minimal && touring ? " cinema" : "");
  const Icon = finished ? RotateCcw : running ? Pause : Play;
  return (
    <section className={stageClass} aria-label="Anatomy viewer">
      {review && (
        <RiskExplanation
          warnings={warnings.filter(
            (w) => review === "all" || w.organ === review,
          )}
          close={() => setReview(undefined)}
        />
      )}
      {multiple && !props.setup && !story && (
        <div className="riskBanner">
          <RiskNotice compact entry={current} />
        </div>
      )}
      <div className="scene" ref={host}>
        {!status &&
          !props.setup &&
          !minimal &&
          (body || (!touring && mode === "Anatomy")) &&
          warningOrgans.flatMap((organ) =>
            !touring && focus && organ !== focus
              ? []
              : (organ === "Kidneys" || organ === "Lungs"
                  ? ["first", "other"]
                  : ["first"]
                ).map((side) => (
                  <button
                    type="button"
                    key={organ + side}
                    className="riskBeacon"
                    data-risk={organ}
                    data-side={side}
                    aria-label={"Show plan warnings: " + organ}
                    onClick={() => reviewWarnings(organ)}
                  >
                    !
                  </button>
                )),
          )}
        {status ? (
          <div className="status">{status}</div>
        ) : body ? (
          <>
            {body.label && (
              <div
                className={
                  "journeyPin" +
                  (!story && (warning || pairRisk) ? " conditionPin" : "")
                }
                aria-hidden="true"
              >
                <span>{body.label}</span>
              </div>
            )}
            {!minimal && (
              <>
                <div
                  className="journeyTools"
                  role="group"
                  aria-label="Body controls"
                >
                  <button
                    title="Zoom in"
                    onClick={() => view.current?.magnify(1.25)}
                  >
                    <Plus />
                  </button>
                  <button
                    title="Zoom out"
                    onClick={() => view.current?.magnify(0.8)}
                  >
                    <Minus />
                  </button>
                  <button
                    title="Reset view"
                    onClick={() => view.current?.resetBody()}
                  >
                    <Focus />
                  </button>
                </div>
                <span className="journeyHint">
                  <Rotate3D size={16} />
                  Drag to rotate
                </span>
              </>
            )}
          </>
        ) : props.planning && props.site ? (
          regions.map((r) => (
            <button
              className="regionPin"
              key={r}
              data-region={r}
              aria-label={"Focus " + r}
              aria-pressed={props.site === r}
              onClick={() => props.locate(r)}
            >
              <i />
              <span>{r}</span>
            </button>
          ))
        ) : (
          mode === "Anatomy" &&
          tags &&
          !focus &&
          !touring &&
          labels.map((s) => (
            <button
              key={s}
              data-point={s}
              data-warning={warningOrgans.includes(s) || undefined}
              title={warningOrgans.includes(s) ? "Risk area, " + s : undefined}
              disabled={!!props.setup}
              onClick={() => props.select(s)}
            >
              <svg width="1" height="1" aria-hidden="true">
                <path />
              </svg>
              <i />
              <span>
                {s === "Intestines" && simple ? "Small intestine" : s}
              </span>
            </button>
          ))
        )}
      </div>
      {props.setup ? (
        props.setup(start, status)
      ) : !touring ? (
        <>
          {simple && !expanded && (
            <div className="intro">
              {focus ? (
                <>
                  <div className="eyebrow">
                    {pairRisk
                      ? "Interaction, " + pairRisk.pair
                      : warning
                        ? "Label warning, " + warning.condition.name
                        : focusCaption
                          ? brand
                          : "Anatomy atlas"}
                  </div>
                  <h1 className={focus.length > 8 ? "medium" : ""}>{focus}</h1>
                  <p>
                    {pairRisk?.note ??
                      warning?.message ??
                      focusCaption ??
                      "Drag to rotate the model. Zoom in to explore finer details."}
                  </p>
                  <button className="follow" onClick={() => props.select(null)}>
                    Back to body
                  </button>
                </>
              ) : (
                <>
                  <div className="specimen" aria-hidden="true">
                    <div className="platform" />
                    {images[shape] ? (
                      <img alt="" src={images[shape]} />
                    ) : (
                      <ExampleIcon />
                    )}
                  </div>
                  <h1
                    className={
                      brand.length > 13
                        ? "long"
                        : brand.length > 8
                          ? "medium"
                          : ""
                    }
                  >
                    {brand}
                  </h1>
                  {brand !== drug.name && (
                    <div className="generic">{drug.name}</div>
                  )}
                  <div className="doseLine">
                    <ExampleIcon size={17} />
                    {form}
                    {dose && (
                      <>
                        <i />
                        {dose}
                      </>
                    )}
                  </div>
                  {estimate && (
                    <div className="referenceTime">
                      Half-life {estimate.value}, {estimate.note}
                    </div>
                  )}
                  {pair && (
                    <div className="referenceTime">{pair.condition.name}</div>
                  )}
                  <button
                    className="follow"
                    onClick={() => start()}
                    disabled={!!status || invalid}
                  >
                    <Play fill="currentColor" size={18} />
                    Follow dose
                  </button>
                  <button
                    className="changeMed"
                    onClick={() => props.editJourney()}
                  >
                    <SlidersHorizontal size={16} />
                    Edit journey
                    {list.length > 1 ? " (" + list.length + ")" : ""}
                  </button>
                </>
              )}
            </div>
          )}
          {simple && !expanded && (checks.length > 0 || pairs.length > 0) && (
            <ConditionButton variant="compact" active={related} />
          )}
          <div className="organPicker">
            {hasMotion && (
              <button
                type="button"
                className="organMotion"
                title={
                  animateOrgan ? "Pause organ motion" : "Play organ motion"
                }
                aria-label={
                  animateOrgan ? "Pause organ motion" : "Play organ motion"
                }
                onClick={() => setMotion(!animateOrgan)}
              >
                {animateOrgan ? (
                  <Pause size={14} fill="currentColor" />
                ) : (
                  <Play size={14} fill="currentColor" />
                )}
              </button>
            )}
            <OrganMenu
              focus={focus}
              images={images}
              onSelect={(part) => {
                props.setMode("Anatomy");
                props.select(part);
              }}
            />
          </div>
          <div className="modebar">
            {modes.map((m) => {
              const ModeIcon = m === "Anatomy" ? Box : UserRound;
              return (
                <button
                  key={m}
                  aria-pressed={m === mode}
                  onClick={() => {
                    props.select(null);
                    props.setMode(m);
                  }}
                >
                  <ModeIcon size={16} />
                  {m}
                </button>
              );
            })}
          </div>
          <div className="tools">
            <button title="Zoom in" onClick={() => view.current?.magnify(1.18)}>
              <Plus />
            </button>
            <button
              title="Zoom out"
              onClick={() => view.current?.magnify(1 / 1.18)}
            >
              <Minus />
            </button>
            <button
              title="Fit whole body"
              onClick={() => {
                props.select(null);
                requestAnimationFrame(() => view.current?.fit());
              }}
            >
              <Scan />
            </button>
            <button
              title="Reset view"
              onClick={() => {
                rotate(false);
                props.select(null);
                view.current?.reset();
              }}
            >
              <Focus />
            </button>
            <button
              title="Auto-rotate"
              aria-pressed={spin}
              onClick={() => rotate(!spin)}
            >
              <Orbit />
            </button>
            {mode === "Anatomy" && (
              <button
                title="Toggle labels"
                aria-pressed={tags}
                onClick={() => toggle(!tags)}
              >
                <Tags />
              </button>
            )}
            <button
              title={expanded ? "Exit full screen" : "Full screen"}
              onClick={toggleView}
            >
              {expanded ? <Minimize /> : <Maximize />}
            </button>
          </div>
          {(expanded || !simple) && !focus && (
            <button
              className="route"
              disabled={!!status || invalid}
              onClick={() => start()}
            >
              <Play size={15} fill="currentColor" />
              Follow dose
            </button>
          )}
          {(expanded || !simple) && focus && (
            <button className="unfocus tool" onClick={() => props.select(null)}>
              Back to body
            </button>
          )}
          {simple && !expanded && (
            <>
              <button
                className="education"
                aria-label="For education only. Model and sources"
                onClick={props.sources}
              >
                <ShieldCheck size={16} />
                For education only <Info size={13} />
              </button>
              <div className="moveHint">
                <Rotate3D size={18} />{" "}
                {mode === "Anatomy" && !focus
                  ? "Tap an organ or drag to rotate"
                  : "Drag to rotate"}
              </div>
            </>
          )}
          {directory && (
            <div className="routeLegend">
              <Route size={14} />
              {peptide
                ? peptide + ", guided journey"
                : directory + ", " + (pair?.condition.name ?? "route overview")}
            </div>
          )}
        </>
      ) : (
        <>
          <div className="cineBar">
            <button onClick={exit} aria-label="Exit journey">
              <X size={18} />
              <span>Exit journey</span>
            </button>
            {list.length > 1 || groups.size > 0 ? (
              <select
                className="trackPicker"
                aria-label="Medication or diagnosis view"
                value={story ? "group:" + groupId : String(index)}
                onChange={(e) => {
                  const value = e.target.value;
                  if (value.startsWith("group:")) {
                    setGroupId(value.slice(6));
                    seek(0);
                  } else switchTrack(+value);
                }}
              >
                {!!groups.size && (
                  <optgroup label="Diagnosis view">
                    {Array.from(groups, ([id, group]) => (
                      <option key={id} value={"group:" + id}>
                        {group.name} · {group.members.length} linked
                        {!!group.background.length &&
                          ` · ${group.background.length} background`}
                      </option>
                    ))}
                  </optgroup>
                )}
                <optgroup label="Medication view">
                  {list.map((e, i) => (
                    <option key={i} value={i}>
                      {e.temporary ? "Short-term · " : ""}
                      {e.drug.name}, {routeName(deliveryRoute(e.drug))}
                    </option>
                  ))}
                </optgroup>
              </select>
            ) : (
              <strong>{brand}</strong>
            )}
            {!story && (
              <div
                className="journeyViews"
                role="group"
                aria-label="Journey view"
              >
                <button
                  title="Cinematic (1)"
                  aria-pressed={camera === "cinematic"}
                  onClick={() => setCamera("cinematic")}
                >
                  <Clapperboard /> Cinematic
                </button>
                <button
                  title="First person (2), Drag to look around"
                  aria-pressed={camera === "first"}
                  onClick={() => setCamera("first")}
                >
                  <View /> First person
                </button>
                <button
                  title="Whole body (3)"
                  aria-pressed={whole}
                  onClick={() => setCamera("whole")}
                >
                  <PersonStanding /> Whole body
                </button>
              </div>
            )}
            <JourneySettings
              edit={
                simple
                  ? () => {
                      exit();
                      props.editJourney();
                    }
                  : undefined
              }
              minimal={minimal}
              toggleControls={() => hideHud(!minimal)}
              map={map}
              toggleMap={() => showMap(!map)}
              stage={shot.stage}
              speed={speed}
              audio={props.audio}
              toggleAudio={props.toggleAudio}
              playing={running && !hidden}
            />
          </div>
          {!minimal && !whole && map && (
            <JourneyMap
              cue={stageCue}
              progress={shot.progress}
              reduced={reduced}
              open={() => setCamera("whole")}
            />
          )}
          {story ? (
            <DiagnosisStory
              story={story}
              viewMedication={switchTrack}
              step={shot.index}
              jump={(i) => seek(startOf(stages, i))}
              review={warnings.length ? () => reviewWarnings("all") : undefined}
            />
          ) : (
            <div
              key={shot.index}
              className={
                "narration" +
                (caption.length > 200 ? " extended" : "") +
                (ref ? " drugStory" : "")
              }
            >
              <div aria-live="polite" key={shot.index}>
                {warnings.length > 0 && (
                  <button
                    type="button"
                    className="planAlert"
                    onClick={() => reviewWarnings("all")}
                  >
                    Plan warnings ({warnings.length}) · See why
                  </button>
                )}
                {(checks.length > 0 || pairs.length > 0) && (
                  <ConditionButton
                    variant="stage"
                    active={related}
                    beforeOpen={() => run(false)}
                    inspect={(i, organ) => {
                      exit();
                      explore?.(i, organ);
                    }}
                  />
                )}
                <div className="eyebrow">
                  {finished
                    ? "Journey complete"
                    : "Stage " +
                      String(shot.index + 1).padStart(2, "0") +
                      " / " +
                      String(stages.length).padStart(2, "0")}
                  {!body &&
                    detail &&
                    (shot.stage.organ === detail ||
                      shot.stage.route === "Airways") && (
                      <span className="tissueName">{tissueNames[detail]}</span>
                    )}
                  {body &&
                    !body.pin &&
                    !body.targets.length &&
                    !shot.stage.declining && (
                      <span className="timelineOnly">
                        <i
                          style={{
                            opacity: reduced
                              ? 1
                              : 0.7 +
                                0.3 * Math.cos(shot.progress * 8 * Math.PI),
                          }}
                        />
                        {scope === "multi-tissue"
                          ? "Across tissues"
                          : target?.level === "Mechanism"
                            ? "No single site mapped"
                            : "Timeline only"}
                      </span>
                    )}
                </div>
                {pair && !shot.stage.condition && (
                  <span className="diagnosisTag">{pair.condition.name}</span>
                )}
                {shot.stage.condition && !pair && (
                  <span className="diagnosisTag">Background only</span>
                )}
                <h1>{shot.stage.condition ?? shot.stage.title}</h1>
                {multiple && shot.index === 0 && (
                  <div className="eventGroup">
                    <span aria-hidden="true">
                      {Array.from({ length: current.units! }, (_, i) => (
                        <i key={i} />
                      ))}
                    </span>
                    <span>
                      {current.units} {scenarioUnit(product)}s together, one
                      representative pathway. Concentration and injury cannot be
                      predicted.
                    </span>
                  </div>
                )}
                {risk && (shot.index === 0 || shot.stage.target) && (
                  <a
                    className="riskEvidence"
                    href={risk.source}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {risk.message} ↗
                  </a>
                )}
                {target && (
                  <div className="targetSummary">
                    <strong>{target.names}</strong>
                    <dl>
                      <dt>
                        {target.className
                          ? "Class"
                          : scope === "uncertain"
                            ? "Evidence"
                            : scope === "origin"
                              ? "Disease"
                              : scope === "unranked"
                                ? "Targets"
                                : target.level === "Mechanism"
                                  ? "Example target"
                                  : "Action"}
                      </dt>
                      <dd>{target.className ?? target.target}</dd>
                      <dt>
                        {scope === "origin"
                          ? "Origin"
                          : scope === "response"
                            ? "Response"
                            : scope === "multi-tissue"
                              ? "Tissues"
                              : target.organ || target.region || target.penile
                                ? "Example site"
                                : "Site"}
                      </dt>
                      <dd>{target.where}</dd>
                    </dl>
                    {combination?.componentSites && (
                      <details
                        className="labelDetail"
                        onToggle={(e) => {
                          if (e.currentTarget.open) run(false);
                        }}
                      >
                        <summary>
                          {combination.partial
                            ? "Partially mapped"
                            : "Component targets"}
                          , {combination.names}
                        </summary>
                        <div className="componentTargets">
                          {combination.componentSites.map((c) => (
                            <div key={c.name}>
                              <button
                                onClick={() => {
                                  const i = stages.findIndex(
                                    (s) => s.target?.names === c.name,
                                  );
                                  if (i !== -1) seek(startOf(stages, i));
                                }}
                              >
                                View {c.name} ↗
                              </button>
                              , {c.target}
                              <br />
                              {c.site}
                            </div>
                          ))}
                          {combination.partial && (
                            <div>Other sites remain unconfirmed.</div>
                          )}
                        </div>
                        <p>{combination.effect}</p>
                        <a
                          href={combination.source}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {combination.citation} ↗
                        </a>
                      </details>
                    )}
                  </div>
                )}
                {shot.stage.site && (
                  <span className="siteReadout">
                    {shot.stage.site},{" "}
                    {drug.category === "Investigational"
                      ? "Research view"
                      : "Subcutaneous"}
                  </span>
                )}
                <p>
                  {warning && (
                    <span className="stageWarning">{warning.message}</span>
                  )}
                  {caption}
                </p>
                {estimate &&
                  (shot.index === stages.length - 1 || shot.stage.context) && (
                    <a
                      className="referenceTime"
                      href={estimate.source}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Half-life {estimate.value}, {estimate.note} ↗
                    </a>
                  )}
                {shot.stage.context && (
                  <a
                    className="referenceTime"
                    href={shot.stage.context.source}
                    target="_blank"
                    rel="noreferrer"
                  >
                    {shot.stage.context.role} ↗
                  </a>
                )}
                {shot.stage.scienceSource &&
                  shot.stage.scienceSource !== ref?.source && (
                    <a
                      className="referenceTime"
                      href={shot.stage.scienceSource}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Mechanism reference ↗
                    </a>
                  )}
                {body && diagram && !body.pin && (
                  <button
                    className="seeTarget"
                    onClick={() => setCamera("cinematic")}
                  >
                    <ScanLine size={16} /> See close-up
                  </button>
                )}
                {target?.records && (
                  <details
                    className="labelDetail"
                    key={target.names}
                    onToggle={(e) => {
                      if (e.currentTarget.open) run(false);
                    }}
                  >
                    <summary>
                      Mechanism records ({target.records.length})
                    </summary>
                    {target.records.map(([name, action, id, compound]) => (
                      <p key={compound + id + action + name}>
                        <a
                          href={compoundUrl(compound)}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {name} ↗
                        </a>
                        , {action}
                      </p>
                    ))}
                    <p>
                      ChEMBL groups these records by active substance. They can
                      describe different uses or formulations. Their order has
                      no clinical significance.
                    </p>
                  </details>
                )}
                {evidence && (advanced || evidence.excerpt) && (
                  <details
                    className="labelDetail"
                    onToggle={(e) => {
                      if (e.currentTarget.open) run(false);
                    }}
                  >
                    <summary>
                      {evidence.shared
                        ? "Shared label"
                        : evidence.uncertain && scope !== "uncertain"
                          ? "Product label, Mechanism uncertain"
                          : "Product evidence"}
                    </summary>
                    {evidence.shared && (
                      <p>
                        This label covers different active ingredients. Its
                        descriptions may refer to a different component.
                      </p>
                    )}
                    {evidence.excerpt && (
                      <p>Product label, “{evidence.excerpt}”</p>
                    )}
                    {advanced && evidence.terms && (
                      <p>FDA mechanism terms, {evidence.terms}</p>
                    )}
                    {advanced && evidence.sections && (
                      <p>Label sections, {evidence.sections}</p>
                    )}
                    {evidence.source && (
                      <a
                        href={evidence.source}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {evidence.shared ? "Shared label" : "Product label"} v
                        {evidence.version} ↗
                      </a>
                    )}
                  </details>
                )}
                {ref && (
                  <div className="actionSource">
                    <span>
                      {body && scope === "multi-tissue"
                        ? "Distribution example"
                        : sourceKind}
                      {diagram && !body ? ", Schematic" : ""}
                      {target?.penile && !body ? ", Cross-section" : ""}
                    </span>
                    <a
                      href={ref.source}
                      rel="noopener noreferrer"
                      target="_blank"
                    >
                      {ref.citation} ↗
                    </a>
                    {!advanced &&
                      !evidence?.excerpt &&
                      evidence?.source &&
                      evidence.source !== ref.source && (
                        <a
                          href={evidence.source}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          {evidence.shared ? "Shared label" : "Product label"}{" "}
                          ↗
                        </a>
                      )}
                  </div>
                )}
              </div>
              {drug.category === "Investigational" && (
                <small>Investigational, for illustration only</small>
              )}
            </div>
          )}
          <div className="transport">
            <button
              aria-label="Previous stage"
              disabled={!shot.index}
              onClick={() => skip(-1)}
            >
              <SkipBack size={17} fill="currentColor" />
            </button>
            <button
              autoFocus
              className="cinePlay"
              aria-label={
                finished
                  ? "Replay journey"
                  : running
                    ? "Pause journey"
                    : "Play journey"
              }
              onClick={togglePlay}
            >
              <Icon fill={finished ? "none" : "currentColor"} size={20} />
            </button>
            <button
              aria-label="Next stage"
              disabled={shot.index === stages.length - 1}
              onClick={() => skip(1)}
            >
              <SkipForward size={17} fill="currentColor" />
            </button>
            <time>{duration(seconds!)}</time>
            <input
              aria-label="Journey time"
              type="range"
              min={0}
              max={total}
              step={0.01}
              value={seconds!}
              style={
                {
                  "--played": (seconds! / total) * 100 + "%",
                } as React.CSSProperties
              }
              onChange={(e) => {
                run(false);
                seek(+e.target.value);
              }}
            />
            <time>{duration(total)}</time>
            <select
              aria-label="Journey speed"
              value={speed}
              onChange={(e) => pace(+e.target.value)}
            >
              {[0.5, 1, 1.5, 2].map((v) => (
                <option key={v} value={v}>
                  {v}×
                </option>
              ))}
            </select>
          </div>
        </>
      )}
      {showDock && (
        <div className="journeyDock">
          <div className="dockTitle">
            <Route />
            <div>
              {story ? "Diagnosis view" : "Dose journey"}
              <small>
                {stages.length} {stages.length === 1 ? "stage" : "stages"},{" "}
                {duration(total)}
              </small>
            </div>
          </div>
          <div className="chapters">
            {stages.map((stage, i) => {
              const image = story
                ? undefined
                : images[preview(stage, shape) ?? ""];
              return (
                <button
                  key={i}
                  aria-label={"Jump to " + stage.title}
                  disabled={!!status || invalid}
                  aria-current={
                    touring && shot.index === i ? "step" : undefined
                  }
                  onClick={() => {
                    if (!touring) start(i);
                    else seek(startOf(stages, i));
                  }}
                >
                  <span>
                    {image ? (
                      <img alt="" src={image} />
                    ) : stage.interior === "depot" ? (
                      <Syringe />
                    ) : (
                      <Layers />
                    )}
                  </span>
                  {stage.title}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
