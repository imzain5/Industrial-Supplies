// Translate the same page structure in both languages. Preserve form values for
// search, product keys, the RFQ store and the email endpoint.
window.isArabic = document.documentElement.lang==='ar';
window.tr = function tr(value){
  if(!isArabic||typeof value!=='string')return value;
  const k=value.trim().replace(/\s+/g,' ');
  const count=k.match(/^(\d+) projects?$/);
  if(count){const n=Number(count[1]);return n===1?'مشروع واحد':n===2?'مشروعان':n+(n>=3&&n<=10?' مشاريع':' مشروعًا');}
  if(Object.hasOwn(AR,k))return AR[k];
  if(k.includes(' · ') && !k.startsWith('Pipe · ') && !k.startsWith('Tube · '))return k.split(' · ').map(tr).join(' · ');
  return k.replace(/^Message too long for an email link. Copy your message to /,'الرسالة طويلة. انسخها إلى بريد إلكتروني وأرسلها إلى ').replace(/^(\d+) of (\d+) projects$/,'$1 من $2 مشروعاً')
    .replace(/^(\d+) matching ranges?$/,'عدد الفئات المطابقة $1').replace(/^(\d+) matching material rows?$/,'عدد المواد المطابقة $1')
    .replace(/^(\d+) (?:ranges?|projects?|line items?)$/,(_,n)=>n+(k.includes('range')?' فئة':k.includes('project')?' مشروع':' بند'))
    .replace(/^(\d+) rows? added\..*$/,'تمت إضافة $1 من الصفوف. راجع الكميات والمواصفات أعلاه.')
    .replace(/^Check row (\d+)\..*$/,'راجع الصف $1. أدخل المنتج وكمية موجبة ووحدة معتمدة. لم تُضف أي صفوف.')
    .replace(/^Added (.+?) (\S+) to your RFQ list\.$/,(_,n,u)=>'أُضيف إلى طلبك '+n+' '+tr(u)+'.')
    .replace(/^Compare \((\d)\/3\)$/,'مقارنة ($1/3)').replace(/^Specify (\d)$/,'حدّد $1')
    .replace(/^Show view |^View (?![a-z])/,'الصورة ').replace(/ongoing/g,'مستمر')
    .replace(/^Compare (.+)$/,(_,p)=>'قارن '+tr(p)).replace(/^Remove (.+)$/,(_,p)=>'حذف '+tr(p))
    .replace(/^Quantity for (.+)$/,(_,p)=>'الكمية المطلوبة من '+tr(p)).replace(/^Specification for (.+)$/,(_,p)=>'مواصفات '+tr(p))
    .replace(/^Material specification for (.+)$/,(_,p)=>'مواصفات مادة '+tr(p))
    .replace(/^(.+) details$/,(_,p)=>'تفاصيل '+tr(p))
    .replace(/, studio view (\d)/,'، الصورة $1').replace('studio portrait','صورة المنتج')
    .replace(/Alloy /g,'سبيكة ').replace(/Nickel /g,'نيكل ').replace(/Monel /g,'مونيل ').replace('titanium grade 2','تيتانيوم من الدرجة 2');
};
window.localize = function localize(root){
  if(!isArabic)return;
  const text=n=>{
    if(!n.parentElement||n.parentElement.closest('script,style,textarea,[data-original],.lang-switch,svg'))return;
    const source=n.data.trim(),translated=tr(source);
    if(source && source!==translated)n.data=n.data.replace(source,()=>translated);
  };
  const element=n=>{
    if(n.tagName==='OPTION'&&!n.hasAttribute('value'))n.value=n.textContent;
    for(const a of ['placeholder','aria-label','title','alt']){
      if(!n.hasAttribute(a))continue;
      let value=n.getAttribute(a);
      if(a==='alt' && value && n.src?.includes('/studio/'))value=tr(value.split(/, studio view| studio portrait| · studio/)[0]);
      if(a==='placeholder'&&value.startsWith('Pipe\t'))value='أنبوب\t12\tمتر\tASTM A106';
      if(n.getAttribute(a)!==tr(value))n.setAttribute(a,tr(value));
    }
  };
  if(root.nodeType===3)return text(root);
  if(root.nodeType===1)element(root);
  const walk=document.createTreeWalker(root,NodeFilter.SHOW_ELEMENT|NodeFilter.SHOW_TEXT);
  while(walk.nextNode())walk.currentNode.nodeType===3?text(walk.currentNode):element(walk.currentNode);
};
(() => {
  document.querySelectorAll('.lang-switch').forEach(a=>{
    a.href=isArabic?'index.html?lang=en':'index.html?lang=ar';
    a.lang=isArabic?'en':'ar';a.textContent=isArabic?'English':'العربية';
  });
  if(!isArabic)return;
  document.querySelectorAll('.specs td:first-child').forEach(n=>n.dataset.family=n.textContent.split(' · ')[0]);
  localize(document.documentElement);
  document.documentElement.classList.remove('translating');
  const map=document.querySelector('.sharjah img[src="uae.svg"]');if(map)map.src='uae-ar.svg';
  document.querySelectorAll('meta[name=description],meta[property="og:description"]').forEach(n=>n.content=document.querySelector('main h1')?.textContent+' — '+(document.querySelector('.productcopy h1+p,.lead,.lede')?.textContent||'توريد المواد الصناعية من الشارقة منذ عام 1993.'));
  document.querySelectorAll('meta[property="og:title"]').forEach(n=>n.content=document.title);
  new MutationObserver(records=>{
    for(const r of records){
      if(r.type==='childList')r.addedNodes.forEach(localize);
      else localize(r.target);
    }
  }).observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['aria-label','placeholder','alt']});
  // Route even newly-created product links in the current language.
  const route=e=>{
    const a=e.target.closest?.('a[href]');
    if(!a||a.classList.contains('lang-switch')||a.hasAttribute('download')||a.getAttribute('href').startsWith('#'))return;
    const u=new URL(a.href);
    if(u.origin===location.origin&&u.pathname.endsWith('.html')){u.searchParams.set('lang','ar');a.href=u.href;}
  };
  document.addEventListener('click',route,true);document.addEventListener('auxclick',route,true);
})();
