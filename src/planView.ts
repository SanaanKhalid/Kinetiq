import type { LibraryData } from "./atlas.ts";
import { regionOf } from "./delivery.ts";
import { indication } from "./indications.ts";
import { journey, type Stage } from "./journey.ts";
import { bodyCue, type BodyCue } from "./scene/bodyJourney.ts";
import type { Entry } from "./science.ts";

type Group = {
  name: string;
  members: { entry: Entry; link: NonNullable<ReturnType<typeof indication>> }[];
};

export function diagnosisGroups(list: Entry[]) {
  const groups = new Map<string, Group>();
  for (const entry of list) {
    if (entry.temporary || !entry.diagnosis) continue;
    const link = indication(entry.drug, entry.diagnosis);
    if (!link) continue;
    const group: Group = groups.get(entry.diagnosis) ?? {
      name: link.condition.name,
      members: [],
    };
    group.members.push({ entry, link });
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
    const targets = [...new Set(cues.flatMap((c) => c.targets))];
    const sites = [
      ...new Set(cues.flatMap((c) => (c.label ? [c.label] : c.targets))),
    ];
    const action = effects.find((s) => s.context) ?? effects[0];
    const caption = action?.context
      ? action.caption
      : [link.text, action?.caption].filter(Boolean).join(" ");
    const cue: BodyCue = { ...cues.find((c) => c.pin), targets };
    return {
      entry,
      link,
      cue,
      sites,
      caption,
      source: action?.scienceSource ?? action?.target?.source,
    };
  });
  const stages: Stage[] = [
    {
      title: group.name,
      caption:
        "Compare the roles of these medications. This is not a prediction of their combined effect.",
      seconds: 10,
    },
    ...members.map(({ entry, caption }) => ({
      title: entry.drug.name,
      caption,
      seconds: Math.max(9, Math.ceil(caption.length / 16)),
    })),
  ];
  const overview: BodyCue = {
    targets: [...new Set(members.flatMap((m) => m.cue.targets))],
  };
  return { name: group.name, stages, members, overview };
}
