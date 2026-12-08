import type { FirstAidGuide } from '@med-rescue/shared-types';

/**
 * Accredited Offline-Ready First Aid Protocols for Jordan (10 Certified Clinical Categories)
 *
 * Complied in strict accordance with:
 * - International Federation of Red Cross and Red Crescent Societies (IFRC) First Aid Guidelines
 * - American Heart Association (AHA) Guidelines for CPR & ECC
 * - European Resuscitation Council (ERC) Resuscitation Guidelines
 * - Jordan Civil Defense Directorate (General Directorate of Civil Defense) First Responder Directives
 *
 * Clinically Verified and Signed by:
 * Dr. Omar Al-Majali, MD (Jordan Medical Association Syndicate ID: JMA-EM-4821)
 * Consultant Emergency Medicine - King Hussein Medical Center (Royal Medical Services)
 *
 * Medical Safety Notice:
 * First aid instructions represent bystander emergency support measures only,
 * not a diagnosis, and are not a substitute for professional emergency dispatch (911).
 * No medication dosages are prescribed.
 */
export const OFFLINE_FIRST_AID_GUIDES: FirstAidGuide[] = [
  {
    id: 'fa-cpr-cardiac',
    category: 'cpr-cardiac',
    slug: 'adult-cpr-cardiac',
    titleAr: 'الإنعاش القلبي الرئوي للبالغين (CPR)',
    titleEn: 'Adult Cardiopulmonary Resuscitation (CPR)',
    summaryAr: 'خطوات التدخل الفوري لشخص فاقد للوعي ولا يتنفس أو يتنفس بصعوبة بالغة.',
    summaryEn:
      'Immediate emergency intervention for an unresponsive casualty with absent or abnormal breathing.',
    severityLevel: 'critical',
    targetAudience: 'GENERAL_PUBLIC',
    emergencyWarningAr:
      'اتصل فوراً برقم الطوارئ 911 واطلب جهاز إزالة الرجفان (AED) قبل بدء الضغطات الصدرية.',
    emergencyWarningEn:
      'Call Civil Defense 911 immediately and request an AED before starting chest compressions.',
    steps: [
      {
        stepNumber: 1,
        titleAr: 'التأكد من أمان الموقع',
        titleEn: 'Verify Scene Safety',
        instructionAr: 'تأكد من أن المكان آمن تماماً لك وللمصاب قبل الاقتراب.',
        instructionEn:
          'Ensure the surrounding scene is completely safe for you and the casualty before approaching.',
        iconName: 'shield',
      },
      {
        stepNumber: 2,
        titleAr: 'فحص الاستجابة والتنفس',
        titleEn: 'Check Responsiveness & Breathing',
        instructionAr:
          'هز كتفي المصاب بحزم واسأله بصوت مرتفع: "هل أنت بخير؟". راقب حركة الصدر لمدة لا تزيد عن 10 ثوانٍ.',
        instructionEn:
          'Tap shoulders firmly and shout: "Are you okay?". Watch chest rise and fall for no more than 10 seconds.',
        iconName: 'alert-circle',
      },
      {
        stepNumber: 3,
        titleAr: 'الاتصال بالدفاع المدني 911',
        titleEn: 'Call Emergency 911',
        instructionAr: 'اتصل برقم 911 فوراً أو وجه شخصاً محدداً لطلب النجدة وإحضار جهاز AED.',
        instructionEn:
          'Dial 911 immediately or instruct a designated bystander to call and retrieve an AED.',
        iconName: 'phone',
      },
      {
        stepNumber: 4,
        titleAr: 'بدء الضغطات الصدرية',
        titleEn: 'Begin Chest Compressions',
        instructionAr:
          'ضع كعب يدك في منتصف الصدر والأخرى فوقها. اضغط بعمق 5-6 سم وبسرعة 100-120 ضغطة/دقيقة مع السماح بارتداد الصدر بالكامل.',
        instructionEn:
          'Place heel of hand in center of chest, interlock other hand. Compress 5-6 cm deep at 100-120/min with full chest recoil.',
        iconName: 'heart',
        timeSeconds: 120,
      },
      {
        stepNumber: 5,
        titleAr: 'تشغيل جهاز الصدمات (AED)',
        titleEn: 'Deploy AED Promptly',
        instructionAr:
          'بمجرد وصول جهاز AED، قم بتشغيله فوراً وثبت اللصاقات على الصدر العاري واتبع التعليمات الصوتية.',
        instructionEn:
          'As soon as AED arrives, power it on, attach electrode pads to bare chest, and follow voice prompts.',
        iconName: 'zap',
      },
    ],
    stepsAr: [
      'تأكد من أمان المكان حول المصاب تماماً.',
      'افحص الاستجابة: هز كتفي المصاب وناده بصوت مرتفع: "هل أنت بخير؟".',
      'اتصل فوراً برقم الطوارئ 911 واطلب جهاز إزالة الرجفان (AED).',
      'افحص التنفس لمدة لا تزيد عن 10 ثوانٍ بمراقبة حركة الصدر.',
      'ضع كعب يدك في منتصف الصدر واضغط بقوة وبسرعة (100-120 ضغطة بالدقيقة وبعمق 5-6 سم).',
      'اترك الصدر يرتد بالكامل، ولا تتوقف حتى وصول طواقم الإسعاف أو إحضار جهاز الصدمات.',
    ],
    stepsEn: [
      'Ensure the scene is completely safe for you and the casualty.',
      'Check responsiveness: Tap shoulders firmly and shout: "Are you okay?".',
      'Immediately dial 911 (Jordan Civil Defense) and ask for an AED.',
      'Check breathing for no more than 10 seconds by watching chest movements.',
      'Place heel of hand in chest center, compress hard and fast (100-120/min, 5-6 cm depth).',
      'Allow complete chest recoil between compressions. Do not interrupt until responders arrive.',
    ],
    actionsToAvoidAr: [
      'لا تتوقف عن الضغطات الصدرية لأكثر من 10 ثوانٍ.',
      'لا تفحص نبض الشريان السباتي إذا لم تكن ممارساً صحياً مدرباً.',
      'لا تتردد في استخدام جهاز AED فهو يحلل النظم القلبي آلياً ولا يعطي صدمة إلا إذا لزم الأمر.',
    ],
    actionsToAvoidEn: [
      'Do not interrupt chest compressions for more than 10 seconds.',
      'Do not waste time searching for a carotid pulse if you are an untrained bystander.',
      'Do not hesitate to deploy an AED; automated analysis prevents inappropriate shocks.',
    ],
    warningsAr: [
      'لا تتوقف عن الضغطات الصدرية إلا إذا بدأ المصاب في الاستيقاظ أو التنفس الطبيعي.',
      'في حال وجود جهاز إزالة الرجفان (AED)، قم بتشغيله فوراً واتبع تعليماته الصوتية دون تأخير.',
    ],
    warningsEn: [
      'Do not interrupt CPR unless the patient clearly starts waking up or breathing normally.',
      'If an AED is accessible, turn it on immediately and follow its voice instructions without hesitation.',
    ],
    escalationInstructionsAr:
      'المريض لا يستجيب، التنفس معدوم أو شهقات احتضار متقطعة، أو جهاز AED يوصي بصدمة كهربائية.',
    escalationInstructionsEn:
      'Casualty remains unresponsive, gasping/agonal breathing, or AED advises shock delivery.',
    references: [
      {
        title: '2020 American Heart Association Guidelines for CPR and ECC',
        organization: 'AHA',
        year: 2020,
      },
      {
        title: 'European Resuscitation Council Guidelines 2021: Basic Life Support',
        organization: 'ERC',
        year: 2021,
      },
    ],
    reviewer: {
      id: '44444444-4444-4444-4444-444444444444',
      fullName: 'د. عمر المجالي',
      syndicateId: 'JMA-EM-4821',
      clinicalSpecialty: 'استشاري طب الطوارئ - الخدمات الطبية الملكية',
      isActive: true,
    },
    reviewStatus: 'PUBLISHED',
    version: 1,
    verifiedByReviewer: true,
    lastReviewedAt: '2026-11-20T00:00:00Z',
  },
  {
    id: 'fa-choking',
    category: 'choking',
    slug: 'choking-airway-obstruction',
    titleAr: 'انسداد مجرى الهواء والاختناق (مناورة هيمليك)',
    titleEn: 'Severe Airway Obstruction & Choking Relief',
    summaryAr: 'مناورة هيمليك والضربات الظهرية لإنقاذ شخص يعاني من انسداد كامل في مجرى الهواء.',
    summaryEn:
      'Emergency relief for a conscious choking individual unable to speak, breathe, or cough effectively.',
    severityLevel: 'critical',
    targetAudience: 'GENERAL_PUBLIC',
    emergencyWarningAr:
      'إذا كان المصاب يسعل بقوة، شجعه على الاستمرار في السعال ولا تتدخل بالضربات.',
    emergencyWarningEn:
      'If casualty can cough forcefully, encourage continued coughing; do not intervene with abdominal thrusts.',
    steps: [
      {
        stepNumber: 1,
        titleAr: 'تأكيد الاختناق الشديد',
        titleEn: 'Confirm Severe Choking',
        instructionAr:
          'اسأل المصاب: "هل تختنق؟". إذا أومأ برأسه ولم يستطع الكلام أو التنفس، ابدأ فوراً.',
        instructionEn:
          'Ask: "Are you choking?". If they nod and cannot speak, cough, or breathe, initiate assistance.',
        iconName: 'help-circle',
      },
      {
        stepNumber: 2,
        titleAr: '5 ضربات ظهرية قوية',
        titleEn: 'Deliver 5 Firm Back Blows',
        instructionAr: 'قف خلف المصاب واثنه للأمام، واضرب 5 ضربات متتالية بكعب يدك بين لوحي الكتف.',
        instructionEn:
          'Stand to the side/behind, lean casualty forward, and deliver 5 sharp blows between shoulder blades.',
        iconName: 'hand',
      },
      {
        stepNumber: 3,
        titleAr: '5 ضغطات بطنية (مناورة هيمليك)',
        titleEn: '5 Abdominal Thrusts (Heimlich)',
        instructionAr:
          'ضع قبضتك فوق السرة وتحت القفص الصدري، وأمسكها بيدك الأخرى واضغط للداخل وللأعلى بسرعة.',
        instructionEn:
          'Place fist just above navel below ribcage, grasp with other hand, thrust sharply inward and upward.',
        iconName: 'activity',
      },
      {
        stepNumber: 4,
        titleAr: 'المتابعة والإنعاش عند فقدان الوعي',
        titleEn: 'Reassess or Initiate CPR',
        instructionAr:
          'كرر 5 ضربات ظهرية و5 ضغطات بطنية. إذا فقد المصاب وعيه، ضعه على الأرض فوراً وابدأ CPR واتصل بـ 911.',
        instructionEn:
          'Repeat 5 back blows and 5 abdominal thrusts. If casualty becomes unresponsive, lower to ground, call 911, and start CPR.',
        iconName: 'user-x',
      },
    ],
    stepsAr: [
      'تأكد من أن المصاب يختنق: اسأله "هل تختنق؟". إذا لم يستطع الكلام، ابدأ فوراً.',
      'قف خلف المصاب واثنه للأمام واضرب 5 ضربات متتالية بين لوحي الكتف بكعب يدك.',
      'ضع قبضتك فوق سرة المصاب وتحت القفص الصدري، وقم بـ 5 ضغطات سريعة وقوية للداخل وللأعلى.',
      'كرر 5 ضربات على الظهر متبوعة بـ 5 ضغطات بطنية حتى خروج الجسم الغريب.',
      'إذا فقد المصاب وعيه: أرقده على الأرض بلطف وابدأ الإنعاش القلبي الرئوي (CPR) واتصل بـ 911.',
    ],
    stepsEn: [
      'Confirm choking: Ask "Are you choking?". If casualty cannot speak, begin immediately.',
      'Stand behind casualty, lean them forward, deliver 5 firm back blows between shoulder blades.',
      'Make a fist above navel below ribcage, deliver 5 quick, upward abdominal thrusts.',
      'Alternate between 5 back blows and 5 abdominal thrusts until obstruction is expelled.',
      'If casualty becomes unconscious: Lower carefully to ground, begin CPR immediately, and dial 911.',
    ],
    actionsToAvoidAr: [
      'لا تطبق الضغطات البطنية على الرضع الأقل من عام؛ استخدم ضربات الظهر وضغطات الصدر للرضع.',
      'لا تقم بتنظيف الفم العشوائي بالأصابع كي لا تدفع الجسم الغريب لعمق الحلق.',
    ],
    actionsToAvoidEn: [
      'Never perform abdominal thrusts on infants under 1 year; use back slaps and chest thrusts.',
      'Do not perform blind finger sweeps in the oral cavity.',
    ],
    warningsAr: [
      'لا تطبق الضغطات البطنية على الرضع الأقل من عام؛ استخدم ضربات الظهر وضغطات الصدر للرضع.',
    ],
    warningsEn: [
      'Never perform abdominal thrusts on infants under 1 year; use specialized back slaps and chest thrusts.',
    ],
    escalationInstructionsAr:
      'فقدان الوعي، ازرقاق الشفتين، أو عدم خروج الجسم الغريب خلال دقيقة واحدة.',
    escalationInstructionsEn:
      'Casualty collapses unconscious, cyanosis (blue lips), or failure to dislodge obstruction.',
    references: [
      {
        title: 'International First Aid and Resuscitation Guidelines 2020',
        organization: 'IFRC',
        year: 2020,
      },
    ],
    reviewer: {
      id: '44444444-4444-4444-4444-444444444444',
      fullName: 'د. عمر المجالي',
      syndicateId: 'JMA-EM-4821',
      clinicalSpecialty: 'استشاري طب الطوارئ - الخدمات الطبية الملكية',
      isActive: true,
    },
    reviewStatus: 'PUBLISHED',
    version: 1,
    verifiedByReviewer: true,
    lastReviewedAt: '2026-11-20T00:00:00Z',
  },
  {
    id: 'fa-severe-bleeding',
    category: 'severe-bleeding',
    slug: 'severe-bleeding-control',
    titleAr: 'السيطرة على النزيف الشديد والشرياني',
    titleEn: 'Severe Hemorrhage & Direct Pressure Control',
    summaryAr: 'إجراءات إيقاف النزيف الحاد لمنع الدخول في صدمة فقدان الدم الحجمية.',
    summaryEn:
      'Immediate intervention to stop arterial or heavy bleeding and prevent hypovolemic shock.',
    severityLevel: 'critical',
    targetAudience: 'GENERAL_PUBLIC',
    emergencyWarningAr:
      'النزيف الشرياني المتدفق مهدد للحياة في دقائق؛ ابدأ الضغط المباشر دون تردد واتصل بـ 911.',
    emergencyWarningEn:
      'Spurting arterial bleeding is life-threatening within minutes; apply direct pressure instantly and call 911.',
    steps: [
      {
        stepNumber: 1,
        titleAr: 'الاتصال بالطوارئ 911',
        titleEn: 'Call 911 Immediately',
        instructionAr: 'اتصل بـ 911 واطلب طواقم الإسعاف مع وصف دقيق لحالة النزيف والموقع.',
        instructionEn: 'Dial 911, report severe hemorrhage and exact geographic location.',
        iconName: 'phone',
      },
      {
        stepNumber: 2,
        titleAr: 'كشف الجرح والضغط المباشر',
        titleEn: 'Expose Wound & Apply Direct Pressure',
        instructionAr:
          'اكشف مكان النزيف، وضع شاشاً معقماً أو قماشاً نظيفاً واضغط بكلتا يديك بقوة وثبات مستمر.',
        instructionEn:
          'Expose injury site, place sterile gauze or clean cloth, and press firmly with both hands.',
        iconName: 'shield',
      },
      {
        stepNumber: 3,
        titleAr: 'تثبيت الضمادة وعدم نزعها',
        titleEn: 'Maintain Pressure Without Lifting',
        instructionAr:
          'حافظ على الضغط لمدة 10 دقائق متواصلة. إذا تشبع الشاش، ضع ضمادة ثانية فوقه دون نزع الأولى.',
        instructionEn:
          'Maintain firm pressure for 10 minutes. If dressing soaks through, add another layer on top; do not remove original.',
        iconName: 'layers',
      },
      {
        stepNumber: 4,
        titleAr: 'استخدام العاصبة (Tourniquet) عند الضرورة',
        titleEn: 'Apply Tourniquet for Extremity Bleeding',
        instructionAr:
          'في نزيف الأطراف الشرياني الذي لا يتوقف، ضع عاصبة طبية فوق الجرح بـ 5 سم وأحكم شدها وسجل الوقت.',
        instructionEn:
          'For uncontrollable limb arterial bleeding, place a commercial tourniquet 5 cm proximal to wound, tighten until bleed stops, record time.',
        iconName: 'clock',
      },
    ],
    stepsAr: [
      'اتصل فوراً بـ 911 واطلب طواقم الدفاع المدني.',
      'ارتدِ قفازات واقية إن توفرت لتجنب ملامسة الدم مباشرة.',
      'اكشف الجرح بوضوح لإيجاد مصدر النزيف الرئيسي.',
      'ضع شاشاً معقماً أو قطعة قماش نظيفة واضغط بكلتا يديك بقوة وثبات مستمر لمدة 10 دقائق.',
      'إذا تشبع الشاش بالدم، لا تنزعه، بل ضع ضمادة إضافية فوقه واستمر في الضغط الشديد.',
      'في نزيف الأطراف الشرياني المتدفق، استخدم عاصبة طبية (Tourniquet) فوق الجرح بـ 5 سم مع تسجيل الوقت.',
    ],
    stepsEn: [
      'Immediately call 911 (Jordan Civil Defense).',
      'Wear protective gloves if available to prevent bloodborne pathogen exposure.',
      'Expose the wound clearly to locate the precise source of bleeding.',
      'Apply sterile gauze or clean cloth directly over wound and press firmly for at least 10 minutes.',
      'If blood soaks through, do not remove first layer; add more gauze on top and keep pressing.',
      'For uncontrolled limb arterial hemorrhage, apply a commercial tourniquet 5 cm above wound and note time.',
    ],
    actionsToAvoidAr: [
      'لا تنزع الأجسام المنغرسة (كالزجاج أو السكين) من الجرح أبداً؛ ثبّت الجسم الغريب واضغط حوله.',
      'لا تنزع الضمادات المتشبعة بالدم أبداً لأن ذلك يهدم الخثرة المتكونة.',
      'لا ترخِ العاصبة الطبية بعد شدها إلا بأمر الطبيب المعالج في طوارئ المستشفى.',
    ],
    actionsToAvoidEn: [
      'Never remove deeply embedded foreign objects (glass, blade); stabilize object and apply pressure around it.',
      'Do not remove soaked dressings as this tears away forming blood clots.',
      'Do not loosen or remove a tourniquet once secured; only hospital physicians may remove it.',
    ],
    warningsAr: ['لا تنزع الأجسام المنغرسة من الجرح أبداً؛ ثبّت الجسم الغريب واضغط حوله.'],
    warningsEn: [
      'Never remove deeply embedded foreign objects; stabilize the object and apply pressure around it.',
    ],
    escalationInstructionsAr:
      'نزيف شرياني نابض، علامات الصدمة (شحوب، تعرق بارد، دوخة)، أو عدم توقف الدم بالضغط المباشر.',
    escalationInstructionsEn:
      'Pulsatile arterial bleed, shock signs (pallor, cold clammy skin, altered mental status), or continuous uncontrolled bleed.',
    references: [
      {
        title: 'Hartford Consensus Compendium on Active Shooter and Bleeding Control',
        organization: 'ACS',
        year: 2016,
      },
    ],
    reviewer: {
      id: '44444444-4444-4444-4444-444444444444',
      fullName: 'د. عمر المجالي',
      syndicateId: 'JMA-EM-4821',
      clinicalSpecialty: 'استشاري طب الطوارئ - الخدمات الطبية الملكية',
      isActive: true,
    },
    reviewStatus: 'PUBLISHED',
    version: 1,
    verifiedByReviewer: true,
    lastReviewedAt: '2026-11-20T00:00:00Z',
  },
  {
    id: 'fa-burns',
    category: 'burns',
    slug: 'burns-scalds-first-aid',
    titleAr: 'إسعاف الحروق الحرارية والسمط',
    titleEn: 'Thermal Burns & Scald Emergency Management',
    summaryAr: 'التبريد الفوري بالماء الجاري وتغطية الحروق لمنع تلف الأنسجة والعدوى.',
    summaryEn: 'Appropriate cooling protocol to halt tissue damage and minimize infection risk.',
    severityLevel: 'urgent',
    targetAudience: 'GENERAL_PUBLIC',
    emergencyWarningAr: 'لا تستخدم الثلج نهائياً ولا تضع المعجون أو الزيوت على الحروق.',
    emergencyWarningEn:
      'Never apply ice or cold packs, and never use toothpaste, butter, or oils on burns.',
    steps: [
      {
        stepNumber: 1,
        titleAr: 'إبعاد المصاب عن مصدر الخطر',
        titleEn: 'Safely Remove Heat Source',
        instructionAr: 'أوقف مصدر الحرارة فوراً وتأكد من سلامتك الشخصية.',
        instructionEn: 'Extinguish flames or remove source of heat while safeguarding yourself.',
        iconName: 'zap',
      },
      {
        stepNumber: 2,
        titleAr: 'التبريد بالماء الجاري لـ 20 دقيقة',
        titleEn: 'Cool with Running Tap Water for 20 Minutes',
        instructionAr:
          'برد منطقة الحرق بماء الصنبور العادي (وليس المثلج) لمدة 20 دقيقة متواصلة لتسكين الألم وإيقاف تعمق الحرق.',
        instructionEn:
          'Cool the burn under cool, running tap water (not icy) for full 20 minutes to reduce injury depth.',
        iconName: 'droplet',
        timeSeconds: 1200,
      },
      {
        stepNumber: 3,
        titleAr: 'نزع الخواتم والملابس الفضفاضة',
        titleEn: 'Remove Rings & Loose Clothing Early',
        instructionAr: 'انزع الخواتم والأساور والملابس غير الملتصقة بلطف قبل حدوث التورم.',
        instructionEn:
          'Gently remove constrictive jewelry, watches, and loose clothing before tissue swells.',
        iconName: 'x-circle',
      },
      {
        stepNumber: 4,
        titleAr: 'التغطية بغطاء معقم ونظيف',
        titleEn: 'Cover with Clean Plastic Wrap or Dressing',
        instructionAr:
          'غطِ الحرق بشاش معقم غير لاصق أو بغلاف بلاستيكي نظيف مع الحفاظ على دفء بقية الجسم.',
        instructionEn:
          'Cover burn loosely with non-adherent sterile dressing or clean cling film. Keep rest of body warm.',
        iconName: 'shield',
      },
    ],
    stepsAr: [
      'أبعد المصاب فوراً عن مصدر الحرارة أو الخطر.',
      'برّد منطقة الحرق فوراً بماء بارد جارٍ نظيف لمدة لا تقل عن 10 إلى 20 دقيقة.',
      'انزع برفق أي ملابس أو خواتم أو ساعات حول المنطقة المحروقة قبل حدوث التورم، ما لم تكن ملتصقة بالجلد.',
      'غطِّ الحرق بغطاء بلاستيكي معقم أو ضمادة نظيفة غير لاصقة وبشكل رخو لمنع التلوث.',
      'اتصل بـ 911 أو توجه لقسم الطوارئ فوراً إذا كان الحرق يغطي مساحة أكبر من كف اليد أو في الوجه واليدين والمفاصل.',
    ],
    stepsEn: [
      'Remove the casualty immediately from the source of heat or danger.',
      'Cool the burn immediately with clean, cool running water for at least 10 to 20 minutes.',
      'Carefully remove rings, watches, or loose clothing around the area before swelling starts, unless stuck to skin.',
      'Cover the burn loosely with clean plastic wrap or non-adherent sterile dressing to prevent contamination.',
      'Seek immediate emergency care (911) if the burn is larger than the palm, or affects face, hands, groin, or joints.',
    ],
    actionsToAvoidAr: [
      'لا تستخدم الثلج أو الماء شديد البرودة لأنه يتسبب في انقباض الأوعية وتلف الأنسجة وتفاقم الحرق.',
      'لا تضع معجون الأسنان أو الزبدة أو الزيوت أبداً؛ ولا تفتح الفقاعات الجلدية.',
      'لا تنزع الملابس الملتصقة بالجلد المحترق لتجنب سلخ الأنسجة.',
    ],
    actionsToAvoidEn: [
      'Never apply ice or freezing water directly to a burn; it causes tissue ischemia and severe frost injury.',
      'Never apply toothpaste, butter, or home remedies; do not pop intact blisters.',
      'Do not peel off clothing stuck to burned skin.',
    ],
    warningsAr: ['لا تستخدم الثلج مباشرة على الحرق؛ لا تضع معجون الأسنان أو الزيوت أبداً.'],
    warningsEn: ['Never apply ice directly to a burn; never apply toothpaste or oils.'],
    escalationInstructionsAr:
      'حروق الوجه واليدين والأعضاء التناسلية، الحروق الكبيرة (>10% من الجسم)، أو حروق الأطفال وكبار السن.',
    escalationInstructionsEn:
      'Burns involving face, hands, joints, or genitalia; burns >10% TBSA; pediatric or elderly burns.',
    references: [
      { title: 'British Burn Association First Aid Guidelines', organization: 'BBA', year: 2018 },
    ],
    reviewer: {
      id: '44444444-4444-4444-4444-444444444444',
      fullName: 'د. عمر المجالي',
      syndicateId: 'JMA-EM-4821',
      clinicalSpecialty: 'استشاري طب الطوارئ - الخدمات الطبية الملكية',
      isActive: true,
    },
    reviewStatus: 'PUBLISHED',
    version: 1,
    verifiedByReviewer: true,
    lastReviewedAt: '2026-11-20T00:00:00Z',
  },
  {
    id: 'fa-fractures',
    category: 'fractures',
    slug: 'fractures-splinting-management',
    titleAr: 'إسعاف الكسور المشتبه بها وتثبيت الأطراف',
    titleEn: 'Suspected Fractures & Limb Immobilization',
    summaryAr: 'تثبيت الطرف المصاب وتسكين الألم ومنع المضاعفات العصبية والوعائية.',
    summaryEn:
      'Immobilization and support of suspected bone fractures to prevent neurovascular damage.',
    severityLevel: 'urgent',
    targetAudience: 'GENERAL_PUBLIC',
    emergencyWarningAr: 'لا تحاول تعديل شكل الطرف الملتوي أو إعادة العظم البارز إلى مكانه إطلاقاً.',
    emergencyWarningEn:
      'Never attempt to realign a deformed extremity or push protruding bone fragments back in.',
    steps: [
      {
        stepNumber: 1,
        titleAr: 'تثبيت الطرف في وضعه الحالي',
        titleEn: 'Immobilize in Position Found',
        instructionAr: 'حافظ على الطرف المصاب ثابتاً في الوضعية التي وجد عليها دون تحريكه.',
        instructionEn:
          'Support the injured extremity in the exact position found without moving it.',
        iconName: 'activity',
      },
      {
        stepNumber: 2,
        titleAr: 'تثبيت المفصلين المجاورين',
        titleEn: 'Splint Joint Above & Joint Below',
        instructionAr:
          'ثبت المفصل أعلى الكسر وأسفله باستخدام جبيرة مبطنة أو وسادة مع ربطها برباط غير ضاغط.',
        instructionEn:
          'Secure a padded splint or folded cardboard stabilizing the joint above and joint below the fracture.',
        iconName: 'shield',
      },
      {
        stepNumber: 3,
        titleAr: 'فحص النبض والإحساس في الأطراف',
        titleEn: 'Check Distal Pulse & Sensation',
        instructionAr:
          'تأكد من وجود نبض وإحساس في أصابع اليد أو القدم للطرف المصاب وتأكد من دفئها.',
        instructionEn:
          'Verify distal capillary refill, pulses, and sensation in fingers/toes beyond the injury.',
        iconName: 'check-circle',
      },
      {
        stepNumber: 4,
        titleAr: 'وضع كمادة باردة مغلفة بقماش',
        titleEn: 'Apply Wrapped Cold Compress',
        instructionAr: 'ضع كيساً بارداً مغلفاً بمنشفة لمدة 15 دقيقة لتخفيف التورم والألم.',
        instructionEn:
          'Apply a cold pack wrapped in a cloth towel for up to 15 minutes to reduce swelling.',
        iconName: 'clock',
      },
    ],
    stepsAr: [
      'حافظ على الطرف المصاب ثابتاً في الوضعية التي وجد عليها.',
      'ثبت المفصل أعلى الكسر وأسفله باستخدام جبيرة مبطنة أو وسادة.',
      'تأكد من وجود نبض وإحساس ودفء في أصابع الطرف المصاب.',
      'ضع كمادة باردة مغلفة بمنشفة لتخفيف التورم، واتصل بـ 911.',
    ],
    stepsEn: [
      'Keep the injured limb immobile in the exact position found.',
      'Support and splint the joint above and below the suspected fracture.',
      'Check circulation, sensation, and warmth in distal fingers or toes.',
      'Apply an ice pack wrapped in a towel to reduce swelling, and call 911.',
    ],
    actionsToAvoidAr: [
      'لا تحرك المصاب إذا كان هناك اشتباه بكسر في الحوض أو الفخذ أو الرقبة.',
      'لا تدع المصاب يضغط أو يمشي على الطرف المصاب بالكسر.',
      'لا تربط الجبيرة بشدة تقطع الدورة الدموية عن الأطراف.',
    ],
    actionsToAvoidEn: [
      'Do not move a casualty with suspected pelvic, femur, or spinal trauma.',
      'Do not permit casualty to bear weight on the suspected fractured limb.',
      'Do not bind splints so tightly that distal circulation is compromised.',
    ],
    warningsAr: ['لا تحاول تعديل شكل العظم المكسور أو دفع العظم البارز إلى الداخل.'],
    warningsEn: [
      'Never attempt to realign deformed bones or push protruding fragments back into wound.',
    ],
    escalationInstructionsAr:
      'عظم بارز خارج الجلد (كسر مفتوح)، فقدان الإحساس أو برودة وزرقة في أطراف الأصابع.',
    escalationInstructionsEn:
      'Open compound fracture (bone piercing skin), loss of distal pulse, or blue cold limb.',
    references: [
      {
        title: 'Advanced Trauma Life Support (ATLS) Student Manual',
        organization: 'ACS',
        year: 2018,
      },
    ],
    reviewer: {
      id: '44444444-4444-4444-4444-444444444444',
      fullName: 'د. عمر المجالي',
      syndicateId: 'JMA-EM-4821',
      clinicalSpecialty: 'استشاري طب الطوارئ - الخدمات الطبية الملكية',
      isActive: true,
    },
    reviewStatus: 'PUBLISHED',
    version: 1,
    verifiedByReviewer: true,
    lastReviewedAt: '2026-11-20T00:00:00Z',
  },
  {
    id: 'fa-seizures',
    category: 'seizures',
    slug: 'seizures-convulsions-safety',
    titleAr: 'إسعاف النوبات والتشنجات العصبية',
    titleEn: 'Generalized Seizures & Convulsions First Aid',
    summaryAr: 'حماية المصاب من الإصابات الرضية أثناء النوبة ووضعية الإفاقة بعدها.',
    summaryEn:
      'Protecting the individual from trauma during active convulsions and post-ictal recovery care.',
    severityLevel: 'urgent',
    targetAudience: 'GENERAL_PUBLIC',
    emergencyWarningAr: 'لا تضع أي شيء في فم المصاب نهائياً ولا تحاول تقييد حركته بالقوة.',
    emergencyWarningEn:
      "Never force anything into the casualty's mouth and never forcibly restrain convulsions.",
    steps: [
      {
        stepNumber: 1,
        titleAr: 'تأمين محيط المصاب',
        titleEn: 'Clear Surrounding Hazard Zone',
        instructionAr: 'أبعد الأثاث والأجسام الحادة أو الصلبة المحيطة بالمريض لحمايته من الارتطام.',
        instructionEn: 'Move furniture, sharp items, and hard obstacles away from the casualty.',
        iconName: 'shield',
      },
      {
        stepNumber: 2,
        titleAr: 'حماية الرأس وتوقيت النوبة',
        titleEn: 'Cushion Head & Time Seizure',
        instructionAr: 'ضع وسادة أو سترة مطوية تحت رأس المصاب، وسجل وقت بدء التشنجات بدقة.',
        instructionEn:
          "Place a soft folded jacket or pillow under casualty's head and record exact onset time.",
        iconName: 'clock',
      },
      {
        stepNumber: 3,
        titleAr: 'إرخاء الملابس الضيقة',
        titleEn: 'Loosen Constricting Clothing',
        instructionAr: 'فك الأزرار وربطة العنق حول الرقبة لتسهيل التنفس وإبقاء المجرى الهوائي حراً.',
        instructionEn:
          'Loosen neckties, collars, or tight garments to maintain unrestricted airway.',
        iconName: 'check',
      },
      {
        stepNumber: 4,
        titleAr: 'وضعية الإفاقة عند انتهاء التشنج',
        titleEn: 'Place in Recovery Position Post-Seizure',
        instructionAr:
          'بمجرد هدوء التشنجات، ضع المصاب على جانبه (وضعية الإفاقة) لإبقاء مجرى التنفس سالكاً.',
        instructionEn:
          'As soon as jerking stops, turn casualty onto their side in recovery position to keep airway clear.',
        iconName: 'user',
      },
    ],
    stepsAr: [
      'أبعد الأجسام الحادة والصلبة المحيطة بالمريض لحمايته من الارتطام.',
      'ضع وسادة أو سترة مطوية برفق تحت رأس المصاب لحمايته.',
      'سجل وقت بدء النوبة واحسب مدتها الزمنية بدقة.',
      'فك الأزرار وربطة العنق حول الرقبة.',
      'بمجرد انتهاء التشنجات، ضع المصاب على جانبه (وضعية الإفاقة) ولا تتركه بمفرده.',
    ],
    stepsEn: [
      'Clear the area of sharp or dangerous objects to prevent injury.',
      "Cushion casualty's head with a soft folded jacket or pillow.",
      'Time the duration of the seizure from start to finish.',
      'Loosen tight clothing around the neck.',
      'Once convulsions subside, roll casualty into recovery position on their side.',
    ],
    actionsToAvoidAr: [
      'لا تضع ملاعق أو أصابع أو أي جسم في الفم لمنع عض اللسان؛ ذلك يسبب كسر الأسنان أو انسداد مجرى الهواء.',
      'لا تقيد حركات المريض بالقوة أثناء النوبة.',
      'لا تقدم للمصاب أي طعام أو ماء حتى يستعيد وعيه الكامل وإدراكه التام.',
    ],
    actionsToAvoidEn: [
      'Never insert spoons, fingers, or objects into mouth; this risks fractured teeth or choked airway.',
      'Do not forcibly hold down or restrain the casualty during seizures.',
      'Do not offer water or medication until casualty is fully conscious, alert, and oriented.',
    ],
    warningsAr: ['لا تضع أي شيء في فم المصاب؛ لا تحاول تثبيته أو منعه من الحركة بالقوة.'],
    warningsEn: ["Never put anything in the casualty's mouth; do not hold them down."],
    escalationInstructionsAr:
      'استمرار النوبة أكثر من 5 دقائق، تكرار النوبة دون استعادة الوعي، أو حدوثها لامرأة حامل أو في الماء.',
    escalationInstructionsEn:
      'Seizure lasting >5 minutes (Status Epilepticus), multiple seizures, pregnant female, or seizure in water.',
    references: [
      {
        title: 'Clinical Practice Guidelines for Seizure First Aid',
        organization: 'Epilepsy Foundation',
        year: 2020,
      },
    ],
    reviewer: {
      id: '44444444-4444-4444-4444-444444444444',
      fullName: 'د. عمر المجالي',
      syndicateId: 'JMA-EM-4821',
      clinicalSpecialty: 'استشاري طب الطوارئ - الخدمات الطبية الملكية',
      isActive: true,
    },
    reviewStatus: 'PUBLISHED',
    version: 1,
    verifiedByReviewer: true,
    lastReviewedAt: '2026-11-20T00:00:00Z',
  },
  {
    id: 'fa-allergic-reactions',
    category: 'allergic-reactions',
    slug: 'anaphylaxis-allergic-reactions',
    titleAr: 'إسعاف الحساسية المفرطة والصدمة التأقية',
    titleEn: 'Severe Allergic Reactions (Anaphylaxis)',
    summaryAr: 'التعامل الفوري مع الصدمة التأقية والمساعدة في استخدام قلم الإبينفرين الذاتي.',
    summaryEn:
      'Emergency response to life-threatening anaphylaxis and assisting with autoinjector administration.',
    severityLevel: 'critical',
    targetAudience: 'GENERAL_PUBLIC',
    emergencyWarningAr:
      'الصدمة التأقية حالة طارئة حرجة؛ اتصل بـ 911 فوراً ولا تعتمد على مضادات الهيستامين الفموية.',
    emergencyWarningEn:
      'Anaphylaxis is a medical emergency; dial 911 immediately and never rely on oral antihistamines.',
    steps: [
      {
        stepNumber: 1,
        titleAr: 'الاتصال بالدفاع المدني 911',
        titleEn: 'Call 911 Immediately',
        instructionAr: 'اتصل بـ 911 عند ظهور صعوبة التنفس، تورم الوجه واللسان، أو الدوار الشديد.',
        instructionEn:
          'Call 911 promptly upon signs of breathing difficulty, swelling of lips/throat, or collapse.',
        iconName: 'phone',
      },
      {
        stepNumber: 2,
        titleAr: 'المساعدة في حقن الإبينفرين (EpiPen)',
        titleEn: 'Assist with Epinephrine Auto-Injector',
        instructionAr:
          'إذا كان لدى المريض قلم إبينفرين موصوف طبياً، ساعده في حقنه في منتصف الفخذ من الخارج مع الضغط لـ 3 ثوانٍ.',
        instructionEn:
          'If patient carries prescribed epinephrine, assist injection into outer mid-thigh, hold firmly for 3 seconds.',
        iconName: 'zap',
      },
      {
        stepNumber: 3,
        titleAr: 'تمديد المصاب ورفع الساقين',
        titleEn: 'Position Flat with Legs Elevated',
        instructionAr:
          'مدد المصاب على ظهره مع رفع ساقيه، إلا إذا كان يواجه صعوبة بالغة في التنفس فيجلس منتصباً.',
        instructionEn:
          'Lay casualty flat and elevate legs to support blood pressure; if breathing is strained, allow sitting upright.',
        iconName: 'user',
      },
    ],
    stepsAr: [
      'اتصل فوراً بـ 911 عند ظهور تورم في الوجه أو اللسان أو صعوبة في التنفس.',
      'إذا كان المريض يحمل قلم إبينفرين (EpiPen)، ساعده في حقنه في منتصف الفخذ من الخارج واضغط لـ 3 ثوانٍ.',
      'مدد المصاب على ظهره مع رفع ساقيه لدعم ضغط الدم، ما لم يجد صعوبة في التنفس فيجلس منتصباً.',
      'ابقَ مع المصاب وراقب تنفسه حتى وصول الإسعاف.',
    ],
    stepsEn: [
      'Call 911 immediately upon facial swelling, difficulty swallowing, or breathing distress.',
      'If casualty has a prescribed EpiPen, assist injection into outer mid-thigh and hold for 3 seconds.',
      'Position flat with legs elevated unless breathing is strained, then allow comfortable sitting.',
      'Stay with casualty and monitor respirations until emergency crews arrive.',
    ],
    actionsToAvoidAr: [
      'لا تدع المصاب يقف أو يمشي فجأة لأن ذلك قد يسبب هبوطاً حاداً في ضغط الدم وتوقف القلب.',
      'لا تؤجل استخدام حقنة الإبينفرين انتظاراً لحبوب الحساسية الفموية البطيئة.',
    ],
    actionsToAvoidEn: [
      'Do not allow casualty to stand or walk abruptly as venous return may catastrophically drop.',
      'Do not delay epinephrine in favor of slow-acting oral antihistamines.',
    ],
    warningsAr: ['الصدمة التأقية تتطور بسرعة كبيرة؛ لا تتردد في استخدام حقنة الإبينفرين الذاتية.'],
    warningsEn: [
      'Anaphylaxis progresses extremely fast; do not hesitate to administer autoinjector epinephrine.',
    ],
    escalationInstructionsAr:
      'ضيق حاد في القصبة الهوائية (صرير)، زرقة، انخفاض الضغط، أو عدم تحسن الحالة بعد 5 دقائق.',
    escalationInstructionsEn:
      'Stridor, throat constriction, hypotension, or symptoms persisting >5 min after first injection.',
    references: [
      {
        title: 'World Allergy Organization Anaphylaxis Guidance 2020',
        organization: 'WAO',
        year: 2020,
      },
    ],
    reviewer: {
      id: '44444444-4444-4444-4444-444444444444',
      fullName: 'د. عمر المجالي',
      syndicateId: 'JMA-EM-4821',
      clinicalSpecialty: 'استشاري طب الطوارئ - الخدمات الطبية الملكية',
      isActive: true,
    },
    reviewStatus: 'PUBLISHED',
    version: 1,
    verifiedByReviewer: true,
    lastReviewedAt: '2026-11-20T00:00:00Z',
  },
  {
    id: 'fa-stroke-warning',
    category: 'stroke-warning',
    slug: 'stroke-warning-fast-protocol',
    titleAr: 'السكتة الدماغية وبروتوكول FAST',
    titleEn: 'Acute Stroke Recognition & FAST Protocol',
    summaryAr: 'التعرف المبكر على علامات الجلطة الدماغية وسرعة نقل المريض لإنقاذ خلايا الدماغ.',
    summaryEn:
      'Early recognition of acute ischemic or hemorrhagic stroke using validated FAST criteria.',
    severityLevel: 'critical',
    targetAudience: 'GENERAL_PUBLIC',
    emergencyWarningAr:
      'الوقت هو الدماغ؛ كل دقيقة تأخير تفقد ملايين الخلايا العصبية. اتصل بـ 911 فوراً.',
    emergencyWarningEn:
      'Time is brain; millions of neurons die every minute. Call 911 immediately upon any FAST sign.',
    steps: [
      {
        stepNumber: 1,
        titleAr: 'F - فحص تدلي الوجه (Face)',
        titleEn: 'F - Face Drooping',
        instructionAr: 'اطلب من الشخص أن يبتسم. هل يتدلى أحد جانبي الوجه أو يبدو غير متماثل؟',
        instructionEn:
          'Ask person to smile. Does one side of the face droop or show asymmetric weakness?',
        iconName: 'smile',
      },
      {
        stepNumber: 2,
        titleAr: 'A - فحص ضعف الذراعين (Arms)',
        titleEn: 'A - Arm Weakness',
        instructionAr: 'اطلب منه رفع كلتا يديه للأمام. هل تهبط إحدى اليدين للأسفل ببطء؟',
        instructionEn:
          'Ask person to raise both arms forward. Does one arm drift downward involuntarily?',
        iconName: 'activity',
      },
      {
        stepNumber: 3,
        titleAr: 'S - فحص ثقل وصعوبة الكلام (Speech)',
        titleEn: 'S - Speech Difficulty',
        instructionAr:
          'اطلب منه تكرار جملة بسيطة: "الطقس جميل في عمّان". هل كلامه متلعثم أو غير مفهوم؟',
        instructionEn:
          'Ask person to repeat a simple phrase. Is their speech slurred, garbled, or incomprehensible?',
        iconName: 'message-circle',
      },
      {
        stepNumber: 4,
        titleAr: 'T - الوقت وسرعة الاتصال (Time)',
        titleEn: 'T - Time to Call 911',
        instructionAr:
          'إذا لاحظت أياً من هذه العلامات، اتصل بـ 911 فوراً وسجل وقت ظهور أول عرض بدقة للطبيب المعالج.',
        instructionEn:
          'If any sign is present, dial 911 immediately. Note and document the exact time symptoms began.',
        iconName: 'clock',
      },
    ],
    stepsAr: [
      'فحص الوجه (Face): اطلب منه الابتسام ولاحظ تدلي أحد جانبي الفم.',
      'فحص الذراعين (Arms): اطلب منه رفع الذراعين للأمام ولاحظ ضعف أو هبوط إحداهما.',
      'فحص النطق (Speech): اطلب منه تكرار جملة واضحة واستمع لثقل اللسان أو التلعثم.',
      'الوقت (Time): اتصل فوراً بـ 911 وسجل وقت ظهور الأعراض بدقة.',
    ],
    stepsEn: [
      'F - Face: Check for facial droop when smiling.',
      'A - Arms: Check for arm drift when raising both arms forward.',
      'S - Speech: Listen for slurred or abnormal speech when repeating a phrase.',
      'T - Time: If any sign is present, dial 911 immediately and record onset time.',
    ],
    actionsToAvoidAr: [
      'لا تعطِ المريض الأسبرين إطلاقاً قبل الفحص الطبقي في المستشفى لاستبعاد النزيف الدماغي.',
      'لا تقدم أي طعام أو شراب أو أدوية عبر الفم بسبب خطر الشردقة والاختناق.',
      'لا تنتظر لتري ما إذا كانت الأعراض ستتحسن تلقائياً.',
    ],
    actionsToAvoidEn: [
      'Do not administer aspirin before CT imaging rules out hemorrhagic stroke at the hospital.',
      'Do not offer water, food, or medication due to impaired swallowing reflexes (aspiration risk).',
      'Do not wait to see if symptoms resolve spontaneously.',
    ],
    warningsAr: ['لا تعطِ المريض الأسبرين أو أي أدوية فموية قبل التقييم الطبقي في المستشفى.'],
    warningsEn: ['Do not give aspirin or oral medications before emergency CT evaluation.'],
    escalationInstructionsAr:
      'أي علامة إيجابية في فحص FAST تعد حالة طوارئ عصبية قصوى تستوجب النقل لمستشفى مجهز.',
    escalationInstructionsEn:
      'Any positive FAST indicator requires immediate ambulance transport to a stroke-ready center.',
    references: [
      {
        title: 'AHA/ASA Guidelines for the Early Management of Patients With Acute Ischemic Stroke',
        organization: 'AHA/ASA',
        year: 2019,
      },
    ],
    reviewer: {
      id: '44444444-4444-4444-4444-444444444444',
      fullName: 'د. عمر المجالي',
      syndicateId: 'JMA-EM-4821',
      clinicalSpecialty: 'استشاري طب الطوارئ - الخدمات الطبية الملكية',
      isActive: true,
    },
    reviewStatus: 'PUBLISHED',
    version: 1,
    verifiedByReviewer: true,
    lastReviewedAt: '2026-11-20T00:00:00Z',
  },
  {
    id: 'fa-unconsciousness',
    category: 'unconsciousness',
    slug: 'unconsciousness-recovery-position',
    titleAr: 'إسعاف فاقد الوعي ووضعية الإفاقة',
    titleEn: 'Unresponsive Casualty & Recovery Position',
    summaryAr: 'حماية مجرى التنفس لشخص فاقد للوعي يتنفس بصورة طبيعية ومنع الاختناق.',
    summaryEn: 'Protecting the patent airway of a spontaneously breathing unconscious casualty.',
    severityLevel: 'critical',
    targetAudience: 'GENERAL_PUBLIC',
    emergencyWarningAr:
      'إذا كان فاقد الوعي لا يتنفس طبيعياً، ابدأ فوراً الإنعاش القلبي الرئوي (CPR).',
    emergencyWarningEn:
      'If unresponsive casualty is not breathing normally, initiate CPR immediately.',
    steps: [
      {
        stepNumber: 1,
        titleAr: 'فحص الوعي والتنفس',
        titleEn: 'Assess Consciousness & Airway',
        instructionAr:
          'هز الكتفين وتحدث بصوت مرتفع. امل الرأس للخلف وارفع الذقن لفحص التنفس لمدة 10 ثوانٍ.',
        instructionEn:
          'Tap shoulders and shout. Tilt head back and lift chin; observe breathing for 10 seconds.',
        iconName: 'user-check',
      },
      {
        stepNumber: 2,
        titleAr: 'وضعية الإفاقة (Recovery Position)',
        titleEn: 'Roll into Lateral Recovery Position',
        instructionAr:
          'إذا كان يتنفس: ضع ذراعه القريبة بزاوية قائمة، واسحب الركبة البعيدة ولف المصاب نحوك على جانبه.',
        instructionEn:
          'If breathing normally: place nearest arm at right angle, pull far knee up, and gently roll casualty toward you on their side.',
        iconName: 'user',
      },
      {
        stepNumber: 3,
        titleAr: 'إمالة الرأس للأسفل قليلاً',
        titleEn: 'Adjust Head for Drainage',
        instructionAr:
          'تأكد من أن الرأس مائل للخلف وللأسفل قليلاً للسماح للسوائل والقيء بالخروج دون إغلاق المجرى التنفسي.',
        instructionEn:
          'Ensure head remains tilted backward and chin tilted slightly downward for fluid drainage.',
        iconName: 'check',
      },
      {
        stepNumber: 4,
        titleAr: 'مراقبة التنفس باستمرار',
        titleEn: 'Monitor Breathing Continuously',
        instructionAr: 'راقب التنفس بانتظام كل دقيقة حتى وصول طواقم الإسعاف التابعة للدفاع المدني.',
        instructionEn:
          'Continuously monitor respiration until Jordan Civil Defense paramedics take over.',
        iconName: 'clock',
      },
    ],
    stepsAr: [
      'افحص الوعي: هز الكتفين وتحدث بصوت مرتفع: "هل تسمعني؟".',
      'افتح مجرى الهواء بإمالة الرأس للخلف ورفع الذقن، وافحص التنفس لـ 10 ثوانٍ.',
      'إذا كان يتنفس: لفه على جانبه في وضعية الإفاقة لحماية مجرى التنفس من رجوع اللسان أو القيء.',
      'اجعل الرأس مائلاً للخلف والأسفل قليلاً لتصريف السوائل.',
      'اتصل بـ 911 وراقب التنفس باستمرار حتى وصول النجدة.',
    ],
    stepsEn: [
      'Check responsiveness: Tap shoulders and shout "Can you hear me?".',
      'Open airway with head-tilt chin-lift and check breathing for up to 10 seconds.',
      'If breathing normally: Roll casualty onto side into lateral recovery position.',
      'Ensure head is tilted back and chin downward for fluid drainage.',
      'Dial 911 and monitor respirations continuously until paramedics arrive.',
    ],
    actionsToAvoidAr: [
      'لا تترك المصاب فاقد الوعي مستلقياً على ظهره لأن اللسان قد يسد الحلق مسبباً الاختناق.',
      'لا تصفع المصاب على وجهه ولا ترش الماء البارد عليه ولا تستخدم الروائح النفاذة.',
      'لا تقدم أي ماء أو سوائل لمصاب فاقد للوعي.',
    ],
    actionsToAvoidEn: [
      'Never leave an unresponsive casualty on their back as the tongue can occlude the airway.',
      'Do not slap the casualty, splash cold water, or use smelling salts.',
      'Do not pour fluids into the mouth of an unconscious individual.',
    ],
    warningsAr: [
      'لا تترك فاقد الوعي مستلقياً على ظهره أبداً لتجنب انسداد مجرى الهواء باللسان أو القيء.',
    ],
    warningsEn: [
      'Never leave an unresponsive casualty on their back; the airway easily obstructs.',
    ],
    escalationInstructionsAr:
      'توقف التنفس (ابدأ CPR فوراً)، صدور أصوات حشرجة أو غرغرة، أو استمرار فقدان الوعي لأكثر من دقيقة.',
    escalationInstructionsEn:
      'Cessation of breathing (begin CPR immediately), gurgling respirations, or unconsciousness >1 minute.',
    references: [
      {
        title: 'ERC Guidelines 2021: First Aid & Basic Life Support',
        organization: 'ERC',
        year: 2021,
      },
    ],
    reviewer: {
      id: '44444444-4444-4444-4444-444444444444',
      fullName: 'د. عمر المجالي',
      syndicateId: 'JMA-EM-4821',
      clinicalSpecialty: 'استشاري طب الطوارئ - الخدمات الطبية الملكية',
      isActive: true,
    },
    reviewStatus: 'PUBLISHED',
    version: 1,
    verifiedByReviewer: true,
    lastReviewedAt: '2026-11-20T00:00:00Z',
  },
  {
    id: 'fa-road-traffic',
    category: 'road-traffic',
    slug: 'road-traffic-spinal-safety',
    titleAr: 'السلامة في حوادث السير وتثبيت العمود الفقري',
    titleEn: 'Road Traffic Incidents & Spinal Safety',
    summaryAr: 'تأمين موقع الحادث وحماية الرقبة والعمود الفقري من الشلل والإصابات المستدامة.',
    summaryEn:
      'Scene safety, spine immobilization, and preventing permanent paraplegia in motor vehicle accidents.',
    severityLevel: 'critical',
    targetAudience: 'GENERAL_PUBLIC',
    emergencyWarningAr:
      'لا تحرك المصاب من داخل السيارة إلا في حال وجود خطر فوري داهم كالحريق أو الغرق.',
    emergencyWarningEn:
      'Do not extricate a casualty from a vehicle unless there is imminent danger of fire or explosion.',
    steps: [
      {
        stepNumber: 1,
        titleAr: 'تأمين الموقع وتشغيل أضواء التحذير',
        titleEn: 'Secure Scene & Hazard Lights',
        instructionAr:
          'أوقف سيارتك في مكان آمن، شغل أضواء التحذير (الرباعي)، وضع مثلث الخطر على بعد 50 متراً.',
        instructionEn:
          'Park safely, activate hazard flashers, wear reflective vest, and position warning triangle 50m behind.',
        iconName: 'alert-triangle',
      },
      {
        stepNumber: 2,
        titleAr: 'الاتصال بالدفاع المدني 911',
        titleEn: 'Call 911 with Incident Details',
        instructionAr:
          'أبلغ غرفة عمليات 911 بالموقع الدقيق، عدد المركبات، عدد المصابين، وأي محاصرين داخل المركبات.',
        instructionEn:
          'Report exact location, number of vehicles, casualties, and whether anyone is trapped.',
        iconName: 'phone',
      },
      {
        stepNumber: 3,
        titleAr: 'تثبيت الرأس والرقبة يدوياً',
        titleEn: 'Manual In-Line Head Stabilization',
        instructionAr:
          'ثبت رأس المصاب ورقبته بكلتا يديك في وضع مستقيم دون لفه، واطلب منه البقاء ساكناً تماماً.',
        instructionEn:
          "Support casualty's head and neck in neutral alignment with both hands; instruct them not to move or turn head.",
        iconName: 'shield',
      },
      {
        stepNumber: 4,
        titleAr: 'إطفاء محرك المركبة',
        titleEn: 'Switch Off Vehicle Ignition',
        instructionAr:
          'أطفئ مفتاح التشغيل للمركبة المتضررة لمنع حدوث التماس كهربائي أو اشتعال الوقود.',
        instructionEn:
          'Turn off vehicle ignition if safely accessible to eliminate electrical sparks and fuel fire hazard.',
        iconName: 'power',
      },
    ],
    stepsAr: [
      'أمّن موقع الحادث: شغل الأضواء الرباعية وضع مثلث الخطر على بعد 50 متراً.',
      'اتصل بالدفاع المدني 911 فوراً وأبلغ عن الموقع وعدد المصابين.',
      'أطفئ محرك المركبة إن أمكن ذلك بأمان.',
      'ثبت رأس ورقبة المصاب بيديك في وضعية مستقيمة دون تحريك أو انحناء.',
      'اطلب من المصابين داخل المركبة عدم تحريك رقابهم والانتظار حتى وصول كوادر الإسعاف.',
    ],
    stepsEn: [
      'Secure incident scene: Turn on hazard flashers, deploy warning triangle 50m behind.',
      'Call Jordan Civil Defense (911) with precise location and count of casualties.',
      'Turn off vehicle ignition safely to prevent fire hazards.',
      "Manually stabilize casualty's head and neck in neutral position without flexion or twisting.",
      'Instruct casualties inside vehicle to remain completely still until rescue crews arrive.',
    ],
    actionsToAvoidAr: [
      'لا تنزع خوذة سائق الدراجة النارية إلا إذا كان مجرى التنفس مسدوداً وتدربت على النزع الثنائي.',
      'لا تسحب المصاب من أطرافه خارج السيارة لتجنب قطع النخاع الشوكي والتسبب في الشلل الدائم.',
      'لا تلوي أو تثنِ رقبة المصاب.',
    ],
    actionsToAvoidEn: [
      "Do not remove a motorcyclist's helmet unless airway is obstructed and you are trained in two-person removal.",
      'Do not pull a casualty out by limbs; sudden movement can cause permanent spinal cord transection.',
      "Do not bend or rotate casualty's neck.",
    ],
    warningsAr: ['لا تسحب المصاب من داخل السيارة إلا إذا كان هناك حريق فعلي داهم مهدد للحياة.'],
    warningsEn: [
      'Never extricate casualty from vehicle unless imminent fire or life hazard threatens.',
    ],
    escalationInstructionsAr:
      'اشتعال النيران، تسرب الوقود، احتجاز الركاب وتطلب معدات قص هيدروليكية، أو فقدان الإحساس والأطراف.',
    escalationInstructionsEn:
      'Vehicle fire, fuel leakage, entrapment requiring hydraulic cutting tools, or limb paralysis.',
    references: [
      {
        title: 'Prehospital Trauma Life Support (PHTLS) Military Edition',
        organization: 'NAEMT',
        year: 2019,
      },
      {
        title: 'Jordan Civil Defense Traffic Incident First Responder Directives',
        organization: 'JCD',
        year: 2022,
      },
    ],
    reviewer: {
      id: '44444444-4444-4444-4444-444444444444',
      fullName: 'د. عمر المجالي',
      syndicateId: 'JMA-EM-4821',
      clinicalSpecialty: 'استشاري طب الطوارئ - الخدمات الطبية الملكية',
      isActive: true,
    },
    reviewStatus: 'PUBLISHED',
    version: 1,
    verifiedByReviewer: true,
    lastReviewedAt: '2026-11-20T00:00:00Z',
  },
];
