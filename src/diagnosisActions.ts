import { indication } from "./indications.ts";
import type { Drug } from "./science.ts";
import type { activeDrug, ActiveDrug } from "./targets.ts";
import { isRegion, type RegionSite } from "./scene/targetRegions.ts";
import type { AtlasPart } from "./scene/anatomy.ts";

type Link = NonNullable<ReturnType<typeof indication>>;
type Site = AtlasPart | RegionSite;

// A product can have a default illustration for an entirely different use.
// Resolve it before generating tissue chapters, transport and camera cues.
// A response marker describes a clinical effect, never a measured distribution.
function forUse(t: ActiveDrug, link: Link): ActiveDrug {
  const id = link.condition.id,
    name = t.names.toLowerCase();
  const response = (
    site: Site | undefined,
    diagram: ActiveDrug["diagram"],
    target: string,
    where: string,
    effect: string,
  ): ActiveDrug => ({
    names: t.names,
    records: t.records,
    level: "Example",
    target,
    where,
    effect,
    diagram,
    scope: "response",
    ...(site ? (isRegion(site) ? { region: site } : { organ: site }) : {}),
    source: link.source,
    citation: link.role,
  });
  if (id === "psoriasis" && (t.region !== "Skin" || name === "tazarotene"))
    return response(
      "Skin",
      "skin",
      "Plaque inflammation",
      "Inflamed skin in plaque psoriasis",
      "This example follows changes in a plaque. Reducing excess inflammation can limit the rapid buildup of skin cells.",
    );
  if (id === "atopic" && name === "dupilumab")
    return response(
      "Skin",
      "skin",
      "IL-4 and IL-13 signaling",
      "Inflamed skin in atopic dermatitis",
      "Dupilumab blocks signaling by IL-4 and IL-13, helping reduce inflammation and itching in affected skin.",
    );
  if (id === "atopic" && (t.region !== "Skin" || /psoriasis/i.test(t.where))) {
    const itch = name === "doxepin";
    return response(
      "Skin",
      "skin",
      itch ? "Itch relief" : "Skin inflammation",
      "Affected skin in atopic dermatitis",
      itch
        ? "This example shows short-term relief of itching, not treatment of the underlying skin disease."
        : "This example follows the skin response. Reducing inflammation can ease the itch and irritation of atopic dermatitis.",
    );
  }
  if (
    ["crohn", "colitis", "ulcerative"].includes(id) &&
    (t.region === "Joint lining" ||
      t.region === "Skin" ||
      (t.region === "Colon" && id === "crohn") ||
      [
        "adalimumab",
        "certolizumab pegol",
        "golimumab",
        "infliximab",
        "ustekinumab",
        "guselkumab",
        "risankizumab",
        "mirikizumab",
      ].includes(name))
  ) {
    const colon = id === "ulcerative";
    const site = colon ? "Colon" : "Intestines";
    const where = colon
      ? "Inflamed lining of the colon"
      : "Inflamed bowel tissue";
    if (
      ["adalimumab", "certolizumab pegol", "golimumab", "infliximab"].includes(
        name,
      )
    )
      return response(
        site,
        "lining",
        "Tumor necrosis factor (TNF)",
        where,
        "TNF helps immune cells sustain inflammation. " +
          t.names.charAt(0).toUpperCase() +
          t.names.slice(1) +
          " binds TNF, limiting the signals that maintain inflammation in the bowel wall.",
      );
    if (
      ["ustekinumab", "guselkumab", "risankizumab", "mirikizumab"].includes(
        name,
      )
    ) {
      const messengers = name === "ustekinumab" ? "IL-12 and IL-23" : "IL-23";
      return response(
        site,
        "lining",
        messengers,
        where,
        "Blocking signals from " +
          messengers +
          " can dampen immune activity in the inflamed bowel.",
      );
    }
    return response(
      site,
      "lining",
      "Bowel inflammation",
      where,
      "Less inflammation in the affected bowel can reduce symptoms. This view follows the response in the intestinal lining.",
    );
  }
  if (
    ["arthritis", "ra"].includes(id) &&
    t.region === "Colon" &&
    name === "infliximab"
  )
    return response(
      "Joint lining",
      "joint",
      "Tumor necrosis factor (TNF)",
      "Inflamed synovium",
      "Infliximab binds TNF. This can limit inflammatory signaling in the tissue lining affected joints.",
    );
  if (
    name === "dupilumab" &&
    ["asthma", "copd", "lung", "swallow"].includes(id)
  ) {
    const swallowing = id === "swallow";
    return response(
      swallowing ? "Esophagus" : "Airways",
      "lining",
      "IL-4 and IL-13 signaling",
      swallowing
        ? "Esophagus in eosinophilic esophagitis"
        : "Airways with type 2 inflammation",
      "Dupilumab blocks signaling by IL-4 and IL-13. " +
        (swallowing
          ? "In eosinophilic esophagitis, reducing inflammation in the esophagus can ease swallowing difficulty."
          : "These signals help sustain inflammation in the airways in selected forms of lung disease."),
    );
  }
  if (name === "tocilizumab" && id === "lung")
    return response(
      "Lung tissue",
      "lining",
      "IL-6 receptors",
      "Systemic sclerosis-associated interstitial lung disease",
      "Blocking IL-6 signaling can slow the decline in lung function in this specific form of interstitial lung disease.",
    );
  if (name === "selpercatinib" && ["mtc", "thyroid"].includes(id))
    return response(
      "Thyroid",
      "dna",
      "RET kinase",
      "Medullary thyroid cancer with an eligible RET mutation",
      "Selpercatinib inhibits RET signaling in susceptible tumor cells. The thyroid marks the origin of the cancer. This example requires active disease.",
    );
  if (name === "octreotide" && id === "obstruction")
    return response(
      "Intestines",
      "lining",
      "Digestive secretions",
      "Bowel contents upstream of an obstruction",
      "With less digestive fluid entering the bowel, less fluid can collect above a blockage. The drug does not remove the obstruction.",
    );
  if (name === "desmopressin" && id === "bleeding")
    return response(
      "Circulation",
      "plasma",
      "Clotting proteins",
      "Blood plasma",
      "In certain bleeding disorders, desmopressin can raise circulating levels of factor VIII and von Willebrand factor, helping blood clot.",
    );
  if (name === "lamivudine" && ["hepatitis", "liver"].includes(id))
    return response(
      "Liver",
      "dna",
      "Hepatitis B virus polymerase",
      "Infected liver cells",
      "Liver cells convert lamivudine to an active form that interrupts synthesis of hepatitis B viral DNA.",
    );
  if (name === "calcium carbonate" && id === "reflux")
    return response(
      "Stomach",
      "lining",
      "Acid neutralization",
      "Stomach contents",
      "Calcium carbonate reacts with gastric acid. The less acidic contents can cause less burning if they flow back into the esophagus.",
    );
  if (["doxazosin", "terazosin"].includes(name) && id === "pressure")
    return response(
      "Arteries",
      "muscle",
      "Alpha-1 adrenergic receptors",
      "Vascular smooth muscle",
      "Blocking alpha-1 receptors relaxes muscle in blood vessel walls, reducing vascular resistance and lowering blood pressure.",
    );
  if (name === "montelukast" && id === "allergy")
    return response(
      "Nose",
      "lining",
      "CysLT1 receptors",
      "Nasal lining",
      "Blocking leukotriene signaling in the nasal lining can ease symptoms of allergic rhinitis.",
    );
  if (name === "clonidine" && id === "adhd")
    return response(
      "Brain",
      "nerve",
      "Central alpha-2 adrenergic receptors",
      "Central nervous system",
      "Clonidine activates alpha-2 adrenergic receptors. The way this changes ADHD symptoms is uncertain.",
    );
  if (name === "trospium" && id === "schizophrenia")
    return response(
      undefined,
      "membrane",
      "Peripheral muscarinic receptors",
      "Outside the central nervous system",
      "In this combination, trospium blocks peripheral muscarinic signaling to limit some effects of xanomeline outside the brain.",
    );
  if (
    ["ethinyl estradiol", "norethindrone"].includes(name) &&
    id === "osteoporosis"
  )
    return name === "ethinyl estradiol"
      ? response(
          "Bone",
          "bone",
          "Bone turnover",
          "Postmenopausal bone loss",
          "Estrogen can slow the breakdown of bone that accelerates after menopause.",
        )
      : response(
          "Pelvic region",
          "lining",
          "Endometrial response",
          "Uterine lining",
          "The progestin helps limit growth of the uterine lining in response to estrogen. The two components play different roles.",
        );
  if (id === "insomnia" && ["diphenhydramine", "doxepin"].includes(name))
    return response(
      "Brain",
      "nerve",
      "Histamine H1 receptors",
      "Wakefulness circuits",
      "Histamine helps sustain wakefulness. Blocking H1 signaling in the brain can increase drowsiness.",
    );
  if (name === "diphenhydramine" && id === "parkinson")
    return response(
      "Brain",
      "nerve",
      "Cholinergic signaling",
      "Movement circuits",
      "Diphenhydramine has anticholinergic effects. This example concerns relief of selected symptoms of parkinsonism.",
    );
  if (id === "bipolar" && ["carbamazepine", "valproate"].includes(name))
    return response(
      "Brain",
      "nerve",
      "Neuronal signaling",
      "Mood regulation",
      "This example concerns manic episodes. The link between changes in nerve cell activity and control of mania is incompletely understood.",
    );
  if (
    id === "migraine" &&
    [
      "valproate",
      "botulinum toxin type a",
      "propranolol",
      "timolol",
      "topiramate",
    ].includes(name)
  )
    return response(
      undefined,
      "nerve",
      "Migraine prevention",
      "Neural pathways involved in migraine",
      "This example concerns reducing how often migraine attacks occur. The exact mechanism of prevention is uncertain.",
    );
  if (id === "obesity" && ["bupropion", "topiramate"].includes(name))
    return response(
      "Brain",
      "nerve",
      "Appetite regulation",
      "Brain pathways involved in eating",
      "This ingredient is part of a combination used for weight management. Its precise contribution to the effect on food intake is uncertain.",
    );
  return t;
}

export function applyDiagnosis(
  drug: Drug,
  action: ReturnType<typeof activeDrug>,
  id?: string,
) {
  const link = indication(drug, id);
  if (!link) return;
  if (!action.components.length) {
    action.target = forUse(action.target, link);
    return;
  }
  action.components = action.components.map((t) => forUse(t, link));
  action.target.componentSites = action.components.map((t) => ({
    name: t.names,
    site: t.where,
    organ: t.organ,
    target: t.target,
  }));
}
