/* Scroll word reveal, ported to vanilla JS from Motion's "Scroll word reveal" (21st.dev).
   Words rest at 15% opacity and light up in reading order. CSS reads --q (progress, 0–1) on the
   container and --s (start point) on each word. Runs after language.js, so Arabic is split too.
   Text already on screen when the page opens plays once on a timer; everything else follows scroll.
   Inside pinned Our Roots chapters the copy stands still, so progress comes from the chapter. */
(()=>{
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  const targets=[...document.querySelectorAll('[data-words],.statement .big,.phero .lede,.hero .lead,.productcopy>h1+p,.campaign-copy>h1+p')];
  if(!targets.length)return;
  const split=el=>{
    const nodes=[],w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    while(w.nextNode()){const n=w.currentNode;if(n.data.trim()&&!n.parentElement.closest('.rt-year,.rt-links,figure,svg,.rt-w'))nodes.push(n)}
    const words=[];
    for(const n of nodes){const f=document.createDocumentFragment();
      n.data.split(/(\s+)/).forEach(part=>{if(!part)return;if(/^\s+$/.test(part)){f.append(part);return}
        const s=document.createElement('span');s.className='rt-w';s.textContent=part;words.push(s);f.append(s)});
      n.replaceWith(f)}
    words.forEach((s,i)=>s.style.setProperty('--s',(words.length>1?i/(words.length-1)*.8:0).toFixed(3)));
    el.classList.add('rt-wr');el.style.setProperty('--q','0');
    return {el,n:words.length,ch:el.closest('.rt-ch'),pin:el.closest('.rt-pin')};
  };
  const vh0=innerHeight,items=[];
  for(const el of targets){if(el.classList.contains('rt-wr'))continue;const o=split(el);
    const r=el.getBoundingClientRect();
    if(!o.ch&&r.top<vh0*.92&&r.bottom>0){ // on screen at load: play once
      const dur=Math.min(900+o.n*45,2600),t0=performance.now()+350;
      const tick=t=>{const q=Math.min(Math.max((t-t0)/dur,0),1);el.style.setProperty('--q',q.toFixed(3));if(q<1)requestAnimationFrame(tick)};
      requestAnimationFrame(tick);
    }else items.push(o)}
  let ticking=false;
  const paint=()=>{ticking=false;const vh=innerHeight;
    for(const o of items){let q;
      if(o.ch&&getComputedStyle(o.pin).position==='sticky'){const r=o.ch.getBoundingClientRect();if(r.bottom<0||r.top>vh)continue;
        q=(vh*.55-r.top)/(vh*.5+Math.max(r.height-vh,0)*.4)}
      else{const r=o.el.getBoundingClientRect();if(r.bottom<-50||r.top>vh+50)continue;q=(vh*.92-r.top)/(vh*.55)}
      o.el.style.setProperty('--q',Math.min(Math.max(q,0),1).toFixed(3))}};
  const ask=()=>{if(!ticking){ticking=true;requestAnimationFrame(paint)}};
  addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);paint();
})();
