(function(){
  var root=document.getElementById('dp'); if(!root) return;
  var CFG=window.__PS_CFG, IDX=window.__PS_INDEX;
  var FOLD={{FOLD}};
  function esc(s){return (s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
  // In right-to-left text, keep reference tags such as (008-230688) in reading order by isolating Latin/digit runs.
  function ltr(s){ return s.replace(/[A-Za-z0-9()\-.\/]+/g,function(m){return '\u2066'+m+'\u2069';}); }
  function lines(arr,rtl){var o=''; for(var i=0;i<arr.length;i++){o+=esc(rtl?ltr(arr[i]):arr[i]); if(i<arr.length-1)o+='<br>';} return o;}

  var cards=[].slice.call(root.querySelectorAll('article.dp-poem'));
  var tocLinks=root.querySelectorAll('.dp-toc-link');
  var tocCount=root.querySelector('.dp-toc-count');
  var emptyEl=root.querySelector('.dp-empty');
  var selScript=document.getElementById('dp-script'), selTrans=document.getElementById('dp-trans');
  var statusEl=document.getElementById('dp-status');
  var engBtn=root.querySelector('.dp-toggle');
  var scriptKey='devanagari', transKey='', showEng=true;
  var SCR={}, TRN={}, waiting={};

  function setStatus(t,err){ statusEl.textContent=t||''; statusEl.classList.toggle('err',!!err); }

  // Fetch one script or translation file on demand (same origin), cached for the visit.
  function load(kind,id,ok,fail){
    var store=kind==='s'?SCR:TRN, k=kind+id;
    if(store[id]){ ok(); return; }
    if(waiting[k]){ waiting[k].push([ok,fail]); return; }
    waiting[k]=[[ok,fail]];
    var url=CFG.base+(kind==='s'?'script_':'translation_')+id+'.json?v='+CFG.v;
    function done(i){ var w=waiting[k]; delete waiting[k]; for(var n=0;n<w.length;n++) w[n][i](); }
    if(!window.fetch){ done(1); return; }
    fetch(url).then(function(r){ if(!r.ok) throw 0; return r.json(); }).then(function(d){
      if(!d||!d.poems||Object.keys(d.poems).length!==CFG.count) throw 0;
      store[id]=d.poems; done(0);
    }).catch(function(){ done(1); });
  }

  function applyScript(){
    var m=CFG.scripts[scriptKey], S=SCR[scriptKey], cls='dp-f-'+scriptKey+(m.rtl?' dp-rtl':''), dir=m.rtl?'rtl':'ltr';
    for(var i=0;i<cards.length;i++){
      var c=cards[i], e=S[c.getAttribute('data-k')]; if(!e) continue;
      var rt=c.querySelector('.dp-rtitle');
      if(rt){ rt.className='dp-rtitle '+cls; rt.setAttribute('dir',dir); rt.setAttribute('lang',m.lang); rt.textContent=m.rtl?ltr(e.title):e.title; }
      var tl=c.querySelector('.dp-tl');
      tl.className='dp-verse dp-tl '+cls; tl.setAttribute('dir',dir); tl.setAttribute('lang',m.lang); tl.innerHTML=lines(e.lines,m.rtl);
      c.querySelector('.dp-sname').textContent=m.label;
    }
  }
  function applyTrans(){
    var on=!!transKey, m=on?CFG.translations[transKey]:null, T=on?TRN[transKey]:null;
    var cls=on?'dp-f-'+m.font+(m.rtl?' dp-rtl':''):'';
    for(var i=0;i<cards.length;i++){
      var c=cards[i], b=c.querySelector('.dp-trans');
      b.classList.toggle('hide',!on);
      if(!on) continue;
      var v=b.querySelector('.dp-trbody');
      v.className='dp-verse dp-trbody '+cls; v.setAttribute('dir',m.rtl?'rtl':'ltr'); v.setAttribute('lang',m.lang);
      var tx=T[c.getAttribute('data-k')]||''; v.textContent=m.rtl?ltr(tx):tx;
      b.querySelector('.dp-tname').textContent=m.label;
    }
  }
  function applyEng(){
    for(var i=0;i<cards.length;i++){ cards[i].querySelector('.dp-english').classList.toggle('hide',!showEng); }
    engBtn.classList.toggle('on',showEng); engBtn.setAttribute('aria-pressed',showEng?'true':'false');
  }

  selScript.addEventListener('change',function(){
    var k=selScript.value; setStatus('Loading '+CFG.scripts[k].label+'…');
    load('s',k,function(){ if(selScript.value!==k) return; scriptKey=k; applyScript(); setStatus(''); },
      function(){ if(selScript.value!==k) return; selScript.value=scriptKey; setStatus('Could not load that script. Please try again.',true); });
  });
  selTrans.addEventListener('change',function(){
    var k=selTrans.value;
    if(!k){ transKey=''; applyTrans(); setStatus(''); return; }
    setStatus('Loading '+CFG.translations[k].label+'…');
    load('t',k,function(){ if(selTrans.value!==k) return; transKey=k; applyTrans(); setStatus(''); },
      function(){ if(selTrans.value!==k) return; selTrans.value=transKey; setStatus('Could not load that translation. Please try again.',true); });
  });
  engBtn.addEventListener('click',function(){ showEng=!showEng; applyEng(); });

  var input=root.querySelector('.dp-search input');
  var clearBtn=root.querySelector('.dp-clear');
  function runSearch(){
    var q=FOLD(input.value||''), toks=q?q.split(' '):[], shown=0;
    for(var i=0;i<cards.length;i++){
      var hay=IDX[i], ok=true;
      for(var t=0;t<toks.length;t++){ if(hay.indexOf(toks[t])===-1){ok=false;break;} }
      cards[i].style.display=ok?'':'none';
      tocLinks[i].parentNode.style.display=ok?'':'none';
      if(ok) shown++;
    }
    clearBtn.classList.toggle('on',!!input.value);
    emptyEl.classList.toggle('on',shown===0);
    tocCount.textContent=toks.length?(shown+' of '+cards.length+' entries'):(cards.length+' entries');
  }
  input.addEventListener('input',runSearch);
  clearBtn.addEventListener('click',function(){ input.value=''; runSearch(); input.focus(); });

  var ticking=false;
  function updateActive(){
    ticking=false;
    var tb=root.querySelector('.dp-toolbar'); var off=(tb?tb.getBoundingClientRect().bottom:0)+30;
    var best=-1, bestTop=-1e9;
    for(var i=0;i<cards.length;i++){
      if(cards[i].style.display==='none') continue;
      var top=cards[i].getBoundingClientRect().top-off;
      if(top<=0 && top>bestTop){bestTop=top;best=i;}
    }
    if(best===-1){ for(var k=0;k<cards.length;k++){ if(cards[k].style.display!=='none'){best=k;break;} } }
    for(var j=0;j<tocLinks.length;j++){ tocLinks[j].classList.toggle('active',j===best); }
    var act=tocLinks[best];
    if(act){ var toc=root.querySelector('.dp-toc'); var r=act.getBoundingClientRect(), cr=toc.getBoundingClientRect();
      if(r.top<cr.top||r.bottom>cr.bottom){ toc.scrollTop += (r.top-cr.top)-toc.clientHeight/2+r.height; } }
  }
  window.addEventListener('scroll',function(){ if(!ticking){ticking=true; window.requestAnimationFrame(updateActive);} },{passive:true});

  // Old links: #dp-p-3 was one poem; it is now 3a and 3b. Send it to the first part.
  function legacyHash(){
    var m=/^#dp-p-(\d+)$/.exec(location.hash);
    if(!m||document.getElementById('dp-p-'+m[1])) return;
    var el=document.getElementById('dp-p-'+m[1]+'a');
    if(!el) return;
    try{ history.replaceState(null,'','#dp-p-'+m[1]+'a'); }catch(e){}
    el.scrollIntoView();
  }
  window.addEventListener('hashchange',legacyHash);
  // The transliteration block fills in after load and changes card heights above the target; land again.
  // Web fonts do the same, so land again once they are in, unless the reader has already moved.
  var moved=false;
  ['wheel','touchstart','keydown','mousedown'].forEach(function(t){ window.addEventListener(t,function(){moved=true;},{passive:true}); });
  function resettle(){
    var id=location.hash.slice(1), el=/^dp-p-/.test(id)&&document.getElementById(id);
    if(el&&!moved) el.scrollIntoView();
  }
  window.addEventListener('load',function(){ resettle(); if(document.fonts&&document.fonts.ready) document.fonts.ready.then(resettle); });

  applyEng(); runSearch(); updateActive();
  setStatus('Loading…');
  load('s',scriptKey,function(){ applyScript(); setStatus(''); legacyHash(); resettle(); },function(){ setStatus('Could not load the transliteration. Please reload the page.',true); });
  legacyHash();
})();