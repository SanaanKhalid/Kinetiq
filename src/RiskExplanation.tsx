import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { TriangleAlert, X } from "lucide-react";
import { ibuprofenLabel } from "./conditions";
import { label } from "./science";
import type { PlanWarning } from "./planWarnings";

function Mechanism({ warning }: { warning: PlanWarning }) {
  if (!warning.organ) return null;
  const bleeding = warning.mechanism === "bleeding";
  if (!warning.mechanism)
    return (
      <div className="warningPath" aria-hidden="true">
        <span>{warning.title}</span> → <span>{warning.organ}</span>
      </div>
    );
  if (
    warning.mechanism === "excretion" ||
    warning.mechanism === "hepaticClearance"
  ) {
    const renal = warning.mechanism === "excretion";
    return (
      <>
        <svg viewBox="0 0 320 98" aria-hidden="true" className="riskSketch">
          <rect x="5" y="12" width="195" height="74" rx="24" fill="#702936" />
          {[30, 75, 120].map((x) => (
            <g key={x} className="flowCell" fill="#ffadba">
              <circle cx={x} cy="34" r="6" />
              <circle cx={x + 14} cy="64" r="6" />
            </g>
          ))}
          <path
            d="M211 12V86"
            stroke="#ffd796"
            strokeWidth="4"
            strokeDasharray="8 5"
          />
          <path
            d="M221 49H306L293 36M306 49L293 62"
            stroke="#92ddff"
            strokeWidth="3"
            fill="none"
          />
          <circle className="filtrate" cx="224" cy="49" r="6" fill="#92ddff" />
        </svg>
        <p>
          {renal
            ? "The kidneys remove some medicines or their metabolites in urine."
            : "The liver processes some medicines into other compounds."}{" "}
          When clearance slows, more drug can remain in circulation (pink)
          between doses. The arrow shows clearance, not a measured rate.
        </p>
      </>
    );
  }
  return (
    <>
      <svg viewBox="0 0 320 98" aria-hidden="true" className="riskSketch">
        {bleeding ? (
          <>
            <path
              d="M8 24H138L148 14M174 14L184 24H312M8 78H312"
              stroke="#ed7b83"
              strokeWidth="6"
              fill="none"
            />
            {[30, 82, 213, 260].map((x) => (
              <ellipse
                key={x}
                className="flowCell"
                cx={x}
                cy="57"
                rx="12"
                ry="7"
                fill="#e84559"
              />
            ))}
            <path
              className="fibrin"
              d="M128 35L168 20L176 38L147 18L135 34L189 26"
              stroke="#ffd796"
              fill="none"
              strokeWidth="2"
            />
            {[136, 150, 165, 180].map((x, i) => (
              <circle
                key={x}
                className={i < 2 ? "platelet left" : "platelet"}
                cx={x}
                cy={i % 2 ? 34 : 29}
                r="5"
                fill="#92ddff"
              />
            ))}
          </>
        ) : (
          <>
            <path d="M12 49H151" stroke="#702936" strokeWidth="34" />
            <path
              className="renalFlow"
              d="M12 49H154"
              stroke="#ff6275"
              strokeWidth="24"
            />
            <g stroke="#ff8897" fill="none" strokeWidth="4">
              {[0, 45, 90, 135].map((angle) => (
                <ellipse
                  key={angle}
                  cx="179"
                  cy="49"
                  rx="35"
                  ry="16"
                  transform={`rotate(${angle} 179 49)`}
                />
              ))}
            </g>
            <path
              d="M222 18V80"
              stroke="#a6c8f7"
              strokeWidth="3"
              strokeDasharray="5 4"
            />
            {[29, 49, 69].map((y) => (
              <circle
                className="filtrate"
                key={y}
                cx="236"
                cy={y}
                r="5"
                fill="#92ddff"
              />
            ))}
          </>
        )}
      </svg>
      {bleeding ? (
        <p>
          Apixaban inhibits factor Xa, so less thrombin is available to build a
          fibrin mesh (gold). Ibuprofen can temporarily make platelets (blue)
          less able to stick together. Both defenses against bleeding can be
          reduced. The vessel represents circulation, not a predicted bleeding
          site.
        </p>
      ) : (
        <p>
          Some kidneys rely on prostaglandins to maintain blood flow. Ibuprofen
          reduces their production. Less blood may reach the kidney’s filtering
          units (red), so less fluid may be filtered (blue).
        </p>
      )}
    </>
  );
}

export function RiskExplanation({
  warnings,
  close,
}: {
  warnings: PlanWarning[];
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return createPortal(
    <dialog
      className="riskReview"
      aria-label="Plan warnings"
      ref={dialog}
      onCancel={close}
      onClick={(event) => {
        if (event.target === dialog.current) close();
      }}
    >
      <div className="modal">
        <header>
          <h2>
            <TriangleAlert size={20} /> Plan warnings
          </h2>
          <button aria-label="Close warnings" onClick={close}>
            <X />
          </button>
        </header>
        <p>
          Illustrations only, not a prediction of harm or safety. Check with a
          doctor or pharmacist before taking or changing medication.
        </p>
        {warnings.map((warning, i) => (
          <section key={i}>
            <small>
              {warning.mechanism === "bleeding"
                ? "Circulation"
                : (warning.organ ?? "No specific site mapped")}
            </small>
            <h3>{warning.title}</h3>
            <Mechanism warning={warning} />
            <p>{warning.note}</p>
            <a href={warning.source} target="_blank" rel="noreferrer">
              {warning.mechanism === "filtration"
                ? "Ibuprofen tablet reference label"
                : "Warning source"}{" "}
              ↗
            </a>
            {warning.mechanism === "bleeding" && (
              <a href={label(ibuprofenLabel)} target="_blank" rel="noreferrer">
                Ibuprofen tablet reference label ↗
              </a>
            )}
          </section>
        ))}
      </div>
    </dialog>,
    document.body,
  );
}
