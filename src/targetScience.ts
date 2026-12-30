import type { ActiveDrug } from "./targets.ts";
import type { Science } from "./stageScience.ts";

const gaba: Science = [
  3504738,
  "GABA binding opens an anion pore. The chloride gradient determines current direction; increasing conductance can shunt excitatory inputs.",
];
const squalene: Science = [
  5215921,
  "Squalene epoxidase converts squalene to 2,3-oxidosqualene. Inhibition causes squalene to accumulate and reduces the supply of precursors for fungal ergosterol synthesis.",
];
const fungalCyp: Science = [
  6491756,
  "Fungal CYP51 removes the 14α-methyl group of a sterol precursor. This step supports synthesis of ergosterol, which regulates fungal membrane structure and permeability.",
];
const ribosome: Science = [
  9176271,
  "During elongation, aminoacyl-tRNA enters the A site. The peptidyl transferase center transfers the growing chain from the P-site tRNA before translocation.",
];
const topoisomerase: Science = [
  5131749,
  "Gyrase relieves torsional strain ahead of replication forks. Topoisomerase IV separates interlinked daughter DNA molecules after replication.",
];
const outerMembrane: Science = [
  8941995,
  "Polymyxins bind lipid A in the outer membrane of susceptible bacteria, displacing stabilizing divalent cations and disrupting the permeability barrier.",
];
const bacitracin: Science = [
  3761639,
  "Bacitracin binds undecaprenyl pyrophosphate, preventing recycling of the lipid carrier that shuttles cell wall precursors across the bacterial membrane.",
];
const cellWall: Science = [
  5131749,
  "During peptidoglycan synthesis, transpeptidases cross-link peptide side chains, giving the cell wall strength against osmotic pressure.",
];

// These keys describe the pathway, not whether a drug activates or inhibits
// it. Keep the direction and clinical role in the product/component caption.
export function targetScience(t: ActiveDrug): Science | undefined {
  switch (t.target) {
    case "Radioactive metals":
      if (t.names === "prussian blue insoluble")
        return [
          5727830,
          "Insoluble Prussian blue traps cesium and thallium ions in the gut through ion exchange and adsorption within its crystal lattice. This limits reabsorption and promotes fecal elimination.",
        ];
      return;
    case "Exportin-1":
      return [
        13532322,
        "In the nucleus, exportin-1 binds cargo bearing a nuclear export signal together with Ran–GTP. After passage through a nuclear pore, GTP hydrolysis helps reset the transport cycle.",
      ];
    case "Transthyretin mRNA":
    case "Hydroxyacid oxidase 1 mRNA":
    case "Apo-B 100 mRNA":
    case "SOD1 mRNA":
      if (t.records?.length !== 1) return;
      switch (t.records[0][1]) {
        case "rnai inhibitor":
          return [
            3916955,
            "A guide strand directs the RNA-induced silencing complex to complementary messenger RNA. Argonaute cleaves the transcript, reducing the template available for translation.",
          ];
        case "antisense inhibitor":
          return [
            11695194,
            "An antisense oligonucleotide pairs with a complementary RNA sequence. RNase H1 cleaves the RNA strand of the hybrid, reducing production of the encoded protein.",
          ];
        default:
          return;
      }
    case "Dystrophin pre-mRNA":
      return [
        9320322,
        "Masking an exon during splicing can restore the reading frame for certain mutations. The resulting transcript can encode a shorter, partially functional dystrophin protein.",
      ];
    case "Serotonin 5-HT3 receptors":
      return [
        3504740,
        "Unlike most serotonin receptors, 5-HT₃ is a ligand-gated cation channel. Serotonin opens its pore, producing a depolarizing current at resting membrane potentials.",
      ];
    case "HERG":
    case "Cardiac ion channels":
      return [
        3607827,
        "In ventricular myocytes, hERG channels conduct the rapid delayed rectifier K⁺ current. Reducing this outward current can delay repolarization and prolong the QT interval.",
      ];
    case "Cardiac myosin":
      return [
        8559575,
        "ATP binding detaches myosin from actin. ATP hydrolysis primes the head for another cycle, while phosphate release is coupled to force generation.",
      ];
    case "Tissue-type plasminogen activator":
    case "Plasminogen":
      return [
        10024051,
        "Fibrin brings plasminogen and tissue plasminogen activator together. Proteolytic activation of plasminogen produces plasmin, which cleaves the fibrin mesh.",
      ];
    case "von Willebrand factor":
      return [
        2518077,
        "Under high shear, von Willebrand factor bridges exposed collagen and platelet glycoprotein Ib. This initial tether slows platelets and allows firmer adhesion.",
      ];
    case "Complement C3":
    case "Complement factor B":
    case "Complement factor D":
      return [
        3521040,
        "Factor B binds C3b and is cleaved by factor D. The resulting C3bBb complex cleaves more C3, amplifying complement deposition on the surface.",
      ];
    case "Bile acids":
      return [
        2821506,
        "Interrupting enterohepatic recycling increases fecal bile acid loss. Hepatocytes use cholesterol to replenish the bile acid pool, increasing demand for circulating LDL.",
      ];
    case "Subtilisin/kexin type 9":
      return [
        4166010,
        "PCSK9 binding directs internalized LDL receptors toward lysosomal degradation. Reducing this interaction allows more receptors to recycle to the hepatocyte surface.",
      ];
    case "Cystine":
      return [
        4841061,
        "In lysosomes, cysteamine reacts with cystine by disulfide exchange. The resulting cysteine and mixed disulfide can leave by routes that bypass the defective cystine transporter.",
      ];
    case "Thymidylate synthase":
      return [
        3315608,
        "Thymidylate synthase uses methylenetetrahydrofolate to convert dUMP to dTMP. This reaction supplies thymidine nucleotides for DNA synthesis.",
      ];
    case "Asparagine":
      return [
        9279693,
        "Asparaginase hydrolyzes asparagine to aspartate and ammonia. Cells unable to synthesize enough asparagine may struggle to maintain protein synthesis.",
      ];
    case "Cytochrome P450 19A1":
      return [
        3286233,
        "Aromatase catalyzes successive oxidations that convert androgens into estrogens. Testosterone yields estradiol, while androstenedione yields estrone.",
      ];
    case "Fibroblast growth factor 23":
      return [
        6324980,
        "FGF23 signals through FGF receptors with α-Klotho. It reduces sodium–phosphate cotransport in the proximal tubule, increasing urinary phosphate loss.",
      ];
    case "Atrial natriuretic peptide receptor B":
      return [
        9180634,
        "In growth plate chondrocytes, C-type natriuretic peptide activates the guanylate cyclase domain of NPR-B. The resulting cGMP signal promotes cartilage growth.",
      ];
    case "Dopa decarboxylase":
    case "Dopamine supply":
      return [
        13692727,
        "DOPA decarboxylase uses pyridoxal phosphate to convert levodopa to dopamine and CO₂. Limiting peripheral conversion leaves more levodopa available to cross the blood–brain barrier.",
      ];
    case "GABA transporter 1":
      return [
        4060055,
        "GAT1 uses the Na⁺ and Cl⁻ gradients to retrieve GABA from extracellular fluid. Slower uptake can prolong inhibitory signaling.",
      ];
    case "Renin":
      return [
        6864038,
        "Renin cleaves angiotensinogen to release angiotensin I. ACE then removes two amino acids to generate angiotensin II, which promotes vasoconstriction and aldosterone secretion.",
      ];
    case "Neprilysin":
      return [
        3604644,
        "Neprilysin degrades natriuretic peptides. These peptides activate receptor guanylate cyclases, raising cGMP and promoting vasodilation and sodium excretion.",
      ];
    case "Local blood flow":
    case "Local blood vessel tone":
    case "Swelling in the nasal passages":
      return [
        12698654,
        "Activation of vascular α-adrenergic receptors contracts smooth muscle in small vessels. Vasoconstriction reduces perfusion and the volume of blood in local tissue.",
      ];
    case "CysLT1 receptors":
      return [
        3136588,
        "Cysteinyl leukotrienes such as LTD₄ bind CysLT1 receptors. The resulting Ca²⁺ signals contribute to smooth muscle contraction, mucus secretion and swelling.",
      ];
    case "Glucose-6-phosphatase production":
      return [
        6950410,
        "Glucose-6-phosphatase hydrolyzes glucose-6-phosphate to glucose and inorganic phosphate in the endoplasmic reticulum. This permits hepatic glucose release during fasting.",
      ];
    case "PPAR gamma":
    case "PPAR alpha":
      return [
        3117990,
        "PPAR forms a heterodimer with RXR on DNA response elements. Ligand binding changes recruitment of transcriptional coregulators, altering expression of lipid metabolism genes.",
      ];
    case "Niemann-Pick C1-like protein 1":
      return [
        2909875,
        "At the intestinal brush border, NPC1L1 promotes uptake of unesterified cholesterol. Intracellular cholesterol can then be esterified and packaged into chylomicrons.",
      ];
    case "Microsomal triglyceride transfer protein":
      return [
        6027923,
        "In the endoplasmic reticulum, this protein transfers lipids onto newly synthesized apoB, a necessary step in assembling chylomicrons and VLDL particles.",
      ];
    case "Thyroid hormone synthesis":
      return [
        13078365,
        "Thyroid peroxidase catalyzes iodination of thyroglobulin and coupling of iodotyrosines. Coupling two diiodotyrosine residues yields T4.",
      ];
    case "CYP2D6 enzymes":
    case "CYP3A enzymes":
    case "Cytochrome P450":
    case "Cytochrome P450 3A":
      return [
        8657965,
        "Cytochrome P450 enzymes use a heme iron center to activate oxygen. Slowing this oxidation can reduce clearance of a substrate and increase its circulating concentration.",
      ];
    case "Antithrombin":
      return [
        25092,
        "A specific heparin pentasaccharide sequence changes the conformation of antithrombin, accelerating formation of an inactive complex with factor Xa.",
      ];
    case "Complement C5":
      return [
        7280757,
        "C5 convertase cleaves C5 into C5a, an inflammatory signal, and C5b. C5b recruits C6 through C9 to assemble the membrane attack complex.",
      ];
    case "CD20":
      return [
        10331094,
        "Some anti-CD20 antibodies bound to B cells recruit C1q through their Fc domains. This can initiate the classical complement cascade and damage the cell membrane.",
      ];
    case "Programmed cell death protein 1":
    case "Programmed cell death 1 ligand 1":
      return [
        10670368,
        "When PD-L1 engages PD-1 on T cells, phosphorylated receptor motifs recruit phosphatases such as SHP2. These can attenuate activation signals, including CD28 costimulation.",
      ];
    case "Sulfamidase production":
      return [
        4014121,
        "Lysosomal sulfamidase hydrolyzes an N-sulfate group from glucosamine residues in heparan sulfate, allowing the next step in sequential degradation.",
      ];
    case "Hyaluronic acid":
      return [
        2547145,
        "Hyaluronan consists of repeating glucuronic acid and N-acetylglucosamine units. Hydrolysis of glycosidic bonds by hyaluronidase shortens these water-binding chains.",
      ];
    case "Hepatitis C virus NS5B polymerase":
    case "Nonstructural protein 5A":
      return [
        8004249,
        "In the hepatitis C replication complex, NS5A helps organize membrane-associated replication sites. NS5B catalyzes synthesis of RNA from an RNA template.",
      ];
    case "SARS-CoV-2 main protease":
      return [
        7331567,
        "The viral main protease hydrolyzes peptide bonds in precursor polyproteins, releasing functional proteins needed for viral RNA replication.",
      ];
    case "Microorganisms on skin":
    case "Microorganisms":
    case "Oral microorganisms":
      if (/^(ethanol|isopropyl alcohol)$/i.test(t.names))
        return [
          11426018,
          "Alcohols can denature microbial proteins and disrupt lipid membranes. Water facilitates the loss of native protein structure.",
        ];
      if (t.names === "povidone-iodine")
        return [
          11426018,
          "The povidone complex releases free iodine. Iodine reacts with amino acid side chains and other cellular constituents, disrupting microbial protein function.",
        ];
      return [
        11426018,
        "Cationic antiseptics interact with negatively charged membrane components. Disrupting the lipid barrier can cause ion leakage.",
      ];
    case "Cell membrane":
      if (t.names === "daptomycin")
        return [
          8941995,
          "Calcium promotes the association of daptomycin with phosphatidylglycerol-rich bacterial membranes. This disturbs the organization of the membrane and its proteins.",
        ];
      return [
        8391085,
        "Positively charged chlorhexidine interacts with negatively charged bacterial membrane components. Disrupting the lipid barrier can cause ion leakage.",
      ];
    case "Susceptible bacteria":
    case "Susceptible bacteria in the bowel":
      if (t.names === "fidaxomicin")
        return [
          3388026,
          "Fidaxomicin interferes with formation of the open promoter complex, preventing bacterial RNA polymerase from initiating transcription.",
        ];
      if (t.names === "trimethoprim")
        return [
          4968165,
          "Bacterial dihydrofolate reductase uses NADPH to regenerate tetrahydrofolate. Blocking this reaction limits one-carbon donors needed for nucleotide synthesis.",
        ];
      if (t.names === "nitrofurantoin")
        return [
          11936445,
          "Bacterial nitroreductases convert nitrofurantoin to reactive intermediates. These can damage several cellular components rather than inhibiting just one enzyme.",
        ];
      if (t.names === "metronidazole")
        return [
          94656,
          "Reduction of the nitro group generates reactive intermediates. In susceptible organisms this activation can lead to DNA strand damage.",
        ];
      if (/^(clindamycin|neomycin)$/.test(t.names)) return ribosome;
      if (/^(ciprofloxacin|finafloxacin|ofloxacin|gepotidacin)$/.test(t.names))
        return topoisomerase;
      if (/^(polymyxin b|colistin)$/.test(t.names)) return outerMembrane;
      if (t.names === "bacitracin") return bacitracin;
      if (t.names !== "vancomycin") return;
      return cellWall;
    case "Cell outer membrane":
      if (t.names === "telavancin")
        return [
          549257,
          "Telavancin binds D-Ala–D-Ala termini of cell wall precursors, inhibiting peptidoglycan synthesis. It also disrupts membrane potential and permeability in susceptible Gram-positive bacteria.",
        ];
      if (/^(polymyxin b|colistin)$/.test(t.names)) return outerMembrane;
      return;
    case "C55-isoprenyl pyrophosphate":
      return bacitracin;
    case "Peptidoglycan":
    case "Bacterial penicillin-binding protein 2":
    case "Penicillin-binding protein":
      return cellWall;
    case "Throat irritation":
      return [
        5513973,
        "Menthol activates TRPM8 channels on sensory neurons. Inward cation current produces a cooling sensation without a corresponding fall in tissue temperature.",
      ];
    case "Earwax":
      return [
        10925968,
        "Carbamide peroxide releases hydrogen peroxide. Decomposition to water and oxygen generates bubbles that help loosen compacted cerumen.",
      ];
    case "Tooth enamel":
      return [
        11671545,
        "Acid dissolves mineral from enamel. Fluoride favors redeposition of calcium and phosphate in a less acid-soluble mineral phase as local pH recovers.",
      ];
    case "Prostanoid FP receptor":
      if (t.names === "carboprost")
        return [
          10752971,
          "In uterine smooth muscle, FP receptor activation stimulates phospholipase C. IP₃ releases Ca²⁺ from intracellular stores, promoting myometrial contraction.",
        ];
      return [
        10709307,
        "The FP receptor couples to Gq. Activation of phospholipase C generates IP₃ and diacylglycerol, linking receptor activation to intracellular Ca²⁺ signaling.",
      ];
    case "Prostaglandin receptors":
      return [
        7232675,
        "In the eye, FP receptor signaling can increase matrix metalloproteinase activity. Remodeling extracellular matrix in ciliary muscle facilitates uveoscleral outflow.",
      ];
    case "Inflammation and tear production":
      return [
        9091897,
        "Excess tear osmolarity stresses epithelial cells and activates inflammatory signaling. Damage to mucin-producing goblet cells can further destabilize the tear film.",
      ];
    case "Hair growth cycle":
      return [
        3900235,
        "During anagen, Wnt signaling stabilizes β-catenin and promotes follicular cell proliferation. This describes hair-cycle biology rather than a proven drug target.",
      ];
    case "Retinoid signaling":
      return [
        4386731,
        "Retinoic acid receptors pair with RXR in keratinocytes. Binding of a retinoid alters transcription of genes involved in epidermal differentiation.",
      ];
    case "Oxytocin receptors":
      return [
        8047897,
        "Oxytocin receptor signaling through Gq generates IP₃. Ca²⁺ released from intracellular stores binds calmodulin and activates myosin light-chain kinase in uterine muscle.",
      ];
    case "Stool hydration":
      return [
        8191753,
        "Docusate is an anionic surfactant. It lowers surface tension at the interface between water and stool, helping water penetrate and disperse through the stool.",
      ];
    case "Stool bulk":
      return [
        12224249,
        "Hydrophilic polysaccharides in psyllium absorb water and form a gel that resists dehydration in the colon, increasing stool bulk.",
      ];
    case "Water retention in the bowel":
    case "Colonic contents":
      return [
        5358085,
        "Poorly absorbed solutes increase osmotic pressure in the intestinal lumen, retaining water. The increased volume can stretch the bowel wall and stimulate motility.",
      ];
    case "Sodium/hydrogen exchanger 3":
      return [
        5235326,
        "Apical NHE3 exchanges luminal Na⁺ for intracellular H⁺. Reducing this sodium uptake leaves more solute and water in the intestinal lumen.",
      ];
    case "Colonic motility":
      if (!/^sennosides\b/i.test(t.names)) return;
      return [
        8576406,
        "Colonic bacteria convert sennosides to rhein anthrone, which promotes propulsive contractions. Experimental studies also link it to prostaglandin signaling and reduced water absorption in the colon.",
      ];
    case "Gas and foam":
      return [
        8183475,
        "Reducing surface tension at the gas–liquid interface destabilizes foam. Small bubbles coalesce into larger ones without chemically consuming the gas.",
      ];
    case "Phosphate":
      return [
        303644,
        "Intestinal phosphate can form poorly soluble complexes with polyvalent cations. Bound phosphate is less available for absorption across the intestinal epithelium.",
      ];
    case "Fluid balance":
      return [
        7310051,
        "Albumin contributes to plasma colloid osmotic pressure. The oncotic gradient across the endothelial glycocalyx opposes hydrostatic filtration out of capillaries.",
      ];
    case "Local inflammation":
    case "Inflammatory activity in the bowel":
    case "Bowel inflammation":
      return [
        6407030,
        "In inflamed bowel, cytokines can activate myosin light-chain kinase. Contraction of the perijunctional actomyosin ring increases epithelial permeability. This is disease context, not a binding target.",
      ];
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
    case "Sodium-(potassium)-chloride cotransporter 2":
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
      return [
        2836766,
        "In arterial smooth muscle, Ca²⁺ influx through L-type channels activates calmodulin and myosin light-chain kinase. Myosin phosphorylation permits contraction.",
      ];
    case "Vascular smooth muscle":
      if (t.names === "phenylephrine")
        return [
          9448338,
          "α₁ receptor activation stimulates Gq and phospholipase C. IP₃ mobilizes intracellular Ca²⁺, promoting vascular smooth muscle contraction.",
        ];
      return [
        5687289,
        "Bioactivation of organic nitrates stimulates nitric oxide signaling. Soluble guanylate cyclase produces cGMP, activating protein kinase G and promoting smooth muscle relaxation.",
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
    case "Coagulation factor VIII":
    case "Coagulation factor IX":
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
      return [
        5818261,
        "Muscarinic M1, M3 and M5 receptors signal through Gq to raise cytosolic Ca²⁺. M2 and M4 couple to Gi/o and can suppress adenylyl cyclase. The tissue response depends on receptor subtype.",
      ];
    case "Airway muscle tone":
      return [
        4033977,
        "Theophylline can inhibit phosphodiesterases that hydrolyze cyclic nucleotides. Higher cAMP can promote airway smooth muscle relaxation. Other mechanisms may also contribute.",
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
    case "Monoamine transporter":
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
      if (/^(propofol|etomidate)$/i.test(t.names))
        return [
          3033524,
          "Anesthetics can bind in the transmembrane domain of GABA-A receptors. Stabilizing channel opening in response to GABA increases inhibitory anion conductance.",
        ];
      if (/^(brexanolone|zuranolone)$/i.test(t.names))
        return [
          8246337,
          "Neuroactive steroids enhance responses to GABA at synaptic and extrasynaptic GABA-A receptors. These populations contribute to brief and sustained inhibition, respectively.",
        ];
      if (
        !/^(alprazolam|zolpidem|chlordiazepoxide|lorazepam|remimazolam|clobazam|clonazepam|diazepam|estazolam|eszopiclone|flurazepam|triazolam|midazolam|oxazepam|temazepam|zaleplon)$/i.test(
          t.names,
        )
      )
        return gaba;
      return [
        3504738,
        "GABA-A receptors are pentamers. A benzodiazepine-sensitive receptor has an allosteric pocket at an α–γ subunit interface, separate from the GABA binding sites.",
      ];
    case "GABA-A receptor; anion channel":
      return gaba;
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
    case "Local sensory nerves":
    case "Local sensation":
      return [
        5786190,
        "Sensory fibers need voltage-gated Na⁺ currents to propagate action potentials. Reducing available channels can interrupt transmission of sensory signals.",
      ];
    case "Local pain signals":
    case "Local pain sensation":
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
    case "Airway inflammation":
      if (/^(benralizumab|mepolizumab|reslizumab)$/.test(t.names))
        return [
          11867899,
          "IL-5 binding to its receptor supports eosinophil maturation and survival. Targeting IL-5 or its receptor reduces the eosinophil contribution to airway inflammation.",
        ];
      if (t.names === "omalizumab")
        return [
          11867899,
          "Binding free IgE limits its attachment to high-affinity FcεRI receptors on mast cells and basophils, reducing allergen-triggered mediator release.",
        ];
      if (t.names === "tezepelumab")
        return [
          11867899,
          "Airway epithelial cells release thymic stromal lymphopoietin (TSLP) in response to injury. Blocking this signal can reduce downstream activation of multiple inflammatory cell types.",
        ];
      return [
        6693390,
        "Inhaled corticosteroids activate intracellular glucocorticoid receptors. In the nucleus, these receptors regulate transcription of inflammatory mediators in airway cells.",
      ];
    case "IL-4 and IL-13 signaling":
      return [
        3651056,
        "In type 2 inflammation, IL-13 activates a receptor complex containing IL-4Rα. STAT6 signaling can increase epithelial mucus production.",
      ];
    case "IL-6 receptors":
    case "Interleukin-2 receptor":
    case "Interferon alpha/beta receptor":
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
    case "RhD antigen":
    case "Antigens recognized by antibodies":
      return [
        3792396,
        "Variable loops on antibody heavy and light chains form a binding surface. Hydrogen bonds, electrostatic forces and hydrophobic contacts confer specificity for an antigenic epitope.",
      ];
    case "Bone-resorbing cells":
      return [
        4652608,
        "Nitrogen-containing bisphosphonates inhibit farnesyl pyrophosphate synthase in osteoclasts. Reduced prenylation of small GTPases impairs the cells’ ability to resorb bone.",
      ];
    case "RANK ligand":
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
    case "Digestion of nutrients":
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
      return ribosome;
    case "Bacterial DNA replication":
    case "DNA gyrase and topoisomerase IV":
      return topoisomerase;
    case "Squalene monooxygenase":
      return squalene;
    case "Ergosterol":
      return [
        3396478,
        "Polyenes bind ergosterol already present in the fungal membrane. This can disrupt membrane transport without blocking sterol synthesis.",
      ];
    case "Fungal growth":
    case "Susceptible fungi":
      if (/^(terbinafine|tolnaftate|naftifine|butenafine)$/i.test(t.names))
        return squalene;
      if (t.names === "undecylenate")
        return [
          90168,
          "In laboratory studies, undecylenic acid inhibited the transition of Candida from budding cells to filamentous hyphae. This observation does not establish a single molecular target.",
        ];
      return /azole$/i.test(t.names) ? fungalCyp : undefined;
    case "Fungal sterol synthesis":
    case "Cytochrome P450 51":
    case "Lanosterol 14-alpha demethylase":
      return fungalCyp;
    case "Hepatitis B virus polymerase":
      if (t.names === "lamivudine")
        return [
          4639421,
          "Lamivudine triphosphate competes with dCTP at viral polymerase. Once incorporated, it lacks the 3′ hydroxyl needed to add the next nucleotide, stopping DNA synthesis.",
        ];
      if (t.names === "entecavir")
        return [
          1866160,
          "Entecavir triphosphate competes with a guanosine nucleotide at viral polymerase. Its incorporation can stall DNA elongation after additional nucleotides are added.",
        ];
      if (t.names === "tenofovir alafenamide")
        return [
          4639421,
          "Tenofovir diphosphate competes with dATP at viral polymerase. After incorporation, the lack of a 3′ hydroxyl prevents DNA chain extension.",
        ];
      return;
    case "HIV reverse transcriptase":
    case "Human immunodeficiency virus type 1 reverse transcriptase":
    case "HIV integrase":
    case "HIV protease":
      return [
        3588166,
        "Reverse transcriptase copies viral RNA into DNA. Integrase joins that DNA to host DNA. Protease acts later, cleaving viral polyproteins during particle maturation.",
      ];
    case "DNA synthesis":
      return [
        2777484,
        "Tetrahydrofolate derivatives donate one-carbon units for synthesis of purines and thymidylate. Dividing cells need these nucleotide precursors to replicate their DNA.",
      ];
    case "DNA":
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
    case "Vascular endothelial growth factor A":
    case "Vascular endothelial growth factor receptor 2":
    case "Macrophage colony stimulating factor receptor":
    case "ErbB-2/ErbB-3 heterodimer":
    case "Vascular endothelial growth factor receptor":
    case "Fibroblast growth factor receptor":
      return [
        2914105,
        "Activated receptor tyrosine kinases phosphorylate tyrosines that recruit adaptor proteins. RAS–RAF–MEK–ERK signaling can then drive expression of growth-related genes.",
      ];
    case "Airway secretions":
      return [
        5724298,
        "Hydrating the mucin network can reduce mucus viscosity and improve ciliary transport. Increased airway fluid secretion is one proposed mechanism for guaifenesin, not a confirmed molecular target.",
      ];
    case "CFTR chloride channels":
    case "Cystic fibrosis transmembrane conductance regulator":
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
        9205281,
        "An AAV9 vector delivers a functional SMN1 coding sequence. Transduced cells can transcribe and translate it to produce survival motor neuron protein independently of SMN2 splicing.",
      ];
    case "SMN2 pre-mRNA":
      return [
        6026014,
        "The SMN2 transcript often skips exon 7 during splicing. Including this exon permits production of more full-length SMN protein.",
      ];
    case "Sebaceous glands":
    case "Acne lesions":
    case "Clogged pores":
      return [
        3051853,
        "Excess sebum and retained keratinocytes can obstruct the follicle. Lipid mediators and inflammatory cytokines contribute to progression from a comedone to an inflamed lesion.",
      ];
    case "Itching and flaking":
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
    case "Surface moisture":
      return [
        8078614,
        "Saline hydrates nasal secretions. Mucus hydration affects viscosity and how effectively coordinated ciliary beating moves trapped particles toward the pharynx.",
      ];
    case "Moisture on the eye surface":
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
    if (role === "chelating agent")
      return [
        3654245,
        "A chelating ligand coordinates a metal ion through multiple donor atoms. Complex stability and competition with endogenous ligands influence how much free metal remains.",
      ];
    if (
      role === "hydrolytic enzyme" &&
      /^(Glycogen|Glucocerebroside|Globotriosylceramide|High mannose oligosaccharides|Glycosaminoglycans|Sphingomyelin)$/.test(
        t.target,
      )
    )
      return [
        5828774,
        "Hydrolases use water to split a chemical bond. In lysosomal storage diseases, for example, insufficient hydrolysis can cause undegraded substrates to accumulate.",
      ];
    if (
      role === "binding agent" &&
      /antigen|CD19|CD38|CD3|glycoprotein|Claudin|PMEL|receptor superfamily/i.test(
        t.target,
      )
    )
      return [
        3792396,
        "Immune recognition depends on a complementary binding surface. Hydrogen bonds, electrostatic interactions and hydrophobic contacts help distinguish one antigenic epitope from another.",
      ];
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
