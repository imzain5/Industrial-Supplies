/* Layered dune parallax for the Products hero. Sets --y (px scrolled through the hero) and --p (0–1). */
(()=>{
  const hero=document.querySelector('.campaign');
  if(!hero||!hero.querySelector('.dunes'))return;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)return;
  let H=0,top=0,ticking=false,on=true;
  const measure=()=>{const r=hero.getBoundingClientRect();H=r.height;top=r.top+scrollY};
  const paint=()=>{ticking=false;const y=Math.min(Math.max(scrollY-top,0),H);
    hero.style.setProperty('--y',y.toFixed(1)+'px');hero.style.setProperty('--p',(H?y/H:0).toFixed(4))};
  const ask=()=>{if(on&&!ticking){ticking=true;requestAnimationFrame(paint)}};
  new IntersectionObserver(e=>{on=e[0].isIntersecting;if(on)ask()}).observe(hero);
  addEventListener('scroll',ask,{passive:true});
  addEventListener('resize',()=>{measure();ask()});
  addEventListener('load',()=>{measure();ask()});
  measure();paint();hero.classList.add('dunes-live');
})();
