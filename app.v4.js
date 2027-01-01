'use strict';
const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
let LAWS=[],ARTS=[],IDX=null,ready=false,DL=null;
const SH={},SHREQ={};
async function loadCore(){
  const [laws,idx,dl]=await Promise.all([
    fetch('data/laws.json?v=4').then(r=>r.json()),
    fetch('data/idx.json?v=4').then(r=>r.json()),
    fetch('data/dl.json?v=4').then(r=>r.json())]);
  LAWS=laws;IDX=idx;DL=dl;
}
async function ensureArts(ids){
  const CH=(DL&&DL.chunk)||600, need=new Set();
  ids.forEach(i=>{if(!ARTS[i])need.add(Math.floor(i/CH));});
  await Promise.all([...need].map(async s=>{
    if(SHREQ[s])return SHREQ[s];
    SHREQ[s]=fetch('data/sh/'+s+'.json?v=4').then(r=>r.json()).then(arr=>{
      arr.forEach((a,k)=>{ARTS[s*CH+k]=a;});SH[s]=1;}).catch(()=>{});
    return SHREQ[s];
  }));
}
const DIAC=/[\u0617-\u061A\u064B-\u0652\u0670\u06D6-\u06ED\u0640]/g;
function norm(s){return (s||'').normalize('NFKC').replace(DIAC,'')
 .replace(/[أإآٱ]/g,'ا').replace(/ى/g,'ي').replace(/ة/g,'ه').replace(/ؤ/g,'و').replace(/ئ/g,'ي')
 .replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[^\w\u0600-\u06FF]+/g,' ').trim().toLowerCase();}
const STOP=new Set('من في على الى عن ان انه التي الذي هذا هذه هو هي ما لا لم لن قد كان كانت يكون مع او ثم بل كل بعض غير بين عند'.split(' '));
const tok=s=>norm(s).split(' ').filter(w=>w.length>1&&!STOP.has(w));

async function boot(){
  await loadCore();
  $('#s1').textContent=LAWS.length.toLocaleString('ar-EG');
  $('#s2').textContent=LAWS.reduce((a,l)=>a+l.count,0).toLocaleString('ar-EG');
  $('#s3').textContent=new Set(LAWS.map(l=>l.src)).size.toLocaleString('ar-EG');
  buildChips();ready=true;
  const q=new URLSearchParams(location.search).get('q'); if(q){$('#q').value=q;doSearch();}
}
function buildChips(){
  const pick=['قانون العقوبات','القانون المدني','قانون الإجراءات الجنائية','قانون المرافعات','قانون العمل','قانون الشركات','الدستور','قانون الإيجار'];
  const box=$('#chips'); box.innerHTML='';
  pick.forEach(name=>{
    const law=LAWS.find(l=>l.title.includes(name))||LAWS.find(l=>l.name.includes(name));
    if(!law)return;
    const b=document.createElement('button');b.className='chip';b.textContent=name;
    b.onclick=()=>{$$('.chip').forEach(c=>c.classList.remove('on'));b.classList.add('on');showLaw(law.id);};
    box.appendChild(b);
  });
}
function decode(v){let n=0,out=[];v.split('.').forEach(p=>{const star=p.indexOf('*');const d=parseInt(star<0?p:p.slice(0,star),36);const tf=star<0?1:parseInt(p.slice(star+1),36);n+=d;out.push([n,tf||1]);});return out;}
const BOILER=new Set('قانون ماده وزير الوزراء يعمل نشر الجريده الرسميه صدر قصر الجمهوريه تنفيذ احكام نص هذا القانونين تلغي مكرر بشان شان بتاريخ تاريخ رقم سنه'.split(' '));
function dtok(t){return tok(t).filter(w=>!BOILER.has(w));}
function search(qstr){
  const q=qstr.trim();
  if(/^\d+$/.test(q)){
    const want=parseInt(q,10),out=[];
    LAWS.forEach(l=>{if(parseInt(l.num,10)===want){for(let i=l.a0;i<l.a1;i++)out.push({id:i,score:1});}});
    return out.slice(0,300);
  }
  const terms=dtok(q); if(!terms.length)return [];
  const N=(DL&&DL.n)||ARTS.length||1, k1=1.4,b=0.72,avg=(DL&&DL.avg)||74;
  const POST={};
  for(const t of terms){
    let best=null,bestDf=0;
    if(IDX[t]){best=t;bestDf=decode(IDX[t]).length;}
    else for(const key in IDX){if(key.startsWith(t)&&t.length>=3){const df=decode(IDX[key]).length;if(df>bestDf){best=key;bestDf=df;}}}
    if(best)POST[t]=best;
  }
  const sc=new Map();
  for(const t in POST){
    const pl=decode(IDX[POST[t]]), df=pl.length;
    const idf=Math.log(1+(N-df+0.5)/(df+0.5));
    for(const [i,c] of pl){
      const dl=(DL&&DL.dl&&DL.dl[i])||avg;
      sc.set(i,(sc.get(i)||0)+idf*(c*(k1+1))/(c+k1*(1-b+b*dl/avg)));
    }
  }
  return [...sc.entries()].sort((x,y)=>y[1]-x[1]).slice(0,60).map(([id,score])=>({id,score}));
}
function snippet(text,terms){
  const t=norm(text);let pos=-1;
  for(const w of terms){const p=t.indexOf(w);if(p>=0){pos=p;break;}}
  if(pos<0)return esc(text.slice(0,220));
  let s=Math.max(0,pos-90);let out=text.slice(s,s+260);
  terms.forEach(w=>{try{out=out.replace(new RegExp('('+w.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+')','gi'),'<mark>$1</mark>');}catch(e){}});
  return (s>0?'… ':'')+out+' …';
}
const esc=s=>(s||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
function lawLabel(l){if(!l.num)return l.title;if(l.title.includes('رقم')&&l.title.includes(l.year))return l.title;return `${l.title} — رقم ${l.num} لسنة ${l.year}`;}
async function render(list,terms,note){
  const box=$('#results');
  if(!list.length){box.innerHTML=`<div class="card"><p class="muted">${note||'مفيش نتائج. جرّب كلمة تانية أو رقم قانون/مادة.'}</p></div>`;return;}
  box.innerHTML='<div class="card"><p class="muted">جاري تحميل النصوص…</p></div>';
  await ensureArts(list.map(x=>x.id));
  box.innerHTML=list.map(({id})=>{const a=ARTS[id]||{n:'',t:'',l:0};
    const l=LAWS[a.l]||{};
    return `<div class="res"><div class="meta"><span class="no">مادة ${esc(a.n)}</span><span>${esc(lawLabel(l))}</span></div>
    <p>${snippet(a.t,terms||[])}</p>
    <div class="src"><a href="${esc(l.src)}" target="_blank" rel="noopener">المصدر ↗</a></div></div>`;
  }).join('');
}
async function showLaw(id){
  const l=LAWS[id];
  const ids=[];for(let i=l.a0;i<l.a1;i++)ids.push(i);
  await ensureArts(ids);
  const list=ids.filter(i=>ARTS[i]).map(i=>({a:ARTS[i]}));
  $('#results').innerHTML=`<div class="card"><h2>${esc(lawLabel(l))}</h2><p class="muted">${list.length} مادة · <a href="${esc(l.src)}" target="_blank" rel="noopener">المصدر ↗</a></p></div>`+
   list.slice(0,400).map(({a})=>`<div class="res"><div class="meta"><span class="no">مادة ${esc(a.n)}</span></div><p>${esc(a.t.slice(0,400))}${a.t.length>400?'…':''}</p></div>`).join('');
  go('search');
}
let timer;
$('#q').addEventListener('input',e=>{clearTimeout(timer);timer=setTimeout(()=>doSearch(),220);});
async function doSearch(){
  if(!ready)return;const q=$('#q').value;$$('.chip').forEach(c=>c.classList.remove('on'));
  if(!q.trim()){$('#results').innerHTML='';return;}
  const r=search(q);await render(r,tok(q));
}
function go(v){
  $$('.view').forEach(x=>x.classList.remove('on'));$('#v-'+v).classList.add('on');
  $$('nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));
  window.scrollTo({top:0,behavior:'smooth'});
}
$$('nav button').forEach(b=>b.onclick=()=>go(b.dataset.v));

/* ============ CASE / OCR ============ */
const DOCS=[]; let ocrWorker=null;
function addDoc(file,kind){
  const d={id:Date.now()+Math.random(),file,kind,url:URL.createObjectURL(file),status:'pending',text:'',conf:null,name:file.name||('صورة '+(DOCS.length+1))};
  DOCS.push(d);renderDocs();
}
function renderDocs(){
  $('#docs').innerHTML=DOCS.map((d,i)=>{
    const st=d.status==='done'?`<span class="st ok">اتقرأ · ثقة ${d.conf!=null?Math.round(d.conf)+'%':'-'}</span>`
      :d.status==='low'?`<span class="st wr">قراءة غير واضحة — راجع النص</span>`
      :d.status==='err'?`<span class="st rd">فشلت القراءة</span>`
      :`<span class="st">لسه ما اتقراش</span>`;
    const th=d.kind==='pdf'?'<div style="width:54px;height:54px;display:grid;place-items:center;background:#241c14;border-radius:8px">PDF</div>':`<img src="${d.url}" alt="">`;
    return `<div class="doc">${th}<div class="i"><div class="nm">${esc(d.name)}</div>${st}</div>
      <button class="ico" data-up="${i}">▲</button><button class="ico" data-del="${i}">✕</button></div>`;
  }).join('');
  $$('[data-del]').forEach(b=>b.onclick=()=>{DOCS.splice(+b.dataset.del,1);renderDocs();});
  $$('[data-up]').forEach(b=>b.onclick=()=>{const i=+b.dataset.up;if(i>0){[DOCS[i-1],DOCS[i]]=[DOCS[i],DOCS[i-1]];renderDocs();}});
}
if($('#btnPreload'))$('#btnPreload').onclick=preload;
if($('#preloadCard'))$('#preloadCard').style.display='block';
$('#btnCam').onclick=()=>$('#inCam').click();
$('#btnFile').onclick=()=>$('#inFile').click();
$('#btnPdf').onclick=()=>$('#inPdf').click();
['inCam','inFile','inPdf'].forEach(id=>$('#'+id).onchange=e=>{
  [...e.target.files].forEach(f=>addDoc(f,f.type==='application/pdf'?'pdf':'img'));e.target.value='';});
async function pdfToImages(file){
  const pdfjs=await import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.min.mjs');
  pdfjs.GlobalWorkerOptions.workerSrc='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.6.82/build/pdf.worker.min.mjs';
  const buf=await file.arrayBuffer();const doc=await pdfjs.getDocument({data:buf}).promise;
  const out=[];
  for(let p=1;p<=doc.numPages;p++){
    const page=await doc.getPage(p);const vp=page.getViewport({scale:2});
    const cv=document.createElement('canvas');cv.width=vp.width;cv.height=vp.height;
    await page.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise;
    out.push(cv.toDataURL('image/jpeg',0.9));
  }
  return out;
}
const OCR_ENDPOINT=window.MIZAN_OCR_ENDPOINT||''; // set to Supabase function URL when deployed
let OFFLINE_USED=false;
let HANDWRITTEN=false;
$('#btnOcr').onclick=async()=>{
  if(!DOCS.length){alert('ضيف مستند الأول');return;}
  const offline=$('#offline')&&$('#offline').checked;
  HANDWRITTEN=!!($('#hand')&&$('#hand').checked);
  if(!OCR_ENDPOINT&&!offline){
    $('#ocrMsg').innerHTML='<span style="color:var(--wr)">قراءة الورق محتاجة اتصال بالإنترنت (قراءة بصرية دقيقة). لو مضطر تشتغل أوفلاين، فعّل «قراءة محلية» تحت — بس دقتها أقل والأرقام مش موثوقة.</span>';
    return;
  }
  $('#bar').style.display='block';$('#btnOcr').disabled=true;
  const setP=(p,m)=>{$('#bar i').style.width=p+'%';$('#ocrMsg').textContent=m;};
  try{
    OFFLINE_USED=true;
    if(!ocrWorker){setP(3,'جاري تحميل محرك القراءة العربي…');
      ocrWorker=await Tesseract.createWorker('ara',1,{logger:m=>{if(m.status==='recognizing text')setP(Math.max(5,Math.round(m.progress*100)),'جاري القراءة…');}});}
    const texts=[];
    for(let i=0;i<DOCS.length;i++){
      const d=DOCS[i];
      if(d.status==='done'){texts.push(d.text);continue;}
      setP(Math.round(i/DOCS.length*100),`قراءة ${d.name}…`);
      try{
        let imgs=[d.url];
        if(d.kind==='pdf'){imgs=await pdfToImages(d.file);}
        let all='',confSum=0,cnt=0;
        for(const img of imgs){
          const r=await ocrWorker.recognize(img);
          all+=(r.data.text||'')+'\n';confSum+=(r.data.confidence||0);cnt++;
        }
        d.text=all.trim();d.conf=cnt?confSum/cnt:0;
        d.status=d.text.length>25?'done':'err';
        if(d.status==='done'&&d.conf<65)d.status='low';
        texts.push(d.text);
      }catch(e){d.status='err';texts.push('');}
      renderDocs();
    }
    $('#caseText').value=texts.join('\n\n———\n\n').trim();renderCritical();
    setP(100,'خلصت القراءة المحلية. دقتها أقل — راجع النص والأرقام كلها قبل التحليل.');
  }catch(e){$('#ocrMsg').textContent='محرك القراءة مش متاح دلوقتي (محتاج إنترنت أول مرة).';}
  $('#btnOcr').disabled=false;
};

/* ============ ANALYSIS ============ */
const DOMAINS={
 'جنائي':['جريمه','جنايه','جنه','عقوبه','حبس','سجن','متهم','نيابه','بلاغ','سرقه','قتل','ضرب','تهديد','تزوير','نصب','مخدرات','اختلاس','تحرش','سب','قذف','تبديد'],
 'مدني':['عقد','التزام','تعويض','ضرر','فسخ','بطلان','ملكيه','حيازه','دين','مديونيه','فايده','رهن','ضمان','اجاره','ايجار','مستاجر','مالك'],
 'تجاري':['شركه','تجاري','شيك','كمبياله','افلاس','سجل تجاري','علامه تجاريه','وكاله','وسيط','بضاعه','توريد'],
 'عمل':['عامل','موظف','اجر','راتب','فصل','استقاله','مكافاه','نهايه الخدمه','اجازه','ساعات عمل','تامينات','مستخدم'],
 'احوال شخصيه':['طلاق','زواج','نفقه','حضانه','مهر','خلع','نسب','ميراث','وصيه','ولايه','رؤيه'],
 'اجراءات':['دعوي','اختصاص','استئناف','نقض','طعن','ميعاد','اعلان','بطلان الاجراءات','حكم','قضاء','محكمه','خصومه'],
 'ضرائب':['ضريبه','ضريبي','مصلحه الضرائب','تهرب ضريبي','اقرار ضريبي'],
 'عقاري':['شهر عقاري','تسجيل','سجل عيني','رهن عقاري','تقسيم','بناء','مخالفه بناء','تراخيص']
};
function detectDomains(text){
  const t=' '+norm(text)+' ';const sc={};
  for(const [d,ws] of Object.entries(DOMAINS)){sc[d]=ws.reduce((a,w)=>a+(t.includes(' '+norm(w))?1:0),0);}
  return Object.entries(sc).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
}
function foldNum(t){return (t||'').replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d));}
function scanCritical(t){
  const f=foldNum(t);
  const dates=[...new Set(f.match(/\d{1,2}\s*[\/\-\.]\s*\d{1,2}\s*[\/\-\.]\s*\d{2,4}/g)||[])];
  const money=[...new Set(f.match(/\d[\d,\.]{2,}\s*(?:جنيه|ج\.م|ألف|الف|مليون)/g)||[])];
  const arts=[...new Set(f.match(/(?:المادة|مادة|م)\s*\(?\s*\d+\s*\)?/g)||[])];
  const nums=[...new Set(f.match(/\b\d{3,}\b/g)||[])].filter(x=>!dates.some(d=>d.includes(x))).slice(0,12);
  return {dates,money,arts,nums};
}
function extract(text){
  const sc=scanCritical(text);
  const dates=sc.dates;
  const money=sc.money;
  const parties=[];
  const re=/(?:المدعي|المدعى عليه|المتهم|المجني عليه|الطرف الأول|الطرف الثاني|المستأنف|المستأنف ضده|المدعي بالحق المدني|الشاكي|المشكو في حقه)\s*[:\-–]?\s*([^\n\.،؛]{3,60})/g;
  let m;while((m=re.exec(text))!==null){parties.push(m[0].trim());}
  const sents=text.split(/[\n\.؛]+/).map(s=>s.trim()).filter(s=>s.length>25);
  return {dates,money,parties:[...new Set(parties)].slice(0,12),sents};
}
function bm25(textTerms,domainLaws){
  const N=(DL&&DL.n)||1,k1=1.4,b=0.72,avg=(DL&&DL.avg)||74;
  const sc=new Map();
  for(const t of new Set(textTerms)){
    let key=null,df=0;
    if(IDX[t]){key=t;df=decode(IDX[t]).length;}
    else for(const k in IDX){if(k.startsWith(t)&&t.length>=4){const d=decode(IDX[k]).length;if(d>df){key=k;df=d;}}}
    if(!key)continue;
    const idf=Math.log(1+(N-df+0.5)/(df+0.5));
    for(const [i,c] of decode(IDX[key])){
      const dl=(DL&&DL.dl&&DL.dl[i])||avg;
      sc.set(i,(sc.get(i)||0)+idf*(c*(k1+1))/(c+k1*(1-b+b*dl/avg)));
    }
  }
  let arr=[...sc.entries()].sort((a,b)=>b[1]-a[1]);
  if(domainLaws&&domainLaws.size>6)arr=arr.filter(([i])=>ARTS[i]&&domainLaws.has(ARTS[i].l));
  return arr.slice(0,10);
}
function renderCritical(){
  const t=$('#caseText').value, box=$('#crit');
  if(!box)return;
  const sc=scanCritical(t);
  const chip=(arr,cls)=>arr.length?arr.map(x=>`<span class="critchip ${cls}">${esc(x)}</span>`).join(''):'<span class="muted">—</span>';
  box.innerHTML=`<div class="muted" style="margin:10px 0 4px">راجع الأرقام دي بنفسك قبل التحليل (أخطر حاجة في الشغل القانوني):</div>
  <div style="font-size:12px;line-height:2"><b>تواريخ:</b> ${chip(sc.dates,'d')}<br><b>مبالغ:</b> ${chip(sc.money,'m')}<br><b>إشارات مواد:</b> ${chip(sc.arts,'a')}<br><b>أرقام:</b> ${chip(sc.nums,'n')}</div>`;
}
$('#caseText').addEventListener('input',()=>{clearTimeout(window._ct);window._ct=setTimeout(renderCritical,400);});
$('#btnAnalyze').onclick=async()=>{
  const text=$('#caseText').value.trim();
  if(text.length<40){alert('النص قصير جدًا — اقرأ المستندات أو اكتب ملخص القضية.');return;}
  const title=$('#caseTitle').value.trim()||'تحليل قضية';
  const facts=extract(text);const doms=detectDomains(text);
  const domLaws=new Set(LAWS.filter(l=>doms.some(d=>{
    const hay=norm(l.title+' '+l.name);
    if(d==='جنائي')return /عقوبات|اجراءات جنائيه|مخدرات|ارهاب/.test(hay);
    if(d==='مدني')return /مدني|اثبات|ايجار|حيازه/.test(hay);
    if(d==='تجاري')return /تجار|شركات|سوق|مالي|بنك|شيك/.test(hay);
    if(d==='عمل')return /عمل|تامينات|خدمه مدنيه/.test(hay);
    if(d==='احوال شخصيه')return /احوال شخصيه|اسره|ميراث|وصيه/.test(hay);
    if(d==='اجراءات')return /مرافعات|اجراءات|تحكيم|اثبات/.test(hay);
    if(d==='ضرائب')return /ضريب|دخل|قيمه مضافه|جمارك/.test(hay);
    if(d==='عقاري')return /شهر عقاري|تسجيل|بناء|تخطيط/.test(hay);
    return false;})).map(l=>l.id));
  const terms=tok(text).slice(0,80);
  const hits=bm25(terms,domLaws.size>6?domLaws:null);
  await ensureArts(hits.map(h=>h[0]));
  const points=hits.filter(h=>ARTS[h[0]]).map(h=>{
    const a=h[0], l=LAWS[ARTS[a].l], art=ARTS[a];
    const at=tok(art.t);
    const fact=facts.sents.find(s=>{const st=new Set(tok(s));return at.filter(w=>st.has(w)).length>=3;})||facts.sents[0]||'';
    return {article:art,law:l,fact,score:h[1]};
  });
  const weak=[];
  if(!facts.dates.length)weak.push({t:'مفيش تاريخ واضح في المستند. التواريخ أساس حساب المواعيد والمدد القانونية، وغيابها نقطة ضعف في أي موقف.'});
  if(!facts.parties.length)weak.push({t:'أطراف القضية مش محددين بصيغة واضحة (مدعي/مدعى عليه/متهم). ده يضعف ربط الوقائع بالأشخاص.'});
  if(facts.dates.length>1)weak.push({t:'فيه أكتر من تاريخ في المستند — لازم تتأكد إن التواريخ متسقة ومفيش تعارض بينها قبل الاعتماد عليها.'});
  if(!points.length)weak.push({t:'مفيش مادة ظاهرة في القاعدة تقابل وقائع المستند.',none:true});
  renderReport({title,text,facts,doms,points,weak});
  go('report');
};
function renderReport(R){
  const box=$('#report');
  const arts=R.points.map(p=>`<div class="pt"><div class="lb">واقعة من المستند</div>
    <div class="tx">${esc((p.fact||'').slice(0,300))}</div>
    <div class="art"><b>مادة ${esc(p.article.n)} — ${esc(lawLabel(p.law))}</b><br>${esc(p.article.t.slice(0,700))}${p.article.t.length>700?'…':''}
    <br><a href="${esc(p.law.src)}" target="_blank" rel="noopener">المصدر ↗</a></div></div>`).join('');
  const hwWarn=HANDWRITTEN?`<div class="card" style="border-color:#7a2b1c;background:#2a1510"><b style="color:#f08a70">تحذير:</b> المستند بخط يدوي. القراءة البصرية للخط اليدوي جزئية (نحو ٤٤٪ من الكلمات في اختباراتنا)، والتواريخ والأرقام فيها أخطاء. التقرير ده للمساعدة فقط — راجع كل رقم وكل تاريخ بخط اليد بنفسك قبل أي استخدام.</div>`:'';
  const warn=OFFLINE_USED?`<div class="card" style="border-color:#7a2b1c;background:#2a1510"><b style="color:#f08a70">تحذير:</b> القراءة تمت محليًا على الجهاز بدقة منخفضة، والأرقام والتواريخ غير موثوقة. راجعها كلها قبل الاعتماد على أي نقطة في التقرير.</div>`:'';
  box.innerHTML=hwWarn+warn+`
  <div class="card"><h2>${esc(R.title)}</h2>
    <p class="muted">${new Date().toLocaleString('ar-EG')} · ${R.points.length} مادة مرتبطة · ${R.doms.length?('مجالات: '+R.doms.join('، ')):'مجال غير محدد'}</p></div>
  <div class="card"><h3>الأطراف</h3><p class="muted">${R.facts.parties.length?esc(R.facts.parties.join(' · ')):'مفيش أطراف محددين في النص'}</p>
    <h3>التواريخ</h3><p class="muted">${R.facts.dates.length?esc(R.facts.dates.join(' · ')):'مفيش تواريخ واضحة'}</p>
    <h3>المبالغ</h3><p class="muted">${R.facts.money.length?esc(R.facts.money.join(' · ')):'—'}</p></div>
  <h3>المواد المرتبطة بالوقائع</h3>${arts||'<div class="pt none"><div class="tx">مفيش مادة ظاهرة في القاعدة تقابل وقائع المستند.</div></div>'}
  <h3>نقاط الضعف</h3>${R.weak.map(w=>`<div class="pt ${w.none?'none':'warn'}"><div class="tx">${esc(w.t)}</div></div>`).join('')||'<div class="pt"><div class="tx">لا توجد ملاحظات ظاهرة.</div></div>'}
  <div class="card"><p class="muted"><b>تنبيه:</b> ده تحليل مساعد مبني على نصوص المواد في القاعدة، مش رأي قانوني ولا بديل عن محامٍ. راجع كل مادة من مصدرها قبل الاعتماد عليها.</p>
  <div class="row noprint" style="margin-top:10px"><button class="btn" onclick="window.print()">طباعة / PDF</button><button class="btn ghost" onclick="location.reload()">قضية جديدة</button></div></div>`;
}
const KEYLAWS=[['58','1937'],['174','2025'],['150','1950'],['131','1948'],['13','1968'],['25','1968'],['17','1999'],['159','1981'],['12','2003'],['14','2025'],['27','1994'],['181','2018'],['119','2008'],['66','1973'],['91','2005'],['67','2016']];
async function preload(){
  const btn=$('#btnPreload'),bar=$('#pbar'),msg=$('#pmsg');
  btn.disabled=true;bar.style.display='block';
  const CH=(DL&&DL.chunk)||600, shards=new Set();
  KEYLAWS.forEach(([n,y])=>{const l=LAWS.find(x=>x.num===n&&x.year===y);if(l){for(let i=Math.floor(l.a0/CH);i<=Math.floor((l.a1-1)/CH);i++)shards.add(i);}});
  const list=[...shards];let done=0;
  for(const s of list){await ensureArts([s*CH]);done++;bar.querySelector('i').style.width=Math.round(done/list.length*100)+'%';msg.textContent=`تم ${done} من ${list.length}`;}
  msg.textContent='تم تحميل القوانين الأساسية — شغالة أوفلاين.';btn.disabled=false;
  try{localStorage.setItem('preload','1');}catch(e){}
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
boot().catch(e=>{document.getElementById('results').innerHTML='<div class="card"><p class="muted">تعذر تحميل قاعدة النصوص: '+e.message+'</p></div>';});
