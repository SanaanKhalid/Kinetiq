import { topics } from "./diagnosisTopics.ts";
import { conditions } from "./conditions.ts";
import { guidedMatch, ids, routeView, type LibraryData } from "./atlas.ts";
import {
  haloperidolDepot,
  haloperidolForm,
  haloperidolImmediate,
  indication,
  teachingName,
} from "./indications.ts";
import { nuclearReceptor } from "./targetSites.ts";
import { deliveryRoute } from "./delivery.ts";
import type { Stage } from "./journey.ts";
import { label, type Drug, type Entry } from "./science.ts";

export const maxUnits = 100;
export function validUnits(value: number) {
  return Number.isInteger(value) && value >= 1 && value <= maxUnits;
}
export function scenarioUnit(d: Drug) {
  if (d.category === "Investigational" || (!d.selection && !d.doses.length))
    return;
  return deliveryRoute(d) === "Oral Pill" ? "pill" : "event";
}
export function multiUnit(e: Entry) {
  return (
    !!scenarioUnit(e.drug) && validUnits(e.units ?? 1) && (e.units ?? 1) > 1
  );
}
export function riskExample(d: Drug) {
  if (ids(d).join() === "161")
    return {
      message:
        "Excess acetaminophen can overwhelm glutathione defenses. Its reactive metabolite NAPQI can then injure liver cells.",
      source: "https://www.ncbi.nlm.nih.gov/books/NBK441917/",
    };
  if (haloperidolForm(d))
    return {
      message:
        "Excess haloperidol can cause severe muscle stiffness, sedation and abnormal heart rhythms.",
      source:
        haloperidolForm(d) === "depot"
          ? haloperidolDepot
          : haloperidolImmediate,
    };
}

export function halfLife(d: Drug, library?: LibraryData) {
  if (haloperidolForm(d) === "depot")
    return {
      value: "≈3 weeks",
      note: "Apparent half-life after a decanoate injection",
      source: haloperidolDepot,
    };
  if (haloperidolForm(d) === "immediate")
    return {
      value: "≈21 h",
      note: "Mean after short-acting intramuscular injection",
      source: "https://www.medicines.org.uk/emc/product/100592/smpc",
    };
  if (
    ids(d).join() === "5093" &&
    ["Oral Liquid", "Oral Pill"].includes(deliveryRoute(d))
  )
    return {
      value: "≈24 h",
      note: "Mean after oral administration",
      source: "https://www.medicines.org.uk/emc/product/15252/smpc",
    };
  if (ids(d).join() === "1991302" && deliveryRoute(d) === "Oral Pill")
    return {
      value: "≈7 days",
      note: "Oral semaglutide reference",
      source: label(
        d.name === "WEGOVY"
          ? "ee06186f-2aa3-4990-a760-757579d8f77b"
          : "27f15fac-7d98-4114-a2ec-92494a91da98",
      ),
    };
  const g = guidedMatch(d);
  if (!g?.half) {
    const evidence =
      d.selection && library?.halfLives?.[d.selection.product[0]];
    if (evidence)
      return {
        value: evidence[0],
        note: "Label reference · v" + evidence[2],
        source: label(evidence[1]),
      };
    return;
  }
  const value =
    g.half >= 48 ? +(g.half / 24).toFixed(1) + " days" : g.half + " h";
  const note =
    g.name === "Adderall XR"
      ? "Adult d-amphetamine component"
      : g.name === "Losartan"
        ? "Parent drug only"
        : g.name === "Lisinopril"
          ? "Effective half-life"
          : g.name === "Retatrutide"
            ? "Investigational estimate"
            : d.selection
              ? g.name + " reference formulation"
              : "Reference estimate";
  return { value: "≈" + value, note, source: g.source };
}

const ssri =
  "Inhibiting the serotonin transporter (SERT) slows presynaptic reuptake. More serotonin remains in the synaptic cleft to activate postsynaptic receptors.";
const advancedActions: Record<string, string> = {
  Haloperidol:
    "Dopamine at D2 receptors normally inhibits adenylyl cyclase through Gi/o proteins. Haloperidol antagonizes D2, which can lift this inhibition and alter cAMP and protein kinase A signaling.",
  Insulin:
    "Insulin receptor tyrosine kinase activates IRS–PI3K–Akt signaling. Akt limits hepatic gluconeogenic gene expression and promotes GLUT4 transport to the cell surface in muscle and fat.",
  Glipizide:
    "Glipizide closes ATP-sensitive potassium channels in beta cells. Depolarization opens voltage-gated calcium channels. Calcium entry triggers exocytosis of insulin granules.",
  Metformin:
    "Metformin suppresses hepatic glucose production, including gluconeogenesis, and improves peripheral insulin sensitivity. The contribution of individual molecular pathways remains under study.",
  Atorvastatin:
    "Competitive inhibition of HMG-CoA reductase limits formation of mevalonate. Falling cholesterol in hepatocytes increases LDL receptor expression and receptor-mediated uptake of circulating LDL.",
  Lisinopril:
    "ACE inhibition reduces conversion of angiotensin I to angiotensin II. Less AT1 receptor stimulation reduces vasoconstriction and aldosterone secretion.",
  Losartan:
    "Losartan and its active metabolite antagonize AT1 receptors. This limits angiotensin II–mediated contraction of vascular smooth muscle and release of aldosterone.",
  Amlodipine:
    "Amlodipine reduces calcium influx through L-type channels in vascular smooth muscle. Lower cytosolic calcium reduces contraction and peripheral vascular resistance.",
  Omeprazole:
    "Acid activates omeprazole in the secretory canaliculi of gastric parietal cells. The reactive intermediate covalently inhibits H⁺/K⁺-ATPase, blocking the final step of acid secretion.",
  Sertraline: ssri,
  Escitalopram: ssri,
  "Adderall XR":
    "Amphetamines increase extracellular dopamine and norepinephrine through increased release and reduced presynaptic reuptake. The precise mechanism of clinical benefit in ADHD is uncertain.",
  Apixaban:
    "Direct inhibition of free and clot-bound factor Xa reduces conversion of prothrombin to thrombin and thereby limits fibrin generation.",
  Donepezil:
    "Reversible inhibition of acetylcholinesterase slows acetylcholine hydrolysis at cholinergic synapses, increasing transmitter availability.",
  Ibuprofen:
    "Inhibition of cyclooxygenase reduces conversion of arachidonic acid into prostaglandin precursors, attenuating inflammatory signaling and sensitization of pain receptors.",
  Sildenafil:
    "Sexual stimulation releases nitric oxide, activating guanylate cyclase. PDE5 inhibition slows cGMP hydrolysis, prolonging smooth muscle relaxation in the corpus cavernosum.",
  Levothyroxine:
    "Deiodinases convert T4 to T3. Nuclear thyroid hormone receptors regulate transcription of genes involved in energy metabolism and development.",
  Fluconazole:
    "Inhibition of fungal lanosterol 14α-demethylase impairs ergosterol synthesis. Accumulating methylated sterols disrupt membrane function in susceptible fungi.",
  Cetirizine:
    "Cetirizine antagonizes peripheral H1 receptors. This attenuates histamine-mediated sensory signaling and increased vascular permeability in allergic inflammation.",
  "Calcium carbonate":
    "Once absorbed, calcium can enter the mineral phase of bone. Calcium and phosphate form hydroxyapatite crystals within the collagen matrix.",
  "Ferrous sulfate":
    "Absorbed iron can bind transferrin for transport to bone marrow. Erythroid precursors incorporate iron into heme for hemoglobin synthesis.",
};
const mechanismSources: Record<string, string> = {
  Haloperidol: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4205586/",
  Insulin: "https://www.ncbi.nlm.nih.gov/books/NBK378978/",
  Glipizide: "https://www.ncbi.nlm.nih.gov/books/NBK459177/",
  Omeprazole: "https://pubmed.ncbi.nlm.nih.gov/3028428/",
  Sertraline: "https://www.ncbi.nlm.nih.gov/books/NBK554406/",
  Escitalopram: "https://www.ncbi.nlm.nih.gov/books/NBK554406/",
};

// Explain the normal pathway at a known target. Agonism, antagonism and
// clinical effects still come from the individual drug's action record.
function cellularPathway(target: string) {
  if (nuclearReceptor(target))
    return {
      text: "Ligand binding changes the shape of this nuclear receptor. At specific DNA sequences, the receptor can recruit regulatory proteins that increase or decrease gene transcription.",
      source: "https://www.ncbi.nlm.nih.gov/books/NBK26813/",
    };
  switch (target) {
    case "Mu opioid receptors":
      return {
        text: "Activated μ receptors couple to Gi/o proteins. Reduced presynaptic calcium influx can limit neurotransmitter release, while potassium channel opening reduces neuronal excitability.",
        source: "https://www.ncbi.nlm.nih.gov/books/NBK546642/",
      };
    case "Beta-2 adrenergic receptors":
      return {
        text: "β₂ receptor activation stimulates adenylyl cyclase through Gs. The resulting rise in cAMP activates protein kinase A, promoting relaxation of airway smooth muscle.",
        source: "https://www.ncbi.nlm.nih.gov/books/NBK542249/",
      };
    case "Bacterial penicillin-binding protein":
      return {
        text: "Bacterial transpeptidases normally cross-link peptidoglycan strands. β-lactams can form a persistent covalent complex with these enzymes, disrupting cell wall construction.",
        source: "https://www.ncbi.nlm.nih.gov/books/NBK579948/",
      };
    case "GABA-A receptors":
      return {
        text: "GABA opens a ligand-gated chloride channel. In mature neurons, increasing chloride conductance usually makes it harder for an excitatory input to trigger an action potential.",
        source: "https://www.ncbi.nlm.nih.gov/books/NBK2510/",
      };
    case "Voltage-gated sodium channels":
      return {
        text: "During an action potential, voltage-gated channels open briefly. Sodium influx rapidly depolarizes the membrane, allowing the electrical impulse to travel along a nerve fiber.",
        source: "https://www.ncbi.nlm.nih.gov/books/NBK2510/",
      };
  }
}

export type StoryOptions = Pick<Entry, "diagnosis"> & { advanced?: boolean };
export function describeJourney(
  stages: Stage[],
  d: Drug,
  options: StoryOptions,
) {
  const { advanced, diagnosis } = options;
  const name = teachingName(d);
  const pair = indication(d, diagnosis);
  const first = stages[0];
  const form = d.selection?.product[2];
  const strength = d.selection?.product[3];
  const title = [d.name, strength === "mixed" ? "" : strength, form]
    .filter(Boolean)
    .join(" · ");
  const action = stages.find((s) => s.target)!;
  if (d.selection && !first.site && !haloperidolForm(d)) {
    const route = routeView(d.selection);
    if (first.interior === "passage" && name !== "Semaglutide") {
      first.caption =
        "After swallowing, coordinated contractions of the esophagus carry " +
        d.name +
        " toward the stomach. " +
        (d.selection.route === "Oral Liquid"
          ? "This liquid bypasses tablet disintegration."
          : "Its " +
            form!.toLowerCase() +
            " formulation influences how the medicine is released.");
    } else if (route === "Injection" && first.title === "Injection") {
      first.caption =
        title +
        ". The record identifies an injectable product but leaves the delivery site open. " +
        (action.target?.organ
          ? "The next part of the journey explores its action in the " +
            action.target.organ.toLowerCase() +
            "."
          : "The illustration marks entry without assuming delivery into a vein, muscle or other tissue.");
    } else if (route !== "Digestive tract")
      first.caption = title + ". " + first.caption;
  } else if (!d.selection && first.interior === "passage") {
    first.caption = first.caption
      .replace("the tablet", "the " + d.name + " tablet")
      .replace("the capsule", "the " + d.name + " capsule");
  }
  const focus =
    pair?.focus && diagnosis === "obesity"
      ? stages.find((s) => s.organ === "Brain")
      : action;
  if (pair?.focus && focus) {
    focus.caption = pair.text;
    focus.context = {
      label: pair.condition.name,
      source: pair.source,
      role: pair.role,
    };
    // Keep the absorption route intact. An appetite journey follows the gut
    // and brain, while the glucose journey follows the pancreatic response.
    if (diagnosis === "obesity") {
      const gut = stages.find((s) => s.title === "Stomach effect");
      if (gut)
        gut.caption =
          "Slower stomach emptying can change how quickly food reaches the small intestine. Appetite and fullness also depend on signals in the brain.";
      action.caption =
        "Pancreatic receptors also affect insulin release. Appetite regulation involves additional pathways connecting the digestive system and brain.";
    }
    if (
      diagnosis === "type2" &&
      stages.some((s) => s.interior === "receptor")
    ) {
      stages = stages.filter(
        (s) => s.title !== "Brain" && s.title !== "Stomach effect",
      );
    }
  }
  for (const stage of stages) {
    if (advanced) {
      if (stage.interior === "receptor") {
        stage.caption +=
          " In pancreatic beta cells, GLP-1 receptor activation stimulates adenylyl cyclase via Gs. Rising cAMP activates PKA and Epac2, amplifying glucose-dependent insulin secretion.";
        stage.bodyCaption = undefined;
        stage.reference = {
          citation: "GLP-1 signaling",
          source: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3556522/",
        };
      } else if (stage.target) {
        const t = stage.target;
        const detail = name && advancedActions[name];
        const biology =
          !t.details?.uncertain &&
          !t.details?.shared &&
          (!t.scope || t.scope === "multi-tissue") &&
          cellularPathway(t.target);
        if (detail) {
          stage.caption =
            pair?.focus && stage === focus
              ? stage.caption + " " + detail
              : detail;
          stage.scienceSource =
            mechanismSources[name] ?? guidedMatch(d)?.source;
        } else if (biology) {
          const closeup =
            stage === action &&
            stages.find(
              (s) =>
                s.title === "Molecular target" &&
                s.diagram === "channel" &&
                !s.target,
            );
          if (closeup) {
            closeup.caption = biology.text;
            closeup.scienceSource = biology.source;
          } else {
            stage.caption += " " + biology.text;
            stage.scienceSource = biology.source;
          }
        } else if (!t.details?.shared && !t.scope && !t.details?.uncertain) {
          const excerpt = !stage.combination && t.details?.mechanism;
          if (excerpt && !stage.caption.includes(excerpt)) {
            stage.caption += " “" + excerpt + "”";
            stage.scienceSource = t.details?.source;
          } else if (t.records?.length === 1) {
            const [target, effect] = t.records[0];
            stage.caption +=
              " ChEMBL lists " +
              target +
              " (" +
              effect.toLowerCase() +
              ") for this ingredient.";
          }
        }
      } else if (stage.organ === "Liver" && ids(d).join() === "161") {
        stage.caption =
          "Hepatic glucuronidation and sulfation convert most acetaminophen to conjugates. CYP enzymes, especially CYP2E1, form a smaller amount of NAPQI, normally neutralized by glutathione.";
        stage.reference = {
          citation: "Acetaminophen metabolism",
          source: "https://www.ncbi.nlm.nih.gov/books/NBK441917/",
        };
      } else if (stage.binding) {
        stage.caption +=
          " Reversible binding creates an equilibrium between free and protein-bound molecules. Only the unbound fraction can diffuse across membranes.";
      } else if (stage.interior === "villi" && !d.selection) {
        stage.caption +=
          " Absorbed molecules enter intestinal capillaries that drain toward the hepatic portal vein.";
      }
    }
    if (stage.phase === "clearance" && stage.title === "Elimination")
      stage.caption =
        "As " +
        d.name +
        " is cleared, the amount circulating falls. The fading markers illustrate this change without assuming a specific elimination rate or organ.";
    if (stage.caption.length > 190)
      stage.seconds = Math.max(
        stage.seconds,
        Math.ceil(stage.caption.length / 19),
      );
  }
  // Present the disease independently of distribution and target evidence.
  // A symptom, complication or prevention goal may involve a different site.
  const condition = diagnosis && conditions.find((c) => c.id === diagnosis);
  if (condition) {
    const topic = topics[condition.id];
    const background: Stage = {
      condition: condition.name,
      title: "Condition",
      seconds: 10,
      diagram: topic.diagram,
      region: topic.region,
      highlight: topic.region ? undefined : condition.organ,
      caption: topic.summary + (advanced ? " " + topic.detail : ""),
      reference: { source: topic.source, citation: "Condition overview" },
    };
    if (!pair) {
      background.caption +=
        " This is background only. Kinetiq has no verified use of " +
        d.name +
        " for this condition.";
    } else if (!pair.focus) {
      background.context = {
        label: condition.name,
        source: pair.source,
        role: pair.role,
      };
      background.caption += " " + pair.text;
    }
    background.seconds = Math.max(
      10,
      Math.ceil(background.caption.length / 19),
    );
    stages.splice(stages.indexOf(action), 0, background);
  }
  return stages;
}
