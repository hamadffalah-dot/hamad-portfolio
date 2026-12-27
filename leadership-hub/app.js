(function(){
"use strict";
var D = window.HUB_DATA;

/* ---------- language toggle (synced with root site's hf-lang key) ---------- */
var LANG_T = {
  ar:{langBtn:"English",themeOn:"الوضع الداكن",themeOff:"الوضع الفاتح"},
  en:{langBtn:"العربية",themeOn:"Dark mode",themeOff:"Light mode"}
};
var cur = "ar";
function applyLang(l){
  cur = l;
  var d = document.documentElement;
  d.lang = l; d.dir = l === "ar" ? "rtl" : "ltr";
  document.querySelectorAll("[data-ar]").forEach(function(e){
    var v = e.getAttribute("data-" + l);
    if (v !== null) e.textContent = v;
  });
  document.querySelectorAll("[data-ar-ph]").forEach(function(e){
    e.setAttribute("placeholder", e.getAttribute("data-" + l + "-ph"));
  });
  document.querySelectorAll("[data-aria-ar]").forEach(function(e){
    e.setAttribute("aria-label", e.getAttribute("data-aria-" + l));
  });
  document.title = l === "ar" ? "مركز قيادة قسم اللغة الإنجليزية والمناهج — حمد فلاح الفهد"
    : "English Department & Curriculum Excellence Hub — Hamad Falah Al-Fahad";
  document.getElementById("langBtn").textContent = LANG_T[l].langBtn;
  var dark = document.documentElement.getAttribute("data-theme") === "dark";
  document.getElementById("themeBtn").textContent = dark ? LANG_T[l].themeOff : LANG_T[l].themeOn;
  try { localStorage.setItem("hf-lang", l); } catch(e){}
  renderAll();
}
function initLang(){
  var q = (location.search.match(/[?&]lang=(ar|en)/) || [])[1], s = null;
  try { s = localStorage.getItem("hf-lang"); } catch(e){}
  var nav = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "en"]);
  var isAr = nav.some(function(x){ return /^ar/i.test(x); });
  applyLang(q || s || (isAr ? "ar" : "en"));
  document.getElementById("langBtn").addEventListener("click", function(){ applyLang(cur === "ar" ? "en" : "ar"); });
}

/* ---------- theme toggle (hub-local only) ---------- */
function initTheme(){
  var saved = "light";
  try { saved = localStorage.getItem("hf-theme") || "light"; } catch(e){}
  document.documentElement.setAttribute("data-theme", saved);
  document.getElementById("themeBtn").addEventListener("click", function(){
    var now = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", now);
    try { localStorage.setItem("hf-theme", now); } catch(e){}
    document.getElementById("themeBtn").textContent = now === "dark" ? LANG_T[cur].themeOff : LANG_T[cur].themeOn;
  });
}

function t(obj){ return obj[cur]; }
/* Coded IDs stay Learner-NN / Teacher-NN in data; only the Arabic display is localized. */
function idLabel(id){ return cur === "ar" ? id.replace("Teacher", "معلم").replace("Learner", "متعلم") : id; }

/* ======================================================================
   TAB 1 — Differentiated Excel Analytics
   ====================================================================== */
function currentLearners(){
  var stage = document.getElementById("stageFilter").value;
  var tier = document.getElementById("tierFilter").value;
  return D.learners.filter(function(l){
    return l.stage === stage && (tier === "all" || String(l.tier) === tier);
  });
}
function renderSkillFilterOptions(){
  var sel = document.getElementById("skillFilter");
  var keep = sel.value;
  sel.innerHTML = "";
  var allOpt = document.createElement("option");
  allOpt.value = "all"; allOpt.textContent = cur === "ar" ? "كل المهارات" : "All skill areas";
  sel.appendChild(allOpt);
  D.SKILLS.forEach(function(sk){
    var o = document.createElement("option");
    o.value = sk; o.textContent = t(D.SKILL_LABEL[sk]);
    sel.appendChild(o);
  });
  if (keep) sel.value = keep;
}
function renderKPIs(){
  var rows = currentLearners();
  var skill = document.getElementById("skillFilter").value;
  var vals = rows.map(function(l){ return skill === "all" ? l.avg : l.scores[skill]; });
  var mastery = vals.length ? Math.round(vals.reduce(function(a,b){return a+b;},0)/vals.length) : 0;
  var dictVals = rows.map(function(l){ return l.scores.dictation; });
  var dict = dictVals.length ? Math.round(dictVals.reduce(function(a,b){return a+b;},0)/dictVals.length) : 0;
  var t1 = rows.filter(function(l){return l.tier===1;}).length;
  var t2 = rows.filter(function(l){return l.tier===2;}).length;
  var t3 = rows.filter(function(l){return l.tier===3;}).length;
  var cards = [
    [mastery+"%", {ar:"متوسط تمكّن المجموعة",en:"Cohort Mastery %"}],
    [dict+"%", {ar:"دقة الإملاء",en:"Dictation Accuracy %"}],
    [t1, {ar:"فئة 1 — علاجي",en:"Tier 1 — Struggling"}],
    [t2, {ar:"فئة 2 — أساسي",en:"Tier 2 — On-Track"}],
    [t3, {ar:"فئة 3 — إثرائي",en:"Tier 3 — Elite"}]
  ];
  var row = document.getElementById("kpiRow");
  row.innerHTML = "";
  cards.forEach(function(c){
    var div = document.createElement("div");
    div.className = "card kpi"; div.setAttribute("role","listitem");
    div.innerHTML = "<b>" + c[0] + "</b><span>" + t(c[1]) + "</span>";
    row.appendChild(div);
  });
}
function renderSkillChart(){
  var rows = currentLearners();
  var chart = document.getElementById("skillChart");
  chart.innerHTML = "";
  D.SKILLS.forEach(function(sk){
    var vals = rows.map(function(l){ return l.scores[sk]; });
    var avg = vals.length ? Math.round(vals.reduce(function(a,b){return a+b;},0)/vals.length) : 0;
    var bar = document.createElement("div");
    bar.className = "bar";
    bar.innerHTML = "<i></i><span>" + t(D.SKILL_LABEL[sk]) + "<br>" + avg + "%</span>";
    bar.querySelector("i").style.setProperty("--bar-h", avg + "%");
    chart.appendChild(bar);
  });
}
function renderTierPlan(){
  var tier = document.getElementById("tierFilter").value;
  var card = document.getElementById("tierPlanCard");
  if (tier === "all") {
    card.innerHTML = "<p class='tier-empty'>" +
      (cur === "ar" ? "اختر فئة تمكّن لعرض خطة الممارسة المتمايزة المخصصة لها." : "Select a mastery tier to see its tailored differentiated-practice plan.") + "</p>";
    return;
  }
  card.innerHTML = "<span class='tier-pill tier-" + tier + "'>" + t(D.TIER_LABEL[tier]) + "</span>" +
    "<p class='tier-plan-text'>" + t(D.TIER_PLAN[tier]) + "</p>";
}
function toCSV(rows, headers){
  var lines = [headers.join(",")];
  rows.forEach(function(r){ lines.push(r.map(function(v){ return '"' + String(v).replace(/"/g,'""') + '"'; }).join(",")); });
  return lines.join("\r\n");
}
function downloadBlob(text, filename){
  var blob = new Blob(["\ufeff" + text], { type: "text/csv;charset=utf-8;" });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a); a.click(); document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
}
function exportFilteredCsv(){
  var rows = currentLearners();
  var headers = cur === "ar"
    ? ["معرّف المتعلم","المرحلة","القراءة","الكتابة","الإملاء","المفردات والقواعد","الاستماع والمحادثة","المتوسط","الفئة"]
    : ["Learner ID","Stage","Reading","Writing","Dictation","Vocab","Listening","Average","Tier"];
  var data = rows.map(function(l){
    return [idLabel(l.id), t(D.STAGE_LABEL[l.stage]), l.scores.reading, l.scores.writing, l.scores.dictation, l.scores.vocab, l.scores.listening, l.avg, l.tier];
  });
  downloadBlob(toCSV(data, headers), "differentiated-cohort-export.csv");
}

/* ======================================================================
   TAB 2a — HOD roster
   ====================================================================== */
var rosterState = D.teachers.map(function(tc){ return Object.assign({}, tc); });
var PLAN_STATES = ["verified","needs-revision","pending"];
var PLAN_LABEL = {verified:{ar:"موثّقة",en:"Verified"}, "needs-revision":{ar:"تحتاج تعديل",en:"Needs Revision"}, pending:{ar:"قيد الانتظار",en:"Pending"}};
function suggestSubstitute(forId){
  var present = rosterState.filter(function(tc){ return tc.present && tc.id !== forId; });
  return present.length ? idLabel(present[0].id) : (cur === "ar" ? "لا يوجد متاح" : "None available");
}
function renderRoster(){
  var body = document.getElementById("rosterBody");
  body.innerHTML = "";
  rosterState.forEach(function(tc){
    var row = document.createElement("tr");
    var sub = tc.present ? "—" : suggestSubstitute(tc.id);
    row.innerHTML =
      "<td><b>" + idLabel(tc.id) + "</b></td>" +
      "<td><label><input type='checkbox' data-attend='" + tc.id + "' " + (tc.present ? "checked" : "") + "> " +
        (tc.present ? (cur==="ar"?"حاضر":"Present") : (cur==="ar"?"غائب":"Absent")) + "</label></td>" +
      "<td><select data-plan='" + tc.id + "' aria-label='" + (cur==="ar"?"حالة خطة الدرس لـ":"Lesson plan status for ") + idLabel(tc.id) + "'>" + PLAN_STATES.map(function(p){
        return "<option value='" + p + "'" + (p===tc.lessonPlan?" selected":"") + ">" + t(PLAN_LABEL[p]) + "</option>";
      }).join("") + "</select></td>" +
      "<td>" + tc.media.map(t).join(cur === "ar" ? "، " : ", ") + "</td>" +
      "<td>" + sub + "</td>";
    body.appendChild(row);
  });
  body.querySelectorAll("[data-attend]").forEach(function(cb){
    cb.addEventListener("change", function(){
      var id = cb.getAttribute("data-attend");
      rosterState.find(function(x){ return x.id === id; }).present = cb.checked;
      renderRoster();
    });
  });
  body.querySelectorAll("[data-plan]").forEach(function(sel){
    sel.addEventListener("change", function(){
      var id = sel.getAttribute("data-plan");
      rosterState.find(function(x){ return x.id === id; }).lessonPlan = sel.value;
    });
  });
}
function exportRosterCsv(){
  var headers = cur === "ar"
    ? ["المعلّم","الحضور","خطة الدرس","جاهزية الوسائط","البديل المقترح"]
    : ["Teacher","Attendance","Lesson Plan","Media","Suggested Substitute"];
  var data = rosterState.map(function(tc){
    return [idLabel(tc.id), tc.present ? (cur === "ar" ? "حاضر" : "Present") : (cur === "ar" ? "غائب" : "Absent"),
      t(PLAN_LABEL[tc.lessonPlan]), tc.media.map(t).join(" | "), tc.present ? "—" : suggestSubstitute(tc.id)];
  });
  downloadBlob(toCSV(data, headers), "daily-attendance-export.csv");
}

/* ======================================================================
   TAB 2c — Observation rubric
   ====================================================================== */
function renderRubric(){
  var card = document.getElementById("rubricCard");
  var keep = {};
  card.querySelectorAll("input:checked").forEach(function(i){ keep[i.name] = Number(i.value); });
  card.innerHTML = "";
  D.OBS_DOMAINS.forEach(function(dom){
    var div = document.createElement("div");
    div.className = "rubric-domain";
    div.innerHTML = "<b>" + t(dom) + "</b><div class='levels'>" +
      D.OBS_LEVELS.map(function(lv){
        return "<label><input type='radio' name='dom-" + dom.id + "' value='" + lv.v + "'" + (lv.v===(keep["dom-" + dom.id] || 2)?" checked":"") + "> " + t(lv) + "</label>";
      }).join("") + "</div>";
    card.appendChild(div);
  });
}
var feedbackScores = null; // scores behind the report on screen
function generateFeedback(){
  var scores = {};
  D.OBS_DOMAINS.forEach(function(dom){
    var picked = document.querySelector("input[name='dom-" + dom.id + "']:checked");
    scores[dom.id] = picked ? Number(picked.value) : 2;
  });
  feedbackScores = scores;
  renderFeedback();
}
function renderFeedback(){
  var scores = feedbackScores;
  if (!scores) return;
  var ranked = D.OBS_DOMAINS.slice().sort(function(a,b){ return scores[b.id]-scores[a.id]; });
  var strengths = ranked.slice(0,2).map(function(d){ return t(d); });
  var growth = ranked[ranked.length-1];
  var out = cur === "ar"
    ? "نقاط القوة الرئيسية:\n- " + strengths.join("\n- ") +
      "\n\nهدف النمو ذو الأولوية:\n- " + t(growth) +
      "\n\nمتابعة بعد أسبوعين:\n- إعادة ملاحظة محور \"" + t(growth) + "\" تحديداً، مع نموذج تطبيقي قصير يقدّمه المعلم."
    : "Key Strengths:\n- " + strengths.join("\n- ") +
      "\n\nPriority Growth Target:\n- " + t(growth) +
      "\n\n2-Week Follow-up:\n- Re-observe the \"" + t(growth) + "\" domain specifically, with a short applied demo from the teacher.";
  document.getElementById("feedbackOut").textContent = out;
}

/* ======================================================================
   TAB 3 — Curriculum
   ====================================================================== */
function renderFrameworkOptions(){
  var sel = document.getElementById("frameworkSelect");
  var keep = sel.value;
  sel.innerHTML = "";
  D.FRAMEWORKS.forEach(function(fw){
    var o = document.createElement("option");
    o.value = fw; o.textContent = t(D.FRAMEWORK_LABEL[fw]);
    sel.appendChild(o);
  });
  if (keep) sel.value = keep;
}
function renderPacing(){
  var fw = document.getElementById("frameworkSelect").value;
  var q = (document.getElementById("pacingSearch").value || "").toLowerCase();
  var body = document.getElementById("pacingBody");
  body.innerHTML = "";
  D.PACING.filter(function(row){
    var hay = [row.week, row.grade.ar, row.grade.en, row.dictation.ar, row.dictation.en, row.tier.ar, row.tier.en].join(" ").toLowerCase();
    return hay.indexOf(q) !== -1;
  }).forEach(function(row){
    var tr = document.createElement("tr");
    tr.innerHTML = "<td>" + row.week + "</td><td>" + t(row.grade) + "</td><td><bdi>" + row[fw] + "</bdi></td><td>" + t(row.dictation) +
      "</td><td>" + t(row.media) + "</td><td>" + t(row.tier) + "</td><td>" + t(row.followup) + "</td>";
    body.appendChild(tr);
  });
}
function renderExamMatrix(){
  var body = document.getElementById("examMatrixBody");
  body.innerHTML = "";
  D.EXAM_MATRIX.forEach(function(row){
    var tr = document.createElement("tr");
    tr.innerHTML = "<td>" + t({ar:row.ar,en:row.en}) + "</td><td>" + t(row.dictation) + "</td><td>" + row.formative + "</td><td>" + row.mock + "</td><td>" + row.summative + "</td>";
    body.appendChild(tr);
  });
}

/* ======================================================================
   TAB 4 — Evidence gallery
   ====================================================================== */
var GALLERY = [
  {cat:"ela", ar_tag:"الأدب في الثانوية الأمريكية", en_tag:"American High School ELA",
   ar_h:"«الطريق الذي لم يُسلك» — تحليل مقارن مع الشعر العربي", en_h:"The Road Not Taken — a Comparative Note with Arabic Poetry",
   ar_p:"نموذج تحليل أدبي مقارن للصفوف 10–12 بأسلوب معايير Common Core، يقارن أسلوبياً (دون اقتباس الأبيات) قصيدة روبرت فروست مع إيليا أبو ماضي والمتنبي وأحمد شوقي وحسان بن ثابت.",
   en_p:"Comparative literature analysis model (Grades 10–12, Common Core ELA style), comparing style (no verses quoted) between Robert Frost and Elia Abu Madi, Al-Mutanabbi, Ahmad Shawqi and Hassan ibn Thabit.",
   href:"../15-smart-literature-studio/"},
  {cat:"visual", ar_tag:"وسائل بصرية", en_tag:"Visual Aids/PPT/HTML",
   ar_h:"عرض بلوم لمهارة القراءة", en_h:"Bloom's Taxonomy Reading Presentation",
   ar_p:"عرض PowerPoint تفاعلي يربط مراحل ما قبل/أثناء/بعد القراءة بمستويات بلوم، مع أسئلة اختيار من متعدد.",
   en_p:"An interactive PowerPoint linking pre/while/post-reading stages to Bloom's levels, with multiple-choice questions.",
   href:"../18-professional-library/"},
  {cat:"activities", ar_tag:"أنشطة مدرسية", en_tag:"School Activities",
   ar_h:"سجل الإنجازات المهني — الأنشطة المدرسية", en_h:"Professional Library — School Activities Record",
   ar_p:"قسم ضمن المكتبة المهنية يوثّق مشاركاته في الأنشطة المدرسية واللجان.", en_p:"A section inside the professional library documenting school-activity and committee participation.",
   href:"../18-professional-library/"},
  {cat:"curriculum", ar_tag:"مناهج ومذكرات", en_tag:"Curriculum & Booklets",
   ar_h:"سلسلة الحمد الذكية", en_h:"Al-Hamad Smart Guide Series",
   ar_p:"مذكرة ذكية كاملة للصف السادس مع خرائط ذهنية — عيّنة من السلسلة.", en_p:"A full Smart Booklet for Grade 6 with mind maps — a sample from the series.",
   href:"../19-smart-booklet-mindmaps/"},
  {cat:"coaching", ar_tag:"توجيه بالأقران", en_tag:"Peer Coaching",
   ar_h:"ورشة التوجيه بالأقران (القراءة)", en_h:"Reading Peer-Coaching Showcase",
   ar_p:"رابط إلى نموذج الاجتماع الأسبوعي للقسم في قسم رئيس القسم أعلاه.", en_p:"Links to the weekly department meeting showcase in the HOD section above.",
   href:"#hod"},
  {cat:"exams", ar_tag:"اختبارات دولية", en_tag:"International Exams",
   ar_h:"تدريب IGCSE / TOEFL / DET التفاعلي", en_h:"Interactive IGCSE / TOEFL / DET Practice",
   ar_p:"ثلاث أدوات تدريب تفاعلية بتصحيح فوري للتقييمات الدولية الثلاثة.", en_p:"Three interactive practice tools with instant correction for the three international assessments.",
   href:"../09-igcse-practice/",
   links:[["IGCSE","../09-igcse-practice/"],["TOEFL","../10-toefl-practice/"],["DET","../11-det-practice/"]]}
];
var galleryFilter = "all";
function renderGalleryFilters(){
  var cats = [["all",{ar:"الكل",en:"All"}],["ela",{ar:"الأدب في الثانوية الأمريكية",en:"American High School ELA"}],
    ["visual",{ar:"وسائل بصرية",en:"Visual Aids/PPT/HTML"}],["activities",{ar:"أنشطة مدرسية",en:"School Activities"}],
    ["curriculum",{ar:"مناهج ومذكرات",en:"Curriculum & Booklets"}],["coaching",{ar:"توجيه بالأقران",en:"Peer Coaching"}],["exams",{ar:"اختبارات دولية",en:"International Exams"}]];
  var bar = document.getElementById("galleryFilters");
  bar.innerHTML = "";
  cats.forEach(function(c){
    var btn = document.createElement("button");
    btn.textContent = t(c[1]);
    btn.className = c[0] === galleryFilter ? "active" : "";
    btn.addEventListener("click", function(){ galleryFilter = c[0]; renderGallery(); renderGalleryFilters(); });
    bar.appendChild(btn);
  });
}
function renderGallery(){
  var grid = document.getElementById("galleryGrid");
  grid.innerHTML = "";
  GALLERY.filter(function(g){ return galleryFilter === "all" || g.cat === galleryFilter; }).forEach(function(g){
    var div = document.createElement("div");
    div.className = "card";
    div.innerHTML = "<span class='tag'>" + (cur==="ar"?g.ar_tag:g.en_tag) + "</span>" +
      "<h3>" + (cur==="ar"?g.ar_h:g.en_h) + "</h3><p>" + (cur==="ar"?g.ar_p:g.en_p) + "</p>" +
      "<div class='card-links'>" + (g.links || [[cur==="ar"?"عرض":"View", g.href]]).map(function(l){
        return "<a href='" + l[1] + "'>" + l[0] + (cur==="ar"?" ⟵":" ⟶") + "</a>";
      }).join("") + "</div>";
    grid.appendChild(div);
  });
}

/* ======================================================================
   TAB 5 — SOP checklists
   ====================================================================== */
var sopStore = {}; // in-memory copy, so the list still works when storage is blocked or corrupt
try { sopStore = JSON.parse(localStorage.getItem("hf-hub-sop")) || {}; } catch(e){}
function renderSop(){
  var list = document.getElementById("sopList");
  list.innerHTML = "";
  D.SOP_CHECKLISTS.forEach(function(group){
    var det = document.createElement("details");
    det.className = "sop"; det.open = true;
    var itemsHtml = group.items.map(function(it, i){
      var key = "sop-" + group.id + "-" + i;
      var checked = sopStore[key] ? "checked" : "";
      return "<label><input type='checkbox' data-sop-key='" + key + "' " + checked + "> " + t(it) + "</label>";
    }).join("");
    det.innerHTML = "<summary>" + t(group) + " <span class='progress-pill' data-progress-for='" + group.id + "'></span></summary>" +
      "<div class='chk-list'>" + itemsHtml + "</div>";
    list.appendChild(det);
  });
  list.querySelectorAll("input[data-sop-key]").forEach(function(cb){
    cb.addEventListener("change", function(){
      sopStore[cb.getAttribute("data-sop-key")] = cb.checked;
      try { localStorage.setItem("hf-hub-sop", JSON.stringify(sopStore)); } catch(e){}
      updateSopProgress();
    });
  });
  updateSopProgress();
}
function updateSopProgress(){
  D.SOP_CHECKLISTS.forEach(function(group){
    var total = group.items.length;
    var done = group.items.filter(function(it, i){ return sopStore["sop-" + group.id + "-" + i]; }).length;
    var pill = document.querySelector("[data-progress-for='" + group.id + "']");
    if (pill) pill.textContent = done + "/" + total;
  });
}

/* ---------- wiring ---------- */
function renderAll(){
  renderSkillFilterOptions(); renderKPIs(); renderSkillChart(); renderTierPlan();
  renderRoster();
  renderRubric();
  renderFeedback();
  renderFrameworkOptions(); renderPacing(); renderExamMatrix();
  renderGalleryFilters(); renderGallery();
  renderSop();
}

document.addEventListener("DOMContentLoaded", function(){
  initTheme();

  document.getElementById("stageFilter").addEventListener("change", function(){ renderKPIs(); renderSkillChart(); });
  document.getElementById("skillFilter").addEventListener("change", renderKPIs);
  document.getElementById("tierFilter").addEventListener("change", function(){ renderKPIs(); renderSkillChart(); renderTierPlan(); });
  document.getElementById("exportCsvBtn").addEventListener("click", exportFilteredCsv);

  document.getElementById("rosterCsvBtn").addEventListener("click", exportRosterCsv);
  document.getElementById("rosterPrintBtn").addEventListener("click", function(){ window.print(); });

  document.getElementById("genFeedbackBtn").addEventListener("click", generateFeedback);
  document.getElementById("copyFeedbackBtn").addEventListener("click", function(){
    var txt = document.getElementById("feedbackOut").textContent;
    if (navigator.clipboard) navigator.clipboard.writeText(txt).catch(function(){});
  });
  document.getElementById("printFeedbackBtn").addEventListener("click", function(){ window.print(); });

  document.getElementById("frameworkSelect").addEventListener("change", renderPacing);
  document.getElementById("pacingSearch").addEventListener("input", renderPacing);

  document.getElementById("sopResetBtn").addEventListener("click", function(){
    sopStore = {};
    try { localStorage.removeItem("hf-hub-sop"); } catch(e){}
    renderSop();
  });
  document.getElementById("sopPrintBtn").addEventListener("click", function(){ window.print(); });

  initLang(); // calls renderAll() internally
  void document.body.offsetHeight; // start the needed font loads before fonts.ready

  // Final language/theme/content are set synchronously above; reveal now so
  // the ar->en text/dir swap never happens on a visible, already-painted frame.
  function reveal(){ document.documentElement.setAttribute("data-ready", "true"); }
  var fonts = document.fonts ? document.fonts.ready : Promise.resolve();
  Promise.race([fonts, new Promise(function(r){ setTimeout(r, 1500); })]).then(reveal, reveal);
});
})();
