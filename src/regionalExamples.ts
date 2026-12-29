import type { AtlasPart } from "./scene/anatomy.ts";
import type { Diagram, RegionSite } from "./targetSites.ts";

// A named active, delivery form and reference are required for each example.
// The source illustrates the described pathway. A medicine's own label and
// alternative uses remain separate. Do not match substrings or brand stems.
type Register = (
  routes: string,
  names: string,
  site: AtlasPart | RegionSite | undefined,
  where: string,
  target: string,
  effect: string,
  reference: string,
  diagram?: Diagram,
  scope?: "multi-tissue" | "response",
) => void;
const oral = "swallowed",
  systemic = oral + "|Injectable";
const nih = (page: string) =>
  "https://ods.od.nih.gov/factsheets/" + page + "-HealthProfessional/";
const books = (id: string) => "https://www.ncbi.nlm.nih.gov/books/" + id + "/";

export function registerSites(at: Register) {
  // Keep systemic actions separate from anatomical examples. A tissue that
  // responds to a hormone does not establish a preferred destination.
  function across(
    routes: string,
    names: string,
    where: string,
    target: string,
    effect: string,
    reference: string,
    diagram: Diagram,
  ) {
    at(
      routes,
      names,
      undefined,
      where,
      target,
      effect,
      reference,
      diagram,
      "multi-tissue",
    );
  }
  // Central and peripheral nervous system.
  at(
    "Sublingual|Buccal|Oral Lozenge|Transdermal|Nasal|Oral Film",
    "fentanyl",
    "Brain",
    "Brain and spinal cord",
    "Mu opioid receptors",
    "Fentanyl changes how the nervous system processes pain signals. Its effects extend beyond the brain.",
    "2a2238e9-4b5d-c56d-8663-dd354ff9ae0c",
    "membrane",
  );
  at(
    systemic + "|Rectal",
    "meperidine|tramadol|tapentadol|levorphanol|oliceridine",
    "Brain",
    "Central pain pathways",
    "Mu opioid receptors",
    "Activating opioid receptors can reduce the transmission of pain signals. Some agents also change other signaling pathways.",
    "2a2238e9-4b5d-c56d-8663-dd354ff9ae0c",
    "membrane",
  );
  at(
    "Nasal|Rectal|Buccal|Oral Film",
    "diazepam|midazolam|clobazam",
    "Brain",
    "Inhibitory circuits in the brain",
    "GABA-A receptors",
    "Enhances the effect of GABA, which limits nerve cell activity.",
    "b5b17a28-2cab-4c0d-8f9d-7b224e4d0989",
    "channel",
  );
  at(
    oral,
    "topiramate|zonisamide|cenobamate|lacosamide|carbamazepine|oxcarbazepine|eslicarbazepine|phenytoin|rufinamide",
    "Brain",
    "Nerve cells · seizure control example",
    "Electrical activity in neuronal networks",
    "Changes in nerve cell excitability can limit the spread of seizure activity. The exact contributions of different channels and signals vary by drug.",
    "21628112-0c47-11df-95b3-498d55d89593",
    "channel",
  );
  at(
    oral,
    "bupropion",
    "Brain",
    "Nerve terminals in the brain",
    "Dopamine and norepinephrine uptake",
    "May change how these messengers are taken back into nerve cells. Its full antidepressant mechanism is uncertain.",
    "2ccbf988-64b6-3a60-e063-6394a90ababa",
    "membrane",
  );
  at(
    oral + "|Transdermal|Injectable",
    "pramipexole|ropinirole|rotigotine|apomorphine",
    "Brain",
    "Striatum · motor control example",
    "Dopamine receptors",
    "Stimulates dopamine receptors in circuits that help regulate movement.",
    "60167d7c-469f-455a-a113-561841af5e59",
    "membrane",
  );
  at(
    systemic + "|Rectal",
    "haloperidol|fluphenazine|chlorpromazine|perphenazine|thiothixene|prochlorperazine|trifluoperazine|loxapine",
    "Brain",
    "Central dopamine pathways",
    "Dopamine D2 receptors",
    "Blocking dopamine signals at D2 receptors is one proposed contributor to the clinical effect.",
    "3d011250-a517-4c27-8ce3-d59d441ea61c",
    "membrane",
  );
  at(
    oral + "|Sublingual|Transdermal",
    "iloperidone|milsaperidone|asenapine",
    "Brain",
    "Central nervous system",
    "Dopamine and serotonin signaling",
    "Changing the response to dopamine and serotonin may contribute to the antipsychotic effect.",
    "33f60b40-3fca-11de-8f56-0002a5d5c51b",
    "membrane",
  );
  at(
    oral + "|Pack",
    "deutetrabenazine|tetrabenazine|valbenazine",
    "Brain",
    "Nerve terminals in motor pathways",
    "VMAT2",
    "Blocking this transporter changes how dopamine and related messengers are stored in tiny vesicles before release.",
    "5042f30c-c922-4835-bf6d-40905f2dc76c",
    "nerve",
  );
  at(
    oral + "|Transdermal",
    "clonidine",
    "Brain",
    "Brainstem · blood pressure example",
    "Central alpha adrenergic receptors",
    "Activation reduces sympathetic signals traveling from the brain to the heart and blood vessels.",
    "00c6d67a-bb11-4884-9eeb-4e1b8701a08b",
    "membrane",
  );
  at(
    oral,
    "melatonin|ramelteon|tasimelteon",
    "Brain",
    "Body clock in the hypothalamus",
    "Melatonin receptors",
    "These receptors help synchronize the body's daily rhythms with the light and dark cycle.",
    books("NBK279108"),
    "membrane",
  );
  at(
    systemic,
    "baclofen",
    "Spinal cord",
    "Spinal reflex pathways",
    "GABA-B receptors",
    "Dampens signals in spinal reflex circuits, which can reduce muscle spasms.",
    "61974201-7f39-e23d-e063-6294a90a97dd",
    "nerve",
  );
  at(
    systemic + "|Nasal",
    "sumatriptan|rizatriptan|zolmitriptan|almotriptan|frovatriptan|eletriptan|naratriptan",
    "Cranial vessels",
    "Cranial vessels and trigeminal nerve endings",
    "Serotonin 5-HT1B and 5-HT1D receptors",
    "Activation can narrow cranial blood vessels and limit the release of pain messengers involved in migraine.",
    "333caafc-2e63-49f8-a0c6-534e528d228d",
    "nerve",
  );
  at(
    "Oral Lozenge|Transdermal|Nasal|Inhalant|Chewable|Oral Pill|Buccal",
    "nicotine",
    "Brain",
    "Neural reward circuits",
    "Nicotinic acetylcholine receptors",
    "Nicotine stimulates receptors on nerve cells involved in dependence and withdrawal.",
    "bf20c4cc-1731-4873-8de1-b93d17591e9f",
    "channel",
  );
  // Cardiovascular, endocrine and metabolic sites.
  const thyroidSite = "Cell nuclei in many tissues";
  const thyroidTarget = "Thyroid hormone receptors";
  across(
    oral,
    "levothyroxine",
    thyroidSite,
    thyroidTarget,
    "Levothyroxine replaces missing thyroid hormone (T4). Many tissues convert T4 to T3, which regulates how cells use energy. Thyroid hormones also help regulate growth and bone turnover.",
    "1e11ad30-1041-4520-10b0-8f9d30d30fcc",
    "nucleus",
  );
  across(
    oral,
    "liothyronine",
    thyroidSite,
    thyroidTarget,
    "Liothyronine supplies T3 directly. It binds receptors in the cell nucleus and changes the activity of genes involved in metabolism.",
    "51452b31-ff68-4e0c-b982-c15502ebf1d3",
    "nucleus",
  );
  across(
    oral,
    "thyroid (usp)",
    thyroidSite,
    thyroidTarget,
    "Thyroid extract supplies both T4 and T3. Cells can convert T4 to T3, which helps regulate energy use throughout the body.",
    "227e445c-b03d-44a3-b911-f00d3b2e118f",
    "nucleus",
  );
  for (const [name, hormone, reference] of [
    [
      "levothyroxine",
      "T4, which tissues can convert to T3",
      "08f4b1f8-6807-47e7-bef8-8d1972aa0557",
    ],
    ["liothyronine", "T3 directly", "a8b39730-de19-497d-bde8-6594aa528403"],
  ]) {
    across(
      "Injectable",
      name,
      thyroidSite,
      thyroidTarget,
      "In myxedema coma, a severe form of hypothyroidism, this injection supplies " +
        hormone +
        ". T3 helps regulate metabolism throughout the body.",
      reference,
      "nucleus",
    );
  }
  at(
    oral,
    "methimazole|propylthiouracil",
    "Thyroid",
    "Thyroid follicles",
    "Thyroid hormone synthesis",
    "Interferes with the steps the thyroid uses to make new hormones.",
    "f69edfa9-0efb-4fe8-aeab-50f7baeebb6a",
    "protein",
  );
  at(
    systemic,
    "propranolol|carvedilol|nadolol|labetalol|sotalol|pindolol|acebutolol|timolol|betaxolol",
    "Heart",
    "Cardiac muscle and conduction tissue",
    "Cardiac beta receptors",
    "Dampens the heart’s response to adrenaline. Other effects can involve additional receptors or ion channels.",
    "4ef5d75f-ca30-cd4a-e063-6394a90a8a43",
    "membrane",
  );
  at(
    oral,
    "fenofibrate|fenofibric acid|gemfibrozil",
    "Liver",
    "Liver cells and other tissues",
    "PPAR alpha",
    "Activation changes the expression of proteins involved in fat processing, helping clear triglyceride-rich particles.",
    "37b25526-0bd0-4459-a4be-f3a6893506f9",
    "nucleus",
  );
  at(
    "Injectable|Implant|Nasal",
    "leuprolide|goserelin|triptorelin|nafarelin|histrelin",
    "Pituitary",
    "Pituitary gland · sustained exposure",
    "GnRH receptors",
    "Following an initial stimulation, continued exposure can suppress pituitary signals that drive sex hormone production.",
    "00c486b0-bd7b-4898-834d-8c656e5e73cb",
    "membrane",
  );
  across(
    systemic + "|Transdermal|Topical|Implant|Nasal|Buccal",
    "testosterone",
    "Reproductive tissues, muscle and bone",
    "Androgen receptors",
    "Testosterone activates genes involved in sexual development, reproductive function, and the maintenance of muscle and bone.",
    "a887020f-b41f-49fe-8379-f01147b2a796",
    "nucleus",
  );
  across(
    oral + "|Transdermal|Topical|Injectable",
    "estradiol|estrogens, conjugated (usp)",
    "Brain, bone and reproductive tissues",
    "Estrogen receptors",
    "Estrogen signaling changes gene activity in many tissues. In menopause, replacing estrogen can reduce hot flashes and slow bone loss.",
    "c714974b-766f-42f2-a846-b0c1f5a60560",
    "nucleus",
  );
  at(
    systemic + "|Vaginal",
    "progesterone",
    "Pelvic region",
    "Uterine lining",
    "Progesterone receptors",
    "After estrogen exposure, progesterone changes the lining of the uterus into its secretory phase.",
    "2ba50fa9-b349-40cb-9a4b-1af8faa4ec09",
    "lining",
  );
  at(
    "Injectable",
    "oxytocin",
    "Pelvic region",
    "Uterine smooth muscle · labor example",
    "Oxytocin receptors",
    "Can increase contractions of uterine muscle during labor.",
    "a9b62187-4141-487c-a9da-f42ad7f9b408",
    "muscle",
  );
  at(
    systemic + "|Nasal|Sublingual",
    "desmopressin",
    "Kidneys",
    "Collecting ducts · antidiuretic effect",
    "Vasopressin V2 receptors",
    "Stimulates water reabsorption from the collecting ducts, reducing the amount of water lost in urine.",
    "4c0e1356-d14f-cfb4-e063-6294a90acd27",
    "membrane",
  );
  at(
    oral,
    "tolvaptan",
    "Kidneys",
    "Renal collecting ducts",
    "Vasopressin V2 receptors",
    "Blocking vasopressin signals reduces water reabsorption and increases water excretion in urine.",
    "dd71ee70-9435-4715-bee5-edbb5a8d7d7b",
    "membrane",
  );
  at(
    oral + "|Transdermal|Topical",
    "oxybutynin|tolterodine|fesoterodine|darifenacin|solifenacin|trospium",
    "Bladder",
    "Bladder wall",
    "Muscarinic receptors",
    "Blocking acetylcholine signals helps reduce involuntary bladder muscle contractions.",
    "cb7aba8d-6913-4f57-8eb4-c6d6ff0b2a29",
    "muscle",
  );
  at(
    oral,
    "tamsulosin|alfuzosin|silodosin|doxazosin|terazosin",
    "Bladder",
    "Bladder neck · urinary symptoms example",
    "Alpha-1 adrenergic receptors",
    "Blocking these receptors relaxes smooth muscle at the bladder outlet and in the prostate, helping urine flow.",
    "e9372720-bd02-e4a6-0afd-42fe0c661c00",
    "muscle",
  );
  // Marrow, skeleton and immunity.
  at(
    systemic,
    "alendronate|ibandronate|risedronate|zoledronic acid|pamidronate|etidronate",
    "Bone",
    "Bone surfaces undergoing remodeling",
    "Bone-resorbing cells",
    "At active remodeling sites, bisphosphonates reduce breakdown of bone by osteoclasts.",
    "83e3ba94-d882-4b5c-87cb-af1eb0997efc",
    "bone",
  );
  at(
    "Injectable",
    "denosumab",
    "Bone",
    "Bone remodeling surfaces",
    "RANK ligand",
    "Binding RANK ligand limits the formation and activity of osteoclasts, the cells that break down bone.",
    "b1f0590e-f5bb-44ac-99a0-4aa4596c7e54",
    "bone",
  );
  at(
    "Injectable",
    "teriparatide|abaloparatide",
    "Bone",
    "Bone-forming surfaces",
    "Parathyroid hormone type 1 receptors",
    "Intermittent signaling promotes the activity of osteoblasts, the cells that form bone.",
    "2d0c89a2-3849-adf6-007d-aeca21cf417c",
    "bone",
  );
  at(
    oral,
    "raloxifene",
    "Bone",
    "Bone tissue",
    "Estrogen receptors",
    "Activates estrogen pathways in bone to reduce bone breakdown. Responses in other tissues differ.",
    "fcaaa6dc-74e8-4fb8-800c-5574bf0f8de9",
    "bone",
  );
  at(
    "Injectable",
    "tocilizumab|sarilumab",
    "Joint lining",
    "Synovium · rheumatoid arthritis example",
    "IL-6 receptors",
    "Blocking signals from IL-6 can reduce inflammation in tissue lining the joints.",
    "2e5365ff-cb2a-4b16-b2c7-e35c6bf2de13",
    "joint",
  );
  at(
    oral + "|Pack",
    "fingolimod|siponimod|ozanimod|ponesimod",
    "Lymph node",
    "Lymph nodes · circulating immune cells",
    "Sphingosine 1-phosphate receptors",
    "Changes the signals that let lymphocytes leave lymph nodes, reducing the number circulating in blood.",
    "cc9e1c8c-0e2b-44e2-878b-27057f786be9",
    "node",
  );
  at(
    "Injectable",
    "rituximab|ocrelizumab|ofatumumab|obinutuzumab",
    "Circulation",
    "Circulating B cells and lymphoid tissue",
    "CD20",
    "Binding this surface protein can lead to removal of B cells from circulation and other tissues.",
    "3e5b7e82-f018-4eaf-ae78-d6145a906b20",
    "surface",
  );
  across(
    oral,
    "cholecalciferol|ergocalciferol|calcitriol|calcifediol",
    "Intestine and bone",
    "Vitamin D receptors",
    "Active vitamin D helps the intestine absorb calcium and supports bone mineralization. Some forms must first be converted to active vitamin D.",
    nih("VitaminD"),
    "nucleus",
  );
  at(
    oral,
    "ferrous sulfate|ferrous gluconate|ferrous fumarate|iron carbonyl|polysaccharide iron complex|ferrous bisglycinate",
    "Bone marrow",
    "Red cell precursors in bone marrow",
    "Hemoglobin formation",
    "Absorbed iron supplies a building block for the oxygen-carrying protein in new red blood cells.",
    nih("Iron"),
    "marrow",
  );
  at(
    "Injectable",
    "iron sucrose|ferric carboxymaltose|ferumoxytol|ferric derisomaltose|iron dextran",
    "Bone marrow",
    "Developing red blood cells · iron replacement",
    "Hemoglobin formation",
    "After iron is released and carried to the marrow, developing red cells can incorporate it into hemoglobin.",
    "78c04f10-0489-4e45-8cb5-28a6789d1149",
    "marrow",
  );
  at(
    systemic,
    "eltrombopag|avatrombopag|lusutrombopag|romiplostim",
    "Bone marrow",
    "Platelet-producing cells in marrow",
    "Thrombopoietin receptors",
    "Stimulates the growth and maturation of megakaryocytes, the cells that make platelets.",
    "52ba8e06-aa7d-caa6-e063-6294a90a5ce5",
    "marrow",
  );
  across(
    oral,
    "pioglitazone|rosiglitazone",
    "Fat, skeletal muscle and liver",
    "PPAR gamma",
    "Activating this receptor changes how cells respond to insulin. Muscle and fat can take up more glucose, and the liver can release less glucose.",
    "f3a2222d-5156-4533-bb4b-74652c8eb9c7",
    "nucleus",
  );
  at(
    oral,
    "buspirone",
    "Brain",
    "Serotonin signaling in the brain",
    "Serotonin 5-HT1A receptors",
    "Buspirone binds to these receptors. The exact link between this binding and relief of anxiety is uncertain.",
    "b9aa144c-cb36-4069-9eaa-7c150298cdd7",
    "membrane",
  );
  at(
    systemic,
    "selexipag",
    "Lungs",
    "Blood vessels in the lungs",
    "Prostacyclin IP receptors",
    "Selexipag and its active metabolite stimulate IP receptors, helping pulmonary blood vessels relax.",
    "a7a23b87-f892-4e2c-8e2e-ebf841220f90",
    "membrane",
  );
  // Airways and upper respiratory tract.
  at(
    oral + "|Oral Lozenge",
    "guaifenesin",
    "Airways",
    "Mucus in the bronchial tubes",
    "Airway secretions",
    "Helps loosen mucus so it can be cleared by coughing.",
    "1539c3d4-d982-7d4e-e063-6394a90ad7d6",
    "lining",
  );
  at(
    oral,
    "pseudoephedrine",
    "Nose",
    "Nasal lining · decongestant effect",
    "Swelling in the nasal passages",
    "Can reduce congestion in the lining of the nose, making it easier to breathe through the nose.",
    "a2189d7d-9335-4e96-8f6d-95c583739ac0",
    "lining",
  );
  at(
    "Nasal",
    "phenylephrine|oxymetazoline|naphazoline",
    "Nose",
    "Blood vessels in the nasal lining",
    "Local blood vessel tone",
    "Narrowing small blood vessels can temporarily reduce swelling in the nasal lining.",
    "1c3dc4e6-452b-4c84-b53c-426cf9ae8f03",
    "lining",
  );
  at(
    "Nasal",
    "sodium chloride",
    "Nose",
    "Nasal lining · saline spray example",
    "Surface moisture",
    "Saline wets the lining of the nose and can help relieve dryness.",
    "f51491d8-12ad-4b1b-a171-c621bfdcc341",
    "lining",
  );
  at(
    "Oral Lozenge",
    "menthol",
    "Throat",
    "Mouth and throat",
    "Throat irritation",
    "Local cooling can temporarily relieve minor throat irritation.",
    "1ba4b2be-7242-0a23-e063-6294a90af29c",
    "lining",
  );
  // Eye and ear. These sites do not carry across to systemic formulations.
  at(
    "Ophthalmic",
    "glycerin|hypromellose|mineral oil|carboxymethylcellulose|petrolatum|povidone|polyethylene glycol 400|polyvinyl alcohol|propylene glycol|dextran 70",
    "Eye",
    "Tear film · lubricant drop example",
    "Moisture on the eye surface",
    "The lubricant coats the surface of the eye to help relieve dryness and irritation.",
    "9cb20c3b-bf6d-8c7c-e053-2995a90aa485",
    "eye",
  );
  at(
    "Ophthalmic",
    "naphazoline|tetrahydrozoline",
    "Eye",
    "Blood vessels on the surface of the eye",
    "Local blood vessel tone",
    "Temporary narrowing of small vessels reduces visible redness.",
    "4d8412ff-0e59-4a6a-9f3e-4e6f6204bf58",
    "eye",
  );
  at(
    "Ophthalmic",
    "cyclosporine",
    "Eye",
    "Eye surface · dry eye example",
    "Inflammation and tear production",
    "May help restore tear production when inflammation suppresses it. The precise mechanism is unknown.",
    "df356f62-0d63-459a-842e-208c48c6370a",
    "eye",
  );
  at(
    "Otic",
    "hydrocortisone|dexamethasone|fluocinolone",
    "Ear",
    "Ear canal lining",
    "Glucocorticoid receptors",
    "Reduces inflammation in the tissues lining the ear canal.",
    "c0881bbe-cc95-45d4-9878-3bc8946eff26",
    "lining",
  );
  at(
    "Otic",
    "ciprofloxacin|ofloxacin|finafloxacin|neomycin|polymyxin b|colistin",
    "Ear",
    "Ear canal · external infection example",
    "Susceptible bacteria",
    "Antibiotic drops act locally against susceptible bacteria at the site of infection.",
    "c0881bbe-cc95-45d4-9878-3bc8946eff26",
    "bacterium",
  );
  at(
    "Otic",
    "carbamide peroxide",
    "Ear",
    "External ear canal",
    "Earwax",
    "Softens and loosens accumulated earwax in the ear canal.",
    "513bf82e-a36f-49d0-ba74-c834fea4f3b5",
    "lining",
  );
  // Local skin therapies.
  const skin = "Topical|Soap|Shampoo";
  at(
    skin,
    "sulfacetamide|sulfur",
    "Skin",
    "Skin surface · acne example",
    "Acne lesions",
    "Local therapy acts in affected skin. The contribution of each ingredient depends on the formulation.",
    "4ba94e96-b107-77fe-e063-6394a90aa980",
    "skin",
  );
  at(
    "Topical",
    "diphenhydramine",
    "Skin",
    "Itchy skin",
    "Histamine H1 receptors",
    "Blocking histamine signals can reduce itching in the treated area.",
    "0e988da1-1904-431d-a152-bdb2aacc8e16",
    "skin",
  );
  at(
    "Topical",
    "zinc acetate|calamine",
    "Skin",
    "Surface of irritated skin",
    "Skin protection",
    "Acts at the skin surface to protect irritated areas. The role varies with the product.",
    "8b3f8894-1ed7-4888-a42c-8510d6161edd",
    "skin",
  );
  at(
    "Topical",
    "pramoxine",
    "Skin",
    "Sensory nerve endings · external use",
    "Local sensation",
    "Temporarily reduces itching and discomfort by numbing the treated surface.",
    "8b3f8894-1ed7-4888-a42c-8510d6161edd",
    "skin",
  );
  at(
    "Topical|Soap",
    "benzalkonium|benzethonium|ethanol|isopropyl alcohol",
    "Skin",
    "Skin surface · antiseptic example",
    "Microorganisms on skin",
    "In a skin antiseptic, the active substance helps reduce microbes at the application site.",
    "b4dcfd0f-e3b6-a7e9-e053-2a95a90a56c8",
    "skin",
  );
  at(
    "Topical",
    "bacitracin|neomycin|polymyxin b",
    "Skin",
    "Minor wounds · first aid example",
    "Susceptible bacteria",
    "In first aid ointments, local antibiotic action helps prevent infection in minor cuts and scrapes.",
    "3ac9f0fc-e08c-49d9-9079-3ba0393c612b",
    "skin",
  );
  at(
    "Topical",
    "undecylenate|undecylenic acid|butenafine|naftifine|oxiconazole|sulconazole|luliconazole|sertaconazole",
    "Skin",
    "Superficial fungal infection",
    "Susceptible fungi",
    "Acts in the affected skin to inhibit fungal growth.",
    "466f3285-9800-4219-902f-b78a713b952f",
    "skin",
  );
  at(
    skin,
    "fluocinolone|desoximetasone|halobetasol|flurandrenolide|halcinonide|diflorasone|amcinonide|prednicarbate",
    "Skin",
    "Inflamed skin",
    "Glucocorticoid receptors",
    "Receptor activation changes inflammatory signals in the treated skin, helping reduce itching and swelling.",
    "20c1234b-6749-422d-9420-9d5a98f5f30a",
    "skin",
  );
  at(
    "Topical",
    "methyl salicylate|camphor|trolamine salicylate",
    "Skin",
    "Treated area · external pain relief",
    "Local pain sensation",
    "In topical pain products, local effects can temporarily relieve minor muscle or joint aches.",
    "48bef8bc-6e39-a328-e063-6394a90ae450",
    "skin",
  );
  at(
    "Topical",
    "minoxidil",
    "Scalp",
    "Hair follicles in the scalp",
    "Hair growth cycle",
    "Can stimulate hair regrowth in certain forms of hair loss. Its precise mechanism is uncertain.",
    "5765fb43-d1f0-4533-a0f0-5c251993cf2c",
    "skin",
  );
  // Digestive and pelvic tissues.
  at(
    oral,
    "sennosides, usp|senna",
    "Colon",
    "Large intestine",
    "Colonic motility",
    "Bacteria in the colon convert sennosides to active compounds that stimulate bowel movement.",
    books("NBK547922"),
    "lining",
  );
  at(
    oral + "|Rectal",
    "docusate",
    "Colon",
    "Contents of the large intestine",
    "Stool hydration",
    "As a surfactant, docusate helps water mix with stool, making it softer.",
    books("NBK555942"),
    "lining",
  );
  at(
    oral,
    "polyethylene glycol 3350",
    "Colon",
    "Intestinal contents · osmotic laxative",
    "Water retention in the bowel",
    "Retaining water in the bowel helps soften stool.",
    "9dc3679f-22b3-4f0c-ba06-9ffa875799e7",
    "lining",
  );
  at(
    oral,
    "psyllium",
    "Colon",
    "Large intestine",
    "Stool bulk",
    "Fiber holds water and increases the bulk of stool.",
    "b9c54c20-cd82-4627-9217-a66834db4799",
    "lining",
  );
  at(
    oral + "|Rectal",
    "lactulose",
    "Colon",
    "Large intestine",
    "Colonic contents",
    "Gut bacteria break lactulose down into acids that lower the pH and draw water into the bowel.",
    "887157ba-3c91-4fbf-bb12-b49c6fa4252c",
    "lining",
  );
  at(
    oral,
    "loperamide",
    "Intestines",
    "Nerves in the intestinal wall",
    "Gut opioid receptors",
    "Binding to opioid receptors slows the forward movement of intestinal contents.",
    "6e60cb25-6af9-4f17-b740-a5e7b5bb2a09",
    "membrane",
  );
  at(
    oral + "|Rectal",
    "mesalamine|balsalazide|olsalazine",
    "Colon",
    "Colonic lining · ulcerative colitis example",
    "Local inflammation",
    "Mesalamine acts on inflamed bowel lining. Some formulations release it from a precursor. Its precise mechanism is uncertain.",
    "170657d1-1f32-f036-e063-6294a90a4ed4",
    "lining",
  );
  at(
    "Rectal",
    "hydrocortisone|budesonide",
    "Rectum",
    "Rectal tissue",
    "Glucocorticoid receptors",
    "Local steroid signaling reduces inflammation in affected tissue.",
    "0093b694-9fcb-46ae-b1ab-7d0fa204c6c8",
    "lining",
  );
  at(
    "Rectal",
    "pramoxine|lidocaine|benzocaine",
    "Rectum",
    "Anorectal tissue",
    "Local sensory nerves",
    "Temporary numbing can relieve discomfort at the treated area.",
    "cddc8d81-21b8-11e4-8c21-0800200c9a66",
    "nerve",
  );
  at(
    "Rectal",
    "phenylephrine",
    "Rectum",
    "Blood vessels in hemorrhoidal tissue",
    "Vascular smooth muscle",
    "Local blood vessel constriction temporarily reduces swelling.",
    "231a850a-bad6-9a30-e063-6394a90a0fdc",
    "lining",
  );
  at(
    "Vaginal",
    "metronidazole|clindamycin",
    "Pelvic region",
    "Vaginal lining · bacterial vaginosis example",
    "Susceptible bacteria",
    "Local antimicrobial activity reduces susceptible bacteria in the vagina.",
    "65cda174-d840-488a-96d0-74d6086b7048",
    "bacterium",
  );
  at(
    "Intrauterine",
    "levonorgestrel",
    "Pelvic region",
    "Uterus and cervix",
    "Local progestin signaling",
    "Possible effects include thickening of cervical mucus, which limits sperm passage, and changes in the uterine lining.",
    "aaf0eb2a-f88a-4f26-a445-0fd30176c326",
    "lining",
  );
  // Additional nerve, vascular, renal and immune pathways.
  at(
    oral,
    "atomoxetine|viloxazine",
    "Brain",
    "Nerve terminals in the brain",
    "Norepinephrine transporters",
    "Inhibits uptake of norepinephrine at nerve terminals. The exact contribution to symptom relief is uncertain.",
    "d4fe9217-1853-4f8b-9a93-77e511554ca1",
    "membrane",
  );
  at(
    oral,
    "nortriptyline|amitriptyline|desipramine|imipramine|protriptyline|clomipramine|doxepin",
    "Brain",
    "Neural signaling · antidepressant example",
    "Monoamine transport",
    "Changes the availability of chemical messengers such as norepinephrine and serotonin. The full antidepressant mechanism is uncertain.",
    "1e32f284-a5b2-4ebf-9d9e-0e9a40b46ade",
    "membrane",
  );
  at(
    systemic + "|Oral Film",
    "cariprazine|brexpiprazole|aripiprazole lauroxil|clozapine|lumateperone",
    "Brain",
    "Dopamine and serotonin pathways",
    "Central neurotransmitter receptors",
    "The active substance can alter signals carried by dopamine and serotonin. Its full therapeutic mechanism is uncertain.",
    "4b5f7c65-aa2d-452a-b3db-bc85c06ff12f",
    "membrane",
  );
  at(
    oral,
    "memantine",
    "Brain",
    "Glutamate signaling in the brain",
    "NMDA receptors",
    "Memantine can limit prolonged activation of these receptors by glutamate.",
    "becb09dc-174d-4817-88d4-f38c8adcd309",
    "channel",
  );
  at(
    oral,
    "perampanel",
    "Brain",
    "Excitatory nerve connections",
    "AMPA receptors",
    "Blocking these glutamate receptors reduces the ability of excitatory signals to pass between neurons.",
    "5fc14d5a-d0c2-4417-860d-e382c2d38e26",
    "channel",
  );
  at(
    systemic,
    "valproate|valproic acid|divalproex",
    "Brain",
    "Brain circuits · seizure example",
    "Inhibitory signaling",
    "Increased availability of GABA, a messenger that dampens neural activity, may contribute to seizure control. The exact mechanism is uncertain.",
    "cef3e335-5891-412f-89c4-79fcd2f145b7",
    "nerve",
  );
  at(
    systemic,
    "propofol|etomidate|eszopiclone|zaleplon|zuranolone|brexanolone|remimazolam",
    "Brain",
    "Inhibitory signals between nerve cells",
    "GABA-A receptors",
    "Enhances inhibitory GABA signaling, reducing the excitability of nerve cells.",
    "28d7ba00-f824-4e55-139a-03f509c099db",
    "channel",
  );
  at(
    systemic + "|Sublingual",
    "guanfacine|dexmedetomidine|lofexidine",
    "Brain",
    "Central noradrenergic pathways",
    "Alpha-2 adrenergic receptors",
    "Activating these receptors changes signaling in brain circuits that respond to norepinephrine.",
    "6006df06-0448-462d-b81e-7add50a6d71b",
    "membrane",
  );
  at(
    oral,
    "tizanidine",
    "Spinal cord",
    "Spinal motor circuits",
    "Alpha-2 adrenergic receptors",
    "Activation is thought to reduce signals that facilitate the firing of spinal motor neurons, easing spasticity.",
    "d24e0cda-a22f-404f-b861-f85090cef099",
    "nerve",
  );
  at(
    systemic + "|Oral Film|Transdermal",
    "ondansetron|granisetron|palonosetron|dolasetron",
    "Brain",
    "Brainstem and nerve endings in the gut",
    "Serotonin 5-HT3 receptors",
    "Blocking serotonin signals in pathways between the gut and brain can reduce nausea and vomiting. The relative contributions of the two sites are uncertain.",
    "416be720-82e8-4a6d-8531-c1a29869daae",
    "channel",
  );
  at(
    oral + "|Transdermal",
    "galantamine|benzgalantamine|rivastigmine|donepezil",
    "Brain",
    "Cholinergic nerve connections",
    "Acetylcholinesterase",
    "The active form slows breakdown of acetylcholine, making more of this messenger available between nerve cells.",
    "27be405c-83bf-5ccf-e063-6394a90adc4a",
    "nerve",
  );
  at(
    "Nasal|Injectable",
    "naloxone",
    "Brain",
    "Brainstem · breathing control example",
    "Opioid receptors",
    "Naloxone competes with opioids at receptors and can reverse opioid-induced suppression of breathing.",
    "1fc091cf-a492-2750-e063-6294a90a0aa8",
    "membrane",
  );
  at(
    "Mucosal|Oral Ointment|Oral Cream",
    "benzocaine|dyclonine",
    "Mouth",
    "Mouth and gums · oral pain example",
    "Local sensory nerves",
    "Temporary numbing of the treated surface can ease pain from minor irritation.",
    "2ef0eb2c-b614-44e2-b9b3-97b02c654977",
    "lining",
  );
  at(
    "Mouthwash",
    "chlorhexidine",
    "Mouth",
    "Gum line and dental plaque",
    "Oral microorganisms",
    "Local antimicrobial action reduces bacteria in plaque and helps control gingivitis.",
    "baad6ebb-ba44-4abe-8882-f2391d17d816",
    "lining",
  );
  at(
    "Injectable",
    "botulinum toxin type a|botulinum toxin type b",
    "Skeletal muscle",
    "Neuromuscular junction · muscle spasm example",
    "Acetylcholine release",
    "Reduced release of acetylcholine from nerve terminals temporarily weakens contraction of the affected muscle.",
    "a6f42753-d31e-4b23-8da0-4b990fee4b38",
    "nerve",
  );
  at(
    "Injectable",
    "bupivacaine|mepivacaine|ropivacaine|prilocaine|articaine|chloroprocaine",
    "Peripheral nerve",
    "Peripheral nerve · local anesthesia example",
    "Voltage-gated sodium channels",
    "Blocking sodium channels interrupts electrical signaling along the nerve. The illustrated location is one example of a peripheral nerve.",
    "ee3b5bbe-4013-4682-b6ee-db86e7788077",
    "channel",
  );
  at(
    systemic,
    "digoxin",
    "Heart",
    "Heart muscle cells",
    "Sodium-potassium pump",
    "Inhibition increases the calcium available for heart muscle contraction. Digoxin also affects conduction through the heart.",
    "2620c791-109a-428b-ae10-0803d3be113a",
    "membrane",
  );
  at(
    systemic,
    "furosemide|bumetanide|torsemide|ethacrynic acid",
    "Kidneys",
    "Loop of Henle",
    "Renal salt transport",
    "Reducing salt reabsorption at this part of the nephron increases salt and water loss in urine.",
    "3747bbcd-783d-4baa-bb5b-b6827bf390e3",
    "membrane",
  );
  at(
    systemic,
    "clopidogrel|prasugrel|ticagrelor|cangrelor|ticlopidine",
    "Circulation",
    "Circulating platelets",
    "Platelet P2Y12 receptors",
    "The active form blocks an ADP signal that helps platelets activate and stick together.",
    "55731d95-0c99-ff61-e063-6394a90a1ab5",
    "membrane",
  );
  at(
    "Injectable",
    "factor ix",
    "Circulation",
    "Blood plasma · hemophilia B example",
    "Clotting factor IX",
    "Replaces missing factor IX, supporting the sequence of reactions that produces a blood clot.",
    "f5070a92-96b8-476a-a2dc-18b22d95e5e0",
    "plasma",
  );
  across(
    systemic,
    "potassium chloride",
    "Nerves, skeletal muscle and heart",
    "Potassium balance",
    "Replacing potassium helps restore the electrical gradient across cell membranes that nerves and muscles use to send signals.",
    "ea55ded1-e076-43de-ad3c-c75e7d0a4ebc",
    "membrane",
  );
  at(
    oral + "|Pack",
    "ivacaftor",
    "Airways",
    "Airway epithelium · cystic fibrosis example",
    "CFTR chloride channels",
    "Ivacaftor helps responsive forms of the CFTR channel open more often, improving chloride movement across the airway lining.",
    "0ab0c9f8-3eee-4e0f-9f3f-c1e16aaffe25",
    "channel",
  );
  at(
    "Inhalant",
    "insulin, regular, human",
    "Skeletal muscle",
    "Skeletal muscle, fat and liver",
    "Insulin receptors",
    "After absorption through the lungs, insulin helps muscle and fat take up glucose and reduces liver glucose production.",
    "29f4637b-e204-425b-b89c-7238008d8c10",
    "muscle",
  );
  at(
    systemic,
    "tacrolimus|cyclosporine",
    "Lymph node",
    "T cells · lymphoid tissue example",
    "Calcineurin signaling",
    "In T cells, a drug-protein complex inhibits calcineurin and reduces signals needed for immune activation. T cells also circulate outside lymph nodes.",
    "ca08d4aa-3de2-4a9d-9554-6288e5d36f29",
    "node",
  );
  at(
    oral,
    "sofosbuvir",
    "Liver",
    "Hepatitis C-infected liver cells",
    "Hepatitis C virus NS5B polymerase",
    "The active nucleotide interrupts copying of the viral RNA in infected cells.",
    "80beab2c-396e-4a37-a4dc-40fdb62859cf",
    "protein",
  );
  at(
    oral,
    "vancomycin|fidaxomicin",
    "Colon",
    "Large intestine · C. difficile infection example",
    "Susceptible bacteria in the bowel",
    "This oral antibiotic can act in the intestine against susceptible C. difficile bacteria.",
    "4c3d2e99-5351-4442-916a-d2001b0a5f5a",
    "bacterium",
  );
  at(
    oral,
    "pancrelipase|pancreatin",
    "Intestines",
    "Duodenum and upper small intestine",
    "Digestion of nutrients",
    "Replacement digestive enzymes break down fats, proteins and carbohydrates in the small intestine.",
    "e8f5d2fe-728d-42af-99a6-83dddc6539c5",
    "protein",
  );
  across(
    oral,
    "aspirin",
    "Inflamed tissues, pain pathways and platelets",
    "Cyclooxygenase enzymes",
    "Aspirin reduces signals involved in pain, inflammation and fever. It also makes platelets less likely to clump. The intended effect depends on the dose and use.",
    "https://medlineplus.gov/druginfo/meds/a682878.html",
    "protein",
  );
  at(
    systemic,
    "dabigatran etexilate|dabigatran|argatroban|bivalirudin",
    "Circulation",
    "Blood clotting system",
    "Thrombin",
    "The active molecule blocks thrombin, an enzyme that converts fibrinogen into strands of fibrin during clot formation.",
    "9ac0a64a-8666-45f7-9d4f-40fd894f7e6d",
    "plasma",
  );
  at(
    "Injectable",
    "rho(d) immune globulin",
    "Circulation",
    "Circulating Rh-positive red cells",
    "RhD antigen",
    "These antibodies recognize the D antigen on the surface of red blood cells.",
    "c1b5d801-336f-4541-a7d9-a8d4a110a4cc",
    "surface",
  );
  at(
    "Rectal",
    "morphine|hydromorphone",
    "Brain",
    "Central nervous system",
    "Mu opioid receptors",
    "Activation changes how neural circuits transmit and perceive pain.",
    "2c7e8b94-746e-4880-93cb-bd886048c1b5",
    "membrane",
  );
  at(
    "Injectable|Nasal",
    "ketamine|esketamine",
    "Brain",
    "Brain circuits involving glutamate",
    "NMDA receptors",
    "Blocks a receptor channel activated by glutamate. The relationship between this and the clinical effect depends on the use.",
    "bb912318-2e22-4469-b0a2-774803ee1bb8",
    "channel",
  );
  at(
    oral,
    "caffeine",
    "Brain",
    "Central nervous system · alertness example",
    "Wakefulness",
    "Caffeine can increase alertness. Its role in a combination product varies.",
    "cd7366f9-6ee9-4f1d-bfd2-3ce067f59b2d",
    "nerve",
  );
  at(
    systemic,
    "theophylline|aminophylline",
    "Airways",
    "Bronchial smooth muscle",
    "Airway muscle tone",
    "Theophylline can relax the muscle surrounding the airways, increasing the space for air to flow.",
    "78a99bfe-6ebe-4ace-80b0-ee019921435e",
    "muscle",
  );
  at(
    oral,
    "spironolactone|eplerenone|finerenone",
    "Kidneys",
    "Distal nephron · one aldosterone-responsive site",
    "Mineralocorticoid receptors",
    "Blocking aldosterone signaling can change how the kidneys handle sodium and potassium. These receptors are also found in other tissues.",
    "0fed2822-3a03-4b64-9857-c682fcd462bc",
    "nucleus",
  );
  at(
    oral,
    "sitagliptin|linagliptin|saxagliptin|alogliptin",
    "Pancreas",
    "Pancreatic beta cells · downstream effect",
    "DPP-4 and incretin signaling",
    "Inhibiting DPP-4 prolongs incretin signals that can increase insulin release when glucose is elevated. The marker shows the responding cells.",
    "dffdbe34-f323-46f8-a8e4-3e25b292e0c2",
    "protein",
    "response",
  );
  at(
    systemic,
    "octreotide|lanreotide|pasireotide",
    "Pituitary",
    "Pituitary · acromegaly example",
    "Somatostatin receptors",
    "Stimulating these receptors can reduce growth hormone secretion from pituitary cells.",
    "e5c21813-4714-4f23-be8b-765bd58f63b3",
    "membrane",
  );
  at(
    systemic,
    "paricalcitol|doxercalciferol",
    "Parathyroid",
    "Parathyroid gland",
    "Vitamin D receptors",
    "The active form helps suppress excessive production of parathyroid hormone.",
    "664253fb-d99d-4af6-971b-95c0087406d9",
    "nucleus",
  );
  at(
    oral,
    "lomitapide",
    "Liver",
    "Liver and intestinal cells",
    "Microsomal triglyceride transfer protein",
    "Inhibiting this protein reduces assembly of lipoprotein particles that carry fat in the blood.",
    "61a0be9d-ee58-43e0-b5cb-141011835081",
    "protein",
  );
  at(
    "Oral Spray",
    "nitroglycerin",
    "Circulation",
    "Vascular smooth muscle · especially veins",
    "Nitric oxide signaling",
    "Smooth muscle relaxation widens vessels and can reduce the amount of blood returning to the heart.",
    "3f2c9570-a544-1982-e063-6294a90a3067",
    "muscle",
  );
  at(
    oral,
    "deflazacort|vamorolone",
    "Skeletal muscle",
    "Skeletal muscle · Duchenne muscular dystrophy example",
    "Glucocorticoid receptors",
    "The view shows tissue affected by the disease. The active form changes steroid signaling, but the precise mechanism of benefit is unknown.",
    "e76f35a5-711c-c511-9fd8-b8c4c0b43b85",
    "muscle",
  );
  at(
    oral,
    "calcium carbonate|calcium citrate|calcium phosphate",
    "Bone",
    "Mineralized bone · calcium nutrition example",
    "Bone mineral",
    "Some absorbed calcium becomes part of the mineral structure of bone. Other uses, such as neutralizing stomach acid, involve different sites.",
    nih("Calcium"),
    "bone",
  );
  across(
    oral,
    "folic acid|levomefolate",
    "Dividing cells throughout the body",
    "DNA synthesis",
    "Cells use folate to make the building blocks of DNA. This is especially important in tissues that continually produce new cells, including bone marrow.",
    nih("Folate"),
    "protein",
  );
  // Lymphoid tissue is one example of where immune cells encounter an
  // antigen or a viral target. Never infer an injection site from this marker.
  at(
    "Injectable",
    "sars-cov-2 (covid-19) vaccine, mrna spike protein|hepatitis b surface antigen vaccine|hepatitis a virus strain cr 326f antigen, inactivated|hepatitis a vaccine (inactivated) strain hm175|yellow fever virus strain 17d-204 live antigen|influenza a virus (h1n1) antigen|influenza a virus (h3n2) antigen|influenza b virus antigen|influenza a virus (h5n1) antigen|influenza a virus (h5n8) antigen|tetanus toxoid vaccine, inactivated|diphtheria toxoid vaccine, inactivated|acellular pertussis vaccine, inactivated|meningococcal group b vaccine|tick-borne encephalitis purified antigen",
    "Lymph node",
    "Lymphoid tissue · immune response example",
    "Immune recognition of a vaccine antigen",
    "Immune cells can encounter the antigen in lymph nodes, helping build immune memory. The node shown is illustrative and depends on where the vaccine enters the body.",
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC10768795/",
    "node",
  );
  at(
    oral,
    "abacavir|emtricitabine|zidovudine|stavudine|didanosine",
    "Lymph node",
    "CD4 cells in lymphoid tissue · HIV example",
    "HIV reverse transcriptase",
    "The active form interferes with viral DNA synthesis in infected cells. Lymph nodes are one of several places where these cells occur.",
    "8bd3debe-d414-450f-b8d9-a70fb1dd5341",
    "node",
  );
  at(
    systemic,
    "dolutegravir|raltegravir|bictegravir|elvitegravir|cabotegravir",
    "Lymph node",
    "CD4 cells in lymphoid tissue · HIV example",
    "HIV integrase",
    "In susceptible cells the drug interferes with insertion of viral DNA into the cell’s genome. These cells can occur throughout the body.",
    "485bc9db-8665-9f5a-e063-6394a90a7921",
    "node",
  );
  at(
    oral,
    "darunavir|atazanavir|lopinavir|fosamprenavir|nelfinavir|saquinavir|tipranavir",
    "Lymph node",
    "Infected cells in lymphoid tissue · HIV example",
    "HIV protease",
    "Inhibiting the viral protein-cutting enzyme impairs maturation of new virus particles. The illustration shows one tissue where infected cells can occur.",
    "85a17d00-6b7c-41ea-a6b3-5ad924820dab",
    "node",
  );
  at(
    "Oral Lozenge",
    "dyclonine",
    "Throat",
    "Throat lining",
    "Local pain signals",
    "Temporarily numbs sensory nerves in the lining of the throat.",
    "da4967c7-ee18-42e7-8c97-8919f3bb1b7d",
    "lining",
  );
  for (const [peptide, source] of [
    ["lixisenatide", "4bba538b-cf7c-4310-ae8f-cb711ed21bcc"],
    ["liraglutide", "21335fe4-d395-4501-ac2a-2f20d7520da9"],
  ]) {
    at(
      "Injectable",
      peptide,
      "Pancreas",
      "Pancreatic beta cells, among other sites",
      "GLP-1 receptors",
      "Activation supports insulin release when glucose rises. Effects elsewhere include slower emptying of the stomach.",
      source,
      "membrane",
    );
  }
}
