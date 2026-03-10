// Common medications used in Hajj medical settings
export const medications = [
  // Pain / Fever
  { en: 'Paracetamol (Acetaminophen) 500mg', ar: 'باراسيتامول (أسيتامينوفين) 500 ملجم', category: 'analgesic' },
  { en: 'Paracetamol 1000mg', ar: 'باراسيتامول 1000 ملجم', category: 'analgesic' },
  { en: 'Ibuprofen 400mg', ar: 'ايبوبروفين 400 ملجم', category: 'nsaid' },
  { en: 'Ibuprofen 600mg', ar: 'ايبوبروفين 600 ملجم', category: 'nsaid' },
  { en: 'Diclofenac Sodium 50mg', ar: 'ديكلوفيناك صوديوم 50 ملجم', category: 'nsaid' },
  { en: 'Diclofenac 75mg IM injection', ar: 'ديكلوفيناك 75 ملجم حقن عضلي', category: 'nsaid' },
  { en: 'Naproxen 500mg', ar: 'نابروكسين 500 ملجم', category: 'nsaid' },
  { en: 'Aspirin 81mg', ar: 'أسبرين 81 ملجم', category: 'analgesic' },
  { en: 'Aspirin 325mg', ar: 'أسبرين 325 ملجم', category: 'analgesic' },
  { en: 'Tramadol 50mg', ar: 'ترامادول 50 ملجم', category: 'analgesic' },
  { en: 'Morphine 10mg', ar: 'مورفين 10 ملجم', category: 'analgesic' },

  // Antibiotics
  { en: 'Amoxicillin 500mg', ar: 'أموكسيسيلين 500 ملجم', category: 'antibiotic' },
  { en: 'Amoxicillin/Clavulanate 625mg', ar: 'أموكسيسيلين/كلافولانيت 625 ملجم', category: 'antibiotic' },
  { en: 'Amoxicillin/Clavulanate 1g', ar: 'أموكسيسيلين/كلافولانيت 1 جم', category: 'antibiotic' },
  { en: 'Azithromycin 500mg', ar: 'أزيثرومايسين 500 ملجم', category: 'antibiotic' },
  { en: 'Azithromycin 250mg', ar: 'أزيثرومايسين 250 ملجم', category: 'antibiotic' },
  { en: 'Ciprofloxacin 500mg', ar: 'سيبروفلوكساسين 500 ملجم', category: 'antibiotic' },
  { en: 'Levofloxacin 500mg', ar: 'ليفوفلوكساسين 500 ملجم', category: 'antibiotic' },
  { en: 'Metronidazole 500mg', ar: 'ميترونيدازول 500 ملجم', category: 'antibiotic' },
  { en: 'Ceftriaxone 1g IV/IM', ar: 'سيفترياكسون 1 جم وريدي/عضلي', category: 'antibiotic' },
  { en: 'Cephalexin 500mg', ar: 'سيفالكسين 500 ملجم', category: 'antibiotic' },
  { en: 'Doxycycline 100mg', ar: 'دوكسيسايكلين 100 ملجم', category: 'antibiotic' },
  { en: 'Clarithromycin 500mg', ar: 'كلاريثرومايسين 500 ملجم', category: 'antibiotic' },
  { en: 'Trimethoprim/Sulfamethoxazole 480mg', ar: 'تريميثوبريم/سلفاميثوكسازول 480 ملجم', category: 'antibiotic' },

  // GI
  { en: 'Omeprazole 20mg', ar: 'أوميبرازول 20 ملجم', category: 'gi' },
  { en: 'Omeprazole 40mg', ar: 'أوميبرازول 40 ملجم', category: 'gi' },
  { en: 'Pantoprazole 40mg', ar: 'بانتوبرازول 40 ملجم', category: 'gi' },
  { en: 'Ranitidine 150mg', ar: 'رانيتيدين 150 ملجم', category: 'gi' },
  { en: 'Domperidone 10mg', ar: 'دومبيريدون 10 ملجم', category: 'gi' },
  { en: 'Metoclopramide 10mg', ar: 'ميتوكلوبراميد 10 ملجم', category: 'gi' },
  { en: 'Ondansetron 4mg', ar: 'أوندانسيترون 4 ملجم', category: 'gi' },
  { en: 'Loperamide 2mg', ar: 'لوبيراميد 2 ملجم', category: 'gi' },
  { en: 'Oral Rehydration Salts (ORS)', ar: 'أملاح الإماهة الفموية', category: 'gi' },
  { en: 'Buscopan (Hyoscine) 10mg', ar: 'بسكوبان (هيوسين) 10 ملجم', category: 'gi' },
  { en: 'Mebeverine 135mg', ar: 'ميبيفيرين 135 ملجم', category: 'gi' },

  // Allergy / Antihistamine
  { en: 'Cetirizine 10mg', ar: 'سيتيريزين 10 ملجم', category: 'antihistamine' },
  { en: 'Loratadine 10mg', ar: 'لوراتادين 10 ملجم', category: 'antihistamine' },
  { en: 'Chlorpheniramine 4mg', ar: 'كلورفينيرامين 4 ملجم', category: 'antihistamine' },
  { en: 'Fexofenadine 180mg', ar: 'فيكسوفينادين 180 ملجم', category: 'antihistamine' },
  { en: 'Epinephrine (Adrenaline) 0.3mg auto-injector', ar: 'إبينفرين (أدرينالين) 0.3 ملجم حقنة ذاتية', category: 'emergency' },
  { en: 'Hydrocortisone 100mg IV', ar: 'هيدروكورتيزون 100 ملجم وريدي', category: 'steroid' },

  // Respiratory
  { en: 'Salbutamol inhaler 100mcg', ar: 'سالبوتامول بخاخ 100 ميكروجرام', category: 'respiratory' },
  { en: 'Salbutamol nebulizer 2.5mg', ar: 'سالبوتامول تبخيرة 2.5 ملجم', category: 'respiratory' },
  { en: 'Ipratropium bromide nebulizer', ar: 'إبراتروبيوم بروميد تبخيرة', category: 'respiratory' },
  { en: 'Budesonide inhaler 200mcg', ar: 'بوديسونيد بخاخ 200 ميكروجرام', category: 'respiratory' },
  { en: 'Dextromethorphan syrup', ar: 'ديكسترومثورفان شراب', category: 'respiratory' },
  { en: 'Guaifenesin syrup', ar: 'جوايفينيزين شراب', category: 'respiratory' },
  { en: 'Prednisolone 5mg', ar: 'بريدنيزولون 5 ملجم', category: 'steroid' },
  { en: 'Dexamethasone 4mg', ar: 'ديكساميثازون 4 ملجم', category: 'steroid' },

  // Cardiovascular
  { en: 'Amlodipine 5mg', ar: 'أملوديبين 5 ملجم', category: 'cardiovascular' },
  { en: 'Amlodipine 10mg', ar: 'أملوديبين 10 ملجم', category: 'cardiovascular' },
  { en: 'Atenolol 50mg', ar: 'أتينولول 50 ملجم', category: 'cardiovascular' },
  { en: 'Bisoprolol 5mg', ar: 'بيسوبرولول 5 ملجم', category: 'cardiovascular' },
  { en: 'Enalapril 10mg', ar: 'إنالابريل 10 ملجم', category: 'cardiovascular' },
  { en: 'Losartan 50mg', ar: 'لوسارتان 50 ملجم', category: 'cardiovascular' },
  { en: 'Furosemide 40mg', ar: 'فوروسيميد 40 ملجم', category: 'cardiovascular' },
  { en: 'Nitroglycerin 0.5mg sublingual', ar: 'نيتروجلسرين 0.5 ملجم تحت اللسان', category: 'cardiovascular' },
  { en: 'Clopidogrel 75mg', ar: 'كلوبيدوجريل 75 ملجم', category: 'cardiovascular' },
  { en: 'Enoxaparin 40mg SC', ar: 'إينوكسابارين 40 ملجم تحت الجلد', category: 'cardiovascular' },
  { en: 'Warfarin 5mg', ar: 'وارفارين 5 ملجم', category: 'cardiovascular' },

  // Diabetes
  { en: 'Metformin 500mg', ar: 'ميتفورمين 500 ملجم', category: 'diabetes' },
  { en: 'Metformin 850mg', ar: 'ميتفورمين 850 ملجم', category: 'diabetes' },
  { en: 'Glimepiride 2mg', ar: 'جليميبريد 2 ملجم', category: 'diabetes' },
  { en: 'Insulin Regular (Actrapid)', ar: 'أنسولين عادي (أكترابيد)', category: 'diabetes' },
  { en: 'Insulin Glargine (Lantus)', ar: 'أنسولين جلارجين (لانتوس)', category: 'diabetes' },
  { en: 'Glucose 50% IV', ar: 'جلوكوز 50% وريدي', category: 'diabetes' },

  // Topical / Skin
  { en: 'Fusidic acid cream 2%', ar: 'كريم حمض الفيوسيديك 2%', category: 'topical' },
  { en: 'Betamethasone cream 0.1%', ar: 'كريم بيتاميثازون 0.1%', category: 'topical' },
  { en: 'Clotrimazole cream 1%', ar: 'كريم كلوتريمازول 1%', category: 'topical' },
  { en: 'Silver sulfadiazine cream', ar: 'كريم سلفاديازين الفضة', category: 'topical' },
  { en: 'Calamine lotion', ar: 'لوشن كالامين', category: 'topical' },
  { en: 'Sunscreen SPF 50+', ar: 'واقي شمس SPF 50+', category: 'topical' },

  // Eye / ENT
  { en: 'Tobramycin eye drops', ar: 'قطرة توبراميسين للعين', category: 'ophthalmic' },
  { en: 'Artificial tears', ar: 'دموع اصطناعية', category: 'ophthalmic' },
  { en: 'Ofloxacin ear drops', ar: 'قطرة أوفلوكساسين للأذن', category: 'ent' },
  { en: 'Oxymetazoline nasal spray', ar: 'بخاخ أوكسيميتازولين للأنف', category: 'ent' },
  { en: 'Fluticasone nasal spray', ar: 'بخاخ فلوتيكازون للأنف', category: 'ent' },

  // Muscle relaxant
  { en: 'Methocarbamol 500mg', ar: 'ميثوكاربامول 500 ملجم', category: 'muscle_relaxant' },
  { en: 'Cyclobenzaprine 10mg', ar: 'سيكلوبنزابرين 10 ملجم', category: 'muscle_relaxant' },

  // Vitamins / Supplements
  { en: 'Vitamin C 1000mg', ar: 'فيتامين سي 1000 ملجم', category: 'vitamin' },
  { en: 'Vitamin D3 1000 IU', ar: 'فيتامين د3 1000 وحدة', category: 'vitamin' },
  { en: 'Iron (Ferrous sulfate) 325mg', ar: 'حديد (كبريتات الحديد) 325 ملجم', category: 'vitamin' },
  { en: 'Zinc 50mg', ar: 'زنك 50 ملجم', category: 'vitamin' },
  { en: 'Multivitamin tablet', ar: 'أقراص فيتامينات متعددة', category: 'vitamin' },

  // IV fluids
  { en: 'Normal Saline 0.9% 1L IV', ar: 'محلول ملحي 0.9% لتر وريدي', category: 'iv_fluid' },
  { en: 'Ringer Lactate 1L IV', ar: 'رينجر لاكتيت لتر وريدي', category: 'iv_fluid' },
  { en: 'Dextrose 5% 500ml IV', ar: 'دكستروز 5% 500 مل وريدي', category: 'iv_fluid' },
  { en: 'Dextrose 10% 500ml IV', ar: 'دكستروز 10% 500 مل وريدي', category: 'iv_fluid' },

  // Antifungal
  { en: 'Fluconazole 150mg', ar: 'فلوكونازول 150 ملجم', category: 'antifungal' },
  { en: 'Nystatin oral suspension', ar: 'نيستاتين معلق فموي', category: 'antifungal' },

  // Sedative
  { en: 'Diazepam 5mg', ar: 'ديازيبام 5 ملجم', category: 'sedative' },
  { en: 'Midazolam 5mg IV/IM', ar: 'ميدازولام 5 ملجم وريدي/عضلي', category: 'sedative' },

  // Antiepileptic
  { en: 'Levetiracetam 500mg', ar: 'ليفيتيراسيتام 500 ملجم', category: 'antiepileptic' },
  { en: 'Phenytoin 100mg', ar: 'فينيتوين 100 ملجم', category: 'antiepileptic' },

  // Local anesthetics
  { en: 'Lidocaine 2% injection', ar: 'ليدوكايين 2% حقن', category: 'anesthetic' },
  { en: 'Lidocaine gel 2%', ar: 'جل ليدوكايين 2%', category: 'anesthetic' },
];
