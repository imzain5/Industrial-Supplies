/* Our Roots: stamps postmarks on arrival, drives chapter progress (--k reveal, --p pin). */
(()=>{
  const root=document.querySelector('.rt');if(!root)return;
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const marks=root.querySelectorAll('.rt-post,.rt-strip,.rt-union,.rt-quote,.rt-album');
  if(still||!('IntersectionObserver' in window)){marks.forEach(m=>m.classList.add('rt-on'));return}
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('rt-on');io.unobserve(e.target)}}),{rootMargin:'0px 0px -18% 0px'});
  marks.forEach(m=>io.observe(m));
  const chs=[...root.querySelectorAll('.rt-ch')];let ticking=false;
  const paint=()=>{ticking=false;paintWords();const vh=innerHeight;
    for(const c of chs){const r=c.getBoundingClientRect();if(r.bottom<-50||r.top>vh+50)continue;
      const k=Math.min(Math.max((vh-r.top)/(vh*.85),0),1);
      const span=Math.max(r.height-vh,1);const p=Math.min(Math.max(-r.top/span,0),1);
      c.style.setProperty('--k',k.toFixed(3));c.style.setProperty('--p',p.toFixed(3))}};
  const ask=()=>{if(!ticking){ticking=true;requestAnimationFrame(paint)}};
  // Scroll word reveal, ported from Motion's "Scroll word reveal" (21st.dev). Runs after language.js has translated the text.
  const wr=[...root.querySelectorAll('[data-words]')].map(el=>{
    const nodes=[],w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT);
    while(w.nextNode()){const n=w.currentNode;if(n.data.trim()&&!n.parentElement.closest('.rt-year,.rt-links,figure,svg'))nodes.push(n)}
    const words=[];
    for(const n of nodes){const f=document.createDocumentFragment();
      n.data.split(/(\s+)/).forEach(part=>{if(!part)return;if(/^\s+$/.test(part)){f.append(part);return}
        const s=document.createElement('span');s.className='rt-w';s.textContent=part;words.push(s);f.append(s)});
      n.replaceWith(f)}
    words.forEach((s,i)=>s.style.setProperty('--s',(words.length>1?i/(words.length-1)*.8:0).toFixed(3)));
    el.classList.add('rt-wr');return {el,ch:el.closest('.rt-ch'),pin:el.closest('.rt-pin')}});
  const paintWords=()=>{const vh=innerHeight;
    for(const o of wr){let q;
      // Inside a pinned chapter the copy stands still, so read progress from the chapter instead.
      if(o.ch&&getComputedStyle(o.pin).position==='sticky'){const r=o.ch.getBoundingClientRect();if(r.bottom<0||r.top>vh)continue;
        q=(vh*.55-r.top)/(vh*.5+Math.max(r.height-vh,0)*.4)}
      else{const r=o.el.getBoundingClientRect();if(r.bottom<-50||r.top>vh+50)continue;q=(vh*.92-r.top)/(vh*.55)}
      o.el.style.setProperty('--q',Math.min(Math.max(q,0),1).toFixed(3))}};
  addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);paint();
})();
