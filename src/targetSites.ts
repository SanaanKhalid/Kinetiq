import { registerSites } from "./regionalExamples.ts";
import { label } from "./science.ts";
import type { ActiveDrug } from "./targets.ts";
import type { AtlasPart } from "./scene/anatomy.ts";

import { isRegion } from "./scene/targetRegions.ts";
import type { RegionSite } from "./scene/targetRegions.ts";
export type { RegionSite } from "./scene/targetRegions.ts";
export type Diagram =
  | "marrow"
  | "joint"
  | "nerve"
  | "bone"
  | "node"
  | "nucleus"
  | "surface"
  | "channel"
  | "membrane"
  | "protein"
  | "bacterium"
  | "wall"
  | "skin"
  | "lining"
  | "eye"
  | "muscle"
  | "plasma"
  | "dna";
export type Mechanism = [
  target: string,
  action: string,
  targetId: string,
  moleculeId: string,
];
export type Mechanisms = Record<string, Mechanism[]>;
export const compoundUrl = (id: string) =>
  "https://www.ebi.ac.uk/chembl/explore/compound/" + id;

// The source is a representative label, even for an exact ingredient name.
// A systemic drug can have other uses and other sites. Never resolve a pack
// to a single route unless the individual forms support that route.
type Site = Pick<
  ActiveDrug,
  "where" | "effect" | "target" | "organ" | "region" | "diagram" | "scope"
> & { source: string };
const sites = new Map<string, Site>();
function at(
  routes: string,
  names: string,
  location: AtlasPart | RegionSite | undefined,
  where: string,
  target: string,
  effect: string,
  id: string,
  diagram?: Diagram,
  scope?: Site["scope"],
) {
  if (scope === "multi-tissue" && location)
    throw Error(
      "Systemic actions cannot have a single anatomical pin: " + names,
    );
  const local = location !== undefined && isRegion(location);
  const item: Site = {
    region: local ? location : undefined,
    organ: local ? undefined : location,
    where,
    target,
    effect,
    source: id.startsWith("https://") ? id : label(id),
    diagram,
    scope,
  };
  for (const route of routes.split("|"))
    for (const name of names.split("|")) {
      const key = route + ":" + name;
      if (sites.has(key)) throw Error("Duplicate site example for " + key);
      sites.set(key, item);
    }
}
const oral = "swallowed",
  systemic = oral + "|Injectable";
at(
  systemic,
  "morphine|hydromorphone|oxycodone|hydrocodone|oxymorphone|fentanyl|sufentanil|remifentanil|alfentanil|methadone",
  "Brain",
  "Brain and spinal cord",
  "Mu opioid receptors",
  "Activation changes how nerve circuits transmit and perceive pain.",
  "2c7e8b94-746e-4880-93cb-bd886048c1b5",
);
at(
  systemic,
  "alprazolam|clonazepam|midazolam|lorazepam|diazepam|chlordiazepoxide|clobazam|temazepam|oxazepam|triazolam|flurazepam|estazolam",
  "Brain",
  "Nerve cells in the brain",
  "GABA-A receptors",
  "Enhances the effect of GABA, a chemical signal that quiets nerve activity.",
  "563e09db-2f3d-4ce8-b356-ae44477be6d0",
  "channel",
);
at(
  oral + "|Sublingual",
  "zolpidem",
  "Brain",
  "Brain circuits involved in sleep",
  "GABA-A receptors",
  "Enhances inhibitory signals that help promote sleep.",
  "83510333-f07d-4b81-a3ae-2801d114bd31",
  "channel",
);
at(
  systemic,
  "quetiapine|risperidone|olanzapine|paliperidone|lurasidone|ziprasidone",
  "Brain",
  "Nerve connections in the brain",
  "Dopamine and serotonin receptors",
  "Blocking certain dopamine and serotonin signals may contribute to the antipsychotic effect. The full mechanism is uncertain.",
  "ea9b9ed1-4be0-4dc0-b1dd-239caff5253e",
);
at(
  oral,
  "lamotrigine",
  "Brain",
  "Nerve cells in the brain",
  "Sodium channels · proposed",
  "One proposed mechanism is that stabilizing nerve cell membranes limits release of excitatory signals. The exact mechanism is uncertain.",
  "6090d21d-4304-70ff-e063-6294a90a0951",
  "channel",
);
at(
  oral,
  "pregabalin|gabapentin",
  "Brain",
  "Central nervous system",
  "Calcium channel α₂δ subunit",
  "Binding to this part of a calcium channel may change the release of chemical messengers between nerve cells.",
  "4cda70e8-9ae1-4958-8c86-1bc633be982b",
  "channel",
);
at(
  oral,
  "venlafaxine|desvenlafaxine|duloxetine|levomilnacipran|milnacipran",
  "Brain",
  "Nerve connections in the brain",
  "Serotonin and norepinephrine transporters",
  "Slows reuptake of these two messengers, changing how signals pass between nerve cells.",
  "c69d16fd-b82d-4708-aece-ab4f60b29cc6",
);
at(
  oral,
  "levodopa",
  "Brain",
  "Motor circuits in the brain",
  "Dopamine supply",
  "Levodopa can cross into the brain, where enzymes convert it into dopamine to help control movement.",
  "8f03374a-70a1-45e8-83e7-ee0f3f0541a1",
);
at(
  oral,
  "carbidopa",
  undefined,
  "Tissues outside the brain",
  "Dopa decarboxylase",
  "Reduces the conversion of levodopa to dopamine outside the brain, leaving more levodopa available to enter the brain.",
  "8f03374a-70a1-45e8-83e7-ee0f3f0541a1",
);
at(
  systemic,
  "metoprolol|atenolol|bisoprolol|esmolol|nebivolol",
  "Heart",
  "Heart muscle and pacemaker cells",
  "Beta-1 adrenergic receptors",
  "Dampens the heart’s response to adrenaline. This can slow the heartbeat and reduce its workload.",
  "b5f4fed2-369c-4808-a682-8a5b8cfdbb4f",
);
at(
  systemic + "|Transdermal|Sublingual",
  "nitroglycerin|isosorbide mononitrate|isosorbide dinitrate",
  "Arteries",
  "Veins and arteries",
  "Vascular smooth muscle",
  "Relaxes blood vessel walls, especially in veins. Less blood returns to the heart, reducing its workload.",
  "532e30c4-cbda-4450-b0a0-e08601c202fb",
);
at(
  oral,
  "warfarin",
  "Liver",
  "Liver cells",
  "Vitamin K recycling",
  "Restricts vitamin K recycling. The liver then makes fewer functioning vitamin K–dependent clotting factors.",
  "991b1e3e-236e-44cf-ad61-7233f777ce67",
);
at(
  oral,
  "montelukast",
  "Airways",
  "Smooth muscle and immune cells in the airways",
  "CysLT1 receptors",
  "Blocking leukotriene signals can reduce airway narrowing and swelling in asthma.",
  "1eeb3123-9e93-4681-8096-800a7c7acf8a",
);
at(
  oral + "|Nasal",
  "cetirizine|fexofenadine|levocetirizine|desloratadine|loratadine|azelastine|olopatadine",
  "Nose",
  "Nasal lining in allergic rhinitis",
  "Histamine H1 receptors",
  "Blocking histamine signals here can reduce allergy symptoms such as sneezing and itching.",
  "04a6087e-d854-4e70-9d89-3971890a44a3",
  "lining",
);
at(
  "Injectable|Pack",
  "adalimumab|infliximab|golimumab|certolizumab pegol|etanercept",
  "Joint lining",
  "Joint lining · inflammatory arthritis example",
  "Tumor necrosis factor (TNF)",
  "Binding TNF limits the inflammatory signals it can send to nearby cells.",
  "608d4f0d-b19f-46d3-749a-7159aa5f933d",
  "joint",
);
at(
  "Ophthalmic",
  "timolol|betaxolol|levobunolol|carteolol",
  "Eye",
  "Fluid-producing tissue inside the eye",
  "Beta adrenergic receptors",
  "Reduces production of aqueous humor, helping to lower pressure inside the eye.",
  "f949fa34-6a9a-40d5-91ab-ff1cbb79b9ea",
  "eye",
);
at(
  "Ophthalmic",
  "latanoprost|travoprost|tafluprost",
  "Eye",
  "Fluid drainage pathways in the eye",
  "Prostaglandin receptors",
  "Increases the outflow of aqueous humor, helping to lower pressure inside the eye.",
  "be74d517-7f73-a74c-e053-2a95a90a3819",
  "eye",
);
at(
  "Ophthalmic",
  "olopatadine|ketotifen|azelastine|epinastine",
  "Eye",
  "Surface of the eye",
  "Histamine signaling",
  "Can reduce itching from allergic reactions on the surface of the eye.",
  "6d07a5d6-265c-4735-97b3-8a2575b276cb",
  "eye",
);
at(
  "Ophthalmic",
  "dexamethasone|prednisolone|loteprednol etabonate|fluorometholone|difluprednate",
  "Eye",
  "Inflamed tissues in the eye",
  "Inflammatory signaling",
  "This corticosteroid can suppress local inflammation in the eye.",
  "a0aa9dc9-265c-4dd6-9b03-276a47217839",
  "eye",
);
at(
  "Topical",
  "lidocaine|prilocaine|tetracaine|benzocaine",
  "Skin",
  "Local sensory nerve endings",
  "Voltage-gated sodium channels",
  "Blocking electrical impulses in sensory nerves can temporarily numb the treated area.",
  "f73d4546-c9ac-4155-8492-552d6ce70c84",
  "channel",
);
at(
  "Topical",
  "diclofenac",
  "Skin",
  "Tissues under the application area",
  "Cyclooxygenase enzymes",
  "Reducing prostaglandin formation can help relieve local pain and inflammation.",
  "249f4547-deb1-47bc-8864-bae11124e4d0",
  "skin",
);
at(
  "Topical|Paste",
  "petrolatum|zinc oxide|dimethicone",
  "Skin",
  "Skin surface · protectant use",
  "Outer skin barrier",
  "In a skin protectant, this ingredient forms a barrier over the treated area.",
  "a92c18f7-52b2-43e4-bae3-2bab9de22671",
  "skin",
);
at(
  "Topical|Soap",
  "salicylic acid",
  "Skin",
  "Skin surface · acne example",
  "Clogged pores",
  "In acne products, this ingredient helps clear pores and prevent new blemishes. Other formulations have different uses.",
  "535aa2fd-6671-0787-e063-6394a90a5799",
  "skin",
);
at(
  "Topical|Soap",
  "benzoyl peroxide",
  "Skin",
  "Acne-prone skin",
  "Acne lesions",
  "Acts locally to help clear acne and prevent new blemishes.",
  "e01859b1-057e-4b01-8b37-2df378aae212",
  "skin",
);
at(
  "Topical",
  "tretinoin|adapalene|tazarotene|trifarotene",
  "Skin",
  "Hair follicles in acne-prone skin",
  "Retinoid signaling",
  "In acne treatment, this topical retinoid changes how skin cells mature and shed inside follicles.",
  "1412aba5-71aa-4cce-8db4-c189bed1852c",
  "skin",
);
at(
  "Toothpaste|Mouthwash|Oral Gel|Oral Foam",
  "sodium fluoride|stannous fluoride",
  "Mouth",
  "Tooth surfaces",
  "Tooth enamel",
  "Topical fluoride helps teeth resist decay.",
  "a50d4259-8a79-417e-b381-72c7a8ec0418",
  "lining",
);
at(
  "Oral Gel|Oral Spray|Oral Lozenge|Oral Paste",
  "benzocaine|lidocaine",
  "Mouth",
  "Sensory nerves of the mouth",
  "Local nerve impulses",
  "Temporarily reduces pain signals from the treated tissue.",
  "340ccdab-0a02-454c-8d44-ced5667276ab",
  "channel",
);
at(
  "Vaginal",
  "estradiol",
  "Pelvic region",
  "Vaginal tissue · local estrogen use",
  "Estrogen receptors",
  "In local estrogen therapy, signaling in the vaginal lining can help relieve symptoms of thinning and dryness.",
  "110b9865-5a07-4d45-b560-e89947f12600",
  "lining",
);
for (const [enzyme, food] of [
  ["amylase", "starch"],
  ["lipase", "fat"],
  ["protease", "proteins"],
])
  at(
    oral,
    enzyme,
    "Intestines",
    "Inside the small intestine",
    "Digestion of " + food,
    "This replacement enzyme helps break down " +
      food +
      " into smaller units during digestion.",
    "e8f5d2fe-728d-42af-99a6-83dddc6539c5",
  );
at(
  systemic,
  "diltiazem|verapamil",
  "Heart",
  "Heart and blood vessel walls",
  "L-type calcium channels",
  "Limiting calcium entry changes electrical conduction in the heart and relaxes blood vessels.",
  "3e180dc7-c871-4efc-8755-cae882976c8d",
  "channel",
);
at(
  systemic,
  "amiodarone",
  "Heart",
  "Heart muscle and conduction pathways",
  "Cardiac ion channels",
  "Changes the time it takes heart cells to reset between electrical impulses, helping control abnormal rhythms.",
  "337c5695-e3f8-41c6-a088-a492d5c60215",
  "channel",
);
at(
  systemic + "|Inhalant",
  "treprostinil",
  "Lungs",
  "Blood vessels in the lungs and elsewhere",
  "Prostacyclin signaling",
  "Relaxes pulmonary arteries, reducing resistance to blood flow. It also affects vessels elsewhere and platelet activity.",
  "cbc31ab1-a80f-4b50-a3b1-39910b0fb609",
  "membrane",
);
at(
  systemic,
  "levetiracetam|brivaracetam",
  "Brain",
  "Nerve terminals in the brain",
  "Synaptic vesicle protein SV2A",
  "Binding this protein may change how nerve cells release signals and help reduce seizures. The mechanism is incompletely understood.",
  "94d042f7-93b9-43bd-9ace-cfc61903b4d7",
  "membrane",
);
at(
  systemic + "|Oral Film",
  "aripiprazole",
  "Brain",
  "Nerve connections in the brain",
  "Dopamine and serotonin receptors",
  "Partial activation of some receptors and blockade of others may contribute to the clinical effect.",
  "56d996e7-abc5-48f7-9041-eab6eb06f5f2",
);
at(
  oral + "|Transdermal",
  "amphetamine|dextroamphetamine|lisdexamfetamine",
  "Brain",
  "Nerve terminals in the brain",
  "Dopamine and norepinephrine signaling",
  "Amphetamine activity increases release and limits reuptake of these messengers, changing the signals between nerve cells.",
  "a310fc51-2743-4755-8398-fed5402283f6",
  "membrane",
);
at(
  oral,
  "diphenhydramine|chlorpheniramine|brompheniramine",
  "Nose",
  "Nasal lining · allergy example",
  "Histamine H1 receptors",
  "Blocking histamine signaling can reduce sneezing and a runny nose in allergies. Other uses involve different tissues.",
  "dd0a8069-18d8-5696-e053-2995a90a2f22",
  "lining",
);
at(
  "Topical|Paste",
  "urea",
  "Skin",
  "Dry, thickened skin",
  "Outer skin layer",
  "This ingredient can soften and hydrate the outer layer of skin.",
  "ff306984-a52b-48d8-88a8-3a4c72109e63",
  "skin",
);
at(
  oral,
  "isotretinoin",
  "Skin",
  "Oil glands in the skin",
  "Sebaceous glands",
  "Reduces gland size and production of sebum, the oily substance that can contribute to acne.",
  "c2917c3d-3499-48a0-ba53-120cb979195d",
  "skin",
);
at(
  "Injectable",
  "somatropin|lonapegsomatropin",
  undefined,
  "Bone, liver and other tissues",
  "Growth hormone receptors",
  "Growth hormone stimulates production of IGF-1 in the liver and other tissues. Together these signals support growth, including bone growth in children.",
  "58d84ffa-4056-4e36-ad67-7bd4aef444a5",
  "membrane",
  "multi-tissue",
);
at(
  "Injectable",
  "ustekinumab",
  "Skin",
  "Skin · plaque psoriasis example",
  "IL-12 and IL-23",
  "Binding a shared part of these two messengers limits their ability to signal to immune cells.",
  "23b486eb-f48d-47d4-815e-1313d4ebfbfa",
  "skin",
);
at(
  "Injectable",
  "epoetin alfa|darbepoetin alfa|methoxy polyethylene glycol-epoetin beta",
  "Bone marrow",
  "Red cell precursors in bone marrow",
  "Erythropoietin receptors",
  "Stimulates immature cells in bone marrow to produce more red blood cells.",
  "1f2d0b28-9cc5-4523-80b8-637fdaf3f7a5",
  "marrow",
);
at(
  "Injectable",
  "filgrastim|pegfilgrastim",
  "Bone marrow",
  "White cell precursors in bone marrow",
  "G-CSF receptors",
  "Stimulates production of neutrophils, a type of white blood cell.",
  "97cc73cc-b5b7-458a-a933-77b00523e193",
  "marrow",
);
at(
  "Injectable",
  "heparin",
  "Circulation",
  "Blood plasma",
  "Antithrombin",
  "Enhances the ability of antithrombin to inactivate clotting factors, including thrombin and factor Xa.",
  "92a6f533-1a3d-4734-b413-d245592454e3",
  "plasma",
);
at(
  "Injectable",
  "enoxaparin|dalteparin",
  "Circulation",
  "Blood plasma",
  "Antithrombin and factor Xa",
  "Helps antithrombin inhibit activated clotting factors, particularly factor Xa.",
  "1e0ac5e2-329c-d0a8-e063-6394a90afba8",
  "plasma",
);
at(
  "Injectable",
  "insulin, regular, human|insulin aspart, human|insulin isophane, human|insulin lispro, human|insulin glulisine",
  "Liver",
  "Liver, skeletal muscle and fat",
  "Insulin receptors",
  "Insulin signaling reduces glucose production by the liver and helps muscle and fat take up glucose.",
  "b60e8dd0-1d48-4dc9-87fd-e14675255e8c",
);
at(
  "Injectable|Pack",
  "delandistrogene moxeparvovec",
  "Skeletal muscle",
  "Skeletal muscle fibers",
  "Micro-dystrophin expression",
  "This gene therapy is designed to help muscle cells produce a shortened version of dystrophin, a protein that supports muscle fibers.",
  "3525abcd-fbd2-46c5-9706-cffdf2e8a361",
  "muscle",
);
at(
  "Injectable|Pack",
  "etranacogene dezaparvovec",
  "Liver",
  "Liver cells",
  "Factor IX production",
  "This gene therapy is designed to help liver cells make a form of factor IX, a protein involved in blood clotting.",
  "35b2db65-4c6c-4173-ab56-b2bca69193bd",
);
at(
  "Injectable|Pack",
  "onasemnogene abeparvovec",
  "Spinal cord",
  "Motor neurons in the spinal cord",
  "Survival motor neuron protein",
  "This gene therapy aims to restore production of a protein needed for motor neuron function.",
  "68cd4f06-70e1-40d8-bedb-609ec0afa471",
  "nerve",
);
at(
  systemic,
  "famotidine|nizatidine|cimetidine",
  "Stomach",
  "Acid-producing cells in the stomach",
  "Histamine H2 receptors",
  "Blocks the signal that tells stomach cells to secrete acid.",
  "a06502d9-7903-4f37-833e-e5763d502def",
  "membrane",
);
at(
  oral,
  "orforglipron",
  undefined,
  "Appetite pathways and digestive tract",
  "GLP-1 receptor signaling",
  "Orforglipron activates GLP-1 receptors and reduces food intake, likely by reducing appetite. It can also slow stomach emptying.",
  "8ac446c5-feba-474f-a103-23facb9b5c62",
  "membrane",
  "multi-tissue",
);
at(
  oral,
  "hyoscyamine",
  "Intestines",
  "Digestive smooth muscle",
  "Muscarinic receptors",
  "Blocking acetylcholine signaling can reduce movement and secretions in the digestive tract.",
  "512f3202-4ecf-1218-e063-6294a90a0544",
);
at(
  oral,
  "simethicone",
  "Stomach",
  "Gas bubbles in the stomach and intestine",
  "Gas and foam",
  "Acts on small gas bubbles in the digestive tract, helping them combine so gas can pass more easily.",
  "57f92baf-e15d-44a7-9924-a05cd5703ada",
);
at(
  "Injectable|Pack",
  "immunoglobulin g",
  "Circulation",
  "Blood and tissue fluids · antibody replacement",
  "Antigens recognized by antibodies",
  "In replacement therapy, pooled antibodies recognize many different foreign substances. Immune-modulating uses can involve other mechanisms.",
  "6f1933e0-240f-48f4-b246-8a30e63a4160",
  "plasma",
);
at(
  "Injectable|Pack",
  "albumin human, usp",
  "Circulation",
  "Blood plasma",
  "Fluid balance",
  "Albumin contributes to the pressure that helps keep water in the circulation. Its effect depends on the formulation and fluid balance.",
  "ad74b7f5-b380-47ab-b19d-eef92c8eb7a4",
  "plasma",
);
at(
  "Injectable",
  "factor viii",
  "Circulation",
  "Blood plasma",
  "Clotting factor VIII",
  "Replaces a clotting protein that is deficient in hemophilia A and supports the steps that form a clot.",
  "a8ef06b8-b041-054e-e58d-fd8a994a8071",
  "plasma",
);
at(
  "Topical",
  "tolnaftate|clotrimazole|miconazole|econazole|terbinafine",
  "Skin",
  "Susceptible fungi on the skin",
  "Fungal growth",
  "Acts locally against susceptible fungi that can cause skin infections.",
  "3f8d45e1-54a2-a658-e063-6294a90a6cbb",
  "skin",
);
at(
  "Vaginal",
  "clotrimazole|miconazole|terconazole|tioconazole",
  "Pelvic region",
  "Susceptible yeast in vaginal tissue",
  "Fungal growth",
  "Acts locally against susceptible yeast that can cause vaginal infections.",
  "fd010006-f646-46ed-841a-9f247b19e397",
  "lining",
);
at(
  "Topical|Soap",
  "povidone-iodine",
  "Skin",
  "Skin surface · antiseptic use",
  "Microorganisms",
  "Acts on susceptible microorganisms on the skin surface.",
  "c9036a83-22f5-4a09-b01c-7093d4192c19",
  "skin",
);
at(
  "Shampoo|Topical|Soap",
  "coal tar",
  "Skin",
  "Affected skin · psoriasis example",
  "Itching and flaking",
  "Acts locally to help relieve the itching and flaking associated with psoriasis.",
  "e17bd664-748b-417c-a247-9acc7bc7eec3",
  "skin",
);
for (const [name, substance, where, target, effect, diagram] of [
  [
    "vitamin b12",
    "VitaminB12",
    "Developing blood cells and the nervous system",
    "Vitamin B12-dependent enzymes",
    "Vitamin B12 supports healthy red blood cell formation, nerve function and DNA synthesis.",
    "protein",
  ],
  [
    "ascorbic acid",
    "VitaminC",
    "Connective tissues throughout the body",
    "Collagen synthesis",
    "Vitamin C supports the enzymes needed to make collagen, a structural protein in connective tissue.",
    "protein",
  ],
  [
    "vitamin e",
    "VitaminE",
    "Cellular lipids",
    "Antioxidant activity",
    "Vitamin E helps protect fats in cells from oxidation.",
    "membrane",
  ],
] as const)
  for (const route of [oral, "Sublingual", "Oral Lozenge"]) {
    sites.set(route + ":" + name, {
      source:
        "https://ods.od.nih.gov/factsheets/" +
        substance +
        "-HealthProfessional/",
      where,
      target,
      effect,
      scope: "multi-tissue",
      diagram,
    });
  }
at(
  "Topical",
  "menthol|capsaicin",
  "Skin",
  "Sensory nerve endings in the skin",
  "Local pain signals",
  "In topical pain relievers this ingredient changes sensory signaling at the application area, which can temporarily relieve pain.",
  "d6c313a3-8dc6-4231-95b6-ac9399e1c1be",
  "channel",
);
at(
  "Ophthalmic",
  "pilocarpine",
  "Eye",
  "Iris sphincter muscle",
  "Muscarinic receptors",
  "Stimulates contraction of the muscle around the pupil, narrowing the opening.",
  "4ee2a840-1203-473a-aa42-316a3ddf2fbe",
  "eye",
);
at(
  "Ophthalmic",
  "cyclopentolate|tropicamide|atropine",
  "Eye",
  "Iris and ciliary muscle",
  "Muscarinic receptors",
  "Reduces the muscles’ response to acetylcholine, allowing the pupil to widen and changing near focus.",
  "ad85b220-6003-4a78-b900-5195ceaf0fd5",
  "eye",
);
at(
  "Ophthalmic",
  "brimonidine",
  "Eye",
  "Aqueous humor pathways · glaucoma example",
  "Alpha-2 adrenergic receptors",
  "Can lower eye pressure by reducing fluid production and increasing outflow.",
  "5a634ed6-f00a-472e-93c9-8dcd496997a2",
  "eye",
);
at(
  "Ophthalmic",
  "ketorolac|bromfenac|nepafenac|diclofenac",
  "Eye",
  "Inflamed tissues in the eye",
  "Prostaglandin synthesis",
  "This anti-inflammatory medicine limits production of prostaglandins in the eye.",
  "6905c57a-5c9a-414d-8034-c3598726a044",
  "eye",
);
at(
  "Injectable",
  "ranibizumab",
  "Eye",
  "Blood vessels of the retina",
  "VEGF signaling",
  "Blocking VEGF can help limit abnormal blood vessel growth and fluid leakage at the back of the eye.",
  "de4e66cc-ca05-4dc9-8262-e00e9b41c36d",
  "eye",
);
at(
  "Inhalant",
  "tiotropium|ipratropium|umeclidinium|aclidinium|glycopyrrolate|revefenacin",
  "Airways",
  "Airway smooth muscle",
  "Muscarinic receptors",
  "Blocking acetylcholine signals in airway muscle helps the airways stay open.",
  "c6343458-617b-41ed-8e96-763e91dc8e90",
  "membrane",
);
at(
  "Injectable|Pack",
  "rebisufligene etisparvovec",
  undefined,
  "Lysosomes inside target cells",
  "Sulfamidase production",
  "This therapy aims to restore activity of an enzyme that breaks down heparan sulfate inside cells.",
  "996fc33a-26d3-4fae-bd0c-a2edd7764539",
  "protein",
);
at(
  "Injectable|Pack",
  "pariglasgene brecaparvovec",
  "Liver",
  "Liver cells",
  "Glucose-6-phosphatase production",
  "This therapy is designed to help liver cells produce a functioning enzyme involved in releasing glucose.",
  "ef9144f5-10c3-47d9-a7c6-ab5ff11e9bf8",
);
// Prefer a label-based explanation when a general mechanism record
// obscures partial agonism or refers to several different DNA targets.
at(
  "Sublingual|Injectable|Buccal|Transdermal",
  "buprenorphine",
  "Brain",
  "Opioid signaling in the brain",
  "Mu opioid receptors",
  "Partially activates these receptors. The response differs from that of a full opioid agonist.",
  "b52cea0e-688f-4beb-bf7d-f228b81dbd23",
  "membrane",
);
at(
  oral,
  "lamivudine",
  undefined,
  "Inside infected cells · HIV example",
  "HIV reverse transcriptase",
  "After activation in the cell, this medicine interrupts the chain of DNA the virus is making. Hepatitis B treatment involves a different viral enzyme.",
  "a8a492ab-396a-4b7c-99b3-bcb6d3386f71",
  "protein",
);
at(
  "Inhalant",
  "dornase alfa",
  "Airways",
  "Thick mucus in the airways",
  "Extracellular DNA",
  "This enzyme cuts DNA strands in mucus, making it less thick and easier to clear.",
  "d8c78a7e-ff99-48f3-8952-643ec2ea0f86",
  "dna",
);
at(
  "Ophthalmic",
  "ciprofloxacin|besifloxacin|gatifloxacin|levofloxacin|moxifloxacin|ofloxacin",
  "Eye",
  "Susceptible bacteria in the eye",
  "Bacterial DNA replication",
  "These antibiotic drops block enzymes that bacteria need to copy their DNA. The example shows a bacterial eye infection.",
  "ab0c76cc-b4dd-49d1-b5c9-7af84b2ae5fa",
  "bacterium",
  "indication",
);
at(
  systemic,
  "ciprofloxacin",
  undefined,
  "Susceptible bacteria at the infection site",
  "DNA gyrase and topoisomerase IV",
  "Ciprofloxacin blocks two enzymes that bacteria need to copy and repair their DNA. The site depends on the infection.",
  "c08b37c3-5f01-47ed-9508-02813bbd008b",
  "bacterium",
);
at(
  oral,
  "doxycycline",
  undefined,
  "Depends on the condition being treated",
  "Bacterial growth or inflammation",
  "For bacterial infections, doxycycline stops susceptible bacteria from growing. Some oral formulations treat rosacea by reducing inflammation in the skin.",
  "https://medlineplus.gov/druginfo/meds/a682063.html",
  "protein",
  "indication",
);
at(
  "Inhalant",
  "glycopyrronium",
  "Airways",
  "Muscle around the airways",
  "Muscarinic receptors",
  "Blocking these receptors relaxes the muscle around the airways, allowing air to move more easily.",
  "ae02436e-9528-490e-a844-0c0f6f2843f9",
  "membrane",
);
at(
  oral,
  "glycopyrronium",
  undefined,
  "Salivary glands and stomach",
  "Muscarinic receptors",
  "Blocking nerve signals to glands reduces saliva and stomach acid secretion. The intended effect depends on the formulation and use.",
  "https://medlineplus.gov/druginfo/meds/a602014.html",
  "membrane",
  "multi-tissue",
);
registerSites(at);
const progestins = [
  "norethindrone",
  "levonorgestrel",
  "norgestimate",
  "desogestrel",
  "drospirenone",
  "norgestrel",
  "ethynodiol",
];
// Require the full pair and an applicable form. The role of an ingredient
// in a combination can be very different from its role on its own.
const localAnesthetics = new Map([
  ["lidocaine", "14b55cf9-f7cd-4bb4-a7c5-aba61abadef1"],
  ["articaine", "d18424f0-a691-11dd-ad8b-0800200c9a66"],
  ["prilocaine", "801a4f80-397b-46c5-ad3e-a80594e7bda2"],
  ["bupivacaine", "ee3b5bbe-4013-4682-b6ee-db86e7788077"],
]);
function pairedAction(
  name: string,
  route: string,
  swallowed: boolean,
  ingredients: string[],
): Site | undefined {
  if (ingredients.length !== 2) return;
  if (route === "Injectable" && ingredients.includes("epinephrine")) {
    const anesthetic = ingredients.find((n) => localAnesthetics.has(n));
    if (!anesthetic) return;
    const source = label(localAnesthetics.get(anesthetic)!);
    if (name === "epinephrine")
      return {
        source,
        where: "Small blood vessels near the injection",
        target: "Local blood flow",
        effect:
          "Epinephrine narrows nearby blood vessels. This slows the movement of the anesthetic into the bloodstream and can prolong local numbness.",
        diagram: "muscle",
      };
    return {
      source,
      region: "Peripheral nerve",
      where: "Local nerve fibers · anesthetic example",
      target: "Voltage-gated sodium channels",
      effect:
        "Blocking sodium channels temporarily stops nerves near the injection from transmitting pain signals.",
      diagram: "channel",
    };
  }
  if (!swallowed && route !== "Pack") return;
  if (ingredients.includes("ritonavir")) {
    const covid = ingredients.includes("nirmatrelvir");
    if (!covid && !ingredients.includes("lopinavir")) return;
    const source = label(
      covid
        ? "8a99d6d6-fd9e-45bb-b1bf-48c7f761232a"
        : "8290add3-4449-4e58-6c97-8fe1eec972e3",
    );
    if (name === "ritonavir")
      return {
        source,
        where: "Drug-metabolizing cells",
        target: "CYP3A enzymes",
        effect:
          "Ritonavir slows the breakdown of " +
          (covid ? "nirmatrelvir" : "lopinavir") +
          ", keeping more of it in the bloodstream.",
        diagram: "protein",
      };
    if (covid)
      return {
        source,
        where: "Cells infected with SARS-CoV-2",
        target: "SARS-CoV-2 main protease",
        effect:
          "Nirmatrelvir blocks a viral enzyme needed to process proteins that allow the virus to make copies of itself.",
        diagram: "protein",
      };
  }
  if (ingredients.includes("dextromethorphan")) {
    const depression = ingredients.includes("bupropion");
    if (!depression && !ingredients.includes("quinidine")) return;
    const source = label(
      depression
        ? "dcefda7c-9a68-278e-e053-2995a90aec79"
        : "484e0918-3442-49dc-8ccf-177f1f3ee9f3",
    );
    if (name === "dextromethorphan")
      return {
        source,
        where: "Central nervous system",
        target: "NMDA and sigma-1 receptors",
        effect:
          "Dextromethorphan blocks NMDA receptors and activates sigma-1 receptors. How this helps with " +
          (depression ? "depression" : "pseudobulbar affect") +
          " remains unclear.",
        scope: "indication",
        diagram: "membrane",
      };
    return {
      source,
      where: "Drug-metabolizing cells",
      target: "CYP2D6 enzymes",
      effect:
        (depression ? "Bupropion" : "Quinidine") +
        " slows the breakdown of dextromethorphan, increasing its concentration in blood." +
        (depression
          ? " Bupropion also affects norepinephrine and dopamine signaling."
          : ""),
      diagram: "protein",
    };
  }
}
const coughPartners = new Set([
  "acetaminophen",
  "benzocaine",
  "brompheniramine",
  "chlorpheniramine",
  "dexchlorpheniramine",
  "doxylamine",
  "guaifenesin",
  "hexylresorcinol",
  "menthol",
  "phenylephrine",
  "promethazine",
  "pseudoephedrine",
  "pyrilamine",
  "triprolidine",
]);
export function siteExample(
  name: string,
  route: string,
  swallowed: boolean,
  ingredients: string[],
  path: string[],
) {
  const pair = pairedAction(name, route, swallowed, ingredients);
  if (pair) return pair;
  if (
    name === "dextromethorphan" &&
    (swallowed || route === "Oral Lozenge") &&
    ingredients.every((n) => n === name || coughPartners.has(n))
  ) {
    return {
      organ: "Brain" as const,
      scope: "indication" as const,
      where: "Brain · cough suppression example",
      target: "Cough reflex",
      effect:
        "In cough medicines, dextromethorphan reduces activity in the part of the brain that triggers coughing.",
      source: "https://medlineplus.gov/druginfo/meds/a682492.html",
      diagram: "nerve" as const,
    };
  }
  if (
    swallowed &&
    ["tenofovir disoproxil", "tenofovir alafenamide", "lamivudine"].includes(
      name,
    ) &&
    ingredients.some((n) =>
      [
        "emtricitabine",
        "abacavir",
        "dolutegravir",
        "zidovudine",
        "efavirenz",
        "doravirine",
      ].includes(n),
    )
  ) {
    return sites.get(oral + ":emtricitabine");
  }
  if (
    ingredients.includes("thrombin") &&
    ingredients.includes("fibrinogen") &&
    (name === "thrombin" || name === "fibrinogen")
  )
    return {
      where: "Local clot formation · fibrin sealant",
      target: name === "thrombin" ? "Fibrinogen cleavage" : "Fibrin formation",
      effect:
        name === "thrombin"
          ? "Thrombin cuts fibrinogen into smaller units that assemble into a clot."
          : "This protein supplies the building blocks for a fibrin mesh.",
      source: label("a8708417-2f74-4dfa-b6f9-ef88f902e0fc"),
      diagram: "protein" as const,
    };
  if (path.includes("vitreous") && name === "aflibercept")
    return {
      region: "Eye" as const,
      where: "Retinal blood vessels",
      target: "VEGF signaling",
      effect:
        "Blocking VEGF can limit abnormal vessel growth and leakage near the retina.",
      source: label("86d8848b-111b-4da9-8957-7cccef1b8f66"),
      diagram: "eye" as const,
    };
  if (
    swallowed &&
    ingredients.includes("ethinyl estradiol") &&
    ingredients.some((x) => progestins.includes(x)) &&
    (name === "ethinyl estradiol" || progestins.includes(name))
  ) {
    return {
      region: "Pelvic region" as const,
      where: "Ovaries · combined contraceptive effect",
      scope: "response" as const,
      target:
        name === "ethinyl estradiol"
          ? "Estrogen receptors"
          : "Progesterone receptors",
      effect:
        "Together, the hormones change feedback to the brain and pituitary. This suppresses signals that trigger the release of an egg from an ovary.",
      source: label("a7a1fb54-5a24-40ff-b862-dea256309b7d"),
      diagram: "protein" as const,
    };
  }

  return sites.get((swallowed ? oral : route) + ":" + name);
}

// These are illustrations of mechanism *types*. A protein’s name does not
// establish its organ, an infection site or an indication for this product.
export const nuclearReceptor = (target: string) =>
  /^(?:Glucocorticoid|Estrogen|Progesterone|Androgen|Vitamin D|Retinoic acid|Mineralocorticoid|Thyroid hormone) receptor/i.test(
    target,
  );
export function diagramFor(target: string): Diagram {
  if (/^(Coagulation factor|Thrombin$|von Willebrand)/i.test(target))
    return "plasma";
  if (/penicillin.binding/i.test(target)) return "wall";
  if (/bacteri|DNA gyrase/i.test(target)) return "bacterium";
  if (
    /ion channel|sodium channel|calcium channel|potassium channel|GABA-A|chloride channel/i.test(
      target,
    )
  )
    return "channel";
  if (/^(DNA|Deoxyribonucleic acid)$/i.test(target)) return "dna";
  if (
    /adrenergic|opioid receptor|histamine H|serotonin (?:\d|transporter)|(?:norepinephrine|serotonin|dopamine) transport|dopamine (?:D|receptor)|muscarinic|angiotensin II|insulin receptor|GLP-1|prostanoid|GABA-B|melatonin receptor|epidermal growth factor receptor|Gonadotropin-releasing hormone receptor|B-lymphocyte antigen CD20|erythropoietin receptor|growth hormone receptor|interleukin-6 receptor|SGLT2/i.test(
      target,
    )
  )
    return "membrane";
  return "protein";
}
const actions: Record<string, string> = {
  opener:
    "Increases the chance that a channel opens, changing the movement of ions across a membrane.",
  "inverse agonist": "Reduces the receptor’s baseline activity.",
  "negative allosteric modulator":
    "Reduces how strongly the target responds to signals by binding at a separate site.",
  "sequestering agent":
    "Binds this target, leaving less of it available to interact with other molecules.",
  "hydrolytic enzyme":
    "Acts as an enzyme that breaks chemical bonds using water.",
  "chelating agent": "Binds metal ions to form a complex.",
  stabiliser: "Helps maintain the target’s structure.",
  modulator: "Changes the activity of this target.",
  inhibitor: "Reduces the activity of this target.",
  antagonist: "Blocks signals that normally activate this receptor.",
  agonist: "Activates the receptor and triggers a cellular response.",
  "partial agonist":
    "Activates the receptor, with a smaller maximum response than a full agonist.",
  blocker: "Limits activity at this target.",
  "positive allosteric modulator":
    "Enhances the target’s response by binding at a separate site.",
  activator: "Increases the activity of this target.",
  "binding agent": "Binds directly to this target.",
  "exogenous protein": "Supplies a protein from outside the body.",
  "exogenous gene":
    "Delivers genetic information to support production of this protein.",
};
export function molecularExample(
  names: string,
  records: Mechanism[],
): ActiveDrug {
  // Database order carries no clinical priority. Even the same target can
  // have different actions across records. Show only what they share.
  const targets = [...new Set(records.map(([name]) => name))].sort();
  const roles = [...new Set(records.map(([, role]) => role))];
  if (targets.length > 1 || roles.length > 1) {
    const diagrams = new Set(targets.map(diagramFor));
    const sources = new Set(records.map((r) => r[3]));
    const joined = targets.join(" · ");
    const sharedAction = roles.length === 1 ? roles[0] : undefined;
    return {
      names,
      level: "Mechanism",
      scope: "unranked",
      where: "Depends on the condition being treated",
      target:
        joined.length <= 96 ? joined : targets.length + " recorded targets",
      diagram: diagrams.size === 1 ? diagramFor(targets[0]) : undefined,
      effect:
        (sharedAction === "inhibitor"
          ? "This drug can inhibit several targets. "
          : sharedAction === "agonist"
            ? "This drug can activate several receptors. "
            : sharedAction === "antagonist"
              ? "This drug can block signals at several receptors. "
              : "") +
        "ChEMBL records several interactions. Which one matters most depends on how the drug is used.",
      records,
      source:
        sources.size === 1
          ? compoundUrl(records[0][3])
          : "https://www.ebi.ac.uk/chembl/",
      citation: "ChEMBL",
    };
  }
  const [target, action, , id] = records[0];
  const diagram = diagramFor(target);
  const where =
    diagram === "bacterium" || diagram === "wall"
      ? "Susceptible bacteria · infection site varies"
      : /^(Human immunodeficiency virus|Hepatitis [BC] virus|Viral |Influenza virus)/i.test(
            target,
          )
        ? "Viral target · infection site varies"
        : /^(Coagulation factor|Thrombin$|von Willebrand)/i.test(target)
          ? "Blood clotting system"
          : nuclearReceptor(target)
            ? "Inside responsive cells · gene regulation"
            : diagram === "channel" || diagram === "membrane"
              ? "Cell membranes · tissue varies"
              : "Organ depends on the clinical context";
  const effect =
    target === "DNA" && action === "inhibitor"
      ? "ChEMBL records an effect on DNA. This schematic does not distinguish between DNA in different cells or organisms."
      : target === "Cyclooxygenase" && action === "inhibitor"
        ? "Inhibits enzymes involved in making prostaglandins, chemical signals that help regulate inflammation and pain."
        : target === "Bacterial 70S ribosome" && action === "inhibitor"
          ? "The highlighted ribosome builds proteins inside bacteria. Interfering with this machinery disrupts protein production."
          : diagram === "wall" && action === "inhibitor"
            ? "These proteins help bacteria build their protective cell wall. Blocking them weakens the wall as the bacteria grow."
            : action === "other"
              ? "The active drug interacts with this target."
              : (actions[action] ??
                "ChEMBL describes this drug’s role as “" + action + "”.");
  return {
    names,
    level: "Mechanism",
    where,
    target,
    diagram,
    effect,
    source: compoundUrl(id),
    citation: "ChEMBL",
    records,
  };
}
