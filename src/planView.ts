import type { LibraryData } from "./atlas.ts";
import { conditions } from "./conditions.ts";
import { topics } from "./diagnosisTopics.ts";
import { regionOf } from "./delivery.ts";
import { indication } from "./indications.ts";
import { journey, type Stage } from "./journey.ts";
import { bodyCue, type BodyCue } from "./scene/bodyJourney.ts";
import type { Entry } from "./science.ts";

type Group = {
  id: string;
  name: string;
  background: { entry: Entry; index: number }[];
  members: { entry: Entry; link: NonNullable<ReturnType<typeof indication>> }[];
};

export function diagnosisGroups(list: Entry[]) {
  const groups = new Map<string, Group>();
  for (const [index, entry] of list.entries()) {
    if (entry.temporary || !entry.diagnosis) continue;
    const condition = conditions.find((c) => c.id === entry.diagnosis);
    if (!condition) continue;
    const link = indication(entry.drug, entry.diagnosis);
    const group: Group = groups.get(entry.diagnosis) ?? {
      id: condition.id,
      name: condition.name,
      members: [],
      background: [],
    };
    if (link) group.members.push({ entry, link });
    else group.background.push({ entry, index });
    groups.set(entry.diagnosis, group);
  }
  return groups;
}

export function diagnosisStory(
  group: Group,
  library: LibraryData | undefined,
  advanced: boolean,
  sex: string,
) {
  const members = group.members.map(({ entry, link }) => {
    const stages = journey(entry.drug, library, regionOf(entry), {
      diagnosis: link.condition.id,
      advanced,
    });
    // Only map action chapters, never a delivery, clearance or warning site.
    const effects = stages.filter((s) => s.phase === "effect");
    const cues = effects.map((s) => bodyCue(s, undefined, sex));
    const sites = [
      ...new Set(cues.flatMap((c) => (c.label ? [c.label] : c.targets))),
    ];
    const action = effects.find((s) => s.context) ?? effects[0];
    const caption = action?.context
      ? action.caption
      : [link.text, action?.caption].filter(Boolean).join(" ");
    const cue: BodyCue = cues[effects.indexOf(action)] ?? { targets: [] };
    return {
      entry,
      link,
      cue,
      cues,
      sites,
      caption,
      source: action?.scienceSource ?? action?.target?.source,
    };
  });
  const topic = topics[group.id];
  const intro = members.length
    ? "Compare the linked medications. This is not a prediction of their combined effect."
    : "Background only. No verified use for these pairings. " +
      (advanced ? topic.detail : topic.summary);
  const stages: Stage[] = [
    {
      title: group.name,
      caption: intro,
      seconds: Math.max(10, Math.ceil(intro.length / 16)),
    },
    ...members.map(({ entry, caption }) => ({
      title: entry.drug.name,
      caption,
      seconds: Math.max(9, Math.ceil(caption.length / 16)),
    })),
  ];
  const cues = members.flatMap((m) => m.cues);
  const targets = [...new Set(cues.flatMap((c) => c.targets))];
  // The body has one pin. Cycle through regional sites while all organs stay lit.
  const regions = new Map<string, BodyCue>();
  for (const { pin, label, targets: organs } of cues) {
    if (pin && label && !organs.length)
      regions.set(label, { pin, label, targets });
  }
  const frames = [...regions.values()];
  const overview: BodyCue = frames[0] ?? { targets };
  function cueAt(index: number, progress: number) {
    if (index) return members[index - 1].cue;
    const frame = Math.min(
      frames.length - 1,
      Math.floor(progress * frames.length),
    );
    return frames[frame] ?? overview;
  }
  return {
    name: group.name,
    stages,
    members,
    overview,
    cueAt,
    background: group.background,
    conditionSource: advanced
      ? `https://pmc.ncbi.nlm.nih.gov/articles/PMC${topic.pmc}/`
      : topic.source,
  };
}
