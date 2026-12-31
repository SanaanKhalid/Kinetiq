import { pairRisks, type Assessment } from "./atlas.ts";
import type { Finding } from "./conditions.ts";
import type { AtlasPart } from "./scene/anatomy.ts";
import type { Entry } from "./science.ts";

export type PlanWarning = {
  title: string;
  organ: AtlasPart;
  note: string;
  source: string;
  mechanism?: "bleeding" | "filtration";
};

export function planWarnings(
  list: Entry[],
  interactions: Assessment[],
  reports: Finding[][],
) {
  const warnings: PlanWarning[] = [];
  for (const pair of interactions) {
    for (const risk of pairRisks(pair)) {
      warnings.push({
        title: risk.pair,
        organ: risk.organ,
        source: risk.source,
        note: risk.note,
        mechanism: risk.mechanism,
      });
    }
  }
  reports.forEach((findings, i) => {
    for (const finding of findings) {
      if (finding.kind !== "warning" || !finding.riskOrgan || !finding.source)
        continue;
      warnings.push({
        title: list[i].drug.name + " + " + finding.condition.name,
        organ: finding.riskOrgan,
        source: finding.source,
        note: finding.message,
        mechanism: finding.mechanism,
      });
    }
  });
  return warnings;
}
