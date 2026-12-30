import type { Stage } from "./journey.ts";
import type { Drug } from "./science.ts";
import { ids } from "./atlas.ts";
import { peptideName } from "./delivery.ts";

export type Science = [pmc: number, text: string];

export function addScience(stage: Stage, [pmc, text]: Science) {
  stage.caption += " " + text;
  stage.scienceSource = `https://pmc.ncbi.nlm.nih.gov/articles/PMC${pmc}/`;
}

const subcutaneous: Science = [
  3385825,
  "In the interstitium, molecular size affects diffusion through the extracellular matrix. Larger proteins often reach blood indirectly through lymphatic drainage.",
];
const intestine: Science = [
  5256607,
  "An absorbed fraction must cross both the apical and basolateral membranes of enterocytes or pass between cells. Efflux pumps can return some substrates to the lumen.",
];
const renal: Science = [
  6032582,
  "Unbound small molecules can enter the glomerular filtrate. Tubular secretion adds solute to urine, while reabsorption returns it to blood.",
];
const channel: Science = [
  2950829,
  "Channel gating determines when ions can cross. The difference between membrane voltage and the ion’s equilibrium potential sets the electrical driving force.",
];
const pelvic: Record<string, Science> = {
  Rectal: [
    6805701,
    "Upper rectal veins drain toward the portal circulation. Lower rectal veins drain systemically, so the fraction exposed to hepatic first pass can vary.",
  ],
  Vaginal: [
    4142075,
    "Diffusion through the mucin network precedes contact with the vaginal epithelium. Binding to mucus can prolong retention but slow penetration.",
  ],
  Intravesical: [
    11628814,
    "Uroplakins and tight junctions in superficial umbrella cells limit diffusion across the bladder lining. Urine production dilutes material in the lumen.",
  ],
};

// Transport physiology describes the illustrated compartment. It does not
// assign a substrate, enzyme, route or absorption fraction to the product.
const chapters: Record<string, Science> = {
  Swallowing: [
    2728598,
    "In the distal esophagus, enteric neurons release nitric oxide ahead of the bolus and acetylcholine behind it. The resulting relaxation and contraction propagate the wave.",
  ],
  Stomach: [
    8241197,
    "Gastric pH shifts the balance of ionized and neutral molecules. Ionization often increases aqueous solubility but reduces passive diffusion across lipid membranes.",
  ],
  Absorption: intestine,
  "Small intestine": intestine,
  Intestines: intestine,
  Liver: [
    5256607,
    "Enterocyte enzymes and then hepatocyte enzymes can transform an absorbed compound before it enters systemic blood. This presystemic extraction reduces oral bioavailability.",
  ],
  Injection: [
    4110820,
    "An intravenous dose bypasses absorption. For an extravascular dose, movement through interstitial fluid and uptake into vessels can limit the rate of systemic entry.",
  ],
  "Beneath the skin": subcutaneous,
  "Muscle depot": [
    2782087,
    "The lipophilic ester partitions slowly from oil into tissue fluid. Ester hydrolysis then liberates active haloperidol.",
  ],
  "Into muscle": [
    2782087,
    "Diffusion toward capillaries depends on the dissolved concentration in interstitial fluid. Partitioning out of an oil phase can delay that step compared with aqueous solutions.",
  ],
  "Into a vein": [
    4110820,
    "Intravenous bioavailability is 100% by definition. After venous mixing, perfusion and capillary permeability govern exchange with tissues.",
  ],
  "Inside the eye": [
    7151081,
    "Molecular size and charge affect diffusion through the vitreous matrix of collagen and hyaluronan. Reaching retinal tissue requires further transport across tissue barriers.",
  ],
  "Joint space": [
    4402210,
    "Small solutes can diffuse into synovial capillaries. Larger macromolecules tend to leave the joint through lymphatic vessels.",
  ],
  "Spinal fluid": [
    3005107,
    "Pulsatile cerebrospinal fluid motion disperses solute along the spinal canal. Diffusion into neural tissue is a separate process.",
  ],
  Skin: [
    10841493,
    "Keratin-rich corneocytes sit in layers of ceramides, cholesterol and fatty acids. These lipid layers form the main permeability barrier of the stratum corneum.",
  ],
  "Skin barrier": [
    10841493,
    "For passive permeation, molecules partition into intercellular lipids and diffuse down a concentration gradient. High lipid affinity can also retain them in this layer.",
  ],
  Mouth: [
    8399227,
    "Salivary pH affects ionization. For a weak acid or base, the neutral fraction generally crosses epithelial lipid membranes more readily.",
  ],
  "Oral surface": [
    8399227,
    "Buccal uptake can involve diffusion through epithelial cells or between them. Material entering local veins avoids the initial portal passage of a swallowed fraction.",
  ],
  Eye: [
    2895432,
    "The corneal epithelium has tight junctions that restrict passage between cells. The underlying water-rich stroma presents a different barrier to lipid-soluble molecules.",
  ],
  "Eye surface": [
    2895432,
    "Tear turnover dilutes dissolved material. Nasolacrimal drainage competes with corneal uptake and can expose the nasal mucosa to the drained fraction.",
  ],
  Ear: [
    8594847,
    "The intact tympanic membrane separates the external canal from the middle ear. Its keratinized outer epithelium restricts diffusion across this boundary.",
  ],
  Nose: [
    6161189,
    "Material deposited on respiratory mucosa first encounters a hydrated mucin network. Molecular size and interactions with mucins affect diffusion toward epithelial cells.",
  ],
  "Nasal lining": [
    6161189,
    "Coordinated beating of epithelial cilia moves mucus toward the pharynx. This mucociliary clearance limits contact time for absorption across the epithelium.",
  ],
  Airways: [
    4037474,
    "For aerosols, aerodynamic diameter influences where particles deposit. Larger particles tend to impact airway walls as airflow changes direction.",
  ],
  "Airway lining": [
    4037474,
    "In distal airways, slower airflow favors gravitational sedimentation. For ultrafine particles, Brownian diffusion can dominate deposition.",
  ],
  "Pelvic region": [
    4110820,
    "Local concentration and residence time influence tissue exposure. A regional marker alone does not establish passage through an epithelium into systemic blood.",
  ],
  Abdomen: [
    3520086,
    "Small solutes can diffuse between peritoneal fluid and blood across the interstitium and capillary endothelium. The concentration gradient determines net transport.",
  ],
  "Kidney region": [
    11628814,
    "The collecting system has a urothelial barrier. Contact with this lining differs from glomerular filtration of a circulating molecule.",
  ],
  "Pack contents": [
    4110820,
    "Bioavailability is the fraction of a dose reaching systemic blood unchanged. Release, absorption and presystemic metabolism can differ between components.",
  ],
  "Product specific": [
    4110820,
    "The route determines which tissue barriers precede systemic entry. Without that information, neither bioavailability nor first-pass extraction can be assigned.",
  ],
  Bloodstream: [
    8221585,
    "Perfusion delivers solute to capillaries. Endothelial permeability and reversible binding in plasma and tissue influence the tissue-to-plasma concentration ratio.",
  ],
  "In the body": [
    4110820,
    "A plasma concentration reflects both distribution and elimination. Movement into tissues can lower the measured concentration without removing molecules from the body.",
  ],
  "Liver metabolism": [
    8657965,
    "One hepatic pathway is CYP-mediated oxidation. Electrons from NADPH help split O₂, inserting one oxygen atom into a substrate and reducing the other to water.",
  ],
  Metabolism: [
    6900561,
    "Biotransformation can expose functional groups by oxidation or hydrolysis. Conjugation can attach a polar group such as glucuronic acid, changing solubility and excretion.",
  ],
  "Urinary clearance": renal,
  Kidneys: renal,
  Elimination: [
    4110820,
    "In a first-order model, half-life equals 0.693 × apparent volume of distribution divided by clearance. A larger distribution volume slows the decline at equal clearance.",
  ],
  "Over time": [
    4110820,
    "In a first-order illustration, the same fraction disappears per unit time. Two half-lives leave one quarter of the initial amount, without identifying an enzyme or clearance organ.",
  ],
  Breakdown: [
    12052016,
    "Proteolysis hydrolyzes peptide bonds in the backbone. Successive rounds of β-oxidation shorten the fatty acid side chain by two carbons at a time.",
  ],
  "Stomach irritation": [
    3351764,
    "Blocking gastric cyclooxygenase lowers protective prostaglandins. Reduced bicarbonate and mucus secretion leave the epithelium more exposed to acid.",
  ],
  "Drug interactions": [
    13462044,
    "Fluconazole inhibits CYP enzymes including CYP2C9 and CYP2C19. Slower oxidation can increase exposure to susceptible co-medications.",
  ],
  Drowsiness: [
    3650962,
    "Histaminergic neurons promote wakefulness through central H1 receptors. Blood–brain barrier penetration influences how strongly an antihistamine can interrupt this signal.",
  ],
  "Heart rate": [
    4497800,
    "Norepinephrine stimulates cardiac β₁ receptors. Gs raises cAMP in pacemaker cells, accelerating diastolic depolarization and increasing firing frequency.",
  ],
  "Blood pressure": [
    1351051,
    "PDE5 hydrolyzes cGMP to GMP. Slowing this reaction can prolong nitric oxide–dependent relaxation in systemic vessels and lower vascular resistance.",
  ],
  Heart: [
    2836766,
    "Relaxation of resistance arterioles lowers afterload, the pressure the left ventricle must overcome to eject blood. This is distinct from directly stimulating heart muscle.",
  ],
  "Stomach effect": [
    3124003,
    "GLP-1 signaling can reduce antral contractions and increase pyloric tone through neural pathways. Both changes delay delivery of nutrients to the duodenum.",
  ],
  Brain: [
    11745901,
    "Brainstem neurons in the nucleus of the solitary tract integrate vagal input with hormonal signals. Connections to hypothalamic circuits help regulate meal size.",
  ],
  "Bone turnover": [
    4202272,
    "RANKL from bone-lineage cells activates RANK on osteoclast precursors. Osteoprotegerin competes for RANKL, limiting formation of bone-resorbing cells.",
  ],
  "Blood cell formation": [
    9029096,
    "In the erythroid lineage, erythropoietin receptor signaling through JAK2 and STAT5 supports survival of progenitors as they differentiate into red cells.",
  ],
  "Lymph circulation": [
    4832571,
    "Lymphocytes sense a gradient of sphingosine-1-phosphate through S1P₁ receptors. Higher concentrations in lymph than in the node help direct cell exit.",
  ],
  "Inside a joint": [
    3593048,
    "Synoviocytes secrete hyaluronan, which contributes to fluid viscosity. Lubricin adsorbs to cartilage surfaces and limits friction during movement.",
  ],
  "Nerve signaling": [
    5786190,
    "Voltage-gated Na⁺ channels open as the membrane depolarizes. Rapid inactivation creates a refractory interval that limits immediate re-excitation.",
  ],
  "Muscle signaling": [
    5497788,
    "In striated muscle, Ca²⁺ binds troponin C and moves tropomyosin away from actin’s binding sites. Myosin can then cycle between attached and detached states using ATP.",
  ],
  "Inside the cell": [
    5592130,
    "Nuclear receptors associate with coregulators that modify chromatin. Histone acetylation can make DNA more accessible to transcription machinery.",
  ],
  "Cell surface": [
    10317183,
    "The lipid bilayer restricts passage of polar solutes. Cells can change transport capacity by inserting or retrieving membrane proteins through vesicle fusion and endocytosis.",
  ],
  "Molecular target": channel,
  "Bacterial target": [
    5131749,
    "Bacterial growth requires coordinated DNA replication, translation and cell wall assembly. The molecular differences between bacterial and human machinery allow selective inhibition.",
  ],
  "Blood clotting": [
    2408736,
    "On activated platelet membranes, factor Xa assembles with factor Va and Ca²⁺. This prothrombinase complex accelerates conversion of prothrombin to thrombin.",
  ],
  Plasma: [
    8221585,
    "Plasma proteins largely remain within the vascular compartment over short intervals. Binding to these proteins can limit passive distribution of a small molecule.",
  ],
};

export function stageScience(
  s: Stage,
  d: Drug,
  action: Stage,
  name?: string,
): Science {
  if (s.title === "Cell surface" && action.target?.diagram === "channel")
    return channel;
  if (s.title === "Bacterial target" && action.target?.diagram === "wall")
    return [
      5131749,
      "Peptidoglycan consists of alternating N-acetylglucosamine and N-acetylmuramic acid units. Short peptides link adjacent strands into a load-bearing mesh.",
    ];
  if (
    s.title === "Bacterial target" &&
    action.target?.target.includes("ribosome")
  )
    return [
      9176271,
      "The 30S subunit checks codon–anticodon pairing. The 50S subunit catalyzes peptide bond formation as the ribosome advances along messenger RNA.",
    ];
  if (s.interior === "receptor")
    return [
      3556522,
      "In pancreatic beta cells, GLP-1 receptors activate adenylyl cyclase via Gs. The enzyme converts ATP to cAMP, activating PKA and Epac2 to amplify glucose-dependent insulin secretion.",
    ];
  if (s.binding)
    return [
      8221585,
      "Free drug and protein-bound drug exchange reversibly. The unbound concentration gradient drives passive diffusion across membranes, while bound molecules can dissociate as free drug leaves.",
    ];
  if (s.interior === "depot")
    return ids(d).join() === "274783"
      ? [
          4045187,
          "At physiological pH, insulin glargine becomes less soluble and forms microprecipitates. Gradual redissolution prolongs absorption.",
        ]
      : subcutaneous;
  if (s.title === "Injection" && name === "Insulin")
    return [
      3360579,
      "Insulin can self-associate into dimers and hexamers. For subcutaneous formulations, dissociation into smaller species can limit uptake into capillaries.",
    ];
  if (s.title === "Pelvic region")
    return pelvic[d.selection!.route] ?? chapters[s.title];
  if (s.title === "Stomach") {
    if (peptideName(d) === "Semaglutide")
      return [
        10788673,
        "SNAC buffers the local pH, reducing pepsin-mediated peptide cleavage, and promotes transcellular transport through gastric epithelial cells.",
      ];
    const form = d.selection?.product[2] ?? "";
    if (form.includes("Delayed Release") && ids(d).join() === "8640")
      return [
        5123661,
        "Delayed-release prednisone has a timed lag. Fluid penetrates the outer layer before the core releases prednisone, delaying the start of absorption rather than extending the drug’s half-life.",
      ];
    if (form.includes("Delayed Release"))
      return [
        9783935,
        "Delayed release separates swallowing from drug release. A coating may dissolve at a threshold pH or erode after a time lag. The dosage form alone does not identify the trigger.",
      ];
    if (!d.selection && name === "Omeprazole")
      return [
        8241197,
        "In an enteric coating, acidic polymer groups stay protonated at low pH. Deprotonation at higher intestinal pH can dissolve the coating and allow release.",
      ];
    if (form.includes("Extended Release") || name === "Adderall XR")
      return [
        8241197,
        "In a coated bead or matrix, water penetration, polymer swelling and diffusion can control release separately from absorption across the gut wall.",
      ];
  }
  if (s.title === "Intestines") {
    if (name === "Ferrous sulfate")
      return [
        5546014,
        "DMT1 transports Fe²⁺ across the apical enterocyte membrane. Ferroportin exports iron toward blood; hepcidin limits this export by inducing ferroportin loss.",
      ];
    if (name === "Calcium carbonate")
      return [
        4476875,
        "Ca²⁺ can enter through TRPV6 channels and leave via a basolateral Ca²⁺ pump. Vitamin D regulates this transcellular pathway.",
      ];
    if (name === "Metformin")
      return [
        3651676,
        "Metformin is a hydrophilic cation at physiological pH. Uptake into enterocytes involves carrier-mediated transport rather than unrestricted lipid diffusion.",
      ];
  }
  if (s.title === "Liver") {
    if (ids(d).join() === "161")
      return [
        6800176,
        "Glucuronidation and sulfation conjugate most acetaminophen. CYP2E1 contributes to formation of NAPQI, a reactive metabolite normally neutralized by glutathione.",
      ];
    if (s.phase === "effect" && name === "Retatrutide")
      return [
        5371022,
        "Hepatic glucagon receptors activate Gs–cAMP–PKA signaling. Phosphorylase kinase then activates glycogen phosphorylase, promoting glycogen breakdown. This does not predict the net effect of triple agonism.",
      ];
  }
  if (s.organ === "Kidneys" && name === "Metformin")
    return [
      3651676,
      "OCT2 transports metformin from blood into proximal tubular cells. MATE1 and MATE2-K then exchange organic cations for protons, secreting metformin into urine.",
    ];
  return chapters[s.title];
}
