import { deliveryRoute, routeName } from "./delivery";
import { RiskNotice } from "./MedicationDetails";
import type { diagnosisStory } from "./planView";
import { multiUnit } from "./scenario";

export function DiagnosisStory({
  story,
  step,
  jump,
  viewMedication,
  review,
}: {
  story: ReturnType<typeof diagnosisStory>;
  step: number;
  jump: (step: number) => void;
  viewMedication: (index: number) => void;
  review?: () => void;
}) {
  const active = story.members[step - 1];
  return (
    <div className="narration groupStory">
      {review && (
        <button className="planAlert" onClick={review}>
          Plan warnings · See why
        </button>
      )}
      <div className="eyebrow">
        Diagnosis view · {story.members.length} linked
        {!!story.background.length &&
          ` · ${story.background.length} background`}
      </div>
      <h1>{story.name}</h1>
      <p>{story.stages[0].caption}</p>
      {!story.members.length && (
        <a href={story.conditionSource} target="_blank" rel="noreferrer">
          Condition background ↗
        </a>
      )}
      {story.members.map(({ entry, sites, link, caption, source }, i) => (
        <section
          key={i}
          aria-current={active?.entry === entry ? "step" : undefined}
        >
          <button onClick={() => jump(i + 1)}>
            {entry.drug.name} · {routeName(deliveryRoute(entry.drug))}{" "}
            {entry.drug.selection?.product[3]}
          </button>
          <small>{sites.join(" · ") || "No specific site mapped"}</small>
          {multiUnit(entry) && <RiskNotice entry={entry} />}
          <p>{step === i + 1 ? caption : link.text}</p>
          <a href={link.source} target="_blank" rel="noreferrer">
            {link.role} ↗
          </a>
          {step === i + 1 && source && source !== link.source && (
            <a href={source} target="_blank" rel="noreferrer">
              Mechanism ↗
            </a>
          )}
        </section>
      ))}
      {!!story.background.length && (
        <section>
          <b>Background only · no verified use for this diagnosis</b>
          <p>
            Open a separate medication journey. These entries do not contribute
            action markers.
          </p>
          {story.background.map(({ entry, index }) => (
            <div key={index}>
              <button onClick={() => viewMedication(index)}>
                {entry.drug.name} · {routeName(deliveryRoute(entry.drug))}{" "}
                {entry.drug.selection?.product[3]} → Medication view
              </button>
              {multiUnit(entry) && <RiskNotice entry={entry} />}
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
