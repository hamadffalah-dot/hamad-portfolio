/* Anonymized demonstration data — Learner-NN / Teacher-NN only, zero real names. */
window.HUB_DATA = (function(){

  // ---- Stage 1: cohort generation (deterministic pseudo-random, no Math.random so output is stable) ----
  var SKILLS = ["reading","writing","dictation","vocab","listening"];
  var SKILL_LABEL = {
    reading:{ar:"القراءة",en:"Reading"},
    writing:{ar:"الكتابة",en:"Writing"},
    dictation:{ar:"الإملاء",en:"Spelling & Dictation"},
    vocab:{ar:"المفردات والقواعد",en:"Vocabulary & Grammar"},
    listening:{ar:"الاستماع والمحادثة",en:"Listening & Speaking"}
  };
  var STAGES = ["primary","intermediate","secondary"];
  var STAGE_LABEL = {
    primary:{ar:"ابتدائي 3-5",en:"Primary 3-5"},
    intermediate:{ar:"متوسط 6-9",en:"Intermediate 6-9"},
    secondary:{ar:"ثانوي 10-12",en:"Secondary 10-12"}
  };

  function seeded(n){ var x = Math.sin(n*999.7)*10000; return x-Math.floor(x); }

  var learners=[];
  for(var i=1;i<=30;i++){
    var stage = STAGES[Math.floor((i-1)/10)];
    var scores={};
    SKILLS.forEach(function(sk,si){
      var base = 40+seeded(i*7+si*3)*58; // 40-98
      scores[sk]=Math.round(base);
    });
    var avg = Math.round(SKILLS.reduce(function(a,sk){return a+scores[sk];},0)/SKILLS.length);
    var tier = avg<60?1:(avg<82?2:3);
    learners.push({id:"Learner-"+String(i).padStart(2,"0"),stage:stage,scores:scores,avg:avg,tier:tier});
  }

  var teachers=[1,2,3,4,5,6].map(function(n){
    return {
      id:"Teacher-"+String(n).padStart(2,"0"),
      present:true,
      lessonPlan:"verified",
      media:["projector","whiteboard-kit"],
      period:n
    };
  });

  var TIER_LABEL={
    1:{ar:"الفئة 1 — علاجي / يحتاج دعماً",en:"Tier 1 — Struggling / Remedial"},
    2:{ar:"الفئة 2 — متمكّن / أساسي",en:"Tier 2 — On-Track / Core"},
    3:{ar:"الفئة 3 — متفوّق / إثرائي",en:"Tier 3 — Strong / Elite Enrichment"}
  };

  var TIER_PLAN={
    1:{ar:"خطة علاجية: جلسات إملاء يومية قصيرة (10 دقائق)، بطاقات مفردات مصوّرة، إعادة شرح فردية للقاعدة قبل كل اختبار قصير.",
       en:"Remedial plan: short daily dictation drills (10 min), picture vocabulary cards, one-on-one re-teaching of the rule before every quiz."},
    2:{ar:"خطة أساسية: تدريب أسبوعي على نموذج امتحان مصغّر، مراجعة مركزة على نقاط الضعف الفردية من السجل.",
       en:"Core plan: weekly mini-exam-style practice, targeted review of each learner's individual weak points from the record."},
    3:{ar:"خطة إثرائية: نصوص قراءة أعلى من مستوى الصف، مشاريع كتابة إبداعية حرة، تكليفهم بمساعدة زملائهم في الفئة 1.",
       en:"Enrichment plan: above-grade-level reading texts, free creative-writing projects, peer-tutoring assignments supporting Tier 1 learners."}
  };

  var OBS_DOMAINS=[
    {id:"objectives",ar:"الأهداف والمحاذاة مع خطة الدرس",en:"Lesson Objectives & Plan Alignment"},
    {id:"literacy",ar:"تدريس القراءة ومهارات اللغة",en:"Reading & Literacy Instruction"},
    {id:"differentiation",ar:"التمايز بين المستويات",en:"Differentiation"},
    {id:"assessment",ar:"التقييم التكويني ومراجعة الإملاء",en:"Formative Assessment & Dictation Checks"},
    {id:"media",ar:"توظيف الوسائط التعليمية",en:"Media Integration"}
  ];
  var OBS_LEVELS=[
    {v:1,ar:"ناشئ",en:"Developing"},
    {v:2,ar:"ماهر",en:"Proficient"},
    {v:3,ar:"متمكن",en:"Accomplished"},
    {v:4,ar:"مثالي",en:"Exemplary"}
  ];

  var FRAMEWORKS=["moe","ccss","igcse"];
  var FRAMEWORK_LABEL={moe:{ar:"منهج وزارة التربية الكويتية",en:"Kuwait MOE English"},ccss:{ar:"Common Core ELA",en:"Common Core ELA"},igcse:{ar:"IGCSE / EYFS / KS3 البريطاني",en:"British IGCSE-EYFS-KS3"}};

  var PACING=[
    {week:1,grade:"Grade 6 — Unit 1",moe:"MOE-E6-U1.2",ccss:"RL.6.1 / W.6.3",igcse:"0510-R2",dictation:"Short vowels + high-frequency words",media:"Flashcards + audio",tier:"Tier1: picture cards · Tier2: core drill · Tier3: creative extension",followup:"done"},
    {week:2,grade:"Grade 6 — Unit 1",moe:"MOE-E6-U1.3",ccss:"L.6.4 / RI.6.2",igcse:"0510-R3",dictation:"Consonant blends",media:"Interactive slides",tier:"Tier1: re-teach blends · Tier2: mixed set · Tier3: peer tutoring",followup:"done"},
    {week:3,grade:"Grade 7 — Unit 2",moe:"MOE-E7-U2.1",ccss:"W.7.1",igcse:"0510-W1",dictation:"Silent letters",media:"Video clip + worksheet",tier:"Tier1: audio-paired drill · Tier2: timed quiz · Tier3: essay draft",followup:"pending"},
    {week:4,grade:"Grade 8 — Unit 1",moe:"MOE-E8-U1.4",ccss:"RI.8.3",igcse:"0510-R4",dictation:"Compound words",media:"Whiteboard mind map",tier:"Tier1: guided reading · Tier2: independent reading · Tier3: literature circle",followup:"in-progress"},
    {week:5,grade:"Grade 9 — Unit 2",moe:"MOE-E9-U2.2",ccss:"W.9-10.2",igcse:"0510-W2",dictation:"Homophones",media:"Google Slides",tier:"Tier1: sentence frames · Tier2: paragraph task · Tier3: argumentative essay",followup:"done"},
    {week:6,grade:"Grade 10 — Unit 1",moe:"MOE-E10-U1.1",ccss:"RL.9-10.2",igcse:"0500-R1",dictation:"Academic vocabulary set 1",media:"Poetry audio recording",tier:"Tier1: glossary support · Tier2: theme analysis · Tier3: comparative essay",followup:"pending"}
  ];

  var EXAM_MATRIX=[
    {row:"vocab",ar:"المفردات والقواعد",en:"Vocabulary & Grammar",dictation:"✓ weekly",formative:"✓",mock:"✓",summative:"✓"},
    {row:"grammar",ar:"القواعد التركيبية",en:"Sentence Grammar",dictation:"—",formative:"✓",mock:"✓",summative:"✓"},
    {row:"reading",ar:"القراءة",en:"Reading",dictation:"—",formative:"✓",mock:"✓",summative:"✓"},
    {row:"writing",ar:"الكتابة",en:"Writing",dictation:"—",formative:"✓",mock:"✓",summative:"✓"}
  ];

  var SOP_CHECKLISTS=[
    {id:"attendance",ar:"متابعة الحضور الصباحي والتغطية والتحقق من خطط الدروس",en:"Morning Attendance/Substitution/Lesson-Plan Verification",
     items:[
      {ar:"تسجيل حضور/غياب جميع المعلمين قبل الحصة الأولى",en:"Log attendance/absence for all teachers before period 1"},
      {ar:"تعيين بديل فوري لأي معلم غائب من بين المعلمين الحاضرين",en:"Assign an immediate substitute from present teachers for any absent teacher"},
      {ar:"التحقق من رفع خطة الدرس لكل حصة",en:"Verify the lesson plan is uploaded for every period"},
      {ar:"تأكيد جاهزية الوسائط (عرض/سبورة/صوت)",en:"Confirm media readiness (projector/board/audio)"}
     ]},
    {id:"excel",ar:"دورة Excel المتمايزة شاملة معيار إخفاء الهوية",en:"Differentiated Excel Cycle incl. anonymization standard",
     items:[
      {ar:"إدخال الدرجات الأسبوعية في الورقة الخام",en:"Enter weekly scores in the raw data sheet"},
      {ar:"التأكد من أن معرّفات المتعلمين مجهولة (Learner-NN) فقط",en:"Confirm learner identifiers are anonymized (Learner-NN) only"},
      {ar:"مراجعة تصنيف الفئات التلقائي (IF) بعد كل تحديث",en:"Review the automatic (IF) tier classification after each update"},
      {ar:"تحديث لوحة مؤشرات الأداء (COUNTIF)",en:"Refresh the KPI summary (COUNTIF)"}
     ]},
    {id:"meeting",ar:"دورة الاجتماع الأسبوعي والتوجيه بالأقران",en:"Weekly Meeting & Coaching Cycle",
     items:[
      {ar:"تحضير جدول أعمال الاجتماع الأسبوعي",en:"Prepare the weekly meeting agenda"},
      {ar:"تنفيذ عرض توجيه بالأقران (قراءة/بلوم)",en:"Run a peer-coaching demo (reading/Bloom's)"},
      {ar:"توثيق أبرز النقاط والتوصيات",en:"Document key takeaways and recommendations"}
     ]},
    {id:"pacing",ar:"مراجعة جودة التوزيع الزمني والوسائط والإملاء والامتحانات",en:"Weekly Pacing/Media/Dictation/Exam QA Checklist",
     items:[
      {ar:"مطابقة الدرس مع جدول التوزيع الزمني",en:"Match the lesson against the pacing table"},
      {ar:"التحقق من تنوع الوسائط المستخدمة",en:"Check variety of media used"},
      {ar:"مراجعة محتوى الإملاء الأسبوعي",en:"Review weekly dictation content"},
      {ar:"التأكد من محاذاة الامتحانات مع المصفوفة",en:"Confirm exams align with the authoring matrix"}
     ]},
    {id:"safeguard",ar:"الوعي بالسلامة واستكشاف أعطال M365/Teams المستوى الأول",en:"Safeguarding Awareness & M365/Teams Troubleshooting L1",
     items:[
      {ar:"مراجعة بروتوكول الإبلاغ عن أي مخاوف تتعلق بسلامة المتعلمين",en:"Review the protocol for reporting any learner-safety concerns"},
      {ar:"التحقق من صلاحيات الوصول في Microsoft Teams",en:"Verify access permissions in Microsoft Teams"},
      {ar:"حل مشكلات تسجيل الدخول الشائعة (كلمة المرور، المزامنة)",en:"Resolve common sign-in issues (password, sync)"}
     ]}
  ];

  return {
    SKILLS:SKILLS, SKILL_LABEL:SKILL_LABEL, STAGES:STAGES, STAGE_LABEL:STAGE_LABEL,
    learners:learners, teachers:teachers, TIER_LABEL:TIER_LABEL, TIER_PLAN:TIER_PLAN,
    OBS_DOMAINS:OBS_DOMAINS, OBS_LEVELS:OBS_LEVELS,
    FRAMEWORKS:FRAMEWORKS, FRAMEWORK_LABEL:FRAMEWORK_LABEL,
    PACING:PACING, EXAM_MATRIX:EXAM_MATRIX, SOP_CHECKLISTS:SOP_CHECKLISTS
  };
})();
