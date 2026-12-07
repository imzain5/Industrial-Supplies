(() => {
  const one=s=>document.querySelector(s),many=s=>Array.from(document.querySelectorAll(s));
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const header=one('header');
  header.querySelectorAll('nav a').forEach(a=>{
    const u=new URL(a.href);
    if(!u.hash&&!a.classList.contains('lang-switch')&&u.pathname.split('/').pop()===(location.pathname.split('/').pop()||'index.html'))a.setAttribute('aria-current','page');
  });
  const hero=one('.heritage-banner');
  if(hero){
    const layer=hero.querySelector('img');
    let queued=false;
    const render=()=>{
      queued=false;
      const r=hero.getBoundingClientRect();
      if(r.bottom<0||r.top>innerHeight)return;
      const t=(innerHeight-r.top)/(innerHeight+r.height);
      layer.style.transform=reduced.matches?'none':'translate3d(0,'+((t-.5)*12)+'%,0) scale('+(1.04+.065*t)+')';
      hero.style.setProperty('--travel',(t-.5)*-55+'px');
    };
    addEventListener('scroll',()=>{if(!queued){queued=true;requestAnimationFrame(render);}},{passive:true});render();
  }
  const chapters=one('.chapters');
  if(!chapters)return;
  const entries=many('.records .timeline li'),years=one('.years'),images=many('.chapter-art img');
  const art=['dunes.webp','projects-hero.jpg','project-sadara.jpg','sector-petrochemicals.jpg','sector-oil-gas.jpg','project-raslaffan.jpg','sector-mining-metals.jpg','project-borouge.jpg','project-westqurna.jpg','skyline.webp'];
  const copy=one('.chapter-copy'),buttons=many('.chapter-controls > button');
  const path=one('.chapter-art path');
  let active=-1,layer=0,token=0,down;
  function show(index,focus=false){
    const i=(index+entries.length)%entries.length;
    if(active===i)return;
    const prev=active;
    active=i;
    const cur=++token;
    const entry=entries[i],tab=years.children[i];
    Array.from(years.children).forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));
    if(focus)tab.focus({preventScroll:true});
    const r=tab.getBoundingClientRect(),box=years.getBoundingClientRect();
    years.scrollBy({left:r.left-box.left+(r.width-box.width)/2,behavior:reduced.matches?'instant':'smooth'});
    const date=copy.querySelector('span'),title=copy.querySelector('h3'),body=copy.querySelector('p');
    date.textContent=entry.querySelector('time').textContent;
    title.textContent=entry.querySelector('h3').textContent;
    body.textContent=entry.querySelector('p').textContent;
    path.style.strokeDashoffset=1-(i+1)/entries.length;
    if(!reduced.matches&&prev!==-1){
      [date,title,body].forEach((n,j)=>{
        n.getAnimations().forEach(a=>a.cancel());
        n.animate([{opacity:0,transform:'translateY('+(j?20:40)+'px)',clipPath:'inset(0 0 100% 0)'},{opacity:1,transform:'none',clipPath:'inset(0)'}],{duration:560,delay:j*60,fill:'backwards',easing:'cubic-bezier(.2,.72,.18,1)'});
      });
    }
    const next=images[1-layer];
    next.src='media/'+art[i];
    next.decode().then(()=>{
      if(token!==cur)return;
      next.classList.add('front');images[layer].classList.remove('front');layer=1-layer;
    }).catch(()=>{});
  }
  entries.forEach((entry,i)=>{
    const b=document.createElement('button');b.textContent=entry.querySelector('time').textContent;
    b.onclick=()=>show(i);years.append(b);
  });
  buttons[0].onclick=()=>show(active-1);buttons[1].onclick=()=>show(active+1);
  years.onkeydown=e=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return;
    e.preventDefault();
    show(e.key==='Home'?0:e.key==='End'?entries.length-1:active+(e.key==='ArrowLeft'?-1:1)*(isArabic?-1:1),true);
  };
  chapters.addEventListener('touchstart',e=>{down=e.target.closest('.chapter-controls')?null:e.touches[0];},{passive:true});
  chapters.addEventListener('touchend',e=>{
    if(!down)return;
    const dx=e.changedTouches[0].clientX-down.clientX,dy=e.changedTouches[0].clientY-down.clientY;
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.5)show(active+(dx<0?1:-1)*(isArabic?-1:1));
    down=null;
  },{passive:true});
  images[0].classList.add('front');show(0);
  const play=document.createElement('button');
  play.className='playstory';
  let interval;
  function stop(){
    clearInterval(interval);interval=null;
    play.textContent=isArabic?'▶ تشغيل المسيرة':'▶ Play timeline';
  }
  stop();chapters.append(play);
  play.onclick=()=>{
    if(interval){stop();return;}
    if(active===entries.length-1)show(0);
    play.textContent=isArabic?'Ⅱ إيقاف مؤقت':'Ⅱ Pause timeline';
    interval=setInterval(()=>{show(active+1);if(active===entries.length-1)stop();},6400);
  };
  chapters.addEventListener('pointerdown',e=>{if(e.target!==play)stop();});
  chapters.addEventListener('keydown',e=>{if(e.target!==play)stop();});
  new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)stop();}).observe(chapters);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
})();
