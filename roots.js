/* Our Roots: stamps postmarks on arrival, drives chapter progress (--k reveal, --p pin),
   the reading-progress line and the chapter index. */
(()=>{
  const root=document.querySelector('.rt');if(!root)return;
  const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const marks=root.querySelectorAll('.rt-post,.rt-strip,.rt-union,.rt-quote,.rt-album');
  const moving=!still&&'IntersectionObserver' in window;
  if(moving){const io=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('rt-on');io.unobserve(e.target)}}),{rootMargin:'0px 0px -18% 0px'});
    marks.forEach(m=>io.observe(m))}else marks.forEach(m=>m.classList.add('rt-on'));
  const chs=moving?[...root.querySelectorAll('.rt-ch')]:[];let ticking=false;
  const paint=()=>{ticking=false;const vh=innerHeight;
    for(const c of chs){const r=c.getBoundingClientRect();if(r.bottom<-50||r.top>vh+50)continue;
      const k=Math.min(Math.max((vh-r.top)/(vh*.85),0),1);
      const span=Math.max(r.height-vh,1);const p=Math.min(Math.max(-r.top/span,0),1);
      c.style.setProperty('--k',k.toFixed(3));c.style.setProperty('--p',p.toFixed(3))}};
  // Reading progress and chapter index.
  const bar=root.querySelector('.rt-progress'),idx=root.querySelector('.rt-index'),links=idx?[...idx.querySelectorAll('a')]:[];
  const secs=links.map(a=>document.querySelector(a.getAttribute('href'))),album=root.querySelector('.rt-album'),fill=idx&&idx.querySelector('.rt-index-fill');
  const track=()=>{const vh=innerHeight,max=document.documentElement.scrollHeight-vh;
    if(bar)bar.style.setProperty('--rp',(max>0?Math.min(scrollY/max,1):0).toFixed(4));
    if(!idx||!secs[0])return;
    const tops=secs.map(s=>s.getBoundingClientRect().top);
    idx.classList.toggle('rt-index-on',tops[0]<vh*.6&&album.getBoundingClientRect().top>vh*.45);
    let now=-1;tops.forEach((t,i)=>{if(t<=vh*.5)now=i});
    links.forEach((a,i)=>{a.classList.toggle('rt-now',i===now);a.classList.toggle('rt-done',i<now);a.toggleAttribute('aria-current',i===now)});
    let f=0;if(now>=0){const nx=now+1<tops.length?tops[now+1]:album.getBoundingClientRect().top,span=Math.max(nx-tops[now],1);f=(now+Math.min(Math.max((vh*.5-tops[now])/span,0),1))/(links.length-1)}
    fill.style.setProperty('--f',Math.min(f,1).toFixed(4))};
  const ask=()=>{if(!ticking){ticking=true;requestAnimationFrame(()=>{paint();track()})}};
  addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);paint();track();
})();
