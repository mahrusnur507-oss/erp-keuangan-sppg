// Pecah modul 31/12/2026: blok PATEN anti-scroll-jump dipindah utuh dari App.tsx
// tanpa ubah logika, tampilan, atau data. Diimpor sekali oleh App.tsx.
// PATEN ANTI-SCROLL-JUMP FORM
let __formScrollSavedY = 0;
let __formScrollActive = false;
let __formScrollLastAt = 0;
let __formScrollRestoring = false;
const __isFormEl = (el:any)=> !!el && (el.tagName==='INPUT' || el.tagName==='SELECT' || el.tagName==='TEXTAREA' || el.isContentEditable);
if(typeof window!=='undefined'){
  const __origScrollIntoView = Element.prototype.scrollIntoView;
  const __origScrollTo = window.scrollTo.bind(window);
  const __origFocus = (HTMLElement.prototype as any).focus;
  const __formFocused = ()=> __isFormEl(document.activeElement as any);
  const __formGuardOn = ()=> (__formScrollActive && Date.now()-__formScrollLastAt<4000) || __formFocused();
  const __restoreScroll = ()=>{
    if(__formScrollRestoring || !(__formScrollSavedY>0)) return;
    __formScrollRestoring = true;
    const __doRestore = ()=>{ try{ __origScrollTo(0, __formScrollSavedY); }catch{} };
    __doRestore();
    requestAnimationFrame(()=>{ if(window.scrollY!==__formScrollSavedY) __doRestore(); requestAnimationFrame(()=>{ if(window.scrollY!==__formScrollSavedY) __doRestore(); __formScrollRestoring=false; }); });
    setTimeout(()=>{ __formScrollRestoring=false; },120);
  };
  (Element.prototype as any).scrollIntoView = function(...args:any[]){
    if(__formGuardOn()) return;
    return (__origScrollIntoView as any).apply(this,args);
  };
  (window as any).scrollTo = function(...args:any[]){ return (__origScrollTo as any)(...args); };
  (HTMLElement.prototype as any).focus = function(...args:any[]){
    try{
      const __opts = (args[0] && typeof args[0]==='object') ? args[0] : {};
      return (__origFocus as any).call(this, {...__opts, preventScroll:true});
    }catch{ return (__origFocus as any).apply(this,args); }
  };
  const __stripAutoFocus = (root:any)=>{
    try{ (root?.querySelectorAll ? root.querySelectorAll('[autofocus]') : []).forEach((el:any)=> el.removeAttribute('autofocus')); }catch{}
  };
  __stripAutoFocus(document);
  try{ new MutationObserver((muts)=>{ muts.forEach((m:any)=>{ m.addedNodes && m.addedNodes.forEach((n:any)=>{ if(n && n.querySelectorAll) __stripAutoFocus(n); if(n && n.hasAttribute && n.hasAttribute('autofocus')) n.removeAttribute('autofocus'); }); }); }).observe(document.documentElement,{childList:true,subtree:true}); }catch{}
  const __markForm = (e:any)=>{ const t=e?.target; if(__isFormEl(t) || (t && t.closest && t.closest('input,select,textarea'))){ if(window.scrollY>0) __formScrollSavedY = window.scrollY; __formScrollActive = true; __formScrollLastAt = Date.now(); } };
  window.addEventListener('focusin', __markForm, true);
  window.addEventListener('pointerdown', __markForm, true);
  window.addEventListener('input', __markForm, true);
  window.addEventListener('change', __markForm, true);
  window.addEventListener('keydown', __markForm, true);
}
// PATEN TAMBAHAN ANTI-SCROLL-JUMP
if(typeof window!=='undefined'){
  try{
    const __st=document.createElement('style');
    __st.textContent='*{overflow-anchor:none!important}html{scroll-behavior:auto!important}';
    document.head.appendChild(__st);
  }catch{}
  let __py=0; let __pActive=false; let __pLast=0; let __pRestoring=false;
  const __pIsForm=(el:any)=>!!el&&(el.tagName==='INPUT'||el.tagName==='SELECT'||el.tagName==='TEXTAREA'||el.isContentEditable);
  const __pFocused=()=>__pIsForm(document.activeElement as any);
  const __pGuard=()=>__pFocused()||(__pActive&&Date.now()-__pLast<6000);
  const __pMark=(e:any)=>{ const t=e?.target; if(__pIsForm(t)||(t&&t.closest&&t.closest('input,select,textarea'))){ if(window.scrollY>0) __py=window.scrollY; __pActive=true; __pLast=Date.now(); } };
  const __pRestore=()=>{ if(__pRestoring||!(__py>0)) return; __pRestoring=true; const doIt=()=>{ try{ window.scrollTo(0,__py); }catch{} }; doIt(); requestAnimationFrame(()=>{ if(window.scrollY!==__py) doIt(); requestAnimationFrame(()=>{ if(window.scrollY!==__py) doIt(); __pRestoring=false; }); }); setTimeout(()=>{__pRestoring=false;},150); };
  ['focusin','pointerdown','input','change','keydown'].forEach(ev=>window.addEventListener(ev,__pMark,true));
  try{
    const __origSIV=Element.prototype.scrollIntoView;
    (Element.prototype as any).scrollIntoView=function(...args:any[]){ if(__pGuard()) return; return (__origSIV as any).apply(this,args); };
  }catch{}
  try{
    const __origST=window.scrollTo.bind(window);
    (window as any).scrollTo=function(...args:any[]){ return (__origST as any)(...args); };
  }catch{}
  try{
    const __origF=(HTMLElement.prototype as any).focus;
    (HTMLElement.prototype as any).focus=function(...args:any[]){ try{ const o=(args[0]&&typeof args[0]==='object')?args[0]:{}; return (__origF as any).call(this,{...o,preventScroll:true}); }catch{ return (__origF as any).apply(this,args); } };
  }catch{}
  try{ document.querySelectorAll('[autofocus]').forEach((el:any)=>el.removeAttribute('autofocus')); new MutationObserver((muts)=>{ muts.forEach((m:any)=>{ m.addedNodes&&m.addedNodes.forEach((n:any)=>{ if(n&&n.querySelectorAll) n.querySelectorAll('[autofocus]').forEach((el:any)=>el.removeAttribute('autofocus')); if(n&&n.hasAttribute&&n.hasAttribute('autofocus')) n.removeAttribute('autofocus'); }); }); }).observe(document.documentElement,{childList:true,subtree:true}); }catch{}
}
// PATEN EDIT PENSIL
if(typeof window!=='undefined'){
  let __editToken = 0;
  const __findEditFormCard = ()=>{
    try{
      const cards = Array.from(document.querySelectorAll('.card')) as any[];
      let best:any = null; let bestScore = -1;
      cards.forEach((card:any)=>{
        try{
          const rect = card.getBoundingClientRect();
          if(rect.height < 10) return;
          const cs = getComputedStyle(card); if(cs.display==='none' || cs.visibility==='hidden') return;
          const field = card.querySelector('input,select,textarea');
          if(!field) return;
          const txt = String(card.textContent||'');
          if(!/Simpan/.test(txt)) return;
          const head = String(card.querySelector('h3,h2,h4')?.textContent||'');
          let score = 0;
          if(/Edit/i.test(head)) score += 4;
          else if(/Tambah/i.test(head)) score += 2;
          if(/Edit/i.test(txt.slice(0,300))) score += 1;
          const fieldOutsideTable = field && !field.closest('table');
          if(fieldOutsideTable) score += 2;
          if(score > bestScore){ bestScore = score; best = card; }
        }catch{}
      });
      if(best) return best;
      const byHead = cards.find((c:any)=>{ try{ const h=String(c.querySelector('h3,h2,h4')?.textContent||''); return c.getBoundingClientRect().height>10 && c.querySelector('input,select,textarea') && /Edit|Tambah/i.test(h); }catch{ return false; } });
      if(byHead) return byHead;
      return cards.find((c:any)=>{ try{ return c.getBoundingClientRect().height>10 && c.querySelector('input,select,textarea') && /Simpan/.test(String(c.textContent||'')); }catch{ return false; } }) || null;
    }catch{ return null; }
  };
  const __doEditScrollOnce = (token:number)=>{
    try{
      if(token !== __editToken) return;
      const card:any = __findEditFormCard();
      if(!card) return;
      try{ __formScrollActive = false; __formScrollLastAt = 0; __formScrollSavedY = 0; }catch{}
      try{
        const rect = card.getBoundingClientRect();
        const y = Math.max(0, rect.top + window.scrollY - 12);
        window.scrollTo(0, y);
      }catch{}
      try{
        const field:any = card.querySelector('input,select,textarea');
        if(field && token === __editToken){ try{ field.focus({preventScroll:true}); }catch{ try{ field.focus(); }catch{} } }
      }catch{}
      try{ if(window.scrollY>0) __formScrollSavedY = window.scrollY; }catch{}
    }catch{}
  };
  const __scheduleEditScroll = ()=>{
    const token = ++__editToken;
    let tries = 0;
    const attempt = ()=>{
      tries++;
      if(token !== __editToken) return;
      const card:any = __findEditFormCard();
      if(card){ __doEditScrollOnce(token); return; }
      if(tries < 6) setTimeout(attempt, 70);
    };
    requestAnimationFrame(()=> setTimeout(attempt, 30));
  };
  document.addEventListener('click', (e:any)=>{
    try{
      const btn:any = e?.target?.closest ? e.target.closest('button') : null;
      if(!btn) return;
      const txt = String(btn.textContent||'').trim();
      const aria = String(btn.getAttribute?.('aria-label')||btn.getAttribute?.('title')||'');
      const html = String(btn.innerHTML||'');
      const isPencil = /lucide-pencil|pencil/i.test(html) || /pencil|pensil/i.test(aria);
      const isEditText = /\bedit\b/i.test(txt) || /\bedit\b/i.test(aria);
      if(!(isEditText || (isPencil && txt.length < 30))) return;
      if(/hapus|cetak|print|unduh|download/i.test(txt) && !isEditText) return;
      __scheduleEditScroll();
    }catch{}
  }, false);
}
// PATEN SCROLL CONTAINER + CHECKBOX
if(typeof window!=='undefined'){
  let __cSavedTop = 0; let __cSavedEl: any = null; let __cRestoring = false;
  const __cIsForm = (el:any)=> !!el && (el.tagName==='INPUT' || el.tagName==='SELECT' || el.tagName==='TEXTAREA' || el.isContentEditable);
  const __cGuard = ()=> __cIsForm(document.activeElement as any) || (__formScrollActive && Date.now()-__formScrollLastAt<6000);
  const __cMark = (e:any)=>{ const t=e?.target; if(__cIsForm(t) || (t && t.closest && t.closest('input,select,textarea'))){ try{ let el:any = t && t.closest ? t.closest('input,select,textarea') : t; let c:any = el; while(c && c!==document.body){ const cs=getComputedStyle(c); if(cs && (cs.overflowY==='auto'||cs.overflowY==='scroll') && c.scrollHeight>c.clientHeight+2){ __cSavedEl=c; __cSavedTop=c.scrollTop; break; } c=c.parentElement; } if(window.scrollY>0) __formScrollSavedY=window.scrollY; __formScrollActive=true; __formScrollLastAt=Date.now(); }catch{} } };
  ['focusin','pointerdown','input','change','keydown','click'].forEach(ev=>window.addEventListener(ev,__cMark,true));
  const __cRestoreEl = ()=>{ if(__cRestoring||!__cSavedEl) return; try{ if(__cSavedEl.scrollTop!==__cSavedTop){ __cRestoring=true; __cSavedEl.scrollTop=__cSavedTop; requestAnimationFrame(()=>{ try{ if(__cSavedEl && __cSavedEl.scrollTop!==__cSavedTop) __cSavedEl.scrollTop=__cSavedTop; }catch{} __cRestoring=false; }); setTimeout(()=>{__cRestoring=false;},120); } }catch{} };
  document.addEventListener('click', (e:any)=>{ try{ const t:any=e?.target; const cb = (t && t.type==='checkbox' ? t : null) || (t && t.closest ? (t.closest('input[type="checkbox"]') || (t.closest('label') ? t.closest('label').querySelector('input[type="checkbox"]') : null)) : null); if(cb){ requestAnimationFrame(()=>{ try{ if(document.activeElement!==cb) cb.focus({preventScroll:true}); }catch{} }); } }catch{} }, true);
}
export {};
