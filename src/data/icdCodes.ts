// Common ICD-10 codes relevant to Hajj medical situations
export const icdCodes = [
  // Heat-related
  { code: 'T67.0', en: 'Heatstroke and sunstroke', ar: 'ضربة شمس وضربة حرارة' },
  { code: 'T67.1', en: 'Heat syncope', ar: 'إغماء حراري' },
  { code: 'T67.2', en: 'Heat cramp', ar: 'تشنج حراري' },
  { code: 'T67.3', en: 'Heat exhaustion, anhydrotic', ar: 'إجهاد حراري بدون تعرق' },
  { code: 'T67.4', en: 'Heat exhaustion due to salt depletion', ar: 'إجهاد حراري بسبب نقص الأملاح' },
  { code: 'T67.5', en: 'Heat exhaustion, unspecified', ar: 'إجهاد حراري غير محدد' },
  { code: 'T67.6', en: 'Heat fatigue, transient', ar: 'إرهاق حراري عابر' },
  { code: 'T67.7', en: 'Heat edema', ar: 'وذمة حرارية' },
  { code: 'T67.9', en: 'Effect of heat and light, unspecified', ar: 'تأثير حرارة وضوء غير محدد' },

  // Stampede / Crush injuries
  { code: 'W52', en: 'Crushed, pushed or stepped on by crowd', ar: 'سحق أو دفع أو دهس من الحشد' },
  { code: 'T14.0', en: 'Superficial injury of unspecified body region', ar: 'إصابة سطحية في منطقة غير محددة' },
  { code: 'T14.1', en: 'Open wound of unspecified body region', ar: 'جرح مفتوح في منطقة غير محددة' },
  { code: 'T79.5', en: 'Traumatic anuria (crush syndrome)', ar: 'انقطاع بول رضحي (متلازمة السحق)' },
  { code: 'S00-S09', en: 'Head injuries', ar: 'إصابات الرأس' },
  { code: 'S20-S29', en: 'Thorax injuries', ar: 'إصابات الصدر' },
  { code: 'S70-S79', en: 'Hip and thigh injuries', ar: 'إصابات الورك والفخذ' },

  // Respiratory
  { code: 'J06.9', en: 'Acute upper respiratory infection', ar: 'التهاب الجهاز التنفسي العلوي الحاد' },
  { code: 'J18.9', en: 'Pneumonia, unspecified', ar: 'التهاب رئوي غير محدد' },
  { code: 'J20.9', en: 'Acute bronchitis, unspecified', ar: 'التهاب قصبات حاد' },
  { code: 'J45.9', en: 'Asthma, unspecified', ar: 'ربو غير محدد' },
  { code: 'J44.1', en: 'COPD with acute exacerbation', ar: 'داء رئوي مزمن مع تفاقم حاد' },
  { code: 'J11.1', en: 'Influenza with respiratory manifestations', ar: 'إنفلونزا مع مظاهر تنفسية' },

  // Gastrointestinal
  { code: 'A09', en: 'Infectious gastroenteritis and colitis', ar: 'التهاب معدي معوي معدي' },
  { code: 'K29.7', en: 'Gastritis, unspecified', ar: 'التهاب معدة غير محدد' },
  { code: 'K52.9', en: 'Noninfective gastroenteritis and colitis', ar: 'التهاب معدي معوي غير معدي' },
  { code: 'R11', en: 'Nausea and vomiting', ar: 'غثيان وتقيؤ' },
  { code: 'K59.1', en: 'Functional diarrhea', ar: 'إسهال وظيفي' },
  { code: 'A04.7', en: 'Enterocolitis due to Clostridium difficile', ar: 'التهاب معوي قولوني' },

  // Cardiovascular
  { code: 'I10', en: 'Essential hypertension', ar: 'ارتفاع ضغط الدم الأساسي' },
  { code: 'I20.9', en: 'Angina pectoris, unspecified', ar: 'ذبحة صدرية غير محددة' },
  { code: 'I21.9', en: 'Acute myocardial infarction', ar: 'احتشاء عضلة القلب الحاد' },
  { code: 'I48.9', en: 'Atrial fibrillation', ar: 'رجفان أذيني' },
  { code: 'I50.9', en: 'Heart failure, unspecified', ar: 'قصور القلب' },
  { code: 'I63.9', en: 'Cerebral infarction', ar: 'احتشاء دماغي' },
  { code: 'I64', en: 'Stroke, not specified', ar: 'سكتة دماغية غير محددة' },

  // Diabetes
  { code: 'E11.9', en: 'Type 2 diabetes without complications', ar: 'سكري النوع الثاني بدون مضاعفات' },
  { code: 'E11.65', en: 'Type 2 diabetes with hyperglycemia', ar: 'سكري النوع الثاني مع ارتفاع سكر' },
  { code: 'E10.9', en: 'Type 1 diabetes without complications', ar: 'سكري النوع الأول بدون مضاعفات' },
  { code: 'E16.2', en: 'Hypoglycemia, unspecified', ar: 'انخفاض سكر الدم' },
  { code: 'E87.0', en: 'Hyperosmolality and hypernatremia', ar: 'فرط أسمولية وفرط صوديوم' },

  // Dehydration
  { code: 'E86.0', en: 'Dehydration', ar: 'جفاف' },
  { code: 'E86.1', en: 'Hypovolemia', ar: 'نقص حجم الدم' },
  { code: 'E87.1', en: 'Hypo-osmolality and hyponatremia', ar: 'نقص أسمولية ونقص صوديوم' },
  { code: 'E87.6', en: 'Hypokalemia', ar: 'نقص البوتاسيوم' },

  // Skin
  { code: 'L55.0', en: 'Sunburn of first degree', ar: 'حروق شمس من الدرجة الأولى' },
  { code: 'L55.1', en: 'Sunburn of second degree', ar: 'حروق شمس من الدرجة الثانية' },
  { code: 'L30.9', en: 'Dermatitis, unspecified', ar: 'التهاب جلد غير محدد' },
  { code: 'B35.3', en: 'Tinea pedis (athlete foot)', ar: 'فطريات القدم' },

  // Musculoskeletal
  { code: 'M54.5', en: 'Low back pain', ar: 'ألم أسفل الظهر' },
  { code: 'M79.3', en: 'Panniculitis, unspecified', ar: 'التهاب النسيج الشحمي' },
  { code: 'M25.5', en: 'Pain in joint', ar: 'ألم المفاصل' },
  { code: 'S93.4', en: 'Sprain of ankle', ar: 'التواء الكاحل' },

  // Fractures
  { code: 'S52.5', en: 'Fracture of lower end of radius', ar: 'كسر نهاية الكعبرة السفلى' },
  { code: 'S72.0', en: 'Fracture of neck of femur', ar: 'كسر عنق الفخذ' },
  { code: 'S82.0', en: 'Fracture of patella', ar: 'كسر الرضفة' },
  { code: 'S42.0', en: 'Fracture of clavicle', ar: 'كسر الترقوة' },

  // Pregnancy
  { code: 'O80', en: 'Single spontaneous delivery', ar: 'ولادة طبيعية' },
  { code: 'O20.0', en: 'Threatened abortion', ar: 'إجهاض مهدد' },
  { code: 'O21.0', en: 'Mild hyperemesis gravidarum', ar: 'قيء حمل خفيف' },
  { code: 'O26.8', en: 'Other pregnancy related conditions', ar: 'حالات أخرى مرتبطة بالحمل' },
  { code: 'O99.0', en: 'Anemia complicating pregnancy', ar: 'فقر دم مصاحب للحمل' },

  // Renal
  { code: 'N39.0', en: 'Urinary tract infection', ar: 'التهاب المسالك البولية' },
  { code: 'N20.0', en: 'Calculus of kidney', ar: 'حصوات الكلى' },
  { code: 'N17.9', en: 'Acute kidney failure', ar: 'فشل كلوي حاد' },

  // Eye
  { code: 'H10.9', en: 'Conjunctivitis, unspecified', ar: 'التهاب ملتحمة' },
  { code: 'H16.9', en: 'Keratitis, unspecified', ar: 'التهاب قرنية' },

  // ENT
  { code: 'H66.9', en: 'Otitis media, unspecified', ar: 'التهاب أذن وسطى' },
  { code: 'J02.9', en: 'Acute pharyngitis', ar: 'التهاب بلعوم حاد' },
  { code: 'J01.9', en: 'Acute sinusitis', ar: 'التهاب جيوب أنفية حاد' },
  { code: 'J03.9', en: 'Acute tonsillitis', ar: 'التهاب لوزتين حاد' },

  // Mental / Psychological
  { code: 'F41.9', en: 'Anxiety disorder, unspecified', ar: 'اضطراب قلق' },
  { code: 'F43.0', en: 'Acute stress reaction', ar: 'رد فعل إجهاد حاد' },
  { code: 'F45.0', en: 'Somatization disorder', ar: 'اضطراب جسدنة' },

  // Meningitis
  { code: 'A39.0', en: 'Meningococcal meningitis', ar: 'التهاب سحايا بالمكورات السحائية' },
  { code: 'G03.9', en: 'Meningitis, unspecified', ar: 'التهاب سحايا غير محدد' },

  // Allergic
  { code: 'T78.2', en: 'Anaphylactic shock, unspecified', ar: 'صدمة تأقية' },
  { code: 'T78.4', en: 'Allergy, unspecified', ar: 'حساسية غير محددة' },
  { code: 'L50.9', en: 'Urticaria, unspecified', ar: 'شرى (أرتيكاريا)' },
  { code: 'J30.4', en: 'Allergic rhinitis, unspecified', ar: 'التهاب أنف تحسسي' },

  // DVT / PE
  { code: 'I26.9', en: 'Pulmonary embolism', ar: 'انصمام رئوي' },
  { code: 'I80.2', en: 'Deep vein thrombosis', ar: 'تخثر وريدي عميق' },

  // Other common
  { code: 'R50.9', en: 'Fever, unspecified', ar: 'حمى غير محددة' },
  { code: 'R51', en: 'Headache', ar: 'صداع' },
  { code: 'R55', en: 'Syncope and collapse', ar: 'إغماء' },
  { code: 'R07.9', en: 'Chest pain, unspecified', ar: 'ألم صدري' },
  { code: 'R10.4', en: 'Abdominal pain, unspecified', ar: 'ألم بطني' },
  { code: 'R42', en: 'Dizziness and giddiness', ar: 'دوخة ودوار' },
  { code: 'R06.0', en: 'Dyspnea', ar: 'ضيق تنفس' },
  { code: 'R00.0', en: 'Tachycardia, unspecified', ar: 'تسارع نبضات القلب' },

  // Dental
  { code: 'K04.7', en: 'Periapical abscess without sinus', ar: 'خراج حول الذروة' },
  { code: 'K08.8', en: 'Other specified disorders of teeth', ar: 'اضطرابات أسنان أخرى' },

  // Bites / Stings
  { code: 'T63.4', en: 'Venom of arthropods', ar: 'لدغة حشرات' },
  { code: 'W57', en: 'Bitten or stung by nonvenomous insect', ar: 'لسعة حشرة غير سامة' },
];
