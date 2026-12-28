"""
MediScan AI — Indian Medical Knowledge Base
============================================
Provides structured, evidence-based medical knowledge for the RAG pipeline.
get_medical_context(query) returns relevant context text to inject into the
AI system prompt so Dr. Aayu gives accurate, grounded responses.
"""

import json

# ─────────────────────────────────────────────────────────────────────────────
# KNOWLEDGE BASE
# ─────────────────────────────────────────────────────────────────────────────

INDIAN_MEDICAL_KNOWLEDGE = {

    "common_diseases": {

        "typhoid": {
            "_aliases": ["typhoid fever", "enteric fever", "salmonella"],
            "symptoms": [
                "High fever 103-104°F (39-40°C)",
                "Severe headache",
                "Stomach / abdominal pain",
                "Generalised weakness and fatigue",
                "Rose spots on chest (Horder's spots)",
                "Relative bradycardia (pulse slower than expected for fever)",
                "Coated tongue",
                "Constipation or loose stools",
            ],
            "diagnosis": "Widal test (titre ≥ 1:160 significant), Blood culture (gold standard), Typhidot IgM/IgG",
            "treatment": [
                "Ceftriaxone 2g IV OD × 10-14 days (severe / hospital)",
                "Azithromycin 500mg OD × 7 days (uncomplicated, oral)",
                "Ciprofloxacin 500mg BD × 10 days (sensitivity-based)",
            ],
            "duration": "10-14 days antibiotic course",
            "diet": "Soft, easily digestible foods — khichdi, dalia, curd rice. Avoid raw vegetables and high-fibre foods.",
            "complications": [
                "Intestinal perforation (surgical emergency)",
                "Encephalopathy",
                "Hepatitis",
                "Myocarditis",
            ],
            "indian_context": "Very common during and after monsoon (July–October). Often misdiagnosed as viral fever. Widal test widely available at Rs 150-300.",
        },

        "dengue": {
            "_aliases": ["dengue fever", "dengue hemorrhagic", "breakbone fever", "dbd"],
            "symptoms": [
                "High fever — sudden onset, 104°F (40°C)",
                "Severe frontal headache",
                "Retro-orbital pain (pain behind eyes)",
                "Severe joint and muscle pain ('breakbone fever')",
                "Maculopapular rash (3-4 days after fever onset)",
                "Nausea and vomiting",
                "Mild bleeding — gums, nose",
            ],
            "warning_signs_severe": [
                "Platelets < 1,00,000 /μL",
                "Severe abdominal pain or tenderness",
                "Persistent vomiting",
                "Vomiting blood or black stools",
                "Rapid breathing / breathlessness",
                "Bleeding under skin (petechiae, purpura)",
                "Restlessness or lethargy",
            ],
            "diagnosis": "NS1 antigen (days 1-5), Dengue IgM (days 5+), IgG (secondary infection), CBC for platelets",
            "treatment": [
                "SUPPORTIVE CARE ONLY — no specific antiviral",
                "Paracetamol (Crocin) for fever — 500-1000 mg 6-hourly",
                "Oral Hydration Salts (ORS) / IV fluids if vomiting",
                "Platelet transfusion if platelets < 20,000 OR active bleeding",
                "Hospital admission if warning signs present",
            ],
            "avoid": "AVOID Aspirin, Ibuprofen (Brufen), Diclofenac — increase bleeding risk severely",
            "indian_context": "Peak season July–November. Aedes aegypti mosquito bites during daytime. Report platelet counts carefully.",
        },

        "malaria": {
            "_aliases": ["malaria fever", "plasmodium", "falciparum", "vivax"],
            "symptoms": [
                "Cyclical fever with chills and rigors (P. vivax: every 48h; P. falciparum: irregular)",
                "Profuse sweating after fever breaks",
                "Severe headache",
                "Muscle and joint aches",
                "Nausea, vomiting",
                "Anaemia, jaundice in chronic cases",
            ],
            "diagnosis": "Rapid Diagnostic Test (RDT / malaria antigen card), Peripheral blood smear (gold standard), PCR",
            "treatment": [
                "P. vivax: Chloroquine 10mg/kg day 1-2, 5mg/kg day 3 + Primaquine 0.25mg/kg × 14 days",
                "P. falciparum (uncomplicated): Artemether-Lumefantrine (Coartem) × 3 days",
                "Severe malaria: IV Artesunate (hospital) — call 108",
                "G6PD testing before Primaquine",
            ],
            "indian_context": "Endemic in Odisha, Jharkhand, Chhattisgarh, NE states, Rajasthan (Thar). Post-monsoon peak. Jan Aushadhi provides generic ACTs.",
        },

        "chikungunya": {
            "_aliases": ["chikungunya fever", "chiku"],
            "symptoms": [
                "Sudden high fever",
                "Severe symmetric joint pain — wrists, ankles, knees (can persist months)",
                "Rash on trunk and limbs",
                "Headache, myalgia",
                "Conjunctivitis",
            ],
            "diagnosis": "Chikungunya IgM ELISA (after day 5), PCR (days 1-8)",
            "treatment": [
                "No specific antiviral — supportive only",
                "Paracetamol for fever and mild pain",
                "Naproxen / Meloxicam for persistent arthralgia (after acute phase)",
                "Physiotherapy for chronic joint pain",
            ],
            "indian_context": "Often co-circulates with dengue. Aedes mosquito. Joint pain can persist 6-12 months. Avoid NSAIDs in acute phase.",
        },

        "tuberculosis": {
            "_aliases": ["tb", "tuberculosis", "koch's disease", "pulmonary tb", "extrapulmonary tb"],
            "symptoms": [
                "Persistent cough > 2 weeks",
                "Blood in sputum (haemoptysis)",
                "Evening low-grade fever",
                "Night sweats",
                "Significant unexplained weight loss",
                "Chest pain",
                "Fatigue",
            ],
            "diagnosis": "Sputum AFB smear × 2, GeneXpert MTB/RIF (preferred), Chest X-ray, CBNAAT, Mantoux (TST), IGRA",
            "treatment": [
                "RNTCP / DOTS Category I: 2HRZE + 4HR",
                "Isoniazid (H) + Rifampicin (R) + Pyrazinamide (Z) + Ethambutol (E) × 2 months (intensive)",
                "Isoniazid + Rifampicin × 4 months (continuation)",
                "Drug-Resistant TB: Bedaquiline-based regimen (DRTB Centre)",
                "Treatment FREE under Nikshay Poshan Yojana — Rs 500/month nutritional support",
            ],
            "indian_context": "India has highest TB burden globally (~26% of world cases). Report on Nikshay portal. DOTS free at government health centres.",
        },

        "diabetes_type2": {
            "_aliases": ["diabetes", "type 2 diabetes", "t2dm", "sugar", "madhumeh", "high blood sugar", "hyperglycemia"],
            "diagnosis_criteria": [
                "Fasting plasma glucose ≥ 126 mg/dL (on 2 occasions)",
                "2-hour post-prandial glucose ≥ 200 mg/dL",
                "HbA1c ≥ 6.5%",
                "Random glucose ≥ 200 mg/dL with symptoms",
            ],
            "first_line": [
                "Metformin 500mg OD with meals, titrate to 1000mg BD over 4 weeks",
                "Lifestyle modification: 150 min/week moderate exercise, dietary changes",
            ],
            "second_line": [
                "Sitagliptin 100mg OD (DPP-4 inhibitor — weight neutral)",
                "Glimepiride 1-2mg OD before breakfast (sulphonylurea — risk of hypoglycaemia)",
                "Dapagliflozin 10mg OD (SGLT-2 inhibitor — cardio-renal protective)",
                "Empagliflozin 10mg OD (preferred if heart failure or CKD)",
            ],
            "monitoring": [
                "HbA1c every 3 months (target < 7% for most; < 8% elderly)",
                "Fasting + post-prandial glucose self-monitoring",
                "BP at every visit (target < 130/80)",
                "Eye exam (fundus) every year — diabetic retinopathy",
                "Urine microalbumin / creatinine ratio yearly",
                "Foot examination at every visit",
                "Lipids yearly — statin if LDL > 100",
            ],
            "diet_indian_foods_avoid": [
                "White rice (excess portions)",
                "Maida products — white bread, naan, paratha, biscuits",
                "Fruit juices — spike blood sugar rapidly",
                "Sweetened beverages — chai with extra sugar, packaged juices",
                "Sweets / mithai — ladoo, barfi, halwa",
                "Potatoes (high glycaemic index)",
            ],
            "diet_indian_foods_good": [
                "Brown rice or small portions white rice",
                "Jowar, Bajra, Ragi rotis (low GI millets)",
                "Methi (fenugreek) — improves insulin sensitivity",
                "Karela (bitter gourd) — traditional hypoglycaemic",
                "Amla (Indian gooseberry) — high in Vitamin C, anti-diabetic",
                "Dal, legumes — good fibre, protein",
                "Leafy greens — palak, methi leaves",
            ],
        },

        "hypertension": {
            "_aliases": ["hypertension", "high blood pressure", "high bp", "bp high", "uchcha raktachaap"],
            "stages": {
                "normal": "< 120/80 mmHg",
                "elevated": "120-129 / < 80 mmHg",
                "stage_1": "130-139 / 80-89 mmHg",
                "stage_2": "≥ 140 / ≥ 90 mmHg",
                "hypertensive_crisis": "≥ 180 / ≥ 120 mmHg — EMERGENCY",
            },
            "first_line": [
                "Amlodipine 5mg OD (CCB — good for Indian patients, no metabolic side effects)",
                "Losartan 50mg OD (ARB — renal protective; do NOT use in pregnancy)",
                "Telmisartan 40mg OD (ARB — long-acting, once daily)",
                "Enalapril 5mg BD (ACE inhibitor — dry cough in ~20% Indians)",
            ],
            "second_line": [
                "Hydrochlorothiazide 12.5-25mg OD (thiazide diuretic)",
                "Metoprolol 25-50mg BD (beta-blocker — avoid in asthma, COPD)",
                "Combination: Amlodipine + Losartan (Amlopres-AT)",
            ],
            "lifestyle": [
                "DASH diet: fruits, vegetables, low-fat dairy, reduce saturated fat",
                "Reduce salt intake to < 5g/day (1 teaspoon) — Indian diets average 10-12g/day",
                "Exercise: 30 minutes brisk walking 5 days/week",
                "Quit smoking — doubles cardiovascular risk",
                "Limit alcohol: ≤ 1 drink/day women, ≤ 2 drinks/day men",
                "Weight loss: each 1 kg reduction lowers BP ~1 mmHg",
                "Yoga and stress reduction — pranayama shown effective in Indian studies",
            ],
            "indian_context": "Salt intake very high in Indian diet (pickles, papads, street food). Hypertension very common post-40. PMJAY covers hypertension management.",
        },

        "anemia": {
            "_aliases": ["anemia", "anaemia", "low hemoglobin", "low hb", "khoon ki kami", "haemoglobin"],
            "types": {
                "iron_deficiency": {
                    "labs": "Hb < 12 g/dL (women) / < 13 g/dL (men), Low MCV (< 80 fL), Low serum ferritin (< 15 ng/mL)",
                    "symptoms": ["Fatigue", "Pallor (pale nails, conjunctiva)", "Breathlessness on exertion", "Pica (craving non-food items)", "Koilonychia (spoon nails)"],
                    "treatment": [
                        "Ferrous Sulfate 200mg BD between meals (avoid with tea/coffee/milk)",
                        "Ferrous Bisglycinate (gentler on stomach) if intolerance",
                        "Vitamin C (lemon, amla) with iron improves absorption",
                        "Duration: 3-6 months to replenish stores",
                        "IV iron (Ferric Carboxymaltose) if oral not tolerated or severe",
                    ],
                    "iron_rich_foods": [
                        "Spinach / palak (non-haem iron — pair with Vitamin C)",
                        "Pomegranate / anar",
                        "Dates / khajoor",
                        "Jaggery / gud (with lemon)",
                        "Beetroot / chukandar",
                        "Horsegram / kulthi",
                        "Green leafy vegetables with lemon dressing",
                    ],
                },
                "b12_deficiency": {
                    "labs": "Serum B12 < 200 pg/mL, High MCV (> 100 fL), Hypersegmented neutrophils",
                    "symptoms": ["Fatigue", "Tingling / numbness in hands and feet", "Memory problems", "Glossitis (red sore tongue)", "Depression"],
                    "treatment": [
                        "Methylcobalamin 1500mcg OD orally (preferred bioactive form)",
                        "Cyanocobalamin 1000mcg IM weekly × 4 weeks, then monthly (severe / malabsorption)",
                        "Duration: Lifelong if pernicious anaemia or strict vegan",
                    ],
                    "common_in": "Vegetarians, vegans (no B12 in plant foods), elderly (reduced absorption), metformin users (reduces B12 absorption)",
                    "b12_foods": ["Milk and dairy", "Eggs", "Fish", "Paneer", "Fortified breakfast cereals (Kellogg's)"],
                },
                "folic_acid_deficiency": {
                    "labs": "Low serum folate, High MCV",
                    "treatment": ["Folic acid 5mg OD × 4 months", "Critical in pregnancy — prevent neural tube defects"],
                    "foods": ["Dark green leafy vegetables", "Lentils (dal)", "Chickpeas (chana)", "Fortified atta"],
                },
            },
        },

        "thyroid": {
            "_aliases": ["thyroid", "thyroid problem", "tsh", "hypothyroid", "hyperthyroid", "thyroid disorder"],
            "hypothyroid": {
                "symptoms": [
                    "Fatigue and sluggishness",
                    "Unexplained weight gain",
                    "Cold intolerance",
                    "Constipation",
                    "Dry skin and hair",
                    "Hair loss (diffuse)",
                    "Puffy face / periorbital oedema",
                    "Depression",
                    "Slow heart rate (bradycardia)",
                    "Irregular or heavy periods",
                ],
                "diagnosis": "TSH > 4.5 mIU/L (confirm with repeat); Free T4 low confirms overt hypothyroidism",
                "treatment": [
                    "Levothyroxine (Eltroxin / Thyronorm) 25-50 mcg OD on empty stomach",
                    "Take 30-60 minutes before breakfast with plain water",
                    "Titrate every 6-8 weeks based on TSH",
                    "Avoid calcium / iron supplements within 4 hours",
                    "Target TSH: 0.5-2.5 for most; 0.1-2.5 in pregnancy",
                ],
                "monitoring": "TSH every 6-8 weeks while adjusting, then every 6-12 months when stable",
            },
            "hyperthyroid": {
                "symptoms": [
                    "Unintentional weight loss despite good appetite",
                    "Palpitations / rapid heart rate (tachycardia)",
                    "Heat intolerance, excessive sweating",
                    "Tremors (fine tremor of hands)",
                    "Anxiety, irritability",
                    "Diarrhoea",
                    "Exophthalmos (protruding eyes) in Graves' disease",
                ],
                "diagnosis": "TSH < 0.4 mIU/L (suppressed), Free T4 high, Free T3 high; Thyroid antibodies (anti-TPO, TRAB for Graves)",
                "treatment": [
                    "Carbimazole 10-30mg OD (antithyroid drug — monitor CBC for agranulocytosis)",
                    "Propylthiouracil (PTU) preferred in pregnancy first trimester",
                    "Propranolol 10-40mg BD for symptomatic control (palpitations, tremor)",
                    "Radioactive iodine ablation (I-131) — definitive treatment in non-pregnant adults",
                    "Thyroidectomy — for large goitre or failed medical therapy",
                ],
            },
        },

        "pcod": {
            "_aliases": ["pcod", "pcos", "polycystic ovary", "polycystic ovarian", "irregular periods", "hormonal imbalance"],
            "symptoms": [
                "Irregular or absent menstrual periods (oligomenorrhoea / amenorrhoea)",
                "Unexplained weight gain, especially around abdomen",
                "Acne and oily skin",
                "Hair loss from scalp (androgenic alopecia)",
                "Facial / body hair growth (hirsutism)",
                "Difficulty conceiving (infertility)",
                "Darkened skin patches — neck, groin (acanthosis nigricans)",
            ],
            "diagnosis": [
                "USG pelvis: ≥ 12 follicles / ovary (polycystic appearance)",
                "Elevated testosterone or free androgen index",
                "Irregular cycles (< 8 cycles/year or cycle > 35 days)",
                "Rotterdam criteria: 2 of 3 (irregular cycles, hyperandrogenism, polycystic ovaries)",
                "Exclude thyroid disease, hyperprolactinaemia, CAH",
            ],
            "treatment": [
                "Metformin 500mg BD — improves insulin resistance (cornerstone)",
                "OCP (Oral Contraceptive Pills) for cycle regulation + acne + hirsutism (e.g., Yasmin, Diane-35)",
                "Clomiphene Citrate 50-100mg (ovulation induction for fertility)",
                "Spironolactone 50-100mg for hirsutism / acne in non-pregnant women",
                "Weight loss — 5-10% body weight reduction restores ovulation in many",
            ],
            "lifestyle": [
                "Low glycaemic index (GI) diet — millets over refined carbs",
                "Exercise 150 min/week — yoga, resistance training especially effective",
                "Stress management — cortisol worsens insulin resistance",
                "Sleep regulation — poor sleep disrupts hormones",
            ],
            "indian_context": "Affects ~20% of Indian women (higher prevalence than Western populations). Often linked to sedentary lifestyle and high-GI traditional diet. Frequently under-diagnosed.",
        },

        "gastroenteritis": {
            "_aliases": ["gastroenteritis", "stomach infection", "food poisoning", "diarrhea", "diarrhoea", "loose motions", "vomiting diarrhea", "pet kharab"],
            "symptoms": ["Sudden onset watery diarrhoea", "Nausea and vomiting", "Abdominal cramps", "Low-grade fever", "Dehydration signs — dry mouth, reduced urine"],
            "diagnosis": "Clinical diagnosis; stool culture if blood in stool / prolonged > 3 days / immunocompromised",
            "treatment": [
                "ORS (Oral Rehydration Salts) — most important: WHO-ORS or Electral sachets",
                "Zinc 20mg OD × 14 days (children) — reduces duration and severity",
                "Ondansetron 4-8mg for vomiting",
                "Antibiotics ONLY if: bloody stool (Ciprofloxacin 500mg BD × 3-5d), cholera, traveller's diarrhoea",
                "Probiotics (Lactobacillus) — Sporlac, Bifilac — reduce duration",
            ],
            "avoid": "Avoid antidiarrhoeal loperamide in bloody diarrhoea or fever; dairy initially",
            "indian_context": "Very common in monsoon. BRAT diet (banana, rice, applesauce, toast) or khichdi recommended. Hand hygiene critical.",
        },

        "jaundice": {
            "_aliases": ["jaundice", "hepatitis", "yellow eyes", "yellow skin", "liver infection", "pagal liver", "piliya"],
            "symptoms": ["Yellow discolouration of eyes (sclera) and skin", "Dark yellow / tea-coloured urine", "Pale / clay-coloured stools", "Fatigue", "Nausea", "Abdominal discomfort (right upper quadrant)", "Itching (pruritus)"],
            "types": ["Viral hepatitis A, B, C, E", "Alcoholic liver disease", "Drug-induced (paracetamol overdose, anti-TB drugs)", "Obstructive (gallstones, bile duct obstruction)", "Haemolytic"],
            "diagnosis": "Bilirubin (total / direct / indirect), LFT panel, Hepatitis A IgM, Hep B surface antigen, Hep E IgM, USG abdomen",
            "treatment": [
                "Hepatitis A / E: Supportive — rest, oral fluids, avoid alcohol and fatty food",
                "Hepatitis B acute: Monitor; antiviral only if fulminant",
                "Hepatitis B chronic: Tenofovir 300mg OD or Entecavir 0.5mg OD",
                "Hepatitis C: Sofosbuvir-based DAA regimen (cure rate > 95%)",
                "Avoid ALL alcohol and hepatotoxic drugs during recovery",
                "Avoid paracetamol > 1g/day during active jaundice",
            ],
            "indian_context": "Hep A and E very common in India — contaminated water. Hep B and C often from unsafe injections. Piliya (jaundice) — avoid heavy foods; sugarcane juice myth has no evidence but no harm in moderation.",
        },
    },

    # ─────────────────────────────────────────────────────────────────────────
    # LAB VALUES
    # ─────────────────────────────────────────────────────────────────────────

    "lab_values": {
        "cbc": {
            "_aliases": ["cbc", "complete blood count", "blood count", "hemoglobin", "haemoglobin", "wbc", "platelet", "rbc"],
            "hemoglobin": {
                "adult_male": "13.0 – 17.0 g/dL",
                "adult_female": "12.0 – 16.0 g/dL",
                "children_6-12y": "11.5 – 15.5 g/dL",
                "pregnancy": "> 11.0 g/dL (anaemia if < 11)",
            },
            "WBC_total": "4,000 – 11,000 cells/μL",
            "WBC_differential": {
                "neutrophils": "40–70%",
                "lymphocytes": "20–40%",
                "monocytes": "2–8%",
                "eosinophils": "1–4% (raised in allergy/parasites)",
                "basophils": "0–1%",
            },
            "platelets": "1.5 – 4.5 lakh/μL (1,50,000 – 4,50,000 /μL)",
            "RBC": {
                "adult_male": "4.5 – 5.9 million/μL",
                "adult_female": "4.1 – 5.1 million/μL",
            },
            "MCV": "80 – 100 fL (low = iron deficiency; high = B12/folate deficiency)",
            "interpretation_tips": "Dengue: monitor platelets daily. Anaemia workup: check MCV first to guide iron vs B12 deficiency.",
        },
        "liver_lft": {
            "_aliases": ["lft", "liver function test", "sgpt", "sgot", "alt", "ast", "bilirubin", "liver test"],
            "SGPT_ALT": "7 – 56 U/L (liver-specific; elevated in hepatitis, fatty liver)",
            "SGOT_AST": "10 – 40 U/L (also elevated in muscle damage, heart attack)",
            "bilirubin_total": "0.2 – 1.2 mg/dL",
            "bilirubin_direct": "0.0 – 0.3 mg/dL",
            "bilirubin_indirect": "0.2 – 0.9 mg/dL",
            "alkaline_phosphatase": "44 – 147 U/L (raised in bile duct obstruction, bone disease)",
            "gamma_GT": "< 55 U/L (sensitive marker of alcohol use and bile duct disease)",
            "albumin": "3.5 – 5.0 g/dL (low = poor liver synthetic function, malnutrition)",
            "total_protein": "6.0 – 8.3 g/dL",
            "interpretation_tips": "ALT:AST ratio > 2 suggests alcoholic liver disease. Both > 10× ULN = acute hepatitis. Obstructive jaundice: ALP and GGT very high, transaminases mildly elevated.",
        },
        "kidney_kft": {
            "_aliases": ["kft", "kidney function test", "creatinine", "urea", "uric acid", "renal function"],
            "creatinine": {
                "adult_male": "0.7 – 1.3 mg/dL",
                "adult_female": "0.6 – 1.1 mg/dL",
            },
            "blood_urea": "7 – 25 mg/dL",
            "BUN": "8 – 20 mg/dL",
            "uric_acid": {
                "male": "3.4 – 7.0 mg/dL (> 7 = hyperuricaemia / gout risk)",
                "female": "2.4 – 6.0 mg/dL",
            },
            "eGFR": "≥ 60 mL/min/1.73m² (normal); < 60 = CKD",
            "interpretation_tips": "Creatinine doubles = 50% loss of kidney function. Dehydration raises urea more than creatinine. Gout: uric acid > 8 mg/dL during acute attack.",
        },
        "diabetes_markers": {
            "_aliases": ["blood sugar", "glucose", "hba1c", "fasting glucose", "diabetes test", "sugar test"],
            "fasting_plasma_glucose": {
                "normal": "70 – 99 mg/dL",
                "impaired_fasting": "100 – 125 mg/dL (pre-diabetes)",
                "diabetes": "≥ 126 mg/dL (on 2 occasions)",
            },
            "post_prandial_glucose_2h": {
                "normal": "< 140 mg/dL",
                "impaired": "140 – 199 mg/dL (pre-diabetes)",
                "diabetes": "≥ 200 mg/dL",
            },
            "random_glucose": {
                "normal": "< 140 mg/dL",
                "diabetes": "≥ 200 mg/dL with symptoms",
            },
            "HbA1c": {
                "normal": "< 5.7%",
                "pre_diabetes": "5.7 – 6.4%",
                "diabetes": "≥ 6.5%",
                "target_on_treatment": "< 7% (most adults); < 8% (elderly / high hypoglycaemia risk)",
            },
            "interpretation_tips": "HbA1c reflects average glucose over 3 months. Falsely low in haemolytic anaemia, blood loss. Falsely high in iron deficiency anaemia.",
        },
        "lipid_profile": {
            "_aliases": ["lipid profile", "cholesterol", "ldl", "hdl", "triglycerides", "lipids"],
            "total_cholesterol": "Desirable: < 200 mg/dL; Borderline: 200-239; High: ≥ 240",
            "LDL": "Optimal: < 100 mg/dL; High risk patients: < 70 mg/dL; Very high risk: < 55 mg/dL",
            "HDL": {
                "male": "≥ 40 mg/dL (higher is better; protective)",
                "female": "≥ 50 mg/dL",
                "note": "HDL < 40 = major cardiac risk factor",
            },
            "triglycerides": "Normal: < 150 mg/dL; Borderline: 150-199; High: 200-499; Very high: ≥ 500 (pancreatitis risk)",
            "non_HDL_cholesterol": "< 130 mg/dL (LDL + VLDL — useful in diabetics)",
            "interpretation_tips": "Indians have characteristically low HDL and high triglycerides even at normal weight (thin-fat phenotype). Statins: Atorvastatin (Atorva, Lipitor) 10-80mg OD first choice.",
        },
        "thyroid_panel": {
            "_aliases": ["thyroid test", "tsh", "t3", "t4", "thyroid panel", "thyroid function"],
            "TSH": "0.4 – 4.5 mIU/L (best single screening test)",
            "Free_T3": "2.3 – 4.2 pg/mL",
            "Free_T4": "0.8 – 1.8 ng/dL",
            "Total_T3": "80 – 200 ng/dL",
            "Total_T4": "5.1 – 14.1 μg/dL",
            "anti_TPO": "< 35 IU/mL (raised in Hashimoto's / Graves')",
            "interpretation_tips": "High TSH + low T4 = primary hypothyroidism. Low TSH + high T4/T3 = hyperthyroidism. Subclinical hypothyroid: TSH 4.5-10, normal T4 — treat if symptomatic or TSH > 10.",
        },
        "urine_routine": {
            "_aliases": ["urine test", "urine routine", "urine re", "urine culture", "urinalysis"],
            "normal_values": {
                "colour": "Pale yellow to amber",
                "specific_gravity": "1.005 – 1.030",
                "pH": "4.6 – 8.0",
                "protein": "Negative (< 150 mg/day)",
                "glucose": "Negative",
                "ketones": "Negative",
                "RBC": "0 – 2 /hpf",
                "WBC": "0 – 5 /hpf",
                "bacteria": "Negative",
            },
            "interpretation_tips": "Protein 1+ or more = possible kidney disease, check urine ACR. Glucose in urine = blood sugar > 180 mg/dL (renal threshold). Nitrites + WBCs = UTI — culture and sensitivity before antibiotics.",
        },
        "vitamin_d": {
            "_aliases": ["vitamin d", "vitamin d3", "vit d", "25-oh vitamin d", "sunshine vitamin"],
            "levels": {
                "deficient": "< 20 ng/mL (< 50 nmol/L)",
                "insufficient": "20 – 29 ng/mL",
                "sufficient": "30 – 100 ng/mL",
                "toxic": "> 150 ng/mL",
            },
            "treatment": [
                "Deficiency: Cholecalciferol (D3) 60,000 IU weekly × 8 weeks (sachet form — Calcitas, D-Rise, Tayo)",
                "Maintenance: 1000-2000 IU daily",
                "With Calcium 500mg BD for bone health",
            ],
            "indian_context": "Despite sunny climate, Vitamin D deficiency is pandemic in India (> 70% of population) — indoor lifestyle, covered clothing, vegetarian diet, skin melanin reduces synthesis. Especially common in urban women.",
        },
    },

    # ─────────────────────────────────────────────────────────────────────────
    # EMERGENCY PROTOCOLS
    # ─────────────────────────────────────────────────────────────────────────

    "emergency_protocols": {
        "heart_attack": {
            "_aliases": ["heart attack", "dil ka daura", "myocardial infarction", "mi", "cardiac arrest", "chest pain emergency"],
            "symptoms": [
                "Crushing / pressure chest pain (feeling of elephant sitting on chest)",
                "Radiation to left arm, jaw, shoulder, back",
                "Sweating (cold, clammy sweat)",
                "Nausea and vomiting",
                "Shortness of breath",
                "Sudden dizziness or light-headedness",
                "Silent MI common in diabetics — fatigue, nausea without chest pain",
            ],
            "immediate_actions": [
                "🚨 CALL 108 IMMEDIATELY — do not drive yourself",
                "Aspirin 325mg — chew (not swallow) if not allergic and no active bleeding",
                "Make patient sit / lie comfortably (semi-recumbent position)",
                "Loosen tight clothing — tie, belt, bra",
                "Do NOT give food, water, or other medications",
                "If trained: Begin CPR if patient is unconscious and not breathing",
            ],
            "golden_hour": "Angioplasty (PCI) within 90 minutes of arrival = best outcome. Call 108 early.",
        },
        "stroke": {
            "_aliases": ["stroke", "brain attack", "paralysis sudden", "face drooping", "speech difficulty", "lakwa", "brain stroke"],
            "FAST_test": {
                "F_Face": "Ask to smile — is one side drooping?",
                "A_Arms": "Raise both arms — does one drift down?",
                "S_Speech": "Repeat a phrase — is speech slurred or strange?",
                "T_Time": "If ANY of above YES — TIME to call 108 IMMEDIATELY",
            },
            "additional_signs": ["Sudden severe headache (worst of life)", "Sudden vision loss or double vision", "Sudden loss of balance / coordination", "Confusion"],
            "immediate_actions": [
                "🚨 CALL 108 IMMEDIATELY",
                "Note EXACT time symptoms started (critical for thrombolysis decision)",
                "Do NOT give food, water, or medicine",
                "Lay flat, turn head to side if vomiting",
                "Do NOT give aspirin for stroke (risk of haemorrhagic stroke worsening)",
            ],
            "golden_window": "tPA thrombolysis within 4.5 hours of onset. tPA + thrombectomy up to 24 hours in select cases. Every minute = 1.9 million neurons lost.",
        },
        "anaphylaxis": {
            "_aliases": ["anaphylaxis", "allergic shock", "severe allergy", "anaphylactic", "throat swelling", "difficulty breathing allergy"],
            "symptoms": [
                "Throat tightening / swelling (angioedema) — can block airway",
                "Difficulty breathing, wheeze",
                "Generalised hives / urticaria",
                "Sudden drop in BP — dizziness, fainting",
                "Rapid weak pulse",
                "Nausea, vomiting, abdominal pain",
            ],
            "triggers": "Penicillin, NSAIDS, nuts, shellfish, insect stings, latex, contrast dye",
            "immediate_actions": [
                "🚨 CALL 108 — anaphylaxis is LIFE-THREATENING",
                "Adrenaline (Epinephrine) 0.3-0.5mg IM into outer thigh — EpiPen or 1:1000 adrenaline IM",
                "Lay flat with legs elevated (shock position) — do NOT make sit up",
                "Remove trigger if possible (e.g., stop IV drug)",
                "Chlorpheniramine 10mg IV (antihistamine — adjunct only, NOT first-line)",
                "Hydrocortisone 200mg IV (steroid — prevents recurrence)",
                "Repeat adrenaline every 5 minutes if no improvement",
            ],
        },
        "hypoglycemia": {
            "_aliases": ["low blood sugar", "hypoglycemia", "hypoglycaemia", "sugar crash", "sugar low", "glucose low"],
            "symptoms": [
                "Shakiness / trembling",
                "Sweating",
                "Rapid heartbeat",
                "Hunger",
                "Confusion / difficulty concentrating",
                "Pallor",
                "Seizure or unconsciousness (severe)",
            ],
            "definition": "Blood glucose < 70 mg/dL (with symptoms); < 54 mg/dL = severe",
            "rule_of_15": [
                "If conscious: 15g fast-acting carbs — 3-4 glucose tablets, OR 150mL fruit juice, OR 3 tsp sugar in water",
                "Wait 15 minutes — recheck glucose",
                "If still < 70: repeat 15g carbs",
                "Follow with complex carb snack (biscuit, roti) to prevent recurrence",
            ],
            "if_unconscious": [
                "Do NOT give anything by mouth",
                "🚨 CALL 108",
                "Glucagon 1mg IM / SC if available",
                "IV Dextrose 25% 50mL (hospital)",
            ],
        },
        "asthma_attack": {
            "_aliases": ["asthma attack", "breathing difficulty", "wheezing emergency", "breathlessness", "asthma", "saans ki takleef"],
            "severity_signs": {
                "mild_moderate": "Can speak sentences, SpO2 ≥ 94%, RR < 25/min",
                "severe": "Cannot complete sentences, SpO2 < 92%, RR > 25/min, use of accessory muscles",
                "life_threatening": "Silent chest, cyanosis, exhaustion, SpO2 < 90% — CALL 108",
            },
            "immediate_actions": [
                "Sit upright — forward-leaning position helps",
                "Salbutamol (Ventolin / Asthalin) inhaler 2-4 puffs via spacer every 20 min × 3",
                "If no spacer: 10 puffs MDI with slow deep breaths",
                "Prednisolone 40-50mg oral (systemic steroid) for moderate-severe",
                "🚨 Call 108 if no improvement after 3 rounds of salbutamol, SpO2 < 92%, or cyanosis",
                "Avoid beta-blockers, NSAIDs, aspirin (trigger attacks)",
            ],
        },
    },

    # ─────────────────────────────────────────────────────────────────────────
    # DRUG INTERACTIONS
    # ─────────────────────────────────────────────────────────────────────────

    "drug_interactions": {
        "_aliases": ["drug interaction", "medicine interaction", "drug combination", "dangerous medicine"],
        "dangerous_combinations": [
            {
                "drug1": "Warfarin",
                "drug2": "Aspirin",
                "risk": "Severe, potentially fatal bleeding — GI, intracranial",
                "severity": "CONTRAINDICATED",
                "management": "Avoid combination; if antiplatelet needed, discuss with cardiologist",
            },
            {
                "drug1": "Metformin",
                "drug2": "Alcohol (heavy use)",
                "risk": "Lactic acidosis — life-threatening metabolic emergency",
                "severity": "HIGH RISK",
                "management": "Limit alcohol strictly; avoid binge drinking on metformin",
            },
            {
                "drug1": "Sildenafil (Viagra)",
                "drug2": "Nitrates (GTN, Isosorbide mononitrate)",
                "risk": "Severe, refractory hypotension — can be fatal",
                "severity": "ABSOLUTELY CONTRAINDICATED",
                "management": "Do NOT use sildenafil/tadalafil/vardenafil if taking any nitrate. Gap ≥ 24h (sildenafil), ≥ 48h (tadalafil)",
            },
            {
                "drug1": "Ciprofloxacin / Levofloxacin",
                "drug2": "Antacids (Calcium, Magnesium, Aluminium)",
                "risk": "Chelation — antibiotic absorption reduced by 50-90%",
                "severity": "MODERATE",
                "management": "Take antibiotic 2 hours before or 6 hours after antacid",
            },
            {
                "drug1": "Methotrexate",
                "drug2": "NSAIDs (Ibuprofen, Diclofenac)",
                "risk": "Methotrexate toxicity — bone marrow suppression, renal failure",
                "severity": "CONTRAINDICATED",
                "management": "Paracetamol is the preferred analgesic on methotrexate",
            },
            {
                "drug1": "ACE Inhibitors (Enalapril, Ramipril)",
                "drug2": "Potassium supplements / Spironolactone",
                "risk": "Hyperkalaemia (high potassium) — cardiac arrhythmia, arrest",
                "severity": "HIGH RISK",
                "management": "Monitor serum potassium every 1-3 months; avoid K+ supplements without monitoring",
            },
            {
                "drug1": "SSRIs (Fluoxetine, Sertraline)",
                "drug2": "Tramadol",
                "risk": "Serotonin syndrome — agitation, hyperthermia, clonus, can be fatal",
                "severity": "CONTRAINDICATED",
                "management": "Avoid combination; if pain needed, use paracetamol or NSAIDs",
            },
            {
                "drug1": "Anti-TB drugs (Rifampicin)",
                "drug2": "Oral Contraceptive Pills (OCP)",
                "risk": "Rifampicin induces liver enzymes — OCP levels reduced by 50%, contraceptive failure",
                "severity": "HIGH RISK",
                "management": "Use barrier contraception during TB treatment and 4 weeks after",
            },
        ],
    },

    # ─────────────────────────────────────────────────────────────────────────
    # COMMON MEDICINES & JAN AUSHADHI
    # ─────────────────────────────────────────────────────────────────────────

    "common_medicines": {
        "_aliases": ["medicine", "drug", "tablet", "syrup", "injection", "paracetamol", "ibuprofen", "metformin", "crocin", "combiflam"],
        "paracetamol": {
            "brand_names": ["Crocin", "Calpol", "Dolo-650", "Paracip"],
            "jan_aushadhi": True,
            "dose_adult": "500-1000mg every 4-6 hours; MAX 4g (4000mg) per day",
            "dose_child": "10-15mg/kg every 4-6 hours",
            "uses": "Fever, mild to moderate pain",
            "cautions": "Hepatotoxic in overdose or with regular alcohol use; avoid in liver disease",
        },
        "ibuprofen": {
            "brand_names": ["Brufen", "Advil", "Ibugesic"],
            "jan_aushadhi": True,
            "dose_adult": "200-400mg 3 times daily with food; MAX 1200mg/day OTC",
            "uses": "Pain, fever, inflammation",
            "cautions": "Avoid in peptic ulcer, kidney disease, heart failure, dengue, asthma (may trigger). Take with food.",
        },
        "azithromycin": {
            "brand_names": ["Azithral", "Zithromax", "Azee"],
            "jan_aushadhi": True,
            "dose": "500mg OD for 3-5 days (community-acquired infections)",
            "uses": "Respiratory tract infections, typhoid (uncomplicated), STIs",
            "cautions": "Prolonged QT — avoid in cardiac patients. Drug interactions with warfarin, statins.",
        },
        "metformin": {
            "brand_names": ["Glycomet", "Glumet", "Obimet", "Glucophage"],
            "jan_aushadhi": True,
            "dose": "Start 500mg OD/BD with meals; titrate to max 2000mg/day",
            "uses": "Type 2 diabetes, PCOD",
            "cautions": "Hold before contrast dye procedures (CT scan). Avoid in eGFR < 30. GI side effects — nausea, diarrhoea common initially. B12 depletion with long-term use.",
        },
    },

    # ─────────────────────────────────────────────────────────────────────────
    # VACCINES / IMMUNISATION
    # ─────────────────────────────────────────────────────────────────────────

    "vaccines": {
        "_aliases": ["vaccine", "vaccination", "immunisation", "immunization", "booster", "shot", "टीका"],
        "national_immunization_schedule": {
            "birth": ["BCG", "Hepatitis B (birth dose)", "OPV-0"],
            "6_weeks": ["OPV-1", "Pentavalent-1 (DTP+HepB+Hib)", "IPV-1", "Rotavirus-1", "PCV-1"],
            "10_weeks": ["OPV-2", "Pentavalent-2", "Rotavirus-2", "PCV-2"],
            "14_weeks": ["OPV-3", "Pentavalent-3", "IPV-2", "Rotavirus-3", "PCV-3"],
            "9_months": ["Measles-Rubella (MR-1)", "JE-1 (in endemic districts)", "VitA-1"],
            "16_18_months": ["OPV Booster", "DTP Booster", "MR-2", "JE-2"],
            "5_6_years": ["DTP (2nd booster)"],
            "10_years": ["Td (tetanus-diphtheria)"],
            "16_years": ["Td"],
        },
        "adult_vaccines": {
            "influenza": "Yearly — especially for elderly, diabetics, heart/lung disease, healthcare workers",
            "pneumococcal_PCV13_PPSV23": "Age > 65, or any age with diabetes, heart disease, CKD, asplenia",
            "hepatitis_B": "3-dose series (0, 1, 6 months) if not vaccinated — HCWs, dialysis patients, high-risk",
            "hepatitis_A": "2-dose series — travellers to endemic areas, food handlers",
            "typhoid_Vi_polysaccharide": "Every 3 years — travellers, food handlers",
            "HPV": "Girls and boys 9-26 years (Cervarix, Gardasil) — 2-dose series if < 15 years",
            "COVID19": "As per current NTAGI guidelines",
            "rabies_pre_exposure": "Animal handlers, vets, travellers to high-risk areas",
        },
        "post_exposure": {
            "rabies": "RIG + rabies vaccine on days 0, 3, 7, 14 (Essen protocol) — NEVER delay, always give after animal bite",
            "tetanus": "Anti-tetanus toxoid (TT) for wound > 5 years since last vaccine or unknown status",
            "hepatitis_B": "HBIG + HepB vaccine series if exposed (needlestick, unprotected sex)",
        },
        "indian_context": "Universal Immunization Programme (UIP) provides free vaccines. Polio eradicated 2014. Measles-Rubella campaign nationwide. Mission Indradhanush for missed children.",
    },
}

# ─────────────────────────────────────────────────────────────────────────────
# SYNONYM / ALIAS MAP — fast lookup
# ─────────────────────────────────────────────────────────────────────────────

# Pre-computed flat alias → (category, key) mapping for O(1) lookups
_ALIAS_MAP: dict[str, tuple[str, str]] = {}

def _build_alias_map() -> None:
    """Build alias map at module load time — called once."""
    for category, items in INDIAN_MEDICAL_KNOWLEDGE.items():
        if not isinstance(items, dict):
            continue

        # Handle top-level categories that have _aliases directly (e.g. drug_interactions, vaccines, common_medicines)
        top_aliases = items.get("_aliases", [])
        for alias in top_aliases:
            # Map alias → (category, "__top__") for retrieval of the whole category
            _ALIAS_MAP[alias.lower()] = (category, "__top__")

        for key, data in items.items():
            if key.startswith("_") or not isinstance(data, dict):
                continue
            # The key itself is an alias
            _ALIAS_MAP[key.replace("_", " ")] = (category, key)
            _ALIAS_MAP[key] = (category, key)
            # Explicit _aliases list
            for alias in data.get("_aliases", []):
                _ALIAS_MAP[alias.lower()] = (category, key)

_build_alias_map()

# ─────────────────────────────────────────────────────────────────────────────
# PUBLIC API
# ─────────────────────────────────────────────────────────────────────────────

def get_medical_context(query: str) -> str:
    """
    Given a user query, return relevant medical knowledge as a formatted string
    ready to be injected into an AI system prompt.

    Matching strategy (in priority order):
      1. Alias/keyword exact substring match (including top-level category aliases)
      2. Symptom-text match against disease symptom lists
      3. Drug name match inside dangerous_combinations list
      4. Fallback — empty string (no irrelevant injection)
    """
    if not query:
        return ""

    query_lower = query.lower()
    matched: dict[str, dict] = {}  # deduplication: (cat+key) → data

    # ── Pass 1: alias / keyword matching ─────────────────────────────────────
    for alias, (category, key) in _ALIAS_MAP.items():
        if alias in query_lower:
            dedup_key = f"{category}:{key}"
            if dedup_key not in matched:
                if key == "__top__":
                    # Retrieve the whole category dict (minus internal keys)
                    data = INDIAN_MEDICAL_KNOWLEDGE[category]
                else:
                    data = INDIAN_MEDICAL_KNOWLEDGE[category][key]
                matched[dedup_key] = {
                    "category": category,
                    "key": key,
                    "data": data,
                }

    # ── Pass 2: symptom text matching for diseases ───────────────────────────
    for disease_key, disease_data in INDIAN_MEDICAL_KNOWLEDGE.get("common_diseases", {}).items():
        if disease_key.startswith("_"):
            continue
        dedup_key = f"common_diseases:{disease_key}"
        if dedup_key in matched:
            continue
        symptoms = disease_data.get("symptoms", [])
        for symptom in symptoms:
            # Match if any word of the symptom appears in the query
            symptom_words = [w for w in symptom.lower().split() if len(w) > 4]
            if any(word in query_lower for word in symptom_words):
                matched[dedup_key] = {
                    "category": "common_diseases",
                    "key": disease_key,
                    "data": disease_data,
                }
                break

    # ── Pass 3: drug name matching inside dangerous_combinations ─────────────
    dedup_di = "drug_interactions:__top__"
    if dedup_di not in matched:
        di_data = INDIAN_MEDICAL_KNOWLEDGE.get("drug_interactions", {})
        for combo in di_data.get("dangerous_combinations", []):
            d1 = combo.get("drug1", "").lower()
            d2 = combo.get("drug2", "").lower()
            # Match any word of the drug name (handles "Warfarin", "Aspirin" etc.)
            d1_words = [w for w in d1.split() if len(w) > 3]
            d2_words = [w for w in d2.split() if len(w) > 3]
            if any(w in query_lower for w in d1_words + d2_words):
                matched[dedup_di] = {
                    "category": "drug_interactions",
                    "key": "__top__",
                    "data": di_data,
                }
                break

    if not matched:
        return ""

    # ── Format context ────────────────────────────────────────────────────────
    context_parts: list[str] = []

    for item in matched.values():
        # Strip internal meta-keys before serialising
        data = {k: v for k, v in item["data"].items() if k != "_aliases"}
        key_label = item["key"] if item["key"] != "__top__" else item["category"]
        header = key_label.replace("_", " ").upper()
        section = item["category"].replace("_", " ").title()
        context_parts.append(
            f"[MEDICAL KNOWLEDGE — {section}: {header}]\n"
            + json.dumps(data, indent=2, ensure_ascii=False)
        )

    return "\n\n".join(context_parts)
