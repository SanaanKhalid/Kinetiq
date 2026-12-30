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
  }
> = {
  liver: {
    source: "https://medlineplus.gov/liverdiseases.html",
    diagram: "protein",
    summary:
      "The liver processes nutrients, makes proteins and helps clear many substances from blood.",
    detail:
      "Inflammation, scarring and impaired function can affect these processes differently. A liver diagnosis alone cannot establish clearance.",
  },
  cirrhosis: {
    source: "https://medlineplus.gov/cirrhosis.html",
    diagram: "surface",
    summary:
      "Scar tissue changes the liver’s structure and can obstruct blood flow through it.",
    detail:
      "Pressure can rise in the portal circulation. Fluid buildup and changes in brain function are separate complications.",
  },
  fattyLiver: {
    source: "https://medlineplus.gov/steatoticliverdisease.html",
    diagram: "membrane",
    summary:
      "Fat accumulates inside liver cells. Some people also develop inflammation and scarring.",
    detail:
      "Steatohepatitis and fibrosis represent more specific disease stages. Simple fat accumulation does not establish either.",
  },
  hepatitis: {
    source: "https://medlineplus.gov/hepatitis.html",
    diagram: "membrane",
    summary:
      "Hepatitis means inflammation of the liver. Viruses, immune activity and other causes can damage liver cells.",
    detail:
      "Antiviral mechanisms depend on the responsible virus. Hepatitis B and C have different replication cycles.",
  },
  kidney: {
    source: "https://medlineplus.gov/chronickidneydisease.html",
    diagram: "lining",
    summary:
      "Damaged kidney filters can let protein pass into urine and leave more waste in the blood.",
    detail:
      "Filtration rate and urine albumin provide different information. Kidney function cannot be calculated from this selection.",
  },
  dialysis: {
    source: "https://medlineplus.gov/dialysis.html",
    diagram: "plasma",
    region: "Circulation",
    summary:
      "Dialysis removes some excess fluid and waste when kidney function is severely reduced.",
    detail:
      "Dialysis replaces only part of kidney function. Anemia and abnormal mineral balance may need separate management.",
  },
  stones: {
    source: "https://medlineplus.gov/kidneystones.html",
    diagram: "lining",
    summary:
      "Dissolved substances in urine can form crystals that grow into stones.",
    detail:
      "Calcium, uric acid and cystine stones have different chemistry. Prevention depends on the stone type.",
  },
  heart: {
    source: "https://medlineplus.gov/heartdiseases.html",
    diagram: "muscle",
    summary:
      "Heart disease includes disorders of circulation, pumping and electrical rhythm.",
    detail:
      "The heart muscle depends on oxygen delivery, coordinated contraction and electrical conduction. A broad diagnosis cannot identify the affected process.",
  },
  failure: {
    source: "https://medlineplus.gov/heartfailure.html",
    diagram: "muscle",
    summary:
      "The heart cannot fill or pump well enough to meet the body’s needs. Fluid may build up in the lungs or tissues.",
    detail:
      "Reduced contraction and impaired filling can each cause heart failure. Ejection fraction helps distinguish different forms.",
  },
  rhythm: {
    source: "https://medlineplus.gov/arrhythmia.html",
    diagram: "channel",
    summary:
      "Electrical impulses coordinate the heartbeat. Abnormal timing can produce a fast, slow or irregular rhythm.",
    detail:
      "An impulse may arise at an unusual site or travel through an abnormal circuit. The type of arrhythmia matters.",
  },
  coronary: {
    source: "https://medlineplus.gov/coronaryarterydisease.html",
    diagram: "plasma",
    summary:
      "Plaque can narrow the vessels supplying heart muscle, limiting oxygen delivery.",
    detail:
      "A sudden clot on a disrupted plaque can sharply reduce blood flow. Stable angina and a heart attack are different clinical settings.",
  },
  pressure: {
    source: "https://medlineplus.gov/highbloodpressure.html",
    diagram: "muscle",
    summary:
      "Sustained high pressure increases the load on artery walls and the heart.",
    detail:
      "The amount of blood pumped each minute and resistance in small arteries both contribute to arterial pressure.",
  },
  lowPressure: {
    source: "https://medlineplus.gov/lowbloodpressure.html",
    diagram: "muscle",
    summary:
      "Very low pressure can reduce blood flow to organs. Some people experience symptoms mainly when standing.",
    detail:
      "Posture, circulating volume and vascular tone matter. Orthostatic hypotension differs from shock.",
  },
  clot: {
    source: "https://medlineplus.gov/bloodclots.html",
    diagram: "plasma",
    region: "Circulation",
    summary:
      "Venous clots form when blood coagulates inside a vein and obstructs flow.",
    detail:
      "A piece of clot can break free and travel through the right heart into the pulmonary arteries.",
  },
  ulcer: {
    source: "https://medlineplus.gov/pepticulcer.html",
    diagram: "lining",
    summary:
      "An ulcer is a break in the protective lining of the stomach or duodenum.",
    detail:
      "H. pylori infection and some anti-inflammatory drugs can weaken mucosal defenses. The cause changes the treatment objective.",
  },
  giBleed: {
    source: "https://medlineplus.gov/gastrointestinalbleeding.html",
    diagram: "lining",
    summary:
      "A damaged vessel can bleed into the digestive tract. The source can lie anywhere from the esophagus to the rectum.",
    detail:
      "Ulcers, enlarged veins and other lesions require different approaches. This scene illustrates the lining without identifying a bleeding site.",
  },
  gastroparesis: {
    source:
      "https://www.niddk.nih.gov/health-information/digestive-diseases/gastroparesis/definition-facts",
    diagram: "muscle",
    summary:
      "The stomach moves food into the small intestine too slowly even though the outlet is open.",
    detail:
      "Poorly coordinated stomach muscle contractions can delay emptying. This differs from a physical blockage.",
  },
  reflux: {
    source: "https://medlineplus.gov/gerd.html",
    diagram: "lining",
    summary:
      "Stomach contents move into the esophagus, where acid can irritate the lining.",
    detail:
      "The lower esophageal sphincter normally limits backflow. Reducing acidity and preventing reflux are distinct processes.",
  },
  swallow: {
    source: "https://medlineplus.gov/swallowingdisorders.html",
    diagram: "muscle",
    region: "Throat",
    summary:
      "Swallowing depends on coordinated nerves and muscles that move food safely toward the stomach.",
    detail:
      "Inflammation, narrowing and impaired coordination can all interfere. The cause determines which pathway applies.",
  },
  colitis: {
    source: "https://www.cdc.gov/inflammatory-bowel-disease/about/",
    diagram: "lining",
    summary:
      "Inflammatory bowel disease causes persistent inflammation in parts of the digestive tract.",
    detail:
      "Crohn’s disease and ulcerative colitis differ in location and depth of inflammation.",
  },
  obstruction: {
    source: "https://medlineplus.gov/intestinalobstruction.html",
    diagram: "lining",
    summary:
      "A blockage can stop intestinal contents from moving forward. Gas and fluid may collect upstream.",
    detail:
      "Mechanical obstruction and loss of intestinal movement have different causes. Relieving symptoms does not establish that the blockage has cleared.",
  },
  diabetes: {
    source: "https://medlineplus.gov/diabetes.html",
    diagram: "membrane",
    summary:
      "Glucose builds up in blood when insulin supply or the response to insulin is inadequate.",
    detail:
      "The specific diabetes type determines the relative contributions of insulin deficiency and resistance.",
  },
  pancreatitis: {
    source: "https://medlineplus.gov/pancreatitis.html",
    diagram: "protein",
    summary:
      "Inflammation can injure the pancreas. A previous episode does not establish ongoing disease.",
    detail:
      "Chronic injury can reduce secretion of digestive enzymes. Enzyme deficiency is a separate complication.",
  },
  gallbladder: {
    source: "https://medlineplus.gov/gallbladderdiseases.html",
    diagram: "lining",
    summary:
      "The gallbladder stores bile. Stones can form in the stored fluid and block the flow of bile.",
    detail:
      "The composition and location of stones matter. A blocked duct and gallbladder inflammation are distinct problems.",
  },
  asthma: {
    source: "https://medlineplus.gov/asthma.html",
    diagram: "muscle",
    summary:
      "Inflamed airways can narrow when surrounding muscle tightens and mucus accumulates.",
    detail:
      "Relaxing airway smooth muscle changes airflow. Controlling the underlying inflammation is a separate goal.",
  },
  copd: {
    source: "https://medlineplus.gov/copd.html",
    diagram: "lining",
    region: "Lung tissue",
    summary:
      "Damaged air sacs and narrowed airways make it harder to breathe air out.",
    detail:
      "Emphysema reduces elastic recoil. Chronic bronchitis involves airway inflammation and excess mucus.",
  },
  lung: {
    source: "https://medlineplus.gov/lungdiseases.html",
    diagram: "lining",
    region: "Lung tissue",
    summary:
      "Lung disease can affect airways, air sacs, supporting tissue or blood vessels.",
    detail:
      "Airflow limitation and impaired gas exchange have different mechanisms. This overview does not assign a specific lung disease.",
  },
  stroke: {
    source: "https://medlineplus.gov/stroke.html",
    diagram: "plasma",
    region: "Cranial vessels",
    summary:
      "A stroke injures brain tissue when a vessel becomes blocked or ruptures. This view concerns a previous event.",
    detail:
      "Prevention after an ischemic stroke depends on the cause of the blockage. Bleeding in the brain requires a different assessment.",
  },
  seizures: {
    source: "https://medlineplus.gov/epilepsy.html",
    diagram: "channel",
    summary:
      "A seizure involves a burst of abnormal electrical activity in the brain.",
    detail:
      "Focal seizures begin in a network on one side of the brain. Generalized seizures engage networks on both sides.",
  },
  parkinson: {
    source: "https://medlineplus.gov/parkinsonsdisease.html",
    diagram: "nerve",
    summary:
      "Loss of dopamine-producing nerve cells disrupts circuits involved in movement.",
    detail:
      "Changes in dopamine signaling contribute to slowness and stiffness. Other nerve systems also contribute to symptoms.",
  },
  dementia: {
    source: "https://medlineplus.gov/dementia.html",
    diagram: "nerve",
    summary:
      "Dementia affects memory or thinking enough to interfere with everyday activities.",
    detail:
      "Alzheimer’s disease, vascular injury and other causes affect different networks. A specific subtype matters.",
  },
  depression: {
    source: "https://medlineplus.gov/depression.html",
    diagram: "nerve",
    summary:
      "Depression can affect mood, motivation, sleep and concentration over time.",
    detail:
      "Multiple biological and environmental factors contribute. A change in one neurotransmitter cannot fully explain the condition.",
  },
  bipolar: {
    source: "https://medlineplus.gov/bipolardisorder.html",
    diagram: "nerve",
    summary:
      "Bipolar disorder involves episodes of elevated or irritable mood and changes in energy. Depression can also occur.",
    detail:
      "Acute mania, bipolar depression and prevention of later episodes are different therapeutic goals.",
  },
  spleen: {
    source: "https://medlineplus.gov/ency/article/003276.htm",
    diagram: "plasma",
    summary:
      "The spleen filters blood and participates in immune responses. Several diseases can cause it to enlarge.",
    detail:
      "Liver disease, infection and disorders of blood cell production have different effects on the spleen.",
  },
  bleeding: {
    source: "https://medlineplus.gov/bleedingdisorders.html",
    diagram: "plasma",
    region: "Circulation",
    summary:
      "Platelets and clotting proteins normally work together to stop bleeding after vessel injury.",
    detail:
      "A clotting factor deficiency differs from impaired platelet function. Different deficiencies require different interventions.",
  },
  thyroid: {
    source: "https://medlineplus.gov/thyroiddiseases.html",
    diagram: "nucleus",
    region: "Thyroid",
    summary:
      "The thyroid releases hormones that help regulate how tissues use energy.",
    detail:
      "Excess and deficient thyroid hormone production have opposite effects. The selected disease category does not establish hormone levels.",
  },
  mtc: {
    source: "https://www.cancer.gov/types/thyroid/treatment/by-stage",
    diagram: "dna",
    region: "Thyroid",
    summary:
      "Medullary thyroid cancer starts in the thyroid’s C cells. A past diagnosis does not mean active cancer is present.",
    detail:
      "Recurrent or metastatic disease has different treatment considerations from surveillance after treatment.",
  },
  glaucoma: {
    source: "https://medlineplus.gov/glaucoma.html",
    diagram: "eye",
    region: "Eye",
    summary:
      "Glaucoma damages the optic nerve. Pressure inside the eye is an important risk factor.",
    detail:
      "The balance between aqueous fluid production and drainage affects eye pressure. Optic nerve damage can occur even at ordinary pressures.",
  },
  retinopathy: {
    source: "https://medlineplus.gov/diabeticeyeproblems.html",
    diagram: "eye",
    region: "Eye",
    summary:
      "Diabetes can damage small vessels supplying the retina at the back of the eye.",
    detail:
      "Fluid leakage can cause macular swelling. In advanced disease, fragile new blood vessels may grow.",
  },
  gout: {
    source: "https://medlineplus.gov/gout.html",
    diagram: "joint",
    region: "Joint lining",
    summary:
      "Urate crystals in joints can trigger sudden painful inflammation.",
    detail:
      "Lowering urate over time and calming the inflammatory response during a flare are separate objectives.",
  },
  anemia: {
    source: "https://medlineplus.gov/anemia.html",
    diagram: "marrow",
    region: "Bone marrow",
    summary:
      "Too little hemoglobin or too few healthy red blood cells can reduce oxygen delivery.",
    detail:
      "Blood loss, reduced cell production and increased red cell destruction are distinct mechanisms.",
  },
  myasthenia: {
    source: "https://medlineplus.gov/myastheniagravis.html",
    diagram: "nerve",
    region: "Skeletal muscle",
    summary:
      "In myasthenia gravis, immune activity interferes with signals passing from nerves to muscles.",
    detail:
      "Antibodies can disrupt acetylcholine receptors or other proteins needed for transmission at the neuromuscular junction.",
  },
  type1: {
    source: "https://medlineplus.gov/diabetestype1.html",
    diagram: "membrane",
    summary:
      "Immune damage to pancreatic beta cells greatly reduces insulin production.",
    detail:
      "Without enough insulin, glucose uptake by muscle and fat falls and the liver can release excess glucose.",
  },
  type2: {
    source: "https://medlineplus.gov/diabetestype2.html",
    diagram: "membrane",
    summary:
      "Muscle, fat and liver respond less effectively to insulin. The pancreas may be unable to compensate.",
    detail:
      "Insulin resistance and declining beta cell function can contribute in different proportions over time.",
  },
  gestational: {
    source: "https://medlineplus.gov/diabetesandpregnancy.html",
    diagram: "membrane",
    summary:
      "Insulin needs can increase during pregnancy. Blood glucose rises if insulin production cannot keep pace.",
    detail:
      "Hormonal changes can reduce insulin sensitivity. Diabetes that predates pregnancy is a separate diagnosis.",
  },
  prediabetes: {
    source: "https://medlineplus.gov/prediabetes.html",
    diagram: "membrane",
    summary:
      "Blood glucose is above the usual range but below the threshold for diabetes.",
    detail:
      "Insulin resistance and limited beta cell compensation can increase the chance of progression to type 2 diabetes.",
  },
  schizophrenia: {
    source: "https://medlineplus.gov/schizophrenia.html",
    diagram: "nerve",
    summary: "Schizophrenia can affect perception, thought and motivation.",
    detail:
      "Hallucinations, reduced motivation and cognitive changes represent different symptom groups. No single signaling pathway explains them all.",
  },
  schizoaffective: {
    source:
      "https://medlineplus.gov/genetics/condition/schizoaffective-disorder/",
    diagram: "nerve",
    summary:
      "Schizoaffective disorder combines psychotic symptoms with major mood episodes.",
    detail:
      "The timing of psychosis relative to depression or mania helps distinguish this disorder from other illnesses.",
  },
  anxiety: {
    source: "https://medlineplus.gov/anxiety.html",
    diagram: "nerve",
    summary:
      "Generalized anxiety disorder involves persistent worry about multiple areas of life.",
    detail:
      "Arousal, muscle tension, attention and sleep can all be affected. This differs from an isolated panic attack.",
  },
  panic: {
    source: "https://medlineplus.gov/panicdisorder.html",
    diagram: "nerve",
    summary:
      "Panic disorder involves unexpected attacks of intense fear and persistent concern about further attacks.",
    detail:
      "Physical alarm responses can include a racing heart, rapid breathing and trembling.",
  },
  ocd: {
    source: "https://medlineplus.gov/obsessivecompulsivedisorder.html",
    diagram: "nerve",
    summary:
      "Intrusive thoughts can lead to repetitive actions or mental rituals intended to reduce distress.",
    detail:
      "Short-lived relief can reinforce the cycle of obsessions and compulsions.",
  },
  ptsd: {
    source: "https://medlineplus.gov/posttraumaticstressdisorder.html",
    diagram: "nerve",
    summary:
      "After trauma, reminders can trigger distress, intrusive memories or a sense of danger.",
    detail:
      "Avoidance, altered mood and increased arousal are distinct parts of the stress response.",
  },
  adhd: {
    source:
      "https://medlineplus.gov/attentiondeficithyperactivitydisorder.html",
    diagram: "nerve",
    summary:
      "ADHD affects the regulation of attention, activity or impulses across everyday situations.",
    detail:
      "Inattentive and hyperactive-impulsive symptoms can occur separately or together. Attention depends on multiple neural networks.",
  },
  majorDepression: {
    source: "https://medlineplus.gov/depression.html",
    diagram: "nerve",
    summary:
      "Major depression involves a sustained episode of low mood or loss of interest that affects everyday functioning.",
    detail:
      "Changes in sleep, appetite, energy and thinking can accompany the mood symptoms.",
  },
  migraine: {
    source: "https://medlineplus.gov/migraine.html",
    diagram: "nerve",
    region: "Cranial vessels",
    summary:
      "Migraine attacks can involve severe headache, nausea and sensitivity to light or sound.",
    detail:
      "Nerve signaling around the head contributes to pain. Preventing attacks and interrupting an attack are distinct goals.",
  },
  alzheimer: {
    source: "https://medlineplus.gov/alzheimersdisease.html",
    diagram: "nerve",
    summary:
      "Alzheimer’s disease gradually damages brain networks involved in memory and thinking.",
    detail:
      "Amyloid deposits, tau changes and loss of communication between neurons are features of the disease.",
  },
  insomnia: {
    source: "https://medlineplus.gov/insomnia.html",
    diagram: "nerve",
    summary:
      "Insomnia makes it difficult to fall asleep, stay asleep or return to sleep after waking too early.",
    detail:
      "Sleep onset and sleep maintenance can be affected differently. The daytime effects also matter.",
  },
  hypothyroid: {
    source: "https://medlineplus.gov/hypothyroidism.html",
    diagram: "nucleus",
    region: "Thyroid",
    summary:
      "The thyroid supplies too little hormone for the body’s needs. Many processes slow down.",
    detail:
      "Thyroid hormones help regulate energy use by changing gene activity in responsive tissues.",
  },
  hyperthyroid: {
    source: "https://medlineplus.gov/hyperthyroidism.html",
    diagram: "nucleus",
    region: "Thyroid",
    summary:
      "Excess thyroid hormone speeds up many body processes, sometimes causing tremor and a fast heartbeat.",
    detail:
      "Reducing hormone production and controlling symptoms of excess hormone are distinct objectives.",
  },
  crohn: {
    source: "https://medlineplus.gov/crohnsdisease.html",
    diagram: "lining",
    summary:
      "Crohn’s disease can cause patches of inflammation anywhere along the digestive tract.",
    detail:
      "Inflammation can extend deep through the intestinal wall, contributing to narrowing or abnormal connections between tissues.",
  },
  ulcerative: {
    source: "https://medlineplus.gov/ulcerativecolitis.html",
    diagram: "lining",
    region: "Colon",
    summary:
      "Ulcerative colitis causes inflammation and ulcers in the inner lining of the large intestine.",
    detail:
      "Inflammation usually starts in the rectum and can extend continuously through the colon.",
  },
  ibs: {
    source: "https://medlineplus.gov/irritablebowelsyndrome.html",
    diagram: "nerve",
    region: "Colon",
    summary:
      "Irritable bowel syndrome involves abdominal pain and changes in bowel habits.",
    detail:
      "Gut sensitivity and motility can change. Constipation-predominant and diarrhea-predominant patterns need different approaches.",
  },
  afib: {
    source: "https://medlineplus.gov/atrialfibrillation.html",
    diagram: "channel",
    summary:
      "Disorganized electrical activity prevents the upper chambers of the heart from contracting effectively.",
    detail:
      "Blood can pool in the atria. Preventing clots, controlling heart rate and restoring rhythm are separate goals.",
  },
  longQT: {
    source: "https://www.nhlbi.nih.gov/health/long-qt-syndrome",
    diagram: "channel",
    summary:
      "The heart’s electrical recovery after a beat takes longer than usual. This can increase the risk of dangerous rhythms.",
    detail:
      "Ion channel changes can delay ventricular repolarization. Inherited and acquired QT prolongation have different causes.",
  },
  dvt: {
    source: "https://medlineplus.gov/deepveinthrombosis.html",
    diagram: "plasma",
    region: "Circulation",
    summary:
      "A clot in a deep vein can restrict blood returning toward the heart.",
    detail:
      "Part of the clot can detach, travel through the heart and lodge in a pulmonary artery.",
  },
  pe: {
    source: "https://medlineplus.gov/pulmonaryembolism.html",
    diagram: "plasma",
    summary:
      "A clot can block a pulmonary artery and reduce blood flow through part of the lung.",
    detail:
      "Ventilation can continue in areas with reduced perfusion. A large obstruction can strain the right side of the heart.",
  },
  cholesterol: {
    source: "https://medlineplus.gov/cholesterol.html",
    diagram: "plasma",
    region: "Circulation",
    summary:
      "High levels of LDL cholesterol contribute to plaque accumulating in artery walls.",
    detail:
      "Lipoproteins carry cholesterol through blood. The liver helps regulate circulating LDL by removing particles from plasma.",
  },
  obesity: {
    source: "https://medlineplus.gov/obesity.html",
    diagram: "membrane",
    summary:
      "Obesity involves excess body fat that can affect health. Appetite, energy use and many other factors contribute.",
    detail:
      "Signals between the digestive system, fat tissue and brain influence hunger and fullness. Responses vary across individuals.",
  },
  allergy: {
    source: "https://medlineplus.gov/hayfever.html",
    diagram: "lining",
    region: "Nose",
    summary:
      "In allergic rhinitis, an immune response to airborne allergens causes nasal itching, sneezing or congestion.",
    detail:
      "Histamine and other inflammatory mediators act on sensory nerves and blood vessels in the nasal lining.",
  },
  ironDeficiency: {
    source: "https://medlineplus.gov/ency/article/000584.htm",
    diagram: "marrow",
    region: "Bone marrow",
    summary:
      "An iron shortage limits the production of hemoglobin in developing red blood cells.",
    detail:
      "As iron stores fall, the marrow may produce smaller cells carrying less hemoglobin.",
  },
  arthritis: {
    source: "https://medlineplus.gov/arthritis.html",
    diagram: "joint",
    region: "Joint lining",
    summary:
      "Pain and stiffness can arise from many different joint disorders.",
    detail:
      "Cartilage damage, autoimmune inflammation and crystals can produce similar symptoms through different mechanisms.",
  },
  oa: {
    source: "https://medlineplus.gov/osteoarthritis.html",
    diagram: "joint",
    region: "Joint lining",
    summary:
      "Osteoarthritis changes cartilage, bone and other structures of the joint.",
    detail:
      "Mechanical stress and tissue changes can impair joint movement. Pain relief alone does not restore lost cartilage.",
  },
  ra: {
    source: "https://medlineplus.gov/rheumatoidarthritis.html",
    diagram: "joint",
    region: "Joint lining",
    summary:
      "Immune activity inflames the joint lining in rheumatoid arthritis.",
    detail:
      "Persistent synovial inflammation can damage cartilage and bone. Symptom relief and disease modification are distinct goals.",
  },
  osteoporosis: {
    source: "https://medlineplus.gov/osteoporosis.html",
    diagram: "bone",
    region: "Bone",
    summary:
      "Loss of bone strength makes fractures more likely, sometimes after a minor fall.",
    detail:
      "Bone tissue is constantly renewed. Bone mass can decline when resorption exceeds formation.",
  },
  ed: {
    source: "https://medlineplus.gov/erectiledysfunction.html",
    diagram: "muscle",
    region: "Pelvic region",
    summary:
      "An erection depends on nerve signals, blood flow and smooth muscle relaxation.",
    detail:
      "Vascular, neurological and psychological factors can interrupt this response. The example cannot identify a cause.",
  },
  pain: {
    source: "https://medlineplus.gov/pain.html",
    diagram: "nerve",
    region: "Peripheral nerve",
    summary:
      "Sensory signals from irritated or injured tissues travel through nerves to the spinal cord and brain.",
    detail:
      "Peripheral sensitization and central processing both affect the experience of pain. The illustration concerns minor aches.",
  },
  fever: {
    source: "https://medlineplus.gov/fever.html",
    diagram: "nerve",
    summary:
      "A fever occurs when the brain raises the body’s temperature setting, often during infection.",
    detail:
      "Heat conservation and shivering can raise temperature toward the new setting. Lowering fever does not treat its cause.",
  },
  candida: {
    source: "https://medlineplus.gov/yeastinfections.html",
    diagram: "membrane",
    summary:
      "Candida yeasts can overgrow on mucosal surfaces or cause deeper infections.",
    detail:
      "The site of infection and the susceptibility of the organism both matter. Local and invasive infections require different approaches.",
  },
};
