// AR/EN toggle for sample pages; shares the "hf-lang" choice with the homepage.
(function(){
  var btn=document.getElementById("langBtn"),s=null,cur;
  function apply(l){
    cur=l;
    document.documentElement.lang=l;
    document.documentElement.dir=l==="ar"?"rtl":"ltr";
    document.querySelectorAll("[data-en]").forEach(function(e){e.textContent=e.getAttribute("data-"+l);});
    btn.textContent=l==="ar"?"English":"العربية";
    btn.setAttribute("aria-label",l==="ar"?"تغيير اللغة":"Switch language");
  }
  try{s=localStorage.getItem("hf-lang");}catch(e){}
  var q=(location.search.match(/[?&]lang=(ar|en)/)||[])[1];
  var nav=navigator.languages&&navigator.languages.length?navigator.languages:[navigator.language||"en"];
  apply(q||s||(nav.some(function(x){return /^ar/i.test(x);})?"ar":"en"));
  btn.addEventListener("click",function(){
    apply(cur==="ar"?"en":"ar");
    try{localStorage.setItem("hf-lang",cur);}catch(e){}
  });
})();
