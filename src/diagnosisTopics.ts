import type { Diagram, RegionSite } from "./targetSites.ts";

// A condition's anatomy can differ from the site of drug action. These
// background chapters never establish an indication or change exposure.
export const topics: Record<
  string,
  {
    source: string;
    diagram: Diagram;
    region?: RegionSite;
    summary: string;
    detail: string;
    pmc: number;
  }
> = {
  hypokalemia: {
    source: "https://medlineplus.gov/ency/article/000479.htm",
    diagram: "channel",
    summary:
      "Low potassium in the blood can affect the electrical signals that control muscles, including the heart.",
    pmc: 5881435,
    detail:
      "Potassium loss and redistribution into cells can both lower extracellular potassium. A steeper potassium gradient can hyperpolarize skeletal muscle membranes, making it harder to reach the threshold for an action potential.",
  },
  maleHypogonadism: {
    source: "https://medlineplus.gov/ency/article/001195.htm",
    diagram: "membrane",
    summary:
      "The testes may make too little testosterone. The problem can start in the testes or in the signals that control them.",
    pmc: 10743125,
    detail:
      "Pituitary luteinizing hormone stimulates testosterone synthesis in Leydig cells. In primary testicular failure, reduced androgen feedback can raise luteinizing hormone. In secondary hypogonadism, pituitary stimulation can be insufficient despite low testosterone.",
  },
  antibodyDeficiency: {
    source: "https://medlineplus.gov/ency/article/000818.htm",
    diagram: "protein",
    summary:
      "The immune system makes too few working antibodies to defend against some infections. Different forms affect different parts of that defense.",
    pmc: 2708392,
    detail:
      "Defects at different stages of B-cell differentiation can impair antibody production. Some forms drastically reduce circulating B cells and immunoglobulins. Others impair antigen-specific responses despite normal total immunoglobulin concentrations.",
  },
  chemoNeutropenia: {
    source:
      "https://www.cancer.gov/about-cancer/treatment/side-effects/infection",
    diagram: "marrow",
    region: "Bone marrow",
    summary:
      "Some cancer treatments reduce the number of neutrophils, white blood cells that help fight infection.",
    pmc: 10681461,
    detail:
      "Myelosuppressive chemotherapy reduces the marrow’s supply of developing cells. As mature neutrophils leave circulation, the absolute neutrophil count can fall. Granulocyte colony-stimulating factor (G-CSF) promotes proliferation and maturation of precursors.",
  },
  acne: {
    source: "https://medlineplus.gov/acne.html",
    diagram: "skin",
    region: "Skin",
    summary:
      "Oil and shed skin cells can plug hair follicles. Inflammation around the plugged follicles can produce painful spots.",
    pmc: 11650898,
    detail:
      "Excess sebum and abnormal keratinocyte shedding favor microcomedone formation. Cutibacterium acnes can activate innate immune signaling in the follicle, promoting inflammatory cytokine release.",
  },
  atopic: {
    source: "https://medlineplus.gov/eczema.html",
    diagram: "skin",
    region: "Skin",
    summary:
      "A weakened skin barrier and inflammation can leave skin dry, irritated and itchy.",
    pmc: 11473049,
    detail:
      "Reduced filaggrin function can impair the outer epidermal barrier. Type 2 cytokines such as IL-4 and IL-13 can further suppress barrier proteins, reinforcing water loss and inflammation.",
  },
  psoriasis: {
    source: "https://medlineplus.gov/psoriasis.html",
    diagram: "skin",
    region: "Skin",
    summary:
      "Inflammation speeds up skin cell turnover, forming raised patches that may develop scales.",
    pmc: 10825382,
    detail:
      "IL-23 supports IL-17-producing T cells. IL-17 stimulates keratinocytes to release inflammatory mediators that recruit more immune cells into the plaque.",
  },
  constipation: {
    source: "https://medlineplus.gov/constipation.html",
    diagram: "lining",
    region: "Colon",
    summary:
      "Stool may become hard, infrequent or difficult to pass. Several different problems can cause this.",
    pmc: 10819559,
    detail:
      "In slow-transit constipation, reduced propulsive contractions prolong contact with the colonic epithelium, allowing more water absorption. Impaired enteric nerve or pacemaker cell function can contribute. Outlet disorders can have a different mechanism.",
  },
  uti: {
    source: "https://medlineplus.gov/urinarytractinfections.html",
    diagram: "bacterium",
    region: "Bladder",
    summary:
      "Bacteria can enter the urinary tract and inflame the bladder. Some infections involve the kidneys.",
    pmc: 7894189,
    detail:
      "In one common pathway, FimH on type 1 pili of uropathogenic E. coli binds mannose-containing receptors on bladder epithelial cells. Adhesion helps resist urinary washout. This mechanism does not identify a person's organism or its drug susceptibility.",
  },
  hiv: {
    source: "https://medlineplus.gov/hivaids.html",
    diagram: "node",
    summary:
      "HIV-1 damages immune defenses by infecting cells that help coordinate responses to infection.",
    pmc: 11276885,
    detail:
      "Viral entry into helper T cells involves CD4 and a chemokine co-receptor such as CCR5. Loss and dysfunction of CD4-positive subsets can impair both cellular immunity and antibody responses.",
  },
  ms: {
    source: "https://medlineplus.gov/multiplesclerosis.html",
    diagram: "nerve",
    summary:
      "Immune activity damages the insulation around nerve fibers in the brain and spinal cord. Signals can slow down or stop.",
    pmc: 11745082,
    detail:
      "Oligodendrocytes form central nervous system myelin. Demyelination disrupts saltatory conduction between nodes of Ranvier, and impaired maturation of precursor cells can limit remyelination.",
  },
  severePain: {
    source: "https://medlineplus.gov/pain.html",
    diagram: "nerve",
    region: "Spinal cord",
    summary:
      "Severe pain can have many causes. Its intensity alone does not identify the cause or determine which treatment is appropriate.",
    pmc: 11581984,
    detail:
      "In nociceptive pain, activity in peripheral sensory fibers triggers glutamate release in the spinal dorsal horn. Repeated input can enhance synaptic transmission and amplify the response to subsequent stimuli.",
  },
  dmd: {
    source:
      "https://medlineplus.gov/genetics/condition/duchenne-and-becker-muscular-dystrophy/",
    diagram: "muscle",
    region: "Skeletal muscle",
    summary:
      "In Duchenne muscular dystrophy, muscle fibers are easily damaged during contraction, leading to progressive weakness.",
    pmc: 11270304,
    detail:
      "Loss of functional dystrophin weakens the link between the actin cytoskeleton and the muscle membrane complex. Mechanical injury and abnormal calcium influx activate proteases and contribute to muscle fiber loss.",
  },
  sma: {
    source: "https://medlineplus.gov/spinalmuscularatrophy.html",
    diagram: "nerve",
    region: "Spinal cord",
    summary:
      "In the common inherited form of spinal muscular atrophy, loss of motor neurons weakens the signals that drive muscle contraction.",
    pmc: 9283826,
    detail:
      "In 5q spinal muscular atrophy, loss of SMN1 function reduces survival motor neuron protein. Most SMN2 transcripts skip exon 7 during splicing, so the backup gene produces relatively little full-length protein.",
  },
  ghd: {
    source:
      "https://medlineplus.gov/genetics/condition/isolated-growth-hormone-deficiency/",
    diagram: "protein",
    region: "Pituitary",
    summary:
      "Too little growth hormone from the pituitary can slow growth in children and alter metabolism in adults.",
    pmc: 11632222,
    detail:
      "Growth hormone binding to its hepatic receptor stimulates production of insulin-like growth factor 1 (IGF-1). Reduced pituitary output can diminish that signal. Liver function, nutrition and insulin also influence IGF-1 production.",
  },
  stableAngina: {
    source: "https://medlineplus.gov/angina.html",
    diagram: "muscle",
    summary:
      "Stable angina is a recurring pattern of chest discomfort, often during exertion, when the heart muscle needs more oxygen than the circulation supplies.",
    pmc: 2922325,
    detail:
      "In obstructive coronary disease, small vessels downstream of a narrowing may already be dilated at rest. The limited reserve restricts the increase in oxygen delivery as heart rate and contractility rise.",
  },
  pah: {
    source:
      "https://medlineplus.gov/genetics/condition/pulmonary-arterial-hypertension/",
    diagram: "muscle",
    summary:
      "In pulmonary arterial hypertension, narrowing of small arteries in the lungs increases the load on the right side of the heart.",
    pmc: 12609463,
    detail:
      "Endothelial nitric oxide activates soluble guanylyl cyclase in vascular smooth muscle. It converts GTP into cGMP, which activates protein kinase G and favors relaxation. Reduced nitric oxide signaling can impair this response.",
  },
  liver: {
    source: "https://medlineplus.gov/liverdiseases.html",
    diagram: "protein",
    summary:
      "The liver processes nutrients, makes proteins and helps clear many substances from blood.",
    pmc: 8657965,
    detail:
      "Hepatocyte CYP enzymes use oxygen and electrons from NADPH to oxidize many drugs. Liver disease alone does not establish the rate of this reaction.",
  },
  cirrhosis: {
    source: "https://medlineplus.gov/cirrhosis.html",
    diagram: "surface",
    summary:
      "Scar tissue changes the liver’s structure and can obstruct blood flow through it.",
    pmc: 6912224,
    detail:
      "TGF-β activates hepatic stellate cells. They become myofibroblasts that deposit collagen around sinusoids, increasing resistance to portal blood flow.",
  },
  fattyLiver: {
    source: "https://medlineplus.gov/steatoticliverdisease.html",
    diagram: "membrane",
    summary:
      "Fat accumulates inside liver cells. Some people also develop inflammation and scarring.",
    pmc: 3633701,
    detail:
      "Triglyceride droplets accumulate when fatty acid uptake and synthesis outpace β-oxidation and export in VLDL particles. This alone does not establish fibrosis.",
  },
  hepatitis: {
    source: "https://medlineplus.gov/hepatitis.html",
    diagram: "membrane",
    summary:
      "Hepatitis means inflammation of the liver. Viruses, immune activity and other causes can damage liver cells.",
    pmc: 4553257,
    detail:
      "In hepatitis B, CD8⁺ T cells recognize viral peptides displayed on hepatocyte MHC I. Killing infected cells can injure liver tissue.",
  },
  kidney: {
    source: "https://medlineplus.gov/chronickidneydisease.html",
    diagram: "lining",
    summary:
      "Damaged kidney filters can let protein pass into urine and leave more waste in the blood.",
    pmc: 5996060,
    detail:
      "Nephrin links neighboring podocyte foot processes at the slit diaphragm. Disruption of this barrier can increase albumin loss independently of filtration rate.",
  },
  dialysis: {
    source: "https://medlineplus.gov/dialysis.html",
    diagram: "plasma",
    region: "Circulation",
    summary:
      "Dialysis removes some excess fluid and waste when kidney function is severely reduced.",
    pmc: 9269577,
    detail:
      "In hemodialysis, urea diffuses down its concentration gradient into dialysate. A pressure difference across the membrane drives water removal by ultrafiltration.",
  },
  stones: {
    source: "https://medlineplus.gov/kidneystones.html",
    diagram: "lining",
    summary:
      "Dissolved substances in urine can form crystals that grow into stones.",
    pmc: 9578669,
    detail:
      "When urine is supersaturated with calcium oxalate, crystals can nucleate and grow. Citrate complexes Ca²⁺, reducing the free calcium available for crystallization.",
  },
  heart: {
    source: "https://medlineplus.gov/heartdiseases.html",
    diagram: "muscle",
    summary:
      "Heart disease includes disorders of circulation, pumping and electrical rhythm.",
    pmc: 5497788,
    detail:
      "In ventricular muscle, Ca²⁺ entering L-type channels opens ryanodine receptors on the sarcoplasmic reticulum. Released Ca²⁺ binds troponin C to initiate contraction.",
  },
  failure: {
    source: "https://medlineplus.gov/heartfailure.html",
    diagram: "muscle",
    summary:
      "The heart cannot fill or pump well enough to meet the body’s needs. Fluid may build up in the lungs or tissues.",
    pmc: 6864038,
    detail:
      "Reduced kidney perfusion can stimulate renin release. The resulting rise in angiotensin II and aldosterone increases sodium retention, which can worsen congestion.",
  },
  rhythm: {
    source: "https://medlineplus.gov/arrhythmia.html",
    diagram: "channel",
    summary:
      "Electrical impulses coordinate the heartbeat. Abnormal timing can produce a fast, slow or irregular rhythm.",
    pmc: 3164530,
    detail:
      "In reentry, a one-way conduction block diverts the impulse. Slow conduction can let previously refractory tissue recover in time for the returning wave to excite it again.",
  },
  coronary: {
    source: "https://medlineplus.gov/coronaryarterydisease.html",
    diagram: "plasma",
    summary:
      "Plaque can narrow the vessels supplying heart muscle, limiting oxygen delivery.",
    pmc: 2924812,
    detail:
      "Arterial proteoglycans retain LDL particles in the intima. Macrophages take up modified LDL and accumulate cholesterol esters, becoming foam cells.",
  },
  pressure: {
    source: "https://medlineplus.gov/highbloodpressure.html",
    diagram: "muscle",
    summary:
      "Sustained high pressure increases the load on artery walls and the heart.",
    pmc: 2836766,
    detail:
      "In arterioles, Ca²⁺ binds calmodulin and activates myosin light-chain kinase. Myosin phosphorylation contracts smooth muscle, increasing vascular resistance.",
  },
  lowPressure: {
    source: "https://medlineplus.gov/lowbloodpressure.html",
    diagram: "muscle",
    summary:
      "Very low pressure can reduce blood flow to organs. Some people experience symptoms mainly when standing.",
    pmc: 4182314,
    detail:
      "On standing, reduced baroreceptor firing normally increases sympathetic norepinephrine release. Impaired signaling can blunt compensatory vasoconstriction.",
  },
  clot: {
    source: "https://medlineplus.gov/bloodclots.html",
    diagram: "plasma",
    region: "Circulation",
    summary:
      "Venous clots form when blood coagulates inside a vein and obstructs flow.",
    pmc: 2408736,
    detail:
      "Factor Xa and its cofactor Va convert prothrombin to thrombin. Thrombin cleaves fibrinogen, exposing sites that let fibrin molecules assemble into a mesh.",
  },
  ulcer: {
    source: "https://medlineplus.gov/pepticulcer.html",
    diagram: "lining",
    summary:
      "An ulcer is a break in the protective lining of the stomach or duodenum.",
    pmc: 3351764,
    detail:
      "One mechanism is cyclooxygenase inhibition by NSAIDs. Reduced prostaglandin synthesis weakens mucus and bicarbonate defenses against acid.",
  },
  giBleed: {
    source: "https://medlineplus.gov/gastrointestinalbleeding.html",
    diagram: "lining",
    summary:
      "A damaged vessel can bleed into the digestive tract. The source can lie anywhere from the esophagus to the rectum.",
    pmc: 2518077,
    detail:
      "At a vessel injury, von Willebrand factor binds exposed collagen and captures platelets through glycoprotein Ib. This starts plug formation without identifying the bleeding source.",
  },
  gastroparesis: {
    source:
      "https://www.niddk.nih.gov/health-information/digestive-diseases/gastroparesis/definition-facts",
    diagram: "muscle",
    summary:
      "The stomach moves food into the small intestine too slowly even though the outlet is open.",
    pmc: 8678360,
    detail:
      "Interstitial cells of Cajal generate electrical slow waves that coordinate antral contractions. Loss of these pacemaker cells can disrupt propulsion.",
  },
  reflux: {
    source: "https://medlineplus.gov/gerd.html",
    diagram: "lining",
    summary:
      "Stomach contents move into the esophagus, where acid can irritate the lining.",
    pmc: 2728598,
    detail:
      "Inhibitory neurons release nitric oxide to relax the lower esophageal sphincter. Transient relaxation outside a swallow can permit reflux even when acid production is normal.",
  },
  swallow: {
    source: "https://medlineplus.gov/swallowingdisorders.html",
    diagram: "muscle",
    region: "Throat",
    summary:
      "Swallowing depends on coordinated nerves and muscles that move food safely toward the stomach.",
    pmc: 2728598,
    detail:
      "In the smooth muscle segment, acetylcholine promotes contraction behind the bolus while nitric oxide mediates relaxation ahead of it. Either step can lose coordination.",
  },
  colitis: {
    source: "https://www.cdc.gov/inflammatory-bowel-disease/about/",
    diagram: "lining",
    summary:
      "Inflammatory bowel disease causes persistent inflammation in parts of the digestive tract.",
    pmc: 6407030,
    detail:
      "Inflammatory cytokines such as TNF can disrupt epithelial tight junctions. Increased permeability exposes immune cells beneath the lining to more luminal antigens.",
  },
  obstruction: {
    source: "https://medlineplus.gov/intestinalobstruction.html",
    diagram: "lining",
    summary:
      "A blockage can stop intestinal contents from moving forward. Gas and fluid may collect upstream.",
    pmc: 8917926,
    detail:
      "Intestinal crypt cells secrete Cl⁻ through CFTR channels. Sodium and water follow into the lumen. Reducing secretion can limit fluid buildup but cannot remove a mechanical blockage.",
  },
  diabetes: {
    source: "https://medlineplus.gov/diabetes.html",
    diagram: "membrane",
    summary:
      "Glucose builds up in blood when insulin supply or the response to insulin is inadequate.",
    pmc: 8935893,
    detail:
      "Normally, glucose metabolism raises the ATP/ADP ratio in beta cells. ATP-sensitive K⁺ channels close, depolarization opens Ca²⁺ channels and insulin granules fuse with the membrane.",
  },
  pancreatitis: {
    source: "https://medlineplus.gov/pancreatitis.html",
    diagram: "protein",
    summary:
      "Inflammation can injure the pancreas. A previous episode does not establish ongoing disease.",
    pmc: 3922492,
    detail:
      "Sustained Ca²⁺ elevation in pancreatic acinar cells can trigger premature conversion of trypsinogen to trypsin, contributing to injury inside the pancreas.",
  },
  gallbladder: {
    source: "https://medlineplus.gov/gallbladderdiseases.html",
    diagram: "lining",
    summary:
      "The gallbladder stores bile. Stones can form in the stored fluid and block the flow of bile.",
    pmc: 8118137,
    detail:
      "Bile salts and phospholipids keep cholesterol in solution. When bile becomes supersaturated, cholesterol crystals can nucleate in mucin and grow into stones.",
  },
  asthma: {
    source: "https://medlineplus.gov/asthma.html",
    diagram: "muscle",
    summary:
      "Inflamed airways can narrow when surrounding muscle tightens and mucus accumulates.",
    pmc: 3651056,
    detail:
      "In type 2 asthma, IL-13 activates STAT6 in airway epithelial cells, promoting mucus-producing goblet cells. This differs from rapid smooth muscle constriction.",
  },
  copd: {
    source: "https://medlineplus.gov/copd.html",
    diagram: "lining",
    region: "Lung tissue",
    summary:
      "Damaged air sacs and narrowed airways make it harder to breathe air out.",
    pmc: 4360323,
    detail:
      "When protease activity exceeds antiprotease defenses, neutrophil elastase can degrade alveolar elastin. Loss of elastic recoil promotes airway collapse during expiration.",
  },
  lung: {
    source: "https://medlineplus.gov/lungdiseases.html",
    diagram: "lining",
    region: "Lung tissue",
    summary:
      "Lung disease can affect airways, air sacs, supporting tissue or blood vessels.",
    pmc: 11213971,
    detail:
      "Type II alveolar cells secrete phospholipid-rich surfactant. It lowers surface tension at the air–liquid interface, helping stabilize alveoli during expiration.",
  },
  stroke: {
    source: "https://medlineplus.gov/stroke.html",
    diagram: "plasma",
    region: "Cranial vessels",
    summary:
      "A stroke injures brain tissue when a vessel becomes blocked or ruptures. This view concerns a previous event.",
    pmc: 5204222,
    detail:
      "During ischemia, ATP depletion disrupts ion gradients. Excess extracellular glutamate activates NMDA receptors, allowing Ca²⁺ overload that can damage neurons. Hemorrhage begins differently.",
  },
  seizures: {
    source: "https://medlineplus.gov/epilepsy.html",
    diagram: "channel",
    summary:
      "A seizure involves a burst of abnormal electrical activity in the brain.",
    pmc: 4838019,
    detail:
      "Glutamatergic excitation and GABA-mediated inhibition shape network firing. A rise in extracellular K⁺ can depolarize neighboring neurons and help recruit them into a seizure.",
  },
  parkinson: {
    source: "https://medlineplus.gov/parkinsonsdisease.html",
    diagram: "nerve",
    summary:
      "Loss of dopamine-producing nerve cells disrupts circuits involved in movement.",
    pmc: 9892636,
    detail:
      "In the classic basal ganglia model, dopamine stimulates D1 neurons of the direct pathway and inhibits D2 neurons of the indirect pathway. Loss of both effects impedes movement.",
  },
  dementia: {
    source: "https://medlineplus.gov/dementia.html",
    diagram: "nerve",
    summary:
      "Dementia affects memory or thinking enough to interfere with everyday activities.",
    pmc: 8458251,
    detail:
      "In some dementias, loss of basal forebrain neurons reduces acetylcholine signaling in cortical networks involved in attention and memory. The pattern varies by subtype.",
  },
  depression: {
    source: "https://medlineplus.gov/depression.html",
    diagram: "nerve",
    summary:
      "Depression can affect mood, motivation, sleep and concentration over time.",
    pmc: 7274898,
    detail:
      "Brain-derived neurotrophic factor (BDNF) activates TrkB receptors that support synaptic plasticity. Researchers study how stress alters this pathway, not a single cause of depression.",
  },
  bipolar: {
    source: "https://medlineplus.gov/bipolardisorder.html",
    diagram: "nerve",
    summary:
      "Bipolar disorder involves episodes of elevated or irritable mood and changes in energy. Depression can also occur.",
    pmc: 3285204,
    detail:
      "CLOCK and BMAL1 drive transcription of genes in the circadian feedback loop. Researchers study disruptions of these rhythms in bipolar disorder; no single clock gene explains mood episodes.",
  },
  spleen: {
    source: "https://medlineplus.gov/ency/article/003276.htm",
    diagram: "plasma",
    summary:
      "The spleen filters blood and participates in immune responses. Several diseases can cause it to enlarge.",
    pmc: 5288342,
    detail:
      "Red pulp macrophages engulf aging red cells. Heme oxygenase breaks down heme, releasing iron that can return to plasma through ferroportin.",
  },
  bleeding: {
    source: "https://medlineplus.gov/bleedingdisorders.html",
    diagram: "plasma",
    region: "Circulation",
    summary:
      "Platelets and clotting proteins normally work together to stop bleeding after vessel injury.",
    pmc: 2408736,
    detail:
      "Activated factor VIII helps factor IXa convert factor X to Xa on platelet surfaces. Deficiency of either VIII or IX limits the thrombin burst needed for stable fibrin formation.",
  },
  thyroid: {
    source: "https://medlineplus.gov/thyroiddiseases.html",
    diagram: "nucleus",
    region: "Thyroid",
    summary:
      "The thyroid releases hormones that help regulate how tissues use energy.",
    pmc: 13078365,
    detail:
      "Thyroid peroxidase uses hydrogen peroxide to iodinate tyrosine residues on thyroglobulin. Coupling these residues produces T4 and T3.",
  },
  mtc: {
    source: "https://www.cancer.gov/types/thyroid/treatment/by-stage",
    diagram: "dna",
    region: "Thyroid",
    summary:
      "Medullary thyroid cancer starts in the thyroid’s C cells. A past diagnosis does not mean active cancer is present.",
    pmc: 3594951,
    detail:
      "In RET-mutant tumors, the receptor tyrosine kinase can signal without its usual ligand. Persistent RAS–MAPK signaling can promote C-cell proliferation.",
  },
  glaucoma: {
    source: "https://medlineplus.gov/glaucoma.html",
    diagram: "eye",
    region: "Eye",
    summary:
      "Glaucoma damages the optic nerve. Pressure inside the eye is an important risk factor.",
    pmc: 9199435,
    detail:
      "Extracellular matrix buildup in the trabecular meshwork can increase resistance to aqueous humor outflow. This can raise pressure, though glaucoma can also occur at normal pressure.",
  },
  retinopathy: {
    source: "https://medlineplus.gov/diabeticeyeproblems.html",
    diagram: "eye",
    region: "Eye",
    summary:
      "Diabetes can damage small vessels supplying the retina at the back of the eye.",
    pmc: 3580758,
    detail:
      "Retinal hypoxia increases VEGF expression. VEGF signaling in endothelial cells increases vascular permeability and can drive growth of fragile new vessels.",
  },
  gout: {
    source: "https://medlineplus.gov/gout.html",
    diagram: "joint",
    region: "Joint lining",
    summary:
      "Urate crystals in joints can trigger sudden painful inflammation.",
    pmc: 3218743,
    detail:
      "Monosodium urate crystals can activate the NLRP3 inflammasome in primed macrophages. Caspase-1 cleaves pro-IL-1β to IL-1β, promoting neutrophil recruitment.",
  },
  anemia: {
    source: "https://medlineplus.gov/anemia.html",
    diagram: "marrow",
    region: "Bone marrow",
    summary:
      "Too little hemoglobin or too few healthy red blood cells can reduce oxygen delivery.",
    pmc: 9029096,
    detail:
      "Erythropoietin activates JAK2 and STAT5 in marrow erythroid precursors, supporting their survival. Impaired production differs from blood loss or accelerated red cell destruction.",
  },
  myasthenia: {
    source: "https://medlineplus.gov/myastheniagravis.html",
    diagram: "nerve",
    region: "Skeletal muscle",
    summary:
      "In myasthenia gravis, immune activity interferes with signals passing from nerves to muscles.",
    pmc: 12110157,
    detail:
      "In receptor-antibody positive disease, antibodies against nicotinic acetylcholine receptors can activate complement and damage the motor end plate. Smaller end-plate potentials may fail to trigger contraction.",
  },
  type1: {
    source: "https://medlineplus.gov/diabetestype1.html",
    diagram: "membrane",
    summary:
      "Immune damage to pancreatic beta cells greatly reduces insulin production.",
    pmc: 5531393,
    detail:
      "Autoreactive CD8⁺ T cells recognize beta-cell peptides displayed on MHC I. Cytotoxic granules can trigger beta-cell death, progressively reducing insulin secretion.",
  },
  type2: {
    source: "https://medlineplus.gov/diabetestype2.html",
    diagram: "membrane",
    summary:
      "Muscle, fat and liver respond less effectively to insulin. The pancreas may be unable to compensate.",
    pmc: 10317183,
    detail:
      "In muscle and fat, insulin normally signals through IRS–PI3K–Akt to move GLUT4 vesicles to the cell surface. Impaired trafficking limits glucose uptake even when insulin is present.",
  },
  gestational: {
    source: "https://medlineplus.gov/diabetesandpregnancy.html",
    diagram: "membrane",
    summary:
      "Insulin needs can increase during pregnancy. Blood glucose rises if insulin production cannot keep pace.",
    pmc: 6108594,
    detail:
      "Placental growth hormone contributes to maternal insulin resistance. Placental lactogens also signal through prolactin receptors to support beta-cell adaptation.",
  },
  prediabetes: {
    source: "https://medlineplus.gov/prediabetes.html",
    diagram: "membrane",
    summary:
      "Blood glucose is above the usual range but below the threshold for diabetes.",
    pmc: 3266404,
    detail:
      "A blunted first phase of insulin secretion can delay suppression of hepatic glucose production after a glucose load. Beta-cell output must be interpreted relative to insulin sensitivity.",
  },
  schizophrenia: {
    source: "https://medlineplus.gov/schizophrenia.html",
    diagram: "nerve",
    summary: "Schizophrenia can affect perception, thought and motivation.",
    pmc: 3730746,
    detail:
      "Imaging studies link psychosis in some patients to increased presynaptic dopamine synthesis and release in the striatum. This does not explain all cognitive or negative symptoms.",
  },
  schizoaffective: {
    source:
      "https://medlineplus.gov/genetics/condition/schizoaffective-disorder/",
    diagram: "nerve",
    summary:
      "Schizoaffective disorder combines psychotic symptoms with major mood episodes.",
    pmc: 3730746,
    detail:
      "Striatal dopamine release and postsynaptic D2 signaling are studied in psychosis more broadly. Neither signal explains the timing of mood episodes or identifies schizoaffective disorder.",
  },
  anxiety: {
    source: "https://medlineplus.gov/anxiety.html",
    diagram: "nerve",
    summary:
      "Generalized anxiety disorder involves persistent worry about multiple areas of life.",
    pmc: 5938054,
    detail:
      "In the amygdala, interneurons release GABA. GABA-A receptor activation increases chloride conductance and can dampen firing in circuits that process threats.",
  },
  panic: {
    source: "https://medlineplus.gov/panicdisorder.html",
    diagram: "nerve",
    summary:
      "Panic disorder involves unexpected attacks of intense fear and persistent concern about further attacks.",
    pmc: 4471296,
    detail:
      "CO₂ combines with water to form carbonic acid, which dissociates into H⁺ and bicarbonate. Heightened sensitivity to changes in pH is one proposed contributor to panic.",
  },
  ocd: {
    source: "https://medlineplus.gov/obsessivecompulsivedisorder.html",
    diagram: "nerve",
    summary:
      "Intrusive thoughts can lead to repetitive actions or mental rituals intended to reduce distress.",
    pmc: 3205262,
    detail:
      "Cortical neurons release glutamate onto striatal neurons in loops involved in action selection. Altered glutamate signaling in these circuits is one hypothesis, not an established single cause.",
  },
  ptsd: {
    source: "https://medlineplus.gov/posttraumaticstressdisorder.html",
    diagram: "nerve",
    summary:
      "After trauma, reminders can trigger distress, intrusive memories or a sense of danger.",
    pmc: 5859179,
    detail:
      "During arousal, norepinephrine activates β-adrenergic receptors in the amygdala. This can strengthen consolidation of fear memories, one process studied in PTSD.",
  },
  adhd: {
    source:
      "https://medlineplus.gov/attentiondeficithyperactivitydisorder.html",
    diagram: "nerve",
    summary:
      "ADHD affects the regulation of attention, activity or impulses across everyday situations.",
    pmc: 2894421,
    detail:
      "In one prefrontal circuit model, norepinephrine activates α₂A receptors, lowering cAMP and closing HCN channels. This can strengthen persistent firing during working memory tasks.",
  },
  majorDepression: {
    source: "https://medlineplus.gov/depression.html",
    diagram: "nerve",
    summary:
      "Major depression involves a sustained episode of low mood or loss of interest that affects everyday functioning.",
    pmc: 3005986,
    detail:
      "Dopamine signaling from the midbrain to the nucleus accumbens helps regulate effort for reward. Altered motivation can contribute to anhedonia without explaining the entire episode.",
  },
  migraine: {
    source: "https://medlineplus.gov/migraine.html",
    diagram: "nerve",
    region: "Cranial vessels",
    summary:
      "Migraine attacks can involve severe headache, nausea and sensitivity to light or sound.",
    pmc: 9988538,
    detail:
      "Trigeminal sensory fibers release CGRP. Its receptor complex couples to Gs, increasing cAMP in responsive cells and contributing to trigeminovascular signaling.",
  },
  alzheimer: {
    source: "https://medlineplus.gov/alzheimersdisease.html",
    diagram: "nerve",
    summary:
      "Alzheimer’s disease gradually damages brain networks involved in memory and thinking.",
    pmc: 5137966,
    detail:
      "Sequential cleavage of amyloid precursor protein by β-secretase and γ-secretase releases amyloid-β peptides. Some aggregate into oligomers and plaques.",
  },
  insomnia: {
    source: "https://medlineplus.gov/insomnia.html",
    diagram: "nerve",
    summary:
      "Insomnia makes it difficult to fall asleep, stay asleep or return to sleep after waking too early.",
    pmc: 9879039,
    detail:
      "Hypothalamic neurons release orexins that activate OX1 and OX2 receptors in wake-promoting circuits. Persistent arousal can oppose sleep even as sleep pressure rises.",
  },
  hypothyroid: {
    source: "https://medlineplus.gov/hypothyroidism.html",
    diagram: "nucleus",
    region: "Thyroid",
    summary:
      "The thyroid supplies too little hormone for the body’s needs. Many processes slow down.",
    pmc: 5592130,
    detail:
      "With less T3 bound to nuclear thyroid hormone receptors, corepressors can remain at positively regulated genes, reducing transcription of metabolic proteins.",
  },
  hyperthyroid: {
    source: "https://medlineplus.gov/hyperthyroidism.html",
    diagram: "nucleus",
    region: "Thyroid",
    summary:
      "Excess thyroid hormone speeds up many body processes, sometimes causing tremor and a fast heartbeat.",
    pmc: 5047290,
    detail:
      "In Graves’ disease, stimulating antibodies bind the TSH receptor on thyroid cells. Gs signaling increases cAMP and drives hormone synthesis despite low pituitary TSH.",
  },
  crohn: {
    source: "https://medlineplus.gov/crohnsdisease.html",
    diagram: "lining",
    summary:
      "Crohn’s disease can cause patches of inflammation anywhere along the digestive tract.",
    pmc: 8042267,
    detail:
      "IL-23 receptor signaling activates STAT3 and helps sustain inflammatory Th17 responses in the bowel. Inflammation can extend through the full thickness of the wall.",
  },
  ulcerative: {
    source: "https://medlineplus.gov/ulcerativecolitis.html",
    diagram: "lining",
    region: "Colon",
    summary:
      "Ulcerative colitis causes inflammation and ulcers in the inner lining of the large intestine.",
    pmc: 4124271,
    detail:
      "In active disease, neutrophils infiltrate the colonic crypt epithelium, causing cryptitis. Collections of neutrophils in the crypt lumen form crypt abscesses.",
  },
  ibs: {
    source: "https://medlineplus.gov/irritablebowelsyndrome.html",
    diagram: "nerve",
    region: "Colon",
    summary:
      "Irritable bowel syndrome involves abdominal pain and changes in bowel habits.",
    pmc: 1574906,
    detail:
      "Enterochromaffin cells release serotonin in response to luminal stimuli. Signaling through 5-HT₃ and 5-HT₄ receptors influences visceral sensation and intestinal transit.",
  },
  afib: {
    source: "https://medlineplus.gov/atrialfibrillation.html",
    diagram: "channel",
    summary:
      "Disorganized electrical activity prevents the upper chambers of the heart from contracting effectively.",
    pmc: 4711542,
    detail:
      "Ectopic impulses from muscle sleeves around pulmonary veins can trigger fibrillation. Reentrant waves can sustain it. Limiting coagulation does not correct the electrical circuit.",
  },
  longQT: {
    source: "https://www.nhlbi.nih.gov/health/long-qt-syndrome",
    diagram: "channel",
    summary:
      "The heart’s electrical recovery after a beat takes longer than usual. This can increase the risk of dangerous rhythms.",
    pmc: 3005298,
    detail:
      "Reduced outward K⁺ current, such as IKr, can prolong the ventricular action potential. L-type Ca²⁺ channels may reactivate, producing early afterdepolarizations.",
  },
  dvt: {
    source: "https://medlineplus.gov/deepveinthrombosis.html",
    diagram: "plasma",
    region: "Circulation",
    summary:
      "A clot in a deep vein can restrict blood returning toward the heart.",
    pmc: 5680039,
    detail:
      "Stasis in venous valve pockets favors local hypoxia and endothelial activation. Recruited leukocytes and coagulation factors can promote a fibrin-rich thrombus that can embolize.",
  },
  pe: {
    source: "https://medlineplus.gov/pulmonaryembolism.html",
    diagram: "plasma",
    summary:
      "A clot can block a pulmonary artery and reduce blood flow through part of the lung.",
    pmc: 11152621,
    detail:
      "Obstruction creates ventilated but poorly perfused alveoli, increasing dead space. Platelet mediators such as thromboxane A₂ can constrict vessels and further increase right ventricular load.",
  },
  cholesterol: {
    source: "https://medlineplus.gov/cholesterol.html",
    diagram: "plasma",
    region: "Circulation",
    summary:
      "High levels of LDL cholesterol contribute to plaque accumulating in artery walls.",
    pmc: 383819,
    detail:
      "Hepatocyte LDL receptors bind apoB-100 and internalize particles through coated pits. Acidic endosomes separate LDL from its receptor, allowing receptor recycling.",
  },
  obesity: {
    source: "https://medlineplus.gov/obesity.html",
    diagram: "membrane",
    summary:
      "Obesity involves excess body fat that can affect health. Appetite, energy use and many other factors contribute.",
    pmc: 8050006,
    detail:
      "Leptin from fat cells can stimulate hypothalamic POMC neurons. Cleavage of POMC yields α-MSH, which activates MC4 receptors in downstream neurons to reduce food intake.",
  },
  allergy: {
    source: "https://medlineplus.gov/hayfever.html",
    diagram: "lining",
    region: "Nose",
    summary:
      "In allergic rhinitis, an immune response to airborne allergens causes nasal itching, sneezing or congestion.",
    pmc: 9599528,
    detail:
      "An allergen cross-links IgE bound to FcεRI receptors on mast cells. Degranulation releases histamine, activating H1 receptors on sensory nerves and blood vessels.",
  },
  ironDeficiency: {
    source: "https://medlineplus.gov/ency/article/000584.htm",
    diagram: "marrow",
    region: "Bone marrow",
    summary:
      "An iron shortage limits the production of hemoglobin in developing red blood cells.",
    pmc: 13579797,
    detail:
      "In erythroblast mitochondria, ferrochelatase inserts Fe²⁺ into protoporphyrin IX to form heme. Iron scarcity limits this reaction and hemoglobin assembly.",
  },
  arthritis: {
    source: "https://medlineplus.gov/arthritis.html",
    diagram: "joint",
    region: "Joint lining",
    summary:
      "Pain and stiffness can arise from many different joint disorders.",
    pmc: 6975075,
    detail:
      "Inflamed tissues can produce prostaglandin E₂, which sensitizes nearby nociceptors. This pain pathway does not distinguish cartilage injury from autoimmune or crystal-induced inflammation.",
  },
  oa: {
    source: "https://medlineplus.gov/osteoarthritis.html",
    diagram: "joint",
    region: "Joint lining",
    summary:
      "Osteoarthritis changes cartilage, bone and other structures of the joint.",
    pmc: 3219800,
    detail:
      "ADAMTS aggrecanases cleave aggrecan, reducing cartilage’s ability to retain water. MMP-13 can degrade the type II collagen network that gives cartilage tensile strength.",
  },
  ra: {
    source: "https://medlineplus.gov/rheumatoidarthritis.html",
    diagram: "joint",
    region: "Joint lining",
    summary:
      "Immune activity inflames the joint lining in rheumatoid arthritis.",
    pmc: 4096779,
    detail:
      "TNF promotes RANKL expression in inflamed synovium. RANKL drives osteoclast differentiation, linking persistent inflammation to erosion of adjacent bone.",
  },
  osteoporosis: {
    source: "https://medlineplus.gov/osteoporosis.html",
    diagram: "bone",
    region: "Bone",
    summary:
      "Loss of bone strength makes fractures more likely, sometimes after a minor fall.",
    pmc: 4202272,
    detail:
      "RANKL binds RANK on osteoclast precursors, promoting bone-resorbing cells. Osteoprotegerin intercepts RANKL. Bone mass falls when resorption outpaces osteoblast activity.",
  },
  ed: {
    source: "https://medlineplus.gov/erectiledysfunction.html",
    diagram: "muscle",
    region: "Pelvic region",
    summary:
      "An erection depends on nerve signals, blood flow and smooth muscle relaxation.",
    pmc: 1351051,
    detail:
      "Nitric oxide activates soluble guanylate cyclase in cavernosal muscle. cGMP activates protein kinase G, reducing cytosolic Ca²⁺ and relaxing the tissue.",
  },
  pain: {
    source: "https://medlineplus.gov/pain.html",
    diagram: "nerve",
    region: "Peripheral nerve",
    summary:
      "Sensory signals from irritated or injured tissues travel through nerves to the spinal cord and brain.",
    pmc: 6975075,
    detail:
      "In peripheral nociceptors, prostaglandin E₂ can raise cAMP and activate PKA. Phosphorylation of ion channels can lower the threshold for firing.",
  },
  fever: {
    source: "https://medlineplus.gov/fever.html",
    diagram: "nerve",
    summary:
      "A fever occurs when the brain raises the body’s temperature setting, often during infection.",
    pmc: 6047205,
    detail:
      "Inflammatory cytokines induce prostaglandin E₂ synthesis in brain endothelial cells. Signaling through preoptic EP3 receptors recruits heat-conserving and heat-producing responses.",
  },
  candida: {
    source: "https://medlineplus.gov/yeastinfections.html",
    diagram: "membrane",
    summary:
      "Candida yeasts can overgrow on mucosal surfaces or cause deeper infections.",
    pmc: 3434674,
    detail:
      "The immune receptor Dectin-1 recognizes exposed fungal β-glucans. Syk and CARD9 relay this signal to NF-κB, promoting inflammatory cytokine production.",
  },
};
