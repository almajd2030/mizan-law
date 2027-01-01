'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let LAWS=[],ARTS=[],IDX=null,DL=null,ready=false;
const SH={},SHREQ={};
const MZ={};
window.MZ=MZ;

/* ---------- data ---------- */
let NUMS=null;
async function loadCore(){
  fetch('data/nums.json?v=1').then(r=>r.json()).then(j=>{NUMS=j;}).catch(()=>{});
  const [l,i,d]=await Promise.all([
    fetch('data/laws.json?v=5').then(r=>r.json()),
    fetch('data/idx.json?v=5').then(r=>r.json()),
    fetch('data/dl.json?v=5').then(r=>r.json())]);
  LAWS=l;IDX=i;DL=d;
}
async function ensureArts(ids){
  const CH=(DL&&DL.chunk)||600,need=new Set();
  ids.forEach(i=>{if(!ARTS[i])need.add(Math.floor(i/CH));});
  await Promise.all([...need].map(s=>{
    if(SHREQ[s])return SHREQ[s];
    SHREQ[s]=fetch('data/sh/'+s+'.json?v=5').then(r=>r.json()).then(a=>{a.forEach((x,k)=>{ARTS[s*CH+k]=x;});SH[s]=1;}).catch(()=>{});
    return SHREQ[s];
  }));
}
/* ---------- text ---------- */
const DIAC=/[\u0617-\u061A\u064B-\u0652\u0670\u06D6-\u06ED\u0640\u060C\u061B\u061F\u066B\u066C\u066D\u00AB\u00BB]/g;
function norm(s){return (s||'').normalize('NFKC').replace(DIAC,'')
 .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي')
 .replace(/[٠-٩۰-۹]/g,d=>{const i='٠١٢٣٤٥٦٧٨٩'.indexOf(d);return i>=0?i:'۰۱۲۳۴۵۶۷۸۹'.indexOf(d);}).replace(/[^\w\u0600-\u06FF]+/g,' ').trim().toLowerCase();}
const STOP=new Set('من في على الى عن ان انه التي الذي هذا هذه هو هي ما لا لم لن قد كان كانت يكون مع او ثم بل كل بعض غير بين عند'.split(' '));
const FILLER=new Set('ايه إيه لو ازاي ازاى ليه هل مين امتى فين ممكن عايز عايزه عايزة يعني كده'.split(' '));
const BOILER=new Set('قانون ماده وزير الوزراء يعمل نشر الجريده الرسميه صدر قصر الجمهوريه تنفيذ احكام نص هذا القانونين تلغي مكرر بشان شان بتاريخ تاريخ رقم سنه'.split(' '));
const tok=s=>norm(s).split(' ').filter(w=>w.length>1&&!STOP.has(w));
const dtok=s=>tok(s).filter(w=>!BOILER.has(w)&&!FILLER.has(w));
const esc=s=>(s==null?'':String(s)).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function foldNum(t){return (t||'').replace(/[٠-٩۰-۹]/g,d=>{const i='٠١٢٣٤٥٦٧٨٩'.indexOf(d);return i>=0?i:'۰۱۲۳۴۵۶۷۸۹'.indexOf(d);});}
function numOf(a){return foldNum(String((a&&a.n)!=null?a.n:'')).replace(/^0+(?=\d)/,'');}
function lawLabel(l){if(!l)return '';if(!l.num)return l.title;if(l.title.includes('رقم')&&l.title.includes(l.year))return l.title;return `${l.title} — رقم ${l.num} لسنة ${l.year}`;}

/* ---------- search ---------- */
function decode(v){let n=0,out=[];v.split('.').forEach(p=>{const st=p.indexOf('*');const d=parseInt(st<0?p:p.slice(0,st),36);const tf=st<0?1:parseInt(p.slice(st+1),36);n+=d;out.push([n,tf||1]);});return out;}
const TOPICS=[
 {k:['ايجار','ايجارات','الايجار','مستاجر','مؤجر','اخلاء','طرد من العين','زياده الايجار','قيمه ايجاريه','عين مؤجره','تأجير','ايجار قديم','ايجار جديد'],laws:[['49','1977'],['4','1996'],['131','1948']],arts:[['49','1977','29'],['49','1977','24'],['49','1977','1'],['131','1948','597']]},
 {k:['فصل تعسفي','انهاء الخدمه','فصل من العمل','مكافاه','مستحقات','اجر','راتب','مرتب','استقاله','اجازه','ساعات العمل','عامل','موظف','عمل'],laws:[['14','2025'],['12','2003'],['148','2019']],arts:[['12','2003','122'],['12','2003','67'],['12','2003','34']]},
 {k:['تحرش','تحرش جنسي'],laws:[['58','1937'],['14','2025']],arts:[['58','1937','306',3]]},
 {k:['سرقه بالاكراه','سرقة بالاكراه','سرقه باكراه'],laws:[['58','1937']],arts:[['58','1937','314']]},
 {k:['قتل','قتل عمد'],laws:[['58','1937']],arts:[['58','1937','234']]},
 {k:['نصب','احتيال'],laws:[['58','1937']],arts:[['58','1937','336']]},
 {k:['جريمه','جنايه','جنحه','عقوبه','حبس','سرقه','ضرب','تهديد','اختلاس','تزوير','سب','قذف','مخدرات','رشوه'],laws:[['58','1937'],['182','1960']],arts:[]},
 {k:['محضر','بلاغ','نيابه','حبس احتياطي','اجراءات جنائيه','معارضه','جنحه مباشره'],laws:[['174','2025'],['150','1950']],arts:[]},
 {k:['دعوي','مرافعه','استئناف','نقض','ميعاد','اعلان','اختصاص','حكم','تنفيذ','خصومه'],laws:[['13','1968']],arts:[]},
 {k:['نفقه'],laws:[['25','1920'],['1','2000']],arts:[['25','1920','1'],['25','1920','4'],['1','2000','77']]},
 {k:['خلع'],laws:[['1','2000']],arts:[['1','2000','20']]},
 {k:['طلاق','حضانه','مهر','ميراث','وصيه','نسب','زواج','رويه','مسكن الزوجيه','قائمه منقولات'],laws:[['25','1920'],['1','2000'],['10','2004']],arts:[]},
 {k:['تعويض','ضرر'],laws:[['131','1948']],arts:[['131','1948','163']]},
 {k:['ضريبه','ضريبه دخل','ضريبه القيمه المضافه','تهرب ضريبي','اقرار ضريبي','جمارك'],laws:[['91','2005'],['67','2016']],arts:[]},
 {k:['تامينات','معاش','تامين اجتماعي'],laws:[['148','2019']],arts:[]},
 {k:['شركه','شركات','مساهمه','جمعيه عموميه','تاسيس شركه','رئيس مجلس الاداره'],laws:[['159','1981']],arts:[]},
 {k:['تحكيم','هيئه تحكيم','شرط تحكيم'],laws:[['27','1994']],arts:[]},
 {k:['بناء','ترخيص بناء','مخالفه بناء','تعلبه','ترميم','هدم'],laws:[['119','2008']],arts:[]},
 {k:['شهر عقاري','تسجيل عقاري','صحيفه عينيه','سماع شهره'],laws:[['114','1946']],arts:[]},
 {k:['شيك بدون رصيد','شيك'],laws:[['17','1999']],arts:[['17','1999','534'],['17','1999','535']]},
 {k:['كمبياله','سجل تجاري','تاجر'],laws:[['17','1999']],arts:[]},
 {k:['مخالفه مروريه','رخصه قياده','حادثه','سياره','مرور'],laws:[['66','1973']],arts:[]},
 {k:['مستهلك','سلعه معيبه','ضمان','استبدال','استرجاع'],laws:[['181','2018']],arts:[]},
 {k:['محكمه اقتصاديه'],laws:[['120','2008']],arts:[]}
];
let TOPICMAP=null;
function artId(num,year,no,occ){
  const l=LAWS.find(x=>x.num===num&&x.year===year); if(!l)return null;
  const cands=((NUMS&&NUMS[String(no)])||[]).filter(id=>{const ll=lawOf(id);return ll&&ll.id===l.id;});
  if(!cands.length)return null;
  const k=Math.min(Math.max((occ||1)-1,0),cands.length-1);
  return cands.sort((a,b)=>a-b)[k];
}
function topicBoost(q){
  if(!q)return null;
  if(!TOPICMAP){
    TOPICMAP=new Map();
    TOPICS.forEach(t=>{
      t.ids=t.laws.map(([n,y])=>{const l=LAWS.find(x=>x.num===n&&x.year===y);return l?l.id:null;}).filter(x=>x!==null);
      t.aids=(t.arts||[]).map(([n,y,a,o])=>artId(n,y,a,o)).filter(x=>x!==null);
    });
  }
  const qs=' '+norm(q)+' ';
  const out=new Map();
  for(const t of TOPICS){
    if(!t.k.some(k=>qs.includes(' '+norm(k)+' ')))continue;
    for(const id of t.ids)out.set(id,Math.max(out.get(id)||1,2.8));
    for(const id of t.aids)out.set(id,Math.max(out.get(id)||1,6));
  }
  return out.size?out:null;
}
function postingsFor(t){
  const out=new Map();
  if(IDX[t]){for(const [i,c] of decode(IDX[t]))out.set(i,(out.get(i)||0)+c);}
  if(t.length>=3){
    for(const k in IDX){
      if(k===t||!k.includes(t))continue;
      const w=k.startsWith(t)?0.55:0.35;
      for(const [i,c] of decode(IDX[k]))out.set(i,(out.get(i)||0)+c*w);
    }
  }
  return out;
}
function search(qstr,q0){
  const q=qstr.trim();
  if(!q)return [];
  if(/^\d+$/.test(q)){
    const want=parseInt(q,10),out=[],seen=new Set();
    LAWS.forEach(l=>{if(parseInt(l.num,10)===want)for(let i=l.a0;i<l.a1;i++){if(!seen.has(i)){seen.add(i);out.push({id:i,score:2});}}});
    const byNum=(NUMS&&(NUMS[q]||NUMS[String(want)]))||[];
    byNum.forEach(i=>{if(!seen.has(i)){seen.add(i);out.push({id:i,score:1.5});}});
    return out.slice(0,200);
  }
  const terms=dtok(q); if(!terms.length)return [];
  const N=(DL&&DL.n)||1,k1=1.4,b=.72,avg=(DL&&DL.avg)||74;
  const sc=new Map(),cov=new Map(),qt=[...new Set(terms)];
  for(const t of qt){
    const pl=postingsFor(t); if(!pl.size)continue;
    const df=pl.size,idf=Math.log(1+(N-df+.5)/(df+.5));
    for(const [i,c] of pl){
      const dl=(DL&&DL.dl&&DL.dl[i])||avg;
      sc.set(i,(sc.get(i)||0)+idf*(c*(k1+1))/(c+k1*(1-b+b*dl/avg)));
      cov.set(i,(cov.get(i)||0)+1);
    }
  }
  const KI=keyIds(),SU=superseded(),TB=topicBoost(q0||qstr);
  for(const [i,v] of sc){const l=lawOf(i);if(!l)continue;let m=1;
    if(qt.length>1)m*=(1+0.55*(cov.get(i)||0)/qt.length);
    if(KI.has(l.id))m*=1.22;
    if(SU.has(l.id))m*=0.72;
    if(TB&&TB.has(l.id))m*=TB.get(l.id);
    sc.set(i,v*m);}
  if(TB&&sc.size){
    const mx=Math.max(...sc.values());
    const arts=[...TB.entries()].filter(([,f])=>f>=6);
    arts.forEach(([id],k)=>{const floor=mx*(1.06+0.03*(arts.length-k));const cur=sc.get(id)||0;if(cur<floor)sc.set(id,floor);});
  }
  return [...sc.entries()].filter(([i])=>!isOff(i)).sort((x,y)=>y[1]-x[1]).slice(0,60).map(([id,score])=>({id,score}));
}
function snip(text,terms){
  if(!text)return '';
  let out=esc(text.slice(0,240));
  (terms||[]).slice(0,4).forEach(w=>{try{out=out.replace(new RegExp('('+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','gi'),'<mark>$1</mark>');}catch(e){}});
  return out+(text.length>240?'…':'');
}

/* ---------- navigation ---------- */
let history_=[];
function show(id,push){
  const cur=$$('.screen.on')[0];
  if(cur&&cur.id!==id&&push!==false)history_.push(cur.id);
  $$('.screen').forEach(s=>s.classList.toggle('on',s.id===id));
  $('#back').classList.toggle('on',history_.length>0);
  window.scrollTo({top:0,behavior:'instant'});
  $$('nav button').forEach(b=>b.classList.remove('on'));
  const map={'s-home':'home','s-search':'search','s-case':'case','s-ask':'ask','s-about':'about'};
  const bar=$('#askbar'); if(bar) bar.style.display=(id==='s-ask')?'block':'none';
  if(map[id]){const b=$$('nav button').find(x=>x.dataset.t===map[id]);if(b)b.classList.add('on');}
}
MZ.tab=t=>{history_=[];show('s-'+t,false);if(t==='laws')renderLaws();if(t==='saved')renderSaved();if(t==='ask'){renderThread();setTimeout(()=>$('#askInput').focus(),200);}};
MZ.goSearch=()=>{show('s-search');setTimeout(()=>$('#q').focus(),120);};
$('#back').onclick=()=>{const p=history_.pop();if(p){show(p,false);}else show('s-home',false);};
$$('nav button').forEach(b=>b.onclick=()=>MZ.tab(b.dataset.t));

/* ---------- render: search ---------- */
function buildChips(){
  const pick=['قانون العقوبات','القانون المدني','قانون الإجراءات الجنائية','قانون المرافعات','قانون العمل','قانون الشركات','الدستور'];
  const box=$('#chips');box.innerHTML='';
  pick.forEach(name=>{
    const law=LAWS.find(l=>l.title.includes(name)||l.name.includes(name));
    if(!law)return;
    const b=document.createElement('button');b.className='chip';b.textContent=name;
    b.onclick=()=>{$$('.chip').forEach(c=>c.classList.remove('on'));b.classList.add('on');openLaw(law.id);};
    box.appendChild(b);
  });
}
async function doSearch(){
  if(!ready)return;
  const q=$('#q').value;$$('.chip').forEach(c=>c.classList.remove('on'));
  const box=$('#results');
  if(!q.trim()){box.innerHTML=emptyBox('ابدأ الكتابة للبحث','جرّب كلمة زي «إيجار» أو «تحرش»، أو رقم مادة زي 306، أو رقم قانون زي 131.');return;}
  const res=search(expandQuery(q),q);
  if(!res.length){box.innerHTML=emptyBox('مفيش نتائج','جرّب كلمة تانية أو رقم قانون/مادة. القاعدة فيها '+LAWS.length+' قانون.');return;}
  const terms=dtok(q);
  const CH=(DL&&DL.chunk)||600;
  const groups=new Map();
  res.forEach(x=>{const sh=Math.floor(x.id/CH);if(!groups.has(sh))groups.set(sh,[]);});
  const all=[...groups.keys()];
  box.innerHTML='<p class="muted" style="margin:6px 0 12px">'+res.length+' نتيجة</p><div id="rlist"></div><div id="rmore"></div>';
  const list=$('#rlist'),more=$('#rmore');
  const row=(id)=>{const a=ARTS[id];if(!a)return '';const l=LAWS[a.l];
    return `<a class="res" href="javascript:void 0" onclick="MZ.openArticle(${id})">
      <div class="top"><span class="pill">مادة ${esc(numOf(a))}</span><span class="law">${esc((l&&l.title||'').slice(0,42))}</span></div>
      <p>${snip(a.t,terms)}</p></a>`;};
  const paint=()=>{list.innerHTML=res.filter(x=>ARTS[x.id]).map(x=>row(x.id)).join('');};
  let first=all.slice(0,8),restShards=all.slice(8);
  await Promise.all(first.map(sh=>ensureArts([sh*CH]).then(paint)));
  if(restShards.length){
    more.innerHTML='<button class="btn ghost" id="btnMore">عرض باقي النتائج ('+(res.filter(x=>!ARTS[x.id]).length)+')</button>';
    $('#btnMore').onclick=async()=>{more.innerHTML='<p class="muted">بجيب باقي النتائج…</p>';
      await Promise.all(restShards.map(sh=>ensureArts([sh*CH]).then(paint)));
      more.innerHTML='';};
  }
}
function emptyBox(t,p){return `<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg><b>${t}</b><p>${p}</p></div>`;}
let tmr;$('#q').addEventListener('input',()=>{clearTimeout(tmr);tmr=setTimeout(doSearch,200);});

/* ---------- render: article ---------- */
MZ.openArticle=async id=>{
  await ensureArts([id]);
  const a=ARTS[id];if(!a)return;
  const l=LAWS[a.l];
  const saved=getSaved();
  $('#article').innerHTML=`
    <div class="arthead">
      <div class="artnum">مادة ${esc(numOf(a))}<small>${esc(l.year||'')}</small></div>
      <div class="lawbadge">⚖ ${esc(lawLabel(l))}</div>
      <div class="arttext">${esc(a.t)}</div>
    </div>
    <div class="actions">
      <button class="act ${saved.includes(id)?'on':''}" id="btnSave">${saved.includes(id)?'✓ محفوظة':'حفظ'}</button>
      <button class="act" id="btnCopy">نسخ</button>
      <button class="act" id="btnShare">مشاركة</button>
      <a class="act" href="${esc(l.src)}" target="_blank" rel="noopener">المصدر ↗</a>
    </div>
    <div class="notice">النص منقول من المصدر بلينكه أعلاه. راجع الأصل قبل الاعتماد عليه — التطبيق مساعد بحث ومراجعة، وليس رأيًا قانونيًا.</div>
    <div class="row" style="margin-top:6px">
      <button class="btn ghost" onclick="MZ.prevArt(${id})">المادة السابقة</button>
      <button class="btn ghost" onclick="MZ.nextArt(${id})">المادة التالية</button>
    </div>`;
  show('s-article');
  $('#btnSave').onclick=()=>{toggleSaved(id);MZ.openArticle(id);};
  $('#btnCopy').onclick=async()=>{try{await navigator.clipboard.writeText(`مادة ${a.n} — ${lawLabel(l)}\n${a.t}\n${l.src}`);$('#btnCopy').textContent='✓ تم النسخ';}catch(e){}};
  $('#btnShare').onclick=async()=>{const txt=`مادة ${a.n} — ${lawLabel(l)}\n${a.t}\n${l.src}`;
    if(navigator.share){try{await navigator.share({title:'مادة '+a.n,text:txt});}catch(e){}}else{location.href='https://wa.me/?text='+encodeURIComponent(txt);}};
};
MZ.prevArt=id=>{const l=lawOf(id);const min=l?l.a0:0;if(id>min)MZ.openArticle(id-1);};
MZ.nextArt=id=>{const l=lawOf(id);const max=l?l.a1-1:ARTS.length-1;if(id<max)MZ.openArticle(id+1);};

/* ---------- saved ---------- */
function getSaved(){try{return JSON.parse(localStorage.getItem('mz_saved')||'[]');}catch(e){return [];}}
function toggleSaved(id){const s=getSaved();const i=s.indexOf(id);if(i<0)s.push(id);else s.splice(i,1);localStorage.setItem('mz_saved',JSON.stringify(s));}
async function renderSaved(){
  const s=getSaved(),box=$('#savedlist');
  if(!s.length){box.innerHTML=`<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M6 4h12v16l-6-4-6 4z"/></svg><b>مفيش محفوظات</b><p>افتح أي مادة واضغط «حفظ» وهتلاقيها هنا.</p></div>`;return;}
  await ensureArts(s);
  box.innerHTML=s.map(id=>{const a=ARTS[id];if(!a)return '';const l=LAWS[a.l];
    return `<a class="res" href="javascript:void 0" onclick="MZ.openArticle(${id})"><div class="top"><span class="pill">مادة ${esc(numOf(a))}</span><span class="law">${esc((l&&l.title||'').slice(0,40))}</span></div><p>${esc((a.t||'').slice(0,200))}</p></a>`;}).join('');
}

/* ---------- laws ---------- */
function renderLaws(){
  const box=$('#lawlist');
  const KEY=['131-1948','58-1937','174-2025','150-1950','13-1968','25-1968','17-1999','159-1981','12-2003','14-2025','27-1994','181-2018','119-2008','66-1973','91-2005','67-2016'];
  const key=KEY.map(k=>{const[n,y]=k.split('-');return LAWS.find(l=>l.num===n&&l.year===y);}).filter(Boolean);
  const rest=LAWS.filter(l=>!key.includes(l)).sort((a,b)=>b.count-a.count).slice(0,60);
  const card=l=>`<a class="res" href="javascript:void 0" onclick="MZ.openLaw(${l.id})"><div class="top"><span class="pill">${l.num?('رقم '+esc(l.num)+' لسنة '+esc(l.year)):'دستور'}</span><span class="law">${esc(l.count)} مادة</span></div><p style="-webkit-line-clamp:1">${esc(l.title)}</p></a>`;
  box.innerHTML=`<h3 class="h-l">القوانين الأساسية</h3>`+key.map(card).join('')+`<h3 class="h-l">الأكثر موادً</h3>`+rest.map(card).join('');
}
MZ.openLaw=async id=>{
  const l=LAWS[id];
  const ids=[];for(let i=l.a0;i<l.a1;i++)ids.push(i);
  $('#article').innerHTML=`<div class="arthead"><div class="artnum" style="font-size:22px;letter-spacing:-.5px">${esc(l.title)}</div>
    <div class="lawbadge">${l.num?('رقم '+esc(l.num)+' لسنة '+esc(l.year)):'دستور'} · ${esc(l.count)} مادة</div>
    <a class="lawbadge" href="${esc(l.src)}" target="_blank" rel="noopener" style="margin-inline-start:8px">المصدر ↗</a></div>
    <p class="muted" style="margin:14px 0">جاري تحميل المواد…</p>`;
  show('s-article');
  await ensureArts(ids);
  const list=ids.filter(i=>ARTS[i]).map(i=>`<a class="res" href="javascript:void 0" onclick="MZ.openArticle(${i})"><div class="top"><span class="pill">مادة ${esc(numOf(ARTS[i]))}</span></div><p>${esc((ARTS[i].t||'').slice(0,180))}</p></a>`).join('');
  $('#article').innerHTML=`<div class="arthead"><div class="artnum" style="font-size:22px;letter-spacing:-.5px">${esc(l.title)}</div>
    <div class="lawbadge">${l.num?('رقم '+esc(l.num)+' لسنة '+esc(l.year)):'دستور'} · ${esc(l.count)} مادة</div>
    <a class="lawbadge" href="${esc(l.src)}" target="_blank" rel="noopener" style="margin-inline-start:8px">المصدر ↗</a></div>${list}`;
};

/* ---------- case ---------- */
const DOCS=[];let ocrWorker=null,OFFLINE_USED=false,HANDWRITTEN=false;
const OCR_ENDPOINT=window.MIZAN_OCR_ENDPOINT||'';
function step(n){
  [1,2,3,4].forEach(i=>{const el=$('#stp'+i);el.classList.toggle('on',i===n);el.classList.toggle('done',i<n);});
  $('#caseStep1').style.display=n===1?'block':'none';
  $('#caseStep2').style.display=n===2?'block':'none';
}
function addDoc(file,kind){
  DOCS.push({id:Date.now()+Math.random(),file,kind,url:URL.createObjectURL(file),status:'pending',text:'',conf:null,name:file.name||('صورة '+(DOCS.length+1))});
  renderDocs();
}
function renderDocs(){
  const box=$('#docs');
  $('#docsEmpty').style.display=DOCS.length?'none':'block';
  box.innerHTML=DOCS.map((d,i)=>{
    const st=d.status==='done'?`<span class="st ok">اتقرأ · ثقة ${d.conf!=null?Math.round(d.conf)+'%':'-'}</span>`
      :d.status==='low'?`<span class="st wr">قراءة غير واضحة — راجع النص</span>`
      :d.status==='err'?`<span class="st rd">فشلت القراءة</span>`:`<span class="st">لسه ما اتقراش</span>`;
    const th=d.kind==='pdf'?'<div style="width:56px;height:56px;display:grid;place-items:center;background:#241c14;border-radius:10px;font-size:11px">PDF</div>':`<img src="${d.url}" alt="">`;
    return `<div class="doc">${th}<div class="i"><div class="nm">${esc(d.name)}</div>${st}</div>
      <button class="ico" data-up="${i}">▲</button><button class="ico" data-del="${i}">✕</button></div>`;
  }).join('');
  $$('[data-del]').forEach(b=>b.onclick=()=>{DOCS.splice(+b.dataset.del,1);renderDocs();});
  $$('[data-up]').forEach(b=>b.onclick=()=>{const i=+b.dataset.up;if(i>0){[DOCS[i-1],DOCS[i]]=[DOCS[i],DOCS[i-1]];renderDocs();}});
}
$('#btnCam').onclick=()=>$('#inCam').click();
$('#btnFile').onclick=()=>$('#inFile').click();
$('#btnPdf').onclick=()=>$('#inPdf').click();
['inCam','inFile','inPdf'].forEach(id=>$('#'+id).onchange=e=>{[...e.target.files].forEach(f=>addDoc(f,f.type==='application/pdf'?'pdf':'img'));e.target.value='';});
async function pdfToImages(file){
  const pdfjs=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.worker.min.mjs';
  const doc=await pdfjs.getDocument({data:await file.arrayBuffer()}).promise,out=[];
  for(let p=1;p<=doc.numPages;p++){
    const page=await doc.getPage(p),vp=page.getViewport({scale:2});
    const cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;
    await page.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
    out.push(cv.toDataURL('image/jpeg',.9));
  }
  return out;
}
function deviceId(){let d=localStorage.getItem('mz_dev');if(!d){d='mz-'+Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem('mz_dev',d);}return d;}
async function toB64(src){const b=await (await fetch(src)).blob();return new Promise(res=>{const r=new FileReader();r.onload=()=>res(String(r.result).split(',')[1]);r.readAsDataURL(b);});}
async function ocrRemote(imgSrc,mime){
  const image=await toB64(imgSrc);
  const r=await fetch(OCR_ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json','x-device-id':deviceId()},body:JSON.stringify({image,mime:mime||'image/jpeg'})});
  const d=await r.json();
  if(!r.ok)throw new Error(d.error||('HTTP '+r.status));
  return d;
}
$('#btnOcr').onclick=async()=>{
  if(!DOCS.length){$('#ocrMsg').innerHTML='<span style="color:var(--wr)">ضيف مستند الأول.</span>';return;}
  const offline=$('#offline').checked;HANDWRITTEN=$('#hand').checked;
  if(!OCR_ENDPOINT&&!offline){
    $('#ocrMsg').innerHTML='<span style="color:var(--wr)">قراءة الورق محتاجة اتصال بالإنترنت (قراءة بصرية دقيقة). لو مضطر أوفلاين فعّل «قراءة محلية» — دقتها أقل والأرقام غير موثوقة.</span>';
    return;
  }
  $('#bar').style.display='block';$('#btnOcr').disabled=true;
  const setP=(p,m)=>{$('#bar i').style.width=p+'%';$('#ocrMsg').textContent=m;};
  if(OCR_ENDPOINT&&!offline){
    try{
      OFFLINE_USED=false;
      const texts=[];
      for(let i=0;i<DOCS.length;i++){
        const d=DOCS[i];
        if(d.status==='done'||d.status==='low'){texts.push(d.text);continue;}
        setP(Math.round(i/DOCS.length*100),`قراءة ${d.name}…`);
        try{
          let imgs=[d.url];if(d.kind==='pdf')imgs=await pdfToImages(d.file);
          let all='',cs=0,cnt=0,used=0,lim=0;
          for(const img of imgs){
            const res=await ocrRemote(img,'image/jpeg');
            all+=(res.text||'')+'\n';cs+=(res.confidence||0);cnt++;used=res.used;lim=res.limit;
          }
          d.text=all.trim();d.conf=cnt?cs/cnt*100:0;
          d.status=d.text.length>25?'done':'err';
          if(d.status==='done'&&d.conf<80)d.status='low';
          texts.push(d.text);
          if(lim)$('#ocrMsg').textContent=`استهلكت ${used} من ${lim} صفحة النهاردة.`;
        }catch(e){d.status='err';texts.push('');$('#ocrMsg').textContent='فشلت قراءة '+d.name+' ('+(e.message||'')+')';}
        renderDocs();
      }
      $('#caseText').value=texts.join('\n\n———\n\n').trim();
      setP(100,'خلصت القراءة. راجع النص والأرقام قبل التحليل.');
      renderCritical();step(2);
    }catch(e){$('#ocrMsg').textContent='خدمة القراءة مش متاحة دلوقتي.';}
    $('#btnOcr').disabled=false;
    return;
  }
  try{
    OFFLINE_USED=true;
    if(!ocrWorker){setP(4,'جاري تحميل محرك القراءة…');ocrWorker=await Tesseract.createWorker('ara',1,{logger:m=>{if(m.status==='recognizing text')setP(Math.max(6,Math.round(m.progress*100)),'جاري القراءة…');}});}
    const texts=[];
    for(let i=0;i<DOCS.length;i++){
      const d=DOCS[i];
      if(d.status==='done'||d.status==='low'){texts.push(d.text);continue;}
      setP(Math.round(i/DOCS.length*100),`قراءة ${d.name}…`);
      try{
        let imgs=[d.url];if(d.kind==='pdf')imgs=await pdfToImages(d.file);
        let all='',cs=0,cnt=0;
        for(const img of imgs){const r=await ocrWorker.recognize(img);all+=(r.data.text||'')+'\n';cs+=(r.data.confidence||0);cnt++;}
        d.text=all.trim();d.conf=cnt?cs/cnt:0;
        d.status=d.text.length>25?'done':'err';
        if(d.status==='done'&&d.conf<65)d.status='low';
        texts.push(d.text);
      }catch(e){d.status='err';texts.push('');}
      renderDocs();
    }
    $('#caseText').value=texts.join('\n\n———\n\n').trim();
    setP(100,'خلصت القراءة المحلية. راجع النص والأرقام كلها قبل التحليل.');
    renderCritical();step(2);
  }catch(e){$('#ocrMsg').textContent='محرك القراءة مش متاح دلوقتي.';}
  $('#btnOcr').disabled=false;
};
function scanCritical(t){
  const f=foldNum(t);
  const raw=f.match(/\d{1,2}\s*[\/\-\.]\s*\d{1,2}\s*[\/\-\.]\s*\d{2,4}/g)||[];
  const ok=(d)=>{const p=d.split(/[\/\-\.]/).map(x=>parseInt(x.trim(),10));
    if(p.length!==3)return false;const [a,b,y]=p;
    const yr=y<100?(y>40?1900+y:2000+y):y;
    if(yr<1900||yr>2100)return false;
    if(a<1||a>31||b<1||b>12)return false;return true;};
  const named=f.match(/\d{1,2}\s*(?:من\s*)?(?:يناير|فبراير|مارس|ابريل|أبريل|مايو|يونيو|يوليو|اغسطس|أغسطس|سبتمبر|اكتوبر|أكتوبر|نوفمبر|ديسمبر)\s*(?:سنة\s*)?\d{4}/g)||[];
  const dates=[...new Set(raw.filter(ok).concat(named))];
  const money=[...new Set(f.match(/\d[\d,\.]{2,}\s*(?:جنيه|ج\.م|ألف|الف|مليون)/g)||[])];
  const arts=[...new Set(f.match(/(?:المادة|مادة|م)\s*\(?\s*\d+\s*\)?/g)||[])];
  const nums=[...new Set(f.match(/\b\d{3,}\b/g)||[])].filter(x=>!dates.some(d=>d.includes(x))).slice(0,10);
  return {dates,money,arts,nums};
}
function renderCritical(){
  const t=$('#caseText').value,box=$('#crit');
  const sc=scanCritical(t);
  const chip=(a,c)=>a.length?a.map(x=>`<span class="critchip ${c}">${esc(x)}</span>`).join(''):'<span class="muted">—</span>';
  box.innerHTML=`<div class="muted" style="margin:14px 0 6px">راجع الأرقام دي بنفسك — هي أخطر حاجة في الشغل القانوني:</div>
    <div style="font-size:12px;line-height:2.1"><b>تواريخ:</b> ${chip(sc.dates,'d')}<br><b>مبالغ:</b> ${chip(sc.money,'m')}<br><b>إشارات مواد:</b> ${chip(sc.arts,'a')}<br><b>أرقام:</b> ${chip(sc.nums,'n')}</div>`;
}
$('#caseText').addEventListener('input',()=>{clearTimeout(window._ct);window._ct=setTimeout(renderCritical,350);});

/* ---------- analysis ---------- */
const DOMAINS={
 'جنائي':['جريمه','جنايه','جنه','عقوبه','حبس','سجن','متهم','نيابه','بلاغ','سرقه','قتل','ضرب','تهديد','تزوير','نصب','مخدرات','اختلاس','تحرش','سب','قذف'],
 'مدني':['عقد','التزام','تعويض','ضرر','فسخ','بطلان','ملكيه','حيازه','دين','فايده','رهن','ضمان','اجاره','ايجار','مستاجر','مالك'],
 'تجاري':['شركه','تجاري','شيك','كمبياله','افلاس','علامه تجاريه','وكاله','بضاعه','توريد'],
 'عمل':['عامل','موظف','اجر','راتب','فصل','استقاله','مكافاه','نهايه الخدمه','اجازه','تامينات'],
 'احوال شخصيه':['طلاق','زواج','نفقه','حضانه','مهر','خلع','نسب','ميراث','وصيه'],
 'اجراءات':['دعوي','اختصاص','استئناف','نقض','طعن','ميعاد','اعلان','حكم','محكمه','خصومه'],
 'ضرائب':['ضريبه','ضريبي','تهرب ضريبي','اقرار ضريبي'],
 'عقاري':['شهر عقاري','تسجيل','رهن عقاري','بناء','تراخيص']
};
function detectDomains(t){const s=' '+norm(t)+' ',sc={};for(const[d,ws]of Object.entries(DOMAINS))sc[d]=ws.reduce((a,w)=>a+(s.includes(' '+norm(w))?1:0),0);
  return Object.entries(sc).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);}
function extract(t){
  const sc=scanCritical(t);
  const parties=[];const re=/(?:المدعي|المدعى عليه|المتهم|المجني عليه|الطرف الأول|الطرف الثاني|المستأنف|الشاكي|المشكو في حقه)\s*[:\-–]?\s*([^\n\.،؛]{3,60})/g;let m;
  while((m=re.exec(t))!==null)parties.push(m[0].trim());
  const sents=t.split(/[\n\.؛]+/).map(s=>s.trim()).filter(s=>s.length>25);
  return {dates:sc.dates,money:sc.money,parties:[...new Set(parties)].slice(0,10),sents};
}
function lawOf(id){let lo=0,hi=LAWS.length-1;while(lo<=hi){const m=(lo+hi)>>1,l=LAWS[m];if(id<l.a0)hi=m-1;else if(id>=l.a1)lo=m+1;else return l;}return null;}
let OFFLAWS=null;
function offSet(){if(OFFLAWS)return OFFLAWS;OFFLAWS=new Set(LAWS.filter(l=>/غزه|فلسطين|المنطقه الواقعه/.test(norm(l.title+' '+l.name))).map(l=>l.id));return OFFLAWS;}
function isOff(id){const l=lawOf(id);return !!(l&&offSet().has(l.id));}
let KEYIDS=null,SUPIDS=null;
function keyIds(){
  if(KEYIDS)return KEYIDS;
  const KEY=[['58','1937'],['174','2025'],['150','1950'],['131','1948'],['13','1968'],['25','1968'],['17','1999'],['159','1981'],['12','2003'],['14','2025'],['27','1994'],['181','2018'],['119','2008'],['66','1973'],['91','2005'],['67','2016'],['49','1977'],['38','1994'],['10','2004']];
  KEYIDS=new Set(LAWS.filter(l=>KEY.some(([n,y])=>l.num===n&&l.year===y)).map(l=>l.id));
  return KEYIDS;
}
function superseded(){
  if(SUPIDS)return SUPIDS;
  SUPIDS=new Set();
  const g={};
  LAWS.forEach(l=>{const k=norm(String(l.title||'').replace(/[0-9]+/g,' ')).slice(0,44);if(k)(g[k]=g[k]||[]).push(l);});
  Object.values(g).forEach(arr=>{if(arr.length>1){const maxY=Math.max(...arr.map(x=>parseInt(x.year,10)||0));arr.forEach(x=>{if((parseInt(x.year,10)||0)<maxY)SUPIDS.add(x.id);});}});
  return SUPIDS;
}
function bm25(terms,domLaws){
  const N=(DL&&DL.n)||1,k1=1.4,b=.72,avg=(DL&&DL.avg)||74,sc=new Map();
  for(const t of new Set(terms)){
    const pl=postingsFor(t); if(!pl.size)continue;
    const df=pl.size,idf=Math.log(1+(N-df+.5)/(df+.5));
    for(const [i,c] of pl){const dl=(DL&&DL.dl&&DL.dl[i])||avg;
      sc.set(i,(sc.get(i)||0)+idf*(c*(k1+1))/(c+k1*(1-b+b*dl/avg)));}
  }
  let arr=[...sc.entries()].filter(([i])=>!isOff(i)).sort((a,b)=>b[1]-a[1]);
  if(domLaws&&domLaws.size>6)arr=arr.filter(([i])=>{const l=lawOf(i);return l&&domLaws.has(l.id);});
  return arr.slice(0,8);
}
$('#btnAnalyze').onclick=async()=>{
  const text=$('#caseText').value.trim();
  if(text.length<40){alert('النص قصير — اقرأ المستندات أو اكتب ملخص القضية.');return;}
  step(3);
  const title=$('#caseTitle').value.trim()||'تحليل قضية';
  const facts=extract(text),doms=detectDomains(text);
  const domLaws=new Set(LAWS.filter(l=>{const h=norm(l.title+' '+l.name);
    return doms.some(d=>d==='جنائي'?/عقوبات|اجراءات جنائيه|مخدرات|ارهاب/.test(h)
      :d==='مدني'?/مدني|اثبات|ايجار|حيازه|تاجير/.test(h)
      :d==='تجاري'?/تجار|شركات|سوق|بنك|شيك/.test(h)
      :d==='عمل'?/عمل|تامينات|خدمه مدنيه/.test(h)
      :d==='احوال شخصيه'?/احوال شخصيه|اسره|ميراث|وصيه/.test(h)
      :d==='اجراءات'?/مرافعات|اجراءات|تحكيم|اثبات/.test(h)
      :d==='ضرائب'?/ضريب|دخل|قيمه مضافه|جمارك/.test(h)
      :d==='عقاري'?/شهر عقاري|تسجيل|بناء|تخطيط/.test(h):false);}).map(l=>l.id));
  const hits=bm25(dtok(text).slice(0,90),domLaws.size>6?domLaws:null);
  await ensureArts(hits.map(h=>h[0]));
  const points=hits.filter(h=>ARTS[h[0]]).map(h=>{
    const a=h[0],art=ARTS[a],l=LAWS[art.l],at=new Set(dtok(art.t));
    const fact=facts.sents.find(s=>{const st=new Set(dtok(s));return [...at].filter(w=>st.has(w)).length>=3;})||facts.sents[0]||'';
    return {id:a,article:art,law:l,fact,score:h[1]};
  });
  const weak=[];
  if(!facts.dates.length)weak.push({t:'مفيش تاريخ واضح في المستند. التواريخ أساس حساب المواعيد والمدد، وغيابها نقطة ضعف.'});
  if(!facts.parties.length)weak.push({t:'أطراف القضية مش محددين بصيغة واضحة (مدعي/مدعى عليه/متهم)، وده يضعف ربط الوقائع بالأشخاص.'});
  if(facts.dates.length>1)weak.push({t:'فيه أكتر من تاريخ في المستند — لازم تتأكد إنهم متسقين ومفيش تعارض قبل الاعتماد عليهم.'});
  if(!points.length)weak.push({t:'مفيش مادة ظاهرة في القاعدة تقابل وقائع المستند.',none:true});
  renderReport({title,facts,doms,points,weak});
  step(4);show('s-report');
};
function renderReport(R){
  const hw=HANDWRITTEN?`<div class="warnbox"><b>تحذير:</b> المستند بخط يدوي. القراءة البصرية للخط اليدوي جزئية (نحو ٤٤٪ من الكلمات في اختباراتنا)، والتواريخ والأرقام فيها أخطاء. راجع كل رقم وتاريخ بنفسك.</div>`:'';
  const off=OFFLINE_USED&&!HANDWRITTEN?`<div class="warnbox"><b>تحذير:</b> القراءة تمت محليًا بدقة منخفضة، والأرقام والتواريخ غير موثوقة. راجعها كلها قبل الاعتماد.</div>`:'';
  const arts=R.points.map(p=>`<div class="pt">
    <div class="lb">واقعة من المستند</div>
    <div class="tx">${esc((p.fact||'').slice(0,320))}</div>
    <div class="art"><b>مادة ${esc(numOf(p.article))} — ${esc(lawLabel(p.law))}</b><br>${esc((p.article.t||'').slice(0,650))}${(p.article.t||'').length>650?'…':''}</div>
    <div class="go"><a href="javascript:void 0" onclick="MZ.openArticle(${p.id})">افتح المادة كاملة ←</a></div></div>`).join('');
  $('#report').innerHTML=hw+off+`
  <div class="card" style="margin-top:16px">
    <h2 class="h-xl" style="margin-top:0">${esc(R.title)}</h2>
    <p class="muted">${new Date().toLocaleString('ar-EG')} · ${R.points.length} مادة مرتبطة · ${R.doms.length?('مجالات: '+R.doms.join('، ')):'مجال غير محدد'}</p>
  </div>
  <div class="card">
    <h3 class="h-m">الأطراف</h3><p class="muted" style="margin-bottom:14px">${R.facts.parties.length?esc(R.facts.parties.join(' · ')):'مفيش أطراف محددين في النص'}</p>
    <h3 class="h-m">التواريخ</h3><p class="muted" style="margin-bottom:14px">${R.facts.dates.length?esc(R.facts.dates.join(' · ')):'مفيش تواريخ واضحة'}</p>
    <h3 class="h-m">المبالغ</h3><p class="muted">${R.facts.money.length?esc(R.facts.money.join(' · ')):'—'}</p>
  </div>
  <h3 class="h-l">المواد المرتبطة بالوقائع</h3>
  ${arts||'<div class="pt none"><div class="tx">مفيش مادة ظاهرة في القاعدة تقابل وقائع المستند.</div></div>'}
  <h3 class="h-l">نقاط الضعف</h3>
  ${R.weak.map(w=>`<div class="pt ${w.none?'none':'warn'}"><div class="tx">${esc(w.t)}</div></div>`).join('')}
  <div class="notice"><b>تنبيه:</b> ده تحليل مساعد مبني على نصوص المواد في القاعدة، مش رأي قانوني ولا بديل عن محامٍ. راجع كل مادة من مصدرها قبل الاعتماد عليها.</div>
  <div class="row noprint" style="margin:6px 0 20px"><button class="btn" onclick="window.print()">طباعة / PDF</button><button class="btn ghost" onclick="location.reload()">قضية جديدة</button></div>`;
}

/* ---------- preload ---------- */
const KEYLAWS=[['58','1937'],['174','2025'],['150','1950'],['131','1948'],['13','1968'],['25','1968'],['17','1999'],['159','1981'],['12','2003'],['14','2025'],['27','1994'],['181','2018'],['119','2008'],['66','1973'],['91','2005'],['67','2016']];
async function preload(){
  const btn=$('#btnPreload'),bar=$('#pbar'),msg=$('#pmsg');
  btn.disabled=true;bar.style.display='block';
  const CH=(DL&&DL.chunk)||600,sh=new Set();
  KEYLAWS.forEach(([n,y])=>{const l=LAWS.find(x=>x.num===n&&x.year===y);if(l)for(let i=Math.floor(l.a0/CH);i<=Math.floor((l.a1-1)/CH);i++)sh.add(i);});
  const list=[...sh];let d=0;
  for(const s of list){await ensureArts([s*CH]);d++;bar.querySelector('i').style.width=Math.round(d/list.length*100)+'%';msg.textContent=`تم ${d} من ${list.length}`;}
  msg.textContent='تم تحميل القوانين الأساسية — شغالة أوفلاين.';btn.disabled=false;
}
$('#btnPreload').onclick=preload;



/* ---------- colloquial → statutory vocabulary ---------- */
const SYN={
 'اتفصل':'فصل انهاء الخدمه مكافاه', 'انفصل':'فصل انهاء الخدمه', 'فصلوني':'فصل انهاء الخدمه مكافاه',
 'طرد':'فصل انهاء الخدمه', 'انذار':'انذار اخطار', 'إنذار':'انذار اخطار',
 'حقوق':'مستحقات اجر مكافاه تعويض', 'حق':'حقوق مستحقات',
 'مرتب':'اجر مرتب', 'راتب':'اجر مرتب', 'اجازة':'اجازه', 'اجازات':'اجازه',
 'استقالة':'استقاله', 'استقلت':'استقاله انهاء الخدمه',
 'ايجار':'ايجار تاجير مستأجر مؤجر', 'إيجار':'ايجار تاجير', 'ايجارات':'ايجار تاجير',
 'مستأجر':'مستأجر مؤجر', 'مؤجر':'مؤجر مستأجر',
 'طلاق':'طلاق تطليق', 'خلع':'خلع', 'نفقة':'نفقه', 'حضانة':'حضانه', 'ميراث':'ميراث ارث تركه',
 'شيك':'شيك كمبياله', 'كمبيالة':'كمبياله شيك', 'دين':'دين مديونيه', 'فلوس':'نقود مبلغ',
 'تعويض':'تعويض ضرر', 'ضرر':'ضرر تعويض', 'عقد':'عقد التزام', 'فسخ':'فسخ انهاء العقد',
 'ضرب':'ضرب اذى', 'سرقة':'سرقه اختلاس', 'نصب':'نصب احتيال', 'تحرش':'تحرش',
 'حبس':'حبس عقوبه', 'سجن':'سجن عقوبه', 'غرامة':'غرامه عقوبه', 'جريمة':'جريمه عقوبه',
 'مخدرات':'مخدرات جواهر مخدره', 'قتل':'قتل ضرب افضى', 'تزوير':'تزوير', 'سب':'سب قذف',
 'ضريبة':'ضريبه', 'تركة':'تركه ميراث', 'وصية':'وصيه', 'حضانة':'حضانه'
};
function expandQuery(q){
  const out=[q];
  dtok(q).forEach(w=>{ if(SYN[w]) out.push(SYN[w]); });
  return out.join(' ');
}

/* ---------- ask & consult ---------- */
let THREAD=[];
try{THREAD=JSON.parse(localStorage.getItem('mz_thread')||'[]');}catch(e){THREAD=[];}
function saveThread(){try{localStorage.setItem('mz_thread',JSON.stringify(THREAD.slice(-30)));}catch(e){}}
function renderThread(){
  const t=$('#thread');
  if(!THREAD.length){
    t.innerHTML=`<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M21 12a8 8 0 1 1-3.1-6.3"/><path d="M8 11h8M8 15h5"/></svg><b>اسأل أي سؤال قانوني</b><p>مثال: «إيه حقوق العامل لو اتفصل من غير إنذار؟»<br>أو «إيه مدة الإيجار في قانون 49 لسنة 1977؟»</p></div>`;
    return;
  }
  t.innerHTML=THREAD.map((m,i)=>{
    if(m.role==='me')return `<div class="bub me">${esc(m.text)}</div>`;
    const arts=(m.arts||[]).map(a=>`<div class="cite"><b>مادة ${esc(a.n)} — ${esc(a.law)}</b><br>${esc((a.t||'').slice(0,420))}${(a.t||'').length>420?'…':''}<br><a href="javascript:void 0" onclick="MZ.openArticle(${a.id})">افتح المادة ←</a></div>`).join('');
    return `<div class="bub bot"><div>${esc(m.text)}</div>${arts}<button class="spk" onclick="MZ.speak(${i})">🔊 اسمع الرد</button></div>`;
  }).join('');
  const th=$('#thread');th.scrollTop=th.scrollHeight;
  window.scrollTo({top:document.body.scrollHeight,behavior:'smooth'});
}
MZ.speak=async i=>{
  const m=THREAD[i];if(!m)return;
  if(!('speechSynthesis' in window)){alert('الصوت مش متاح على الجهاز ده.');return;}
  speechSynthesis.cancel();
  let txt=m.text||'';
  (m.arts||[]).forEach(a=>{txt+='. مادة '+a.n+' من '+a.law+': '+(a.t||'').slice(0,300);});
  const u=new SpeechSynthesisUtterance(txt);
  u.lang='ar-EG';u.rate=0.95;
  const vs=speechSynthesis.getVoices().filter(v=>v.lang&&v.lang.toLowerCase().startsWith('ar'));
  if(vs.length)u.voice=vs[0];
  speechSynthesis.speak(u);
};
async function ask(q){
  q=q.trim(); if(!q)return;
  THREAD.push({role:'me',text:q});renderThread();
  THREAD.push({role:'bot',text:'ببحث في نصوص المواد…',arts:[]});renderThread();
  let res=search(expandQuery(q),q);
  // rerank by IDF-weighted coverage of the question's own words, computed from the postings (no article text needed)
  const qt=dtok(q);
  const N=(DL&&DL.n)||1;
  const idfOf=t=>{const p=IDX[t];if(!p)return 0;const df=decode(p).length;return Math.log(1+(N-df+0.5)/(df+0.5));};
  const wTotal=qt.reduce((a,t)=>a+idfOf(t),0)||1;
  if(res.length){
    const cw=new Map();
    for(const t of new Set(qt)){const p=IDX[t];if(!p)continue;const idf=idfOf(t);if(!idf)continue;for(const [i] of decode(p))cw.set(i,(cw.get(i)||0)+idf);}
    res=res.slice(0,40).map(r=>({id:r.id,score:r.score*(1+0.35*((cw.get(r.id)||0)/wTotal))})).sort((x,y)=>y.score-x.score).concat(res.slice(40));
  }
  const top=res.slice(0,3);
  if(!top.length){
    THREAD[THREAD.length-1]={role:'bot',text:'مفيش مادة ظاهرة في القاعدة تقيس على السؤال ده. جرّب تصيغه بكلمات من القانون (مثلاً «فصل تعسفي»، «إيجار»، «نفقة»، «شيك بدون رصيد») أو ابحث بالكلمة في شاشة البحث.',arts:[]};
    saveThread();renderThread();return;
  }
  await ensureArts(top.map(t=>t.id));
  const items=top.filter(t=>ARTS[t.id]).map(t=>{
    const a=ARTS[t.id],l=LAWS[a.l];
    return {id:t.id,n:foldNum(String(a.n)).replace(/^0+(?=\d)/,''),law:lawLabel(l),t:a.t};
  });
  const lead=items.length===1
    ? 'النص اللي بيحكم السؤال ده مادة واحدة في القاعدة:'
    : `أقرب ${items.length} مواد في القاعدة لسؤالك (مرتبة بالأقرب):`;
  THREAD[THREAD.length-1]={role:'bot',text:lead+' راجع النص كامل قبل أي استخدام — ده استخراج من النصوص مش رأي قانوني.',arts:items};
  saveThread();renderThread();
}
$('#btnSend').onclick=()=>{const v=$('#askInput').value;$('#askInput').value='';ask(v);};
$('#askInput').addEventListener('keydown',e=>{if(e.key==='Enter'){const v=e.target.value;e.target.value='';ask(v);}});
$('#btnMic').onclick=()=>{
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  if(!SR){alert('التسجيل الصوتي مش متاح على المتصفح ده — اكتب سؤالك.');return;}
  const r=new SR();r.lang='ar-EG';r.interimResults=false;
  $('#btnMic').textContent='●';
  r.onresult=e=>{const t=e.results[0][0].transcript;$('#btnMic').textContent='🎙';ask(t);};
  r.onerror=()=>{$('#btnMic').textContent='🎙';};
  r.onend=()=>{$('#btnMic').textContent='🎙';};
  r.start();
};

/* ---------- boot ---------- */
async function boot(){
  await loadCore();
  $('#st1').textContent=LAWS.length.toLocaleString('ar-EG');
  $('#st2').textContent=LAWS.reduce((a,l)=>a+l.count,0).toLocaleString('ar-EG');
  $('#st3').textContent=new Set(LAWS.map(l=>l.src)).size.toLocaleString('ar-EG');
  buildChips();ready=true;
  setTimeout(()=>{try{ensureArts([0]);}catch(e){}},1200);
  const q=new URLSearchParams(location.search).get('q');
  if(q){$('#q').value=q;show('s-search',false);doSearch();}
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
boot().catch(e=>{document.getElementById('results').innerHTML='<div class="empty"><b>تعذر تحميل القاعدة</b><p>'+esc(e.message)+'</p></div>';});
