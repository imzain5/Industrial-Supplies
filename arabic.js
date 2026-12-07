(() => {
  const form=document.querySelector('#ar-form'),select=form.elements.product;
  const grid=document.querySelector('.ar-grid'),search=document.querySelector('#ar-search');
  const active=new URLSearchParams(location.search).get('product');
  for(const p of productIndex){
    select.add(new Option(p.ar,p.key));
    const card=document.createElement('article'),title=document.createElement('h3'),image=new Image();
    image.src='studio/'+p.key+'-1.webp'; image.alt='';image.loading='lazy';
    title.textContent=p.ar;
    const technical=document.createElement('a'),quote=document.createElement('a');
    technical.href=p.key+'.html';technical.textContent='التفاصيل بالإنجليزية ↗';
    quote.href='#quote';quote.textContent='طلب عرض سعر ←';
    quote.onclick=()=>{select.value=p.key;};
    card.append(image,title,technical,quote);
    card.dataset.terms=[p.ar,p.name,p.sub,...p.types,...p.rows].join(' ').toLowerCase();
    if(p.key===active){
      grid.prepend(card);select.value=p.key;
      document.querySelector('#english').href=p.key+'.html';
    }else grid.append(card);
  }
  search.oninput=()=>{
    const terms=search.value.toLowerCase().trim().split(/\s+/);
    let count=0;
    for(const card of grid.children){
      card.hidden=!terms.every(s=>card.dataset.terms.includes(s));
      if(!card.hidden)count++;
    }
    document.querySelector('#ar-total').textContent=count?'عدد النتائج · '+count:'لم نجد نتائج. جرّب اسماً آخر أو تواصل معنا.';
  };
  search.oninput();
  form.onsubmit=e=>{
    e.preventDefault();
    const f=form.elements;
    const body=encodeURIComponent([f.customer.value,f.email.value,select.selectedOptions[0].textContent,f.message.value].join('\n\n'));
    if(body.length>6000){form.querySelector('[role=status]').textContent='الرسالة طويلة. يرجى نسخها إلى بريد إلكتروني وإرسالها إلى sales@industrialsupplies.ae';return;}
    location.href='mailto:sales@industrialsupplies.ae?subject='+encodeURIComponent('طلب عرض سعر')+'&body='+body;
  };
})();
