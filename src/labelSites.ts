import { isRegion, type RegionSite } from "./scene/targetRegions.ts";
import type { AtlasPart } from "./scene/anatomy.ts";
import type { Diagram } from "./targetSites.ts";
import type { ActiveDrug } from "./targets.ts";

// Keys are assigned offline by scripts/label_sites.py. Keep the tissue of
// origin distinct from the spread of a disease or the distribution of a dose.
type Illustration = [
  AtlasPart | RegionSite | undefined,
  string,
  string,
  string,
  Diagram,
];
const contexts: Record<string, Illustration> = {
  arthritis: [
    "Joint lining",
    "Synovium · inflammatory arthritis example",
    "Inflammation inside a joint",
    "Immune activity in the joint lining can lead to pain and swelling. This example shows one place where treatment can reduce inflammation.",
    "joint",
  ],
  jointPain: [
    "Joint lining",
    "Inflamed joint · arthritis example",
    "Cyclooxygenase enzymes",
    "Reducing prostaglandin production can ease pain and inflammation in an affected joint. Other tissues also make these signals.",
    "joint",
  ],
  plaques: [
    "Skin",
    "Skin · plaque psoriasis example",
    "Psoriasis plaques",
    "Changes in immune signaling or skin cell growth can reduce the thickening and scaling of affected skin.",
    "skin",
  ],
  eczema: [
    "Skin",
    "Skin · atopic dermatitis example",
    "Inflammation in affected skin",
    "Reducing inflammatory signals can relieve itching and inflammation in the skin.",
    "skin",
  ],
  gut: [
    "Colon",
    "Colon · ulcerative colitis example",
    "Inflammatory activity in the bowel",
    "Treatment can dampen the immune response that contributes to inflammation in the lining of the large intestine.",
    "lining",
  ],
  cough: [
    "Brain",
    "Brainstem · cough suppression",
    "Cough reflex",
    "Dextromethorphan acts centrally to reduce the urge to cough.",
    "nerve",
  ],
  asthma: [
    "Airways",
    "Bronchial lining · asthma example",
    "Airway inflammation",
    "Treatment can reduce inflammation affecting the airways. The precise immune signals involved vary by active drug.",
    "lining",
  ],
  decongest: [
    "Nose",
    "Nasal lining · allergy example",
    "Allergic inflammation",
    "Reducing the response to allergy signals in the nasal lining can ease symptoms such as sneezing and a runny nose.",
    "lining",
  ],
  epinephrine: [
    undefined,
    "Blood vessels, airways and heart",
    "Alpha and beta adrenergic receptors",
    "In anaphylaxis, epinephrine tightens blood vessels to raise blood pressure and relaxes airway muscle to ease breathing. It also stimulates the heart.",
    "membrane",
  ],
  anesthetic: [
    "Peripheral nerve",
    "Peripheral nerve block example",
    "Voltage-gated sodium channels",
    "Blocking sodium entry interrupts electrical impulses along the nerve. The illustrated nerve is an example. The actual block site varies.",
    "nerve",
  ],
  gast: [
    "Stomach",
    "Stomach contents · antacid example",
    "Gastric acid",
    "Neutralizing some of the acid raises the pH of stomach contents and can temporarily relieve heartburn.",
    "lining",
  ],
  constipation: [
    "Colon",
    "Intestinal contents · constipation example",
    "Bowel function",
    "Treatment can help move stool through the bowel. The specific mechanism varies between laxatives.",
    "lining",
  ],
  contraception: [
    "Pelvic region",
    "Ovary · contraception example",
    "Ovulation",
    "This hormone pathway can delay or suppress release of an egg. Other mechanisms may contribute, and ovulation can still occur.",
    "lining",
  ],
  eye: [
    "Eye",
    "Retina · example of a retinal vascular disorder",
    "VEGF signaling",
    "Blocking signals for blood vessel growth can reduce leakage from abnormal retinal vessels.",
    "eye",
  ],
  pulmonary: [
    "Lungs",
    "Pulmonary arteries · pulmonary hypertension example",
    "Pulmonary vascular resistance",
    "Treatment can reduce the resistance to blood flow through vessels in the lungs.",
    "membrane",
  ],
  bladder: [
    "Bladder",
    "Urinary tract lining · bladder example",
    "Local urinary discomfort",
    "Phenazopyridine acts on the lining of the urinary tract to relieve discomfort. Its precise mechanism is uncertain.",
    "lining",
  ],
  hiv: [
    "Lymph node",
    "CD4 cells in lymphoid tissue · HIV example",
    "HIV reverse transcriptase",
    "In infected cells, the activated drug interrupts the copying of viral genetic material. CD4 cells circulate through many tissues.",
    "node",
  ],
  enteric: [
    "Colon",
    "Nerves in the bowel · opioid effects",
    "Peripheral mu opioid receptors",
    "Blocking the effect of opioids on these receptors can restore movement of intestinal contents.",
    "nerve",
  ],
  acne: [
    "Skin",
    "Hair follicles and surrounding skin · acne example",
    "Acne lesions",
    "Treatment acts in and around the follicles where acne lesions form. The specific process depends on the active drug.",
    "skin",
  ],
  cystitis: [
    "Bladder",
    "Lower urinary tract · bladder infection example",
    "Susceptible bacteria",
    "Antimicrobial activity targets susceptible bacteria in the urinary tract. The illustration shows a bladder infection.",
    "bacterium",
  ],
  spasm: [
    "Skeletal muscle",
    "Junction of nerve and muscle",
    "Acetylcholinesterase",
    "Slowing the breakdown of acetylcholine helps the nerve signal reach the muscle.",
    "nerve",
  ],
  hepatitis: [
    "Liver",
    "Infected liver cells · chronic hepatitis B example",
    "Hepatitis B virus polymerase",
    "The active form interferes with copying the viral genome in infected liver cells.",
    "protein",
  ],
  breast: [
    "Breast tissue",
    "Breast cancer · tissue of origin",
    "Susceptible breast cancer cells",
    "This example shows breast tissue where a tumor can originate. Treatment may also affect cells elsewhere, including sites of spread.",
    "surface",
  ],
  lung: [
    "Lung tissue",
    "Non-small cell lung cancer · tissue of origin",
    "Susceptible tumor cells",
    "The marker shows where this cancer starts. Tumor growth and the response to treatment depend on the biology of the cancer cells.",
    "surface",
  ],
  prostate: [
    "Pelvic region",
    "Prostate cancer · tissue of origin",
    "Susceptible prostate cancer cells",
    "This example shows the tissue where prostate cancer begins. Treatment can also act on cells that have spread beyond the prostate.",
    "surface",
  ],
  marrow: [
    "Bone marrow",
    "Blood-forming tissue · leukemia example",
    "Leukemia cells",
    "Abnormal blood cells can crowd out healthy cells in bone marrow. Treatment can act on susceptible leukemia cells in the marrow and elsewhere.",
    "marrow",
  ],
  myeloma: [
    "Bone marrow",
    "Bone marrow · multiple myeloma example",
    "Abnormal plasma cells",
    "Myeloma cells can accumulate in the marrow. Treatment can reduce the number of these abnormal plasma cells.",
    "marrow",
  ],
  colon: [
    "Colon",
    "Colorectal cancer · colon example",
    "Susceptible cancer cells",
    "The view shows an example of where a colorectal tumor can begin. Treatment may also affect cells at distant sites.",
    "surface",
  ],
};
type Cue = Pick<
  ActiveDrug,
  | "target"
  | "effect"
  | "where"
  | "diagram"
  | "region"
  | "organ"
  | "penile"
  | "scope"
>;
// A label listing arthritis among several indications does not establish
// that this person is treating a joint. Keep local preparations separate.
export const corticosteroid: Cue = {
  scope: "multi-tissue",
  where: "Immune cells and other tissues",
  target: "Glucocorticoid receptors",
  effect:
    "Glucocorticoids change gene activity in many cells. They can reduce the production of inflammatory signals and dampen immune responses.",
  diagram: "nucleus",
};
export const systemicNSAID: Cue = {
  scope: "multi-tissue",
  where: "Pain pathways and inflamed tissues",
  target: "Cyclooxygenase enzymes",
  effect:
    "Blocking these enzymes reduces the production of prostaglandins, chemical signals that contribute to pain and inflammation.",
  diagram: "protein",
};
export function labelSite(
  key: string | undefined,
  route: string,
): Cue | undefined {
  if (key === "steroid") return corticosteroid;
  if (key === "jointPain" && route !== "Topical") return systemicNSAID;
  if (key === "erectile")
    return {
      penile: true,
      scope: "indication",
      where: "Penis · erectile tissue",
      target: "Smooth muscle in the erectile tissue",
      effect:
        "Alprostadil relaxes smooth muscle, allowing blood to fill the erectile tissue.",
    };
  if (!key || !Object.hasOwn(contexts, key)) return;
  const [site, where, target, effect, diagram] = contexts[key];
  if (!site) return { where, target, effect, diagram, scope: "multi-tissue" };
  return {
    scope: ["breast", "lung", "prostate", "colon"].includes(key)
      ? "origin"
      : "indication",
    where,
    target,
    effect,
    diagram,
    ...(isRegion(site) ? { region: site } : { organ: site }),
  };
}
