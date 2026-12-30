import { useState } from "react";
import { ArrowDown, ArrowRight, Link2, Pill, Syringe } from "lucide-react";
import {
  injectionLabel,
  lessonLink,
  oralLabel,
  prediction,
  routes,
  signals,
  type Chapter,
} from "./lessonSteps";
import "./lesson.css";

function Comparison({ step }: { step: number }) {
  const chapter = routes[step];
  return (
    <>
      <p>
        Compare matching stages, not elapsed time. The products and doses are
        not interchangeable.
      </p>
      <div className="lessonRoutes">
        <section>
          <h3>
            <Pill size={18} /> Oral tablet
          </h3>
          <p>{chapter.oral}</p>
          <a href={oralLabel} target="_blank" rel="noreferrer">
            Rybelsus label ↗
          </a>
        </section>
        <section>
          <h3>
            <Syringe size={18} /> Injection
          </h3>
          <p>{chapter.injection}</p>
          <a href={injectionLabel} target="_blank" rel="noreferrer">
            Ozempic label ↗
          </a>
        </section>
      </div>
    </>
  );
}

function ShareChapter({ link }: { link: string }) {
  const [status, setStatus] = useState<"ready" | "copied" | "manual">("ready");
  return (
    <>
      <button
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(link);
            setStatus("copied");
          } catch {
            setStatus("manual");
          }
        }}
      >
        <Link2 size={16} />
        <span aria-live="polite">
          {status === "copied" ? "Link copied" : "Copy lesson link"}
        </span>
      </button>
      {status === "manual" && (
        <input
          aria-label="Lesson link"
          readOnly
          value={link}
          onFocus={(e) => e.target.select()}
          autoFocus
        />
      )}
    </>
  );
}

export function Lesson({
  initial,
  origin,
}: {
  initial?: Chapter;
  origin: string;
}) {
  const [compare, setCompare] = useState(initial?.compare ?? false);
  const [step, select] = useState(initial?.step ?? 0);
  const [enabled, enable] = useState(initial?.enabled ?? true);
  const link = lessonLink(origin, { compare, step, enabled });
  const [answer, respond] = useState<number>();
  const current = signals[step];
  const question = !compare && prediction(step, enabled);
  const waiting = question && answer === undefined;
  const chapters = compare ? routes : signals;
  function go(index: number) {
    respond(undefined);
    select(index);
  }
  function node(index: number) {
    return (
      <button
        key={index}
        aria-current={step === index ? "step" : undefined}
        onClick={() => go(index)}
      >
        {chapters[index].name}
      </button>
    );
  }
  return (
    <div className="lesson">
      <div className="lessonTabs" role="group" aria-label="Lesson view">
        {[false, true].map((routesView) => (
          <button
            key={String(routesView)}
            aria-pressed={compare === routesView}
            onClick={() => {
              setCompare(routesView);
              go(0);
            }}
          >
            {routesView ? "Compare routes" : "Beta-cell pathway"}
          </button>
        ))}
      </div>
      {compare ? (
        <div className="routeSteps">{routes.map((_, i) => node(i))}</div>
      ) : (
        <>
          <button
            className="lessonSwitch"
            role="switch"
            aria-checked={enabled}
            onClick={() => {
              enable(!enabled);
              go(0);
            }}
          >
            Semaglutide <b>{enabled ? "On" : "Off"}</b>
          </button>
          <div
            className="signals"
            role="group"
            aria-label="Signals in a pancreatic beta cell"
          >
            <div>
              {node(0)}
              <ArrowDown />
              {node(1)}
              <ArrowDown />
            </div>
            <div className={enabled ? "" : "mutedSignal"}>
              {enabled ? node(2) : <span>No added drug</span>}
              <ArrowDown />
              {enabled ? node(3) : <span>No drug boost</span>}
              <ArrowDown />
            </div>
            {node(4)}
          </div>
        </>
      )}
      <div aria-live="polite">
        {compare ? (
          <Comparison step={step} />
        ) : (
          <>
            {question && (
              <div className="predict">
                <h3>{question.prompt}</h3>
                {question.options.map((text, i) => (
                  <button
                    key={text}
                    aria-pressed={answer === i}
                    onClick={() => respond(i)}
                  >
                    {text}
                  </button>
                ))}
                {!waiting && (
                  <p>
                    {answer === question.correct ? "Correct." : "Not quite."}{" "}
                    {question.options[question.correct]}.
                  </p>
                )}
              </div>
            )}
            {!waiting && (
              <>
                <h3>
                  {!enabled && step === 4
                    ? "Calcium triggers release"
                    : current.title}
                </h3>
                <p>
                  {!enabled && step === 4
                    ? "Calcium can still trigger insulin granules to fuse with the membrane. Switching off semaglutide removes only the drug’s added signal, not the body’s own incretin hormones."
                    : current.text}
                </p>
                <a href={current.source} target="_blank" rel="noreferrer">
                  {step === 2
                    ? "Established drug effect · DailyMed"
                    : "General physiology · Review"}{" "}
                  ↗
                </a>
              </>
            )}
          </>
        )}
      </div>
      <p className="lessonLimit">
        <b>Open question:</b> How much insulin would one person release? This
        diagram cannot predict an individual response.
      </p>
      <div className="lessonActions">
        <ShareChapter key={link} link={link} />
        <button
          disabled={!!waiting}
          onClick={() =>
            go(
              step === chapters.length - 1
                ? 0
                : !compare && !enabled && step === 1
                  ? 4
                  : step + 1,
            )
          }
        >
          {step === chapters.length - 1 ? "Start over" : "Next step"}{" "}
          <ArrowRight size={16} />
        </button>
      </div>
      <p>
        Links include this lesson step only. No profile, medication plan or
        answers are shared.
      </p>
    </div>
  );
}
