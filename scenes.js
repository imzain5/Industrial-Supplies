(() => {
  const hero=document.querySelector('.hero'),film=hero.querySelector('video');
  const items=[...hero.querySelectorAll('[data-shot]')],layers=[...hero.querySelectorAll('.scene-view')];
  const play=hero.querySelector('#play'),reduced=matchMedia('(prefers-reduced-motion:reduce)');
  let scene=0,request=0,timer;
  async function select(n){
    clearTimeout(timer);
    const ticket=++request;
    if(n){
      const img=layers[n-1];
      if(!img.hasAttribute('src'))img.src=img.dataset.file;
      try{await img.decode();}catch{if(ticket===request&&!manual)select(0);return;}
      if(ticket!==request)return;
      film.pause();
    }else if(!reduced.matches)film.play().catch(()=>{});
    scene=n;
    items.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
    layers.forEach((img,i)=>img.classList.toggle('shown',n===i+1));
    hero.classList.toggle('still',!!n);
    if(n&&!manual)timer=setTimeout(()=>select((n+1)%items.length),7000);
    if(n)play.setAttribute('aria-label',tr('Return to film'));
  }
  const toggle=play.onclick;
  play.onclick=()=>{if(!scene){toggle();return;}select(0);if(reduced.matches)film.play().catch(()=>{});};
  items.forEach((b,i)=>b.onclick=()=>select(i));
  // A complete film loop opens the panorama. Viewers can take control at any point.
  let previous=0,manual=false;
  hero.querySelector('.filmbar').addEventListener('click',()=>{manual=true;clearTimeout(timer);});
  film.addEventListener('timeupdate',()=>{
    if(!manual&&!reduced.matches&&!document.hidden&&previous>1&&film.currentTime<previous-1&&hero.getBoundingClientRect().bottom>0){
      select(1);
    }
    previous=film.currentTime;
  });
})();
