import type { ActiveDrug } from "./targets.ts";
import type { Science } from "./stageScience.ts";

// These keys describe the pathway, not whether a drug activates or inhibits
// it. Keep the direction and clinical role in the product/component caption.
export function targetScience(t: ActiveDrug): Science | undefined {
  switch (t.target) {
    case "Pain and temperature signals":
      return [
        10066900,
        "One proposed analgesic pathway converts a metabolite of acetaminophen to AM404 in the nervous system. AM404 can activate TRPV1 channels experimentally; its clinical contribution remains uncertain.",
      ];
    case "Insulin receptor":
    case "Insulin receptors":
      return [
        11850106,
        "Insulin receptor autophosphorylation recruits IRS proteins. PI3K–Akt signaling promotes FOXO1 exclusion from the nucleus, reducing transcription of hepatic gluconeogenic enzymes.",
      ];
    case "GLP-1 receptors":
    case "GIP and GLP-1 receptors":
    case "GLP-1, GIP and glucagon receptors":
      return [
        8935893,
        "Glucose metabolism raises ATP, closing KATP channels. Depolarization opens Ca²⁺ channels. Incretin signaling amplifies the resulting Ca²⁺-triggered fusion of insulin granules with the beta-cell membrane.",
      ];
    case "Insulin release":
    case "Sulfonylurea receptor 1, Kir6.2":
      return [
        8935893,
        "SUR1 regulates the Kir6.2 pore of beta-cell KATP channels. Channel closure reduces K⁺ efflux, triggering depolarization, Ca²⁺ entry and insulin exocytosis.",
      ];
    case "DPP-4 and incretin signaling":
      return [
        6384237,
        "DPP-4 removes an N-terminal dipeptide from active GLP-1 and GIP. Slowing this cleavage prolongs incretin signaling to beta cells during glucose elevation.",
      ];
    case "Glucose production":
      return [
        7247334,
        "Hepatic gluconeogenesis consumes ATP. Changes in cellular energy balance and AMPK signaling are proposed contributors to metformin’s effects; their relative importance remains uncertain.",
      ];
    case "SGLT2 transporters":
      return [
        7258222,
        "Basolateral Na⁺/K⁺-ATPase maintains a sodium gradient. SGLT2 uses it to cotransport Na⁺ and glucose across the apical membrane of proximal tubular cells.",
      ];
    case "Renal salt transport":
    case "Salt reabsorption":
    case "Thiazide-sensitive sodium-chloride cotransporter":
      return [
        10833596,
        "In the thick ascending limb, NKCC2 transports one Na⁺, one K⁺ and two Cl⁻ ions per cycle. Farther along, the distal tubule uses NCC to cotransport Na⁺ and Cl⁻.",
      ];
    case "Vasopressin V2 receptors":
      return [
        3775849,
        "V2 receptor activation raises cAMP in collecting duct cells. PKA promotes insertion of aquaporin-2 channels into the apical membrane, increasing water permeability.",
      ];
    case "Angiotensin-converting enzyme":
    case "Angiotensin II type 1 receptors":
      return [
        5607088,
        "ACE cleaves angiotensin I to angiotensin II. At AT1 receptors, angiotensin II activates Gq and phospholipase C, generating IP₃ that releases Ca²⁺ from intracellular stores.",
      ];
    case "HMG-CoA reductase":
      return [
        5483422,
        "HMG-CoA reductase converts HMG-CoA to mevalonate. Low intracellular cholesterol activates SREBP2, increasing transcription of LDL receptors that clear circulating LDL.",
      ];
    case "Calcium channels":
    case "L-type calcium channels":
    case "Voltage-gated L-type calcium channel":
    case "Vascular smooth muscle":
    case "Local blood vessel tone":
      return [
        2836766,
        "In arterial smooth muscle, Ca²⁺ influx through L-type channels activates calmodulin and myosin light-chain kinase. Myosin phosphorylation permits contraction.",
      ];
    case "PDE5 enzyme":
    case "Phosphodiesterase 5A":
    case "Soluble guanylate cyclase":
      return [
        1351051,
        "Nitric oxide activates soluble guanylate cyclase, converting GTP to cGMP. This activates protein kinase G and favors relaxation. PDE5 terminates the signal by hydrolyzing cGMP.",
      ];
    case "Factor Xa":
    case "Thrombin":
    case "Antithrombin and factor Xa":
    case "Fibrinogen cleavage":
    case "Fibrin formation":
    case "Clotting factor VIII":
    case "Clotting factor IX":
    case "Factor IX production":
    case "Clotting proteins":
      return [
        2408736,
        "Factor IXa and VIIIa generate factor Xa. With factor Va, Xa cleaves prothrombin to thrombin, which releases fibrinopeptides from fibrinogen to initiate fibrin assembly.",
      ];
    case "Vitamin K recycling":
      return [
        6014353,
        "VKORC1 recycles vitamin K epoxide. Reduced vitamin K supports γ-carboxylation of factors II, VII, IX and X, enabling Ca²⁺-dependent binding to phospholipid surfaces.",
      ];
    case "H1 receptors":
    case "Histamine H1 receptor":
    case "Histamine H1 receptors":
    case "Histamine signaling":
      return [
        10744718,
        "H1 receptors couple to Gq. Phospholipase C splits PIP₂ into IP₃ and diacylglycerol. IP₃ releases stored Ca²⁺, while diacylglycerol helps activate protein kinase C.",
      ];
    case "Muscarinic receptors":
    case "Peripheral muscarinic receptors":
    case "Airway muscle tone":
      return [
        1479816,
        "One example is the M3 receptor on airway smooth muscle. Acetylcholine activates Gq–phospholipase C signaling, releasing Ca²⁺ via IP₃ and promoting contraction.",
      ];
    case "Acetylcholinesterase":
      return [
        2894301,
        "Acetylcholinesterase forms a transient acetyl-enzyme intermediate. Hydrolysis regenerates the catalytic serine, completing conversion of acetylcholine into acetate and choline.",
      ];
    case "Acetylcholine release":
    case "Nicotinic acetylcholine receptors":
    case "Muscle-type nicotinic acetylcholine receptor":
      return [
        6155978,
        "At motor terminals, an action potential opens voltage-gated Ca²⁺ channels. Ca²⁺ binding to synaptotagmin triggers SNARE-mediated vesicle fusion and acetylcholine release.",
      ];
    case "Dopamine D2 receptors":
    case "Central alpha-2 adrenergic receptors":
    case "Alpha-2 adrenergic receptors":
    case "Adrenergic receptor alpha-2":
    case "GABA-B receptor":
    case "GABA-B receptors":
    case "Somatostatin receptors":
    case "Serotonin 5-HT1B and 5-HT1D receptors":
      return [
        9448338,
        "These receptors can activate Gi/o proteins. Gαi inhibits adenylyl cyclase, lowering cAMP, while Gβγ can modulate K⁺ and Ca²⁺ channels.",
      ];
    case "Beta-1 adrenergic receptors":
    case "Beta adrenergic receptors":
    case "Cardiac beta receptors":
    case "Histamine H2 receptors":
    case "Glucagon receptor":
    case "Prostacyclin IP receptors":
    case "Prostanoid IP receptor":
      return [
        9448338,
        "Activation of Gs exchanges GDP for GTP on Gαs. Adenylyl cyclase converts ATP to cAMP, which activates protein kinase A and changes phosphorylation of downstream proteins.",
      ];
    case "Alpha-1 adrenergic receptors":
    case "Adrenergic receptor alpha-1":
    case "GnRH receptors":
      return [
        9448338,
        "Gq activates phospholipase Cβ, which cleaves PIP₂ into IP₃ and diacylglycerol. The resulting Ca²⁺ signal and protein kinase C activation change cell activity.",
      ];
    case "Dopamine and serotonin receptors":
    case "Dopamine and serotonin signaling":
    case "Dopamine receptors":
    case "Central neurotransmitter receptors":
      return [
        9448338,
        "Receptor subtypes can have opposing effects. D1-like receptors stimulate adenylyl cyclase, whereas D2-like receptors inhibit it. This changes cAMP-dependent phosphorylation.",
      ];
    case "Serotonin transporter":
    case "Dopamine and norepinephrine transport":
    case "Dopamine and norepinephrine signaling":
    case "Dopamine and norepinephrine uptake":
    case "Norepinephrine transporter":
    case "Norepinephrine transporters":
    case "Serotonin and norepinephrine transporters":
    case "Monoamine transport":
      return [
        5841473,
        "SERT, DAT and NET couple transmitter uptake to Na⁺ and Cl⁻ gradients. Reuptake limits extracellular monoamine availability and helps refill presynaptic pools.",
      ];
    case "NMDA receptors":
    case "AMPA receptors":
      return [
        8626789,
        "Glutamate opens AMPA channels, allowing inward current at rest. Depolarization relieves the Mg²⁺ block of NMDA channels, permitting Ca²⁺ entry when glutamate and a co-agonist bind.",
      ];
    case "GABA-A receptors":
      return [
        3504738,
        "GABA-A receptors are pentamers. A benzodiazepine-sensitive receptor has an allosteric pocket at an α–γ subunit interface, separate from the GABA binding sites.",
      ];
    case "GABA-A receptor; anion channel":
      return [
        3504738,
        "GABA binding opens an anion pore. The chloride gradient determines current direction; increasing conductance can shunt excitatory inputs.",
      ];
    case "Voltage-gated sodium channels":
      return [
        2055547,
        "Voltage sensors change conformation as the membrane depolarizes. Stabilizing an inactivated channel reduces the number of pores available for the next impulse.",
      ];
    case "Local nerve impulses":
    case "Sodium channel alpha subunit":
    case "Electrical activity in neuronal networks":
      return [
        5786190,
        "Voltage-sensitive Na⁺ channels open during depolarization and rapidly inactivate. Recovery from inactivation determines how soon another action potential can propagate.",
      ];
    case "Local pain signals":
    case "Local pain sensation":
    case "Local sensory nerves":
    case "Local sensation":
      return [
        5198052,
        "In cutaneous sensory endings, heat or chemical stimuli can open TRP channels. Inward cation current depolarizes the membrane and can initiate action potentials.",
      ];
    case "Cyclooxygenase":
    case "Cyclooxygenase enzymes":
    case "Prostaglandin synthesis":
      return [
        6975075,
        "Cyclooxygenase converts arachidonic acid to PGG₂, then peroxidase activity produces PGH₂. Tissue-specific synthases convert PGH₂ into prostanoids such as pain-sensitizing PGE₂.",
      ];
    case "Tumor necrosis factor (TNF)":
      return [
        4156877,
        "TNF receptor signaling can activate IκB kinase. Phosphorylation and degradation of IκB allow NF-κB to enter the nucleus and drive inflammatory gene transcription.",
      ];
    case "IL-23":
    case "Interleukin-23":
    case "IL-12 and IL-23":
      return [
        8042267,
        "IL-23 binds a receptor containing IL-12Rβ1 and IL-23R. JAK2 and TYK2 activate STAT3, helping sustain inflammatory T-cell responses.",
      ];
    case "IL-4 and IL-13 signaling":
    case "Airway inflammation":
      return [
        3651056,
        "In type 2 inflammation, IL-13 activates a receptor complex containing IL-4Rα. STAT6 signaling can increase epithelial mucus production.",
      ];
    case "IL-6 receptors":
    case "Erythropoietin receptors":
    case "G-CSF receptors":
    case "Thrombopoietin receptors":
    case "Growth hormone receptors":
    case "Growth hormone receptor":
      return [
        7604876,
        "Receptor-associated Janus kinases phosphorylate tyrosines that recruit STAT proteins. Phosphorylated STATs dimerize and enter the nucleus to regulate gene expression.",
      ];
    case "Calcineurin signaling":
      return [
        5739523,
        "In T cells, Ca²⁺–calmodulin activates calcineurin. This phosphatase dephosphorylates NFAT, allowing nuclear entry and transcription of cytokine genes such as IL-2.",
      ];
    case "Inflammatory signaling":
    case "Glucocorticoid receptors":
    case "Glucocorticoid receptor":
      return [
        6693390,
        "Ligand-bound glucocorticoid receptors enter the nucleus and modulate transcription factors such as NF-κB. This can suppress expression of inflammatory cytokines.",
      ];
    case "Immune recognition of a vaccine antigen":
      return [
        5362600,
        "B cells can internalize bound protein antigen, digest it and present peptides on MHC II. Recognition by helper T cells supports an antibody response.",
      ];
    case "Antigens recognized by antibodies":
      return [
        3792396,
        "Variable loops on antibody heavy and light chains form a binding surface. Hydrogen bonds, electrostatic forces and hydrophobic contacts confer specificity for an antigenic epitope.",
      ];
    case "RANK ligand":
    case "Bone-resorbing cells":
      return [
        4202272,
        "RANKL binding to RANK activates NF-κB and NFATc1 in precursors, driving differentiation into osteoclasts that acidify the bone surface to dissolve mineral.",
      ];
    case "Bone mineral":
      return [
        6280711,
        "Calcium and phosphate form hydroxyapatite, Ca₁₀(PO₄)₆(OH)₂, in a collagen-rich matrix. Pyrophosphate inhibits crystal growth; alkaline phosphatase hydrolyzes it.",
      ];
    case "Hemoglobin formation":
      return [
        13579797,
        "Transferrin receptor endocytosis supplies iron to erythroblasts. Mitochondrial ferrochelatase inserts Fe²⁺ into protoporphyrin IX to form heme for hemoglobin.",
      ];
    case "Vitamin B12-dependent enzymes":
      return [
        13870592,
        "Methionine synthase uses methylcobalamin to transfer a methyl group to homocysteine, forming methionine and regenerating tetrahydrofolate for nucleotide metabolism.",
      ];
    case "Collagen synthesis":
      return [
        2589959,
        "Ascorbate maintains catalytic iron in its reduced state in collagen hydroxylases. Hydroxylation of proline stabilizes the collagen triple helix.",
      ];
    case "Acid neutralization":
    case "Acid neutralization, antacid use":
      if (t.names.toLowerCase() === "calcium carbonate")
        return [
          8966100,
          "The net reaction is CaCO₃ + 2 H⁺ → Ca²⁺ + CO₂ + H₂O. Consuming protons raises luminal pH without inhibiting the parietal cell proton pump.",
        ];
      return;
    case "Gastric acid":
      return [
        8966100,
        "Neutralization consumes free H⁺ in the lumen. Each tenfold drop in hydrogen ion activity raises pH by one unit, reducing the acidity of refluxed contents.",
      ];
    case "Proton pumps":
      return [
        2589780,
        "Parietal cell H⁺/K⁺-ATPase couples ATP hydrolysis to export of protons in exchange for K⁺. Chloride secretion into the canaliculus completes hydrochloric acid secretion.",
      ];
    case "Digestion of fat":
      return [
        4923703,
        "Pancreatic lipase hydrolyzes ester bonds in dietary triglycerides, releasing free fatty acids and monoglycerides that enter mixed micelles.",
      ];
    case "Digestion of starch":
      return [
        4923703,
        "Amylase cleaves internal α-1,4 glycosidic bonds in starch. Brush-border enzymes further hydrolyze the resulting oligosaccharides to absorbable sugars.",
      ];
    case "Digestion of proteins":
      return [
        4923703,
        "Proteases hydrolyze peptide bonds. Intestinal peptidases shorten the fragments to amino acids and small peptides that enterocytes can transport.",
      ];
    case "Bacterial 70S ribosome":
    case "70S ribosome":
      return [
        9176271,
        "During elongation, aminoacyl-tRNA enters the A site. The peptidyl transferase center transfers the growing chain from the P-site tRNA before translocation.",
      ];
    case "Bacterial DNA replication":
    case "DNA gyrase and topoisomerase IV":
      return [
        5131749,
        "Gyrase relieves torsional strain ahead of replication forks. Topoisomerase IV separates interlinked daughter DNA molecules after replication.",
      ];
    case "Fungal sterol synthesis":
    case "Cytochrome P450 51":
    case "Ergosterol":
    case "Fungal growth":
    case "Susceptible fungi":
      return [
        6491756,
        "Fungal CYP51 removes the 14α-methyl group of a sterol precursor. This step supports synthesis of ergosterol, which regulates fungal membrane structure and permeability.",
      ];
    case "Hepatitis B virus polymerase":
      return [
        4639421,
        "The triphosphate of a nucleoside analogue can compete with natural nucleotides at viral polymerase. Incorporating an analogue lacking a 3′ hydroxyl stops DNA chain extension.",
      ];
    case "HIV reverse transcriptase":
    case "Human immunodeficiency virus type 1 reverse transcriptase":
    case "HIV integrase":
    case "HIV protease":
      return [
        3588166,
        "Reverse transcriptase copies viral RNA into DNA. Integrase joins that DNA to host DNA. Protease acts later, cleaving viral polyproteins during particle maturation.",
      ];
    case "DNA":
    case "DNA synthesis":
      return [
        3047511,
        "During replication, DNA polymerase catalyzes attack by the growing strand’s 3′ hydroxyl on an incoming nucleotide. A phosphodiester bond forms and pyrophosphate leaves.",
      ];
    case "Tubulin":
      return [
        3155728,
        "GTP-bound tubulin dimers assemble into microtubules. GTP hydrolysis and loss of the stabilizing cap favor disassembly. Mitotic spindle function depends on this dynamic turnover.",
      ];
    case "RET kinase":
    case "VEGF signaling":
    case "Vascular endothelial growth factor receptor":
    case "Fibroblast growth factor receptor":
      return [
        2914105,
        "Activated receptor tyrosine kinases phosphorylate tyrosines that recruit adaptor proteins. RAS–RAF–MEK–ERK signaling can then drive expression of growth-related genes.",
      ];
    case "CFTR chloride channels":
    case "Cystic fibrosis transmembrane conductance regulator":
    case "Airway secretions":
      return [
        8616376,
        "PKA phosphorylation and ATP binding regulate CFTR channel opening. Cl⁻ and bicarbonate transport influence surface hydration, pH and mucus properties.",
      ];
    case "Micro-dystrophin expression":
      return [
        4767260,
        "Dystrophin links the intracellular actin cytoskeleton to a membrane protein complex connected to the extracellular matrix, stabilizing the muscle fiber during contraction.",
      ];
    case "Survival motor neuron protein":
      return [
        6026014,
        "The SMN2 transcript often skips exon 7 during splicing. Including this exon permits production of more full-length SMN protein.",
      ];
    case "Acne lesions":
    case "Clogged pores":
      return [
        3051853,
        "Excess sebum and retained keratinocytes can obstruct the follicle. Lipid mediators and inflammatory cytokines contribute to progression from a comedone to an inflamed lesion.",
      ];
    case "Psoriasis plaques":
      return [
        7072868,
        "IL-17A stimulates keratinocytes to release chemokines that recruit inflammatory cells, sustaining a feedback loop of inflammation and epidermal thickening.",
      ];
    case "Outer skin barrier":
    case "Outer skin layer":
    case "Skin protection":
      return [
        10841493,
        "Lamellar sheets of ceramides, cholesterol and fatty acids restrict water diffusion between corneocytes. Disruption increases transepidermal water loss.",
      ];
    case "Moisture on the eye surface":
    case "Surface moisture":
      return [
        4222248,
        "On the ocular surface, membrane-associated mucins form a hydrated glycocalyx. Their carbohydrate chains help the tear film spread over epithelial cells.",
      ];
    case "Cough reflex":
      return [
        4470868,
        "Vagal sensory fibers relay airway stimuli to brainstem networks. Integration of these afferent signals coordinates the respiratory muscle sequence of coughing.",
      ];
    case "Allergic inflammation":
      return [
        9599528,
        "Allergen cross-linking of mast-cell IgE triggers granule release. Histamine increases vascular permeability and stimulates sensory endings in nasal tissue.",
      ];
    case "Inflammation inside a joint":
      return [
        4096779,
        "In inflammatory arthritis, activated synovial cells release cytokines such as TNF that promote local inflammation and can stimulate osteoclast formation.",
      ];
  }
}

export function evidenceScience(t: ActiveDrug): Science {
  if (t.scope === "origin")
    return [
      3203453,
      "In proliferating cells, DNA damage checkpoints can pause the cell cycle for repair. This is tumor biology background; the site of origin does not localize drug binding.",
    ];
  if (t.scope === "unranked")
    return [
      7050630,
      "Each interaction has its own association and dissociation rates. Local free concentration and binding kinetics affect occupancy, so database order cannot rank the contributions.",
    ];
  if (t.scope === "uncertain" || t.details?.uncertain)
    return [
      7050630,
      "Target occupancy measures the fraction of binding sites engaged. Demonstrating binding does not establish which downstream signals produce the clinical response.",
    ];
  if (t.records?.length === 1) {
    const role = t.records[0][1];
    if (role === "exogenous gene")
      return [
        12126783,
        "Transcription of a delivered gene produces RNA. For a protein-coding transcript, translation then assembles the protein; expression depends on cell type and regulatory sequences.",
      ];
    if (role.includes("allosteric"))
      return [
        2656818,
        "An allosteric site is distinct from the primary ligand pocket. Binding there can change the affinity or signaling efficacy of the primary ligand.",
      ];
    if (role === "inhibitor" && /ase\b/i.test(t.target))
      return [
        6152246,
        "Enzyme inhibition reduces catalytic flux. A competitive inhibitor limits substrate binding; other mechanisms can reduce maximal turnover even when substrate is abundant.",
      ];
    if (
      role === "agonist" ||
      role === "antagonist" ||
      role === "partial agonist"
    )
      return [
        2656818,
        "Affinity describes binding, while efficacy describes how binding changes receptor activity. Equal occupancy by two ligands need not produce equal signaling.",
      ];
  }
  if (t.diagram === "channel")
    return [
      2950829,
      "Ion selectivity, the electrochemical gradient and the probability of channel opening together determine the direction and magnitude of membrane current.",
    ];
  if (t.diagram === "nerve")
    return [
      6155978,
      "At a chemical synapse, presynaptic Ca²⁺ entry triggers vesicle fusion. Postsynaptic receptor activation then changes electrical activity or second-messenger signaling.",
    ];
  if (t.diagram === "membrane")
    return [
      9448338,
      "One membrane signaling model uses G proteins. GDP–GTP exchange activates a molecular switch, while GTP hydrolysis terminates it. Receptor subtype determines the downstream effector.",
    ];
  if (t.scope === "response" || t.scope === "indication")
    return [
      7050630,
      "A tissue response can lag behind target binding as downstream signals accumulate or proteins turn over. The illustrated response does not identify a binding site.",
    ];
  return [
    7050630,
    "For simple reversible binding, half the sites are occupied when free concentration equals the dissociation constant (Kd). This principle alone cannot establish a product’s target or effect.",
  ];
}
