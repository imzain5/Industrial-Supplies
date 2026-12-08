/* Our Roots: stamps postmarks on arrival, drives chapter progress (--k reveal, --p pin). */
(()=>{
  const root=document.querySelector('.rt');if(!root)return;
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const marks=root.querySelectorAll('.rt-post,.rt-strip,.rt-union,.rt-quote,.rt-album');
  if(still||!('IntersectionObserver' in window)){marks.forEach(m=>m.classList.add('rt-on'));return}
  const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('rt-on');io.unobserve(e.target)}}),{rootMargin:'0px 0px -18% 0px'});
  marks.forEach(m=>io.observe(m));
  const chs=[...root.querySelectorAll('.rt-ch')];let ticking=false;
  const paint=()=>{ticking=false;const vh=innerHeight;
    for(const c of chs){const r=c.getBoundingClientRect();if(r.bottom<-50||r.top>vh+50)continue;
      const k=Math.min(Math.max((vh-r.top)/(vh*.85),0),1);
      const span=Math.max(r.height-vh,1);const p=Math.min(Math.max(-r.top/span,0),1);
      c.style.setProperty('--k',k.toFixed(3));c.style.setProperty('--p',p.toFixed(3))}};
  const ask=()=>{if(!ticking){ticking=true;requestAnimationFrame(paint)}};
  addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);paint();
})();
