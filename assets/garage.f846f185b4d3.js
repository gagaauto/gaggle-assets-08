'use strict';
(() => {
 const CONFIG=window.MOTO_GARAGE_CONFIG;
 const $=s=>document.querySelector(s);
 const esc=t=>String(t??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const asset=path=>window.MOTO_ASSET_URL?window.MOTO_ASSET_URL(path):path;
 const REGISTRY_KEY='moto-garage:custom:v1',PREF_KEY='moto-garage:preferences:v1';
 let memory={};
 function read(key,fallback){try{return JSON.parse(localStorage.getItem(key)||'null')??fallback}catch{return memory[key]??fallback}}
 function write(key,value){memory[key]=value;try{localStorage.setItem(key,JSON.stringify(value));return true}catch{return false}}
 const validId=x=>typeof x==='string'&&/^[a-z0-9][a-z0-9_-]{0,80}$/.test(x);
 const cleanName=x=>typeof x==='string'?x.trim().slice(0,70):'';
 function cleanCustom(input){
  const out={vehicles:[],variants:{}};
  for(const v of Array.isArray(input?.vehicles)?input.vehicles.slice(0,100):[]){
   if(!validId(v.id)||CONFIG.vehicles.some(b=>b.id===v.id)||out.vehicles.some(b=>b.id===v.id)||!cleanName(v.name))continue;
   const types=[];
   for(const t of Array.isArray(v.variants)?v.variants.slice(0,100):[]){if(validId(t.id)&&cleanName(t.name)&&!types.some(a=>a.id===t.id))types.push({id:t.id,name:cleanName(t.name),state:'pending'});}
   out.vehicles.push({id:v.id,manufacturer:cleanName(v.manufacturer),name:cleanName(v.name),variants:types});
  }
  for(const [id,types] of Object.entries(input?.variants||{})){
   const parent=CONFIG.vehicles.find(v=>v.id===id);if(!parent||!Array.isArray(types))continue;
   const seen=new Set(parent.variants.map(t=>t.id));out.variants[id]=[];
   for(const t of types.slice(0,100)){if(!validId(t.id)||!cleanName(t.name)||seen.has(t.id))continue;seen.add(t.id);out.variants[id].push({id:t.id,name:cleanName(t.name),state:'pending'});}
  }
  return out;
 }
 // Repair a historical user-added C125 JA48 entry placed under CT125.
 // Preserve the complete original payload before changing the saved grouping.
 function repairCustomFamilies(input){
  const list=input?.variants?.['honda-ct125'];if(!Array.isArray(list))return input;
  const misplaced=list.filter(t=>/ja[\s_-]*48/i.test([t.id,t.name].join(' ')));
  if(!misplaced.length)return input;
  const backupKey=REGISTRY_KEY+':before-family-repair-20261023';
  try{if(localStorage.getItem(backupKey)===null)localStorage.setItem(backupKey,JSON.stringify(input));}catch{return input;}
  const repaired=JSON.parse(JSON.stringify(input));
  repaired.variants['honda-ct125']=list.filter(t=>!misplaced.includes(t));
  // JA48 already exists in the built-in C125 family, so no duplicate is added.
  write(REGISTRY_KEY,repaired);return repaired;
 }
 let custom=cleanCustom(repairCustomFamilies(read(REGISTRY_KEY,{})));
 let prefs=read(PREF_KEY,{});if(!prefs||typeof prefs!=='object')prefs={};
 let readyScope='',pendingScope='',routeGeneration=0;
 const catalogCache=new Map();
 let enterPromise=null;
 const archivedWebModels=new Set(['honda-c125/ja71','honda-dax125/jb06','honda-supercub110/ja07','honda-supercub110/ja10','honda-supercub110pro/ja07','honda-supercub110pro/ja10','honda-crosscub110/ja10']);
 const isArchivedWebModel=(vehicleId,modelId)=>archivedWebModels.has(vehicleId+'/'+modelId);
 const vehicles=()=>CONFIG.vehicles.map(v=>({...v,variants:[...v.variants,...(custom.variants[v.id]||[])].filter(m=>!isArchivedWebModel(v.id,m.id))})).concat(custom.vehicles);
 function findVehicle(id){return vehicles().find(v=>v.id===id)}
 function findModel(vId,mId){return findVehicle(vId)?.variants.find(m=>m.id===mId)}
 function route(){const hash=location.hash.slice(1);if(!hash||hash==='garage')return {view:'garage'};const p=new URLSearchParams(hash);return {view:p.get('view')||'models',vehicleId:p.get('vehicle'),variantId:p.get('model'),params:p}}
 function routeHash(view,vehicleId,variantId,extra={}){if(view==='garage')return '#garage';const p=new URLSearchParams();p.set('vehicle',vehicleId);if(variantId)p.set('model',variantId);p.set('view',view);for(const[k,v]of Object.entries(extra))if(v!==null&&v!==undefined)p.set(k,v);return '#'+p.toString()}
 function navigate(view,vId=null,mId=null,replace=false,extra={}){const hash=routeHash(view,vId,mId,extra);try{history[replace?'replaceState':'pushState']({},'',hash)}catch{location.hash=hash}lastLocation=location.href;renderRoute();}
 function steps(current){return '<div class="garage-steps" aria-label="選擇流程">'+['車種','型號','手冊'].map((t,i)=>`${i?'<i aria-hidden="true"></i>':''}<span class="${current===i?'current':''}"><b>0${i+1}</b>${t}</span>`).join('')+'</div>'}
 function breadcrumb(v=null,m=null){return `<div class="garage-trail"><button data-garage-home>車庫</button>${v?`<span>/</span>${m?`<button data-family="${esc(v.id)}">${esc(v.name)}</button>`:`<strong>${esc(v.name)}</strong>`}`:''}${m?`<span>/</span><strong>${esc(m.name)}</strong>`:''}</div>`}
 function heading(kicker,title,desc,current){return `<div class="garage-heading"><div><span class="garage-kicker">${kicker}</span><h1 tabindex="-1" id="garage-page-title">${esc(title)}</h1><p>${desc}</p></div>${steps(current)}</div>`}
 function photo(v,extra=''){return v.image?`<img src="${esc(asset(v.image))}" alt="${esc(v.name)}" ${extra} draggable="false">`:`<div class="vehicle-art-placeholder">${esc(v.name)}</div>`}
 function renderHome(){
  syncLastVisit();
  document.title='GAGGLE · MOTO ATLAS';
  const lastV=findVehicle(prefs.lastVehicle),lastM=findModel(prefs.lastVehicle,prefs.lastVariant);
  const options=vehicles(),selected=options.find(v=>v.id===prefs.lastVehicle)||options[0];
  const collection=CONFIG.showcase||{},bikes=collection.bikes||[];
  const bikeHTML=bikes.map((b,i)=>`<figure class="collection-bike collection-bike-${i+1}"><button type="button" class="collection-bike-image" data-family="${esc(b.vehicleId||options[i]?.id||'')}" aria-label="開啟 ${esc(b.name)} 車款頁面"><img src="${esc(b.image?asset(b.image):'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%22640%22 height=%22360%22%3E%3Ctext x=%2250%25%22 y=%2258%25%22 text-anchor=%22middle%22 fill=%22%238d9b8f%22 font-family=%22sans-serif%22 font-size=%2272%22%3EDAX 125%3C/text%3E%3C/svg%3E')}" alt="${esc(b.name)}" referrerpolicy="no-referrer" decoding="async" fetchpriority="${i===0?'high':'auto'}" draggable="false" ${b.fallback?`data-image-fallback="${esc(asset(b.fallback))}"`:''}><span class="collection-image-status" role="status" hidden>照片需連線載入</span></button><figcaption><button data-family="${esc(b.vehicleId||options[i]?.id||'')}">${esc(b.name)} <span aria-hidden="true">↗</span></button></figcaption></figure>`).join('');
  const quickActions=`<div class="home-quick-actions"><form class="vehicle-select-form" id="garage-vehicle-form"><label for="garage-vehicle-select">選擇車款</label><div class="vehicle-select-wrap"><select id="garage-vehicle-select" name="vehicle" ${options.length?'':'disabled'}>${options.length?options.map(v=>`<option value="${esc(v.id)}" ${v.id===selected?.id?'selected':''}>${esc([v.manufacturer,v.name].filter(Boolean).join(' '))}</option>`).join(''):'<option value="">尚未加入車種</option>'}</select><svg aria-hidden="true" viewBox="0 0 20 20"><path d="m5 7.5 5 5 5-5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></div><button class="garage-primary vehicle-select-next" type="submit" ${options.length?'':'disabled'}><span>選擇型號</span><span aria-hidden="true">→</span></button></form>${lastV&&lastM?`<section class="garage-resume"><div><small>上次查閱</small><strong>${esc(lastV.name.split("/")[0].trim())} <span aria-hidden="true">/</span> ${esc(lastM.name)}</strong></div><button data-resume-last><small>上次開啟：${esc(lastV.name.split("/")[0].trim())} / ${esc(lastM.name)}</small><span>繼續查閱 →</span></button></section>`:`<section class="garage-resume"><button data-resume-last disabled aria-label="尚無觀看記錄，開啟一次手冊後即可繼續查閱"><small>尚無觀看記錄</small><span>繼續查閱 →</span></button></section>`}</div>`;
  $('#garage-content').innerHTML='<div class="honda-collection-signature"><img src="'+esc(asset('assets/honda-wing.webp'))+'" alt="Honda 羽翼標誌"><span>HONDA MOTORCYCLES<small>CUB &amp; MINI MOTO COLLECTION</small></span></div><div class="journal-home-intro">'+(window.MotoJournal?.homeCard()||'')+'<div class="home-collection-heading">'+heading('MODEL COLLECTION','選擇車款','點選要查詢的車款資料',0)+quickActions+'</div>'+'</div>'+
   `<section class="collection-card" aria-label="Honda 車系展示與車種選擇"><div class="collection-showroom"><div class="collection-caption"><span>THE HONDA COLLECTION</span><i aria-hidden="true"></i></div><div class="collection-lineup">${bikeHTML}</div></div></section>`;
  document.querySelector('.home-collection-heading').append($('#home-service-notes-template').content.cloneNode(true));
  $('#garage-vehicle-form').onsubmit=e=>{e.preventDefault();const id=$('#garage-vehicle-select').value;if(findVehicle(id))navigate('models',id)};
  document.querySelectorAll('.collection-bike img').forEach(img=>{
   const failure=()=>{if(img.dataset.imageFallback){const fallback=img.dataset.imageFallback;delete img.dataset.imageFallback;img.src=fallback;return}img.hidden=true;img.parentElement.classList.add('image-unavailable');img.nextElementSibling.hidden=false};
   img.addEventListener('error',failure);
   img.addEventListener('load',()=>{img.hidden=false;img.parentElement.classList.remove('image-unavailable');img.nextElementSibling.hidden=true});
   if(img.complete&&!img.naturalWidth)failure();
  });
 }
 const sourceDB=CONFIG.sourceRegistry||{};
 const typeLabels={parts:'分解目錄',workshop:'維修手冊',owner:'車主手冊',portal:'文件入口',spec:'基本規格',bulletin:'技術公告',project:'GitHub 專案'};
 const statusLabels={embedded:'內建文件',entry_verified:'原廠入口已確認',page_verified:'頁面已核對',listing_verified:'下載頁已找到・內頁待核對',notice_verified:'發布公告・附件待取得',portal:'原廠總入口',repository_checked:'已檢視專案'};
 const f1=n=>Number.isFinite(Number(n))?Number(n).toFixed(1):'—';
 function sourceLink(sid,label){const s=sourceDB[sid];return s?`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(label||s.title)} <span aria-hidden="true">↗</span></a>`:''}
 function availability(m){return m.state==='ready'?(m.completionState?'互動圖鑑・資料校對中':'互動式維修圖鑑可用'):'基本資料與來源'}
 /* RESUME_REFRESH_20261130 */
 const LAST_VISIT_KEY='moto-garage:last-visit:v1';
 function lastVisitFrom(value){if(!value||typeof value!=='object'||!findVehicle(value.lastVehicle)||!findModel(value.lastVehicle,value.lastVariant))return null;return {lastVehicle:value.lastVehicle,lastVariant:value.lastVariant,lastView:value.lastView==='manual'?'manual':'library',lastEdition:typeof value.lastEdition==='string'?value.lastEdition:null,lastVisitedAt:Number(value.lastVisitedAt)||0};}
 function syncLastVisit(){let backup=null;try{backup=JSON.parse(sessionStorage.getItem(LAST_VISIT_KEY)||'null')}catch{}const values=[prefs,read(PREF_KEY,{}),backup,memory[PREF_KEY]].map(lastVisitFrom).filter(Boolean).sort((a,b)=>b.lastVisitedAt-a.lastVisitedAt);if(values.length)Object.assign(prefs,values[0]);}
 function remember(v,m,view){prefs.lastVehicle=v.id;prefs.lastVariant=m.id;prefs.lastView=view;prefs.lastEdition=view==='manual'?(window.MOTO_MANUAL_CONTEXT?.editionId||null):null;prefs.lastVisitedAt=Date.now();write(PREF_KEY,prefs);try{sessionStorage.setItem(LAST_VISIT_KEY,JSON.stringify(lastVisitFrom(prefs)))}catch{}}
 function refreshResumeHome(){if(route().view!=='garage')return;const before=JSON.stringify(lastVisitFrom(prefs));syncLastVisit();if(before!==JSON.stringify(lastVisitFrom(prefs)))renderHome();}
 window.addEventListener('pageshow',refreshResumeHome);
 window.addEventListener('focus',refreshResumeHome);
 window.addEventListener('storage',e=>{if(e.key===PREF_KEY)refreshResumeHome()});
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshResumeHome()});
 function attachImageFallback(){document.querySelectorAll('[data-family-photo]').forEach(img=>{const fail=()=>{img.hidden=true;const parent=img.closest('.generation-portrait,.model-portrait');if(parent)parent.classList.add('photo-unavailable')};img.addEventListener('error',fail);if(img.complete&&!img.naturalWidth)fail()})}
 function comparison(v){
  return `<details class="generation-comparison"><summary>世代基本規格比較 <span aria-hidden="true">＋</span></summary><div class="generation-table-scroll"><table><caption>${esc(v.name)} 世代比較</caption><thead><tr><th>型號</th><th>首次發售</th><th>排氣量</th><th>缸徑 × 行程</th><th>引擎代碼</th><th>檔位</th></tr></thead><tbody>${v.variants.map(m=>{const b=m.basic||{};return `<tr><td><button data-reference-vehicle="${esc(v.id)}" data-reference-model="${esc(m.id)}">${esc(m.name)} ↗</button></td><td>${esc(b.firstRelease||'待核對')}</td><td>${b.displacementCC?esc(b.displacementCC)+' cc':'—'}</td><td>${b.boreMM?`${f1(b.boreMM)} × ${f1(b.strokeMM)} mm`:'—'}</td><td>${esc(b.engineCode||'—')}</td><td>${b.gearCount?esc(b.gearCount)+' 檔':'—'}</td></tr>`}).join('')}</tbody></table></div><p>發售日期依 Honda 首發公告；詳細來源與適用範圍收在各型號內。</p></details>`
 }
 function renderModels(v){
  document.title=v.name+' · 選擇型號 · GAGGLE';
  const img=v.image?`<img data-family-photo src="${esc(asset(v.image))}" alt="${esc(v.name)} 車系參考圖" referrerpolicy="no-referrer">`:'';
  $('#garage-content').innerHTML=breadcrumb(v)+heading(esc(v.manufacturer||'MODEL SELECT'),v.name+' · 選擇型號','選擇世代，進入對應的互動式維修手冊。',1)+
   `<section class="generation-layout"><div class="generation-portrait ${v.image?'':'photo-unavailable'}"><span class="garage-kicker">${esc(v.manufacturer)}</span><h2>${esc(v.name)}</h2><div class="family-photo">${img}<div class="family-type-art" aria-hidden="true">${esc(v.monogram||v.name)}</div></div><div class="generation-portrait-foot"><span>MODEL ARCHIVE</span><b>依型號獨立查閱</b></div></div><div class="generation-list">${v.variants.map(m=>{const b=m.basic||{};return `<article class="generation-card"><div class="generation-card-heading"><div><span class="generation-year">${esc(b.firstRelease||'—')} <small>首次發售</small></span><h2>${esc(m.name)}</h2></div><span class="coverage-badge ${m.state==='ready'?'ready':'reference'}">${m.state==='ready'?availability(m):m.partsAtlas?'分解圖目錄可閱':'手冊建置中'}</span></div><div class="generation-card-actions">${m.state==='ready'?`<button class="garage-primary" data-enter-vehicle="${esc(v.id)}" data-enter-model="${esc(m.id)}">進入互動式維修圖鑑 <span aria-hidden="true">→</span></button>`:`<button class="garage-secondary" data-enter-vehicle="${esc(v.id)}" data-enter-model="${esc(m.id)}">${m.partsAtlas?'查看分解圖目錄':'查閱手冊與來源'} <span aria-hidden="true">↗</span></button>`}</div></article>`}).join('')}</div></section>`;
  attachImageFallback();
 }
 function documentCard(s){
  const local=s.status==='embedded',url=local?asset(s.url):s.url;
  const type=s.kind==='portal'?'parts':s.kind;
  return `<article class="library-source-card" data-document-kind="${esc(type)}"><div class="source-topline"><span>${esc(typeLabels[s.kind]||s.kind)}</span><b class="source-state ${local?'embedded':''}">${esc(statusLabels[s.status]||s.status)}</b></div><h3>${esc(s.title)}</h3><div class="source-publisher">${esc(s.publisher)}${s.publication?' <span>·</span> <code>'+esc(s.publication)+'</code>':''}${s.modelYear?' <span>·</span> '+esc(s.modelYear)+'MY':''}</div>${s.note?`<p>${esc(s.note)}</p>`:''}<details class="source-scope"><summary>來源與適用範圍</summary><p>${esc(s.scope||'請核對原文件的車台範圍。')}</p><span>入口核對：${esc(s.checkedOn)}</span></details><a class="source-open-link" href="${esc(url)}" target="_blank" rel="noopener noreferrer">${local?'開啟內建 PDF':s.kind==='workshop'?'開啟手冊下載頁':s.kind==='project'?'查看專案':s.kind==='spec'?'查看 Honda 公告':'開啟原廠來源'} <span aria-hidden="true">↗</span></a></article>`
 }
 function findingsHTML(m){
  if(!m.serviceFindings?.length)return '';
  const link=(id,page,label)=>{const x=sourceDB[id];return x?'<a class="text-link" href="'+esc((x.status==='embedded'?asset(x.url):x.url)+(page?'#page='+page:''))+'" target="_blank" rel="noopener noreferrer">'+esc(label)+' ↗</a>':'';};
  return '<section class="model-service-findings"><h2>已核對的維修資訊</h2>'+m.serviceFindings.map(f=>'<article><h3>'+esc(f.title)+'</h3><p>'+esc(f.text)+'</p><div>'+link(f.sourceId,f.page,'開啟原廠維修手冊原頁面 p.'+f.page)+link(f.partsSourceId,f.partsPage,'核對本型號分解圖原頁面 p.'+f.partsPage)+'</div></article>').join('')+'</section>';
 }
 function referenceAtlasHTML(v,m){
  // Cross-model applicability remains internal; show each model own verified manual entries.
  return '';
 }
 function renderWaiting(v,m){
  document.title=v.name+' / '+m.name+(m.partsAtlas?' · 原廠分解圖目錄':' · 資料庫')+' · GAGGLE';
  remember(v,m,'library');
  const b=m.basic||{},ids=[...(m.documents||[]),...(b.sourceIds||[])],docs=[...new Set(ids)].map(id=>sourceDB[id]).filter(Boolean);
  const notes=[...(b.notes||[]),...(m.fitmentNotes||[])];
  const revisions=m.revisions||[];
  const status=m.coverage||{};
  const partsLabel=m.partsAtlas?'完整原頁已內建':status.parts==='embedded'?'已內建':status.parts==='entry'?'原廠入口已找到':'尚未取得專屬目錄';
  const serviceLabel=status.workshop==='embedded'?'已內建':status.workshop==='listing'?'下載頁已找到，內頁待核對':'尚未取得完整內頁';
  const selector=v.variants.map(x=>`<option value="${esc(x.id)}" ${x.id===m.id?'selected':''}>${esc(x.name)}${x.basic?.firstRelease?' · '+x.basic.firstRelease.slice(0,4):''}</option>`).join('');
  $('#garage-content').innerHTML=breadcrumb(v,m)+heading('MODEL DOSSIER',v.name+' / '+m.name,'基本資料、文件與年式變更，各自有據可查。',2)+
   `<div class="dossier-toolbar"><label>型號 <select id="library-model-switch" aria-label="切換同車款型號">${selector}</select></label><div class="dossier-actions">${m.state==='ready'?`<button class="garage-primary" data-enter-vehicle="${esc(v.id)}" data-enter-model="${esc(m.id)}">進入互動式維修圖鑑 ↗</button>`:''}<button class="garage-secondary" data-family="${esc(v.id)}">所有世代</button></div></div>`+
   referenceAtlasHTML(v,m)+(window.MotoPartsLibrary?.render(m)||'')+`<details class="manual-model-specs" id="reference-model-specs">${basicInfoHTML(v,m)}</details>`+
   `<details class="dossier-provenance"><summary>基本資料來源與日期基準</summary><p>${esc(b.releaseBasis||'尚待原廠資料核對')}。上述數值為原廠公布值，不用缸徑／行程計算結果反向改寫公告排氣量。${b.announced?'新聞稿發布：'+esc(b.announced)+'。':''}</p><div>${(b.sourceIds||[]).map(id=>sourceLink(id)).join('')}</div></details>`+
   `<section class="coverage-strip" aria-label="資料完成狀態"><div><span>基本資料</span><b>${m.basic?'已核對原廠公告':'待核對'}</b></div><div><span>分解目錄</span><b>${partsLabel}</b></div><div><span>維修手冊</span><b>${serviceLabel}</b></div><div><span>逐零件互動</span><b>${m.state==='ready'?'沿用既有資料':'尚未建立'}</b></div></section>`+
   (m.state!=='ready'&&!m.referenceAtlas&&!m.partsAtlas?`<p class="library-honest-note"><b>本型號目前提供基本資料與來源查閱。</b> 尚未完成新分解圖、逐件料號、扭力及點位整合；不會顯示 JA55 或其他型號的零件資料。</p>`:'')+
   (notes.length?`<details class="fitment-notes"><summary>型號辨識與年式注意事項 <span>${notes.length}</span></summary>${notes.map(n=>`<p>${esc(n)}</p>`).join('')}</details>`:'')+
   findingsHTML(m)+`<section class="library-documents"><div class="library-section-title"><div><span class="garage-kicker">SOURCE LIBRARY</span><h2>文件與資料來源</h2></div><span class="online-hint">外部來源需連線 ↗</span></div><div class="document-filters" role="group" aria-label="篩選文件類型"><button class="active" data-doc-filter="all" aria-pressed="true">全部</button><button data-doc-filter="parts" aria-pressed="false">分解目錄</button><button data-doc-filter="workshop" aria-pressed="false">維修手冊</button><button data-doc-filter="owner" aria-pressed="false">車主手冊</button><button data-doc-filter="spec" aria-pressed="false">基本規格</button><button data-doc-filter="bulletin" aria-pressed="false">公告／專案</button></div><div class="library-source-grid">${docs.map(documentCard).join('')}</div><div class="source-empty" id="source-filter-empty" hidden>本型號尚未收錄這類文件。這不表示原廠沒有發行，也不會以其他型號代替。</div><div class="library-portals">其他原廠入口：${sourceLink('mp-japan','Honda 文件庫')}${sourceLink('mp-thailand','Honda 泰國文件庫')}</div></section>`+
   (revisions.length?`<section class="model-revisions"><div class="library-section-title"><div><span class="garage-kicker">MODEL REVISIONS</span><h2>同一型號的年式變更</h2></div></div><div class="revision-list">${revisions.map(r=>`<article><time>${esc(r.date)}</time><div><p>${esc(r.title)}</p>${sourceLink(r.sourceId,'原廠公告')}</div></article>`).join('')}</div></section>`:'')+comparison(v);
  window.MotoPartsLibrary?.mount(m);
  $('#library-model-switch').onchange=e=>navigate('library',v.id,e.target.value);
 }
 function filterDocuments(kind){
  let count=0;document.querySelectorAll('[data-document-kind]').forEach(card=>{const match=kind==='all'||card.dataset.documentKind===kind||(kind==='bulletin'&&card.dataset.documentKind==='project');card.hidden=!match;if(match)count++});
  document.querySelectorAll('[data-doc-filter]').forEach(btn=>{const active=btn.dataset.docFilter===kind;btn.classList.toggle('active',active);btn.setAttribute('aria-pressed',String(active))});
  const empty=$('#source-filter-empty');if(empty)empty.hidden=count>0;
 }
 function errorPage(message,vId){$('#garage-content').innerHTML=heading('MANUAL LIBRARY','無法開啟手冊','沒有載入其他型號的資料。',2)+`<div class="garage-error">${esc(message)}<div class="garage-actions" style="margin-top:20px"><button class="garage-primary" ${vId?`data-family="${esc(vId)}"`:'data-garage-home'}>返回選擇</button></div></div>`;}
 function showGarage(){window.MotoWorkshop?.pause();$('#manual-app').hidden=true;$('#manual-app').inert=true;$('#garage-app').hidden=false;document.body.style.overflow='';document.body.dataset.surface='garage';}
 function showManual(){ $('#garage-app').hidden=true;$('#manual-app').hidden=false;$('#manual-app').inert=false;document.body.dataset.surface='manual'; }
 function loadScript(path){return new Promise((resolve,reject)=>{const sc=document.createElement('script');sc.src=asset(path);sc.onload=()=>resolve();sc.onerror=()=>reject(new Error('無法載入資料檔：'+path));document.body.appendChild(sc)})}
 function basicInfoHTML(v,m){
  const b=m.basic||{},c=m.chain||{},w=m.wheels||{},a=m.maintenance||{},sid=a.sourceId,source=sourceDB[sid],pdf=source?asset(source.url):'',pages=a.pages||[];
  const fact=(label,value)=>value?'<div class="info-fact"><dt>'+esc(label)+'</dt><dd>'+(label==='變速箱齒比'?'<span class="gear-ratio-grid">'+String(value).split(' ／ ').map(n=>'<span>'+esc(n)+'</span>').join('')+'</span>':esc(value))+'</dd></div>':'';
  const card=(number,title,content,extra='')=>'<section class="model-info-card '+extra+'"><h3><span>'+number+'</span>'+title+'</h3>'+content+'</section>';
  const dl=rows=>'<dl class="info-facts">'+rows.map(x=>fact(...x)).join('')+'</dl>';
  const ref=pages.length&&pdf?'<a class="info-source-link" href="'+esc(pdf+'#page='+pages[pages.length-1])+'" target="_blank" rel="noopener noreferrer">原廠車主手冊 · PDF p.'+pages.join('／')+' ↗</a>':'';
  const psi=arr=>arr?.length===2?arr.map(n=>(n/6.894757293).toFixed(1)).join(' / ')+' PSI':'';
  const capacity=n=>typeof n==='number'?n.toFixed(2)+' L':'';
  const ratio=c.frontTeeth&&c.rearTeeth?c.frontTeeth+'T / '+c.rearTeeth+'T':'';
  const finalRatio=c.frontTeeth&&c.rearTeeth?(c.factoryFinalRatio||(c.rearTeeth/c.frontTeeth).toFixed(3))+(c.factoryFinalRatio?'（原廠值）':'（齒數計算）'):'';
  const valve=(m.specs||[]).find(s=>s.label.includes('氣門'));
  const engine=card('01','車型基本規格',dl([['型號',v.name+' / '+m.name],['首次發售',b.firstRelease],['油箱容量',typeof b.fuelTankCapacityL==='number'?f1(b.fuelTankCapacityL)+' L':''],['缸徑 × 行程',b.boreMM?f1(b.boreMM)+' × '+f1(b.strokeMM)+' mm':''],['排氣量',b.displacementCC?b.displacementCC+' cc':''],['引擎代碼',b.engineCode],['檔位',b.gearCount?b.gearCount+' 檔':''],['壓縮比',b.compressionRatio?f1(b.compressionRatio)+' : 1':''],['冷車氣門間隙',valve?valve.value+' '+valve.unit+'（進氣／排氣）':'']]));
  const drive=card('02','原廠傳動規格',dl([['鏈條尺寸',c.size],['鏈條節數（目數）',c.links?c.links+' 目（節）':''],['原廠齒盤（前／後）',ratio],['變速箱齒比',b.gearRatios?.map((n,i)=>(i+1)+' 檔 '+n).join(' ／ ')],['終傳減速比',finalRatio],['鏈條鬆量',a.slack]])+(b.gearRatiosPdfPage&&pdf?'<a class="info-source-link" href="'+esc(pdf+'#page='+b.gearRatiosPdfPage)+'" target="_blank" rel="noopener noreferrer">變速箱齒比 · 原廠手冊 p.'+b.gearRatiosPdfPage+' ↗</a>':''));
  const wheels=card('03','輪胎與胎壓',dl([['前輪胎',a.tires?.[0]],['後輪胎',a.tires?.[1]],['輪框尺寸（前／後）',w.frontInches&&w.rearInches?w.frontInches+' 吋 / '+w.rearInches+' 吋':''],['冷胎壓（前／後）',psi(a.pressureKpa)],['雙載冷胎壓（前／後）',psi(a.pressureTwoKpa)||a.pressureTwoNote]])+(a.pressureKpa?'<p class="info-card-note">PSI 由原廠 kPa 換算，取小數 1 位；冷胎量測。</p>':'')+ref);
  const viscosityAdvice='<div class="riding-advice oil-viscosity-advice"><b>機油黏度與使用情境</b><p>原廠設定、一般道路使用，且無持續高溫或高負荷需求時，依原廠指定黏度與規範選油即可。提高黏度通常狀況下僅會增加運轉阻力與油耗；冷車潤滑則須兼顧低溫流動性與泵送能力。</p><p>若有配備直觸機油的油溫感測器，可觀察油溫趨勢。油溫經常維持在 120～130°C （已算高溫）附近時，應綜合評估散熱模式是否有阻礙，此溫度並非固定的油膜失效界線，但較高的粘度番號與適當的高溫剪切黏度（HTHS），會有助於維持高溫時油膜健康度。</p><p>以原廠指定 SAE 10W-30 為例，若長期最高油溫約為 100°C，且定期更換機油，改用 10W-40 所增加的保護效益，可能不足以抵銷額外的運轉阻力與油耗。</p><p>JASO MA／MA2 為離合器摩擦性能分類，與黏度高低無直接關係；選油仍須符合各車型手冊要求。</p><small>以上為通用說明，原廠規範見上方。</small></div>';
  const oil=card('04','油品與耗材',dl([['原廠機油',a.oilBrand],['機油黏度',a.sae?'SAE '+a.sae:''],['原廠機油規範',a.api?'JASO '+a.jaso+' · API '+a.api.replace('級以上',' 級以上').replace('級',' 級'):''],['機油規範（選油建議）','JASO MA／MA2 · API SL 級'],['一般換油量',capacity(a.drainL)],['含更換濾芯',capacity(a.filterL)],['引擎拆解總容量',capacity(a.totalL)],['機油濾芯型式',a.filterType],['機油濾芯料號',a.filterSku],['機油濾網料號',a.strainerSku],['標準火星塞',a.plug],['高速用火星塞',a.plugHigh],['火星塞間隙',a.gap],['電瓶',a.battery],['電瓶尺寸（長 × 寬 × 高）',a.batteryDimensionsMm?a.batteryDimensionsMm.join(' × ')+' mm（最大外形）':''],['煞車油',a.brake]])+viscosityAdvice+ref+(a.batterySourceId?'<a class="info-source-link" href="'+esc(asset(sourceDB[a.batterySourceId].url)+'#page=8')+'" target="_blank" rel="noopener noreferrer">GS Yuasa 電池尺寸表 · PDF p.8 ↗</a>':''),'info-card-wide');
  const km=n=>Number(n).toLocaleString('en-US')+' km';
  const oilRows=a.firstKm?'<div class="maintenance-table-wrap"><table class="maintenance-table"><caption>原廠機油更換週期</caption><thead><tr><th>更換時期</th><th>里程或時間</th></tr></thead><tbody><tr><th>首次</th><td>'+km(a.firstKm)+' 或 '+a.firstMonths+' 個月</td></tr><tr><th>之後</th><td>每 '+km(a.intervalKm)+' 或 '+(a.intervalMonths===12?'1 年':a.intervalMonths+' 個月')+'</td></tr></tbody></table></div>':'';
  const filter=a.filterInterval?(a.filterInterval.sourceId==='ja65-service-local'?'每 '+km(a.filterInterval.intervalKm)+' 更換（原廠維修手冊）':'首次 '+km(a.filterInterval.firstKm)+'；之後每 '+km(a.filterInterval.intervalKm)+'（Honda 日本通用保養表；個別車型手冊優先）'):a.filterIntervalNote;
  const upkeep=dl([['後續機油間隔',a.intervalKm?'每 '+km(a.intervalKm)+' 或 '+a.intervalMonths+' 個月':''],[a.strainerSku?'機油濾網保養':'機油濾芯',filter],['離心式機油濾清器',a.centrifugalCleaningKm?'每 '+km(a.centrifugalCleaningKm)+' 清潔':''],['空氣濾芯',a.airFilterKm?'每 '+km(a.airFilterKm)+' 更換':''],['煞車油週期',a.brake&&!a.brake.startsWith('不適用')?'每 2 年更換（Honda 日本保養表）':'']]);
  const generalOilAdvice='<div class="riding-advice general-oil-advice"><b>磨合期與日常換油建議（通用參考）</b><p><small>以下為提前保養建議，原廠週期見上表：</small></p><p><strong>首次：300～500 公里</strong><br>可提前換油，排出磨合初期可能產生的微屑與雜質；濾網、濾芯依車型程序檢查，視狀況清潔或更換。</p><p><strong>第二次：距首次再行駛 600～1,000 公里</strong><br>排出可能殘留的磨耗物與雜質，里程依首次換油紀錄計算。</p><p><strong>日常：每 1,000～2,000 公里</strong><br>依騎乘環境調整；常短途、塞車或長時間怠速，可採每 1,000 公里更換，並遵循原廠時間條件。</p><p><strong>磁性洩油螺絲</strong><br>建議選用適用車型的產品，輔助吸附鐵質微屑，換油時檢查清潔；確認螺紋、有效長度、墊片及內部間隙，依安裝說明與規定扭力鎖付。</p></div>';
  const screenRef=a.strainerSourceId?'<a class="info-source-link" href="'+esc(asset(sourceDB[a.strainerSourceId].url)+'#page=36')+'" target="_blank" rel="noopener noreferrer">JA55 英文維修手冊 · 保養表 p.36／裝配 p.50 ↗</a>':'';
  const filterRef=a.filterInterval?.pdfPage?'<a class="info-source-link" href="'+esc(asset(sourceDB[a.filterInterval.sourceId].url)+'#page='+a.filterInterval.pdfPage)+'" target="_blank" rel="noopener noreferrer">機油濾芯 · 維修手冊原頁面 p.'+a.filterInterval.pdfPage+' ↗</a>':'';
  const maintenance=card('05','保養週期',oilRows+upkeep+generalOilAdvice+ref+screenRef+filterRef,'info-card-wide');
  const ids=[...new Set([...(m.documents||[]),...(b.sourceIds||[]),...(c.sourceIds||[]),...(w.sourceIds||[]),sid,'honda-general-maintenance'])].filter(id=>sourceDB[id]);
  const sources='<details class="model-info-sources"><summary>資料來源與適用範圍 <span>'+ids.length+' 份來源</span></summary><p>'+esc(a.scope||v.name+' / '+m.name)+'；型號、年份與市場版本請依各文件適用範圍。</p>'+(c.note?'<p>'+esc(c.note)+'</p>':'')+'<ul>'+ids.map(id=>{const x=sourceDB[id];return '<li><a href="'+esc(x.status==='embedded'?asset(x.url):x.url)+'" target="_blank" rel="noopener noreferrer">'+esc(x.title)+' ↗</a></li>'}).join('')+'</ul></details>';
  return '<summary><span class="model-info-title">車款基本資訊</span><span class="model-info-preview">規格・PSI 胎壓・油品耗材・保養週期</span><span class="model-info-toggle" aria-hidden="true"></span></summary><div class="model-info-body"><div class="model-info-grid">'+engine+drive+wheels+oil+maintenance+'</div>'+sources+'</div>';
 }
 // Image-relative anchors reviewed against the nine displayed vehicle photos.
 // Hidden intake/body assemblies indicate their region, not a visible fastener.
 const BODY_NAV_ANCHORS={
  'assets/ct125.webp':[[72,34],[83,78],[42,43],[41,66],[54,76],[61,63],[31,54],[22,78]],
  'assets/vehicles/honda-ct125.webp':[[66,39],[78,74],[41,46],[42,65],[52,74],[58,63],[32,55],[25,75]],
  'assets/vehicles/honda-c125.webp':[[65,32],[81,76],[40,45],[40,63],[51,76],[58,61],[30,79],[23,75]],
  'assets/vehicles/honda-supercub110.webp':[[65,23],[82,76],[41,44],[40,64],[51,75],[57,62],[28,78],[22,73]],
  'assets/vehicles/honda-monkey125.webp':[[67,37],[78,78],[37,45],[20,55],[48,71],[59,59],[40,58],[25,76]],
  'assets/vehicles/honda-msx.webp':[[70,32],[81,79],[35,42],[58,48],[51,71],[56,59],[28,73],[22,79]],
  'assets/vehicles/honda-dax125.webp':[[70,44],[79,79],[38,47],[57,50],[52,74],[58,63],[35,60],[25,79]],
  'assets/vehicles/honda-crosscub110.webp':[[64,34],[79,77],[40,48],[40,67],[51,77],[59,63],[28,80],[24,76]],
  'assets/vehicles/honda-supercub110pro.webp':[[65,24],[84,78],[41,43],[40,64],[52,76],[59,62],[29,78],[24,76]]
 };
 const BODY_QUICK_NUMBERS=Object.freeze({cockpit:1,front:1,seat:2,covers:3,engine:4,intake:4,exhaust:5,rear:6});
 const bodyQuickNumber=id=>String(BODY_QUICK_NUMBERS[id]??'').padStart(2,'0');
 const BODY_NAV_IDS=['cockpit','front','seat','covers','engine','intake','exhaust','rear'];
 function positionBodyLabels(anchors,width,height,size,gap=8){
  const radius=size/2,edge=radius+3,separation=size+gap,placed=[];
  const clamp=(v,max)=>Math.max(edge,Math.min(max-edge,v));
  for(const a of anchors){
   const preferred={x:clamp(a.x,width),y:clamp(a.y,height)};
   const fits=p=>placed.every(q=>Math.abs(p.x-q.x)>=separation||Math.abs(p.y-q.y)>=separation);
   let best=preferred,cost=Infinity;
   if(!fits(preferred)){
    for(let y=edge;y<=height-edge;y+=4)for(let x=edge;x<=width-edge;x+=4){
     const score=(x-a.x)**2+(y-a.y)**2;
     if(score<cost&&fits({x,y})){best={x,y};cost=score;}
    }
    if(!Number.isFinite(cost)){
     const cols=Math.floor((width-2*edge)/separation)+1,rows=Math.floor((height-2*edge)/separation)+1,pool=[];
     const left=(width-(cols-1)*separation)/2,top=(height-(rows-1)*separation)/2;
     for(let row=0;row<rows;row++)for(let col=0;col<cols;col++)pool.push({x:left+col*separation,y:top+row*separation});
     return anchors.map(anchor=>{
      let nearest=0;for(let i=1;i<pool.length;i++)if((pool[i].x-anchor.x)**2+(pool[i].y-anchor.y)**2<(pool[nearest].x-anchor.x)**2+(pool[nearest].y-anchor.y)**2)nearest=i;
      return pool.splice(nearest,1)[0]||{x:edge,y:edge};
     });
    }
   }
   placed.push(best);
  }
  return placed;
 }
 let bodyNavObserver=null,bodyNavFrame=0,bodyNavLayout=()=>{};
 function queueBodyNavigation(){if(bodyNavFrame)cancelAnimationFrame(bodyNavFrame);bodyNavFrame=requestAnimationFrame(()=>{bodyNavFrame=0;bodyNavLayout();});}
 window.addEventListener('resize',queueBodyNavigation);
 function renderBodyNavigation(scene,img,locations,imagePath){
  bodyNavObserver?.disconnect();
  scene.querySelectorAll('.bike-point,.bike-leaders').forEach(el=>el.remove());
  const profile=BODY_NAV_ANCHORS[imagePath];
  const anchors=locations.map(l=>{const reviewedAnchors={"cockpit":{"assets/ct125.webp":[78,60],"assets/vehicles/honda-ct125.webp":[75,60],"assets/vehicles/honda-c125.webp":[77,60],"assets/vehicles/honda-supercub110.webp":[77,59],"assets/vehicles/honda-monkey125.webp":[74,63],"assets/vehicles/honda-msx.webp":[77,60],"assets/vehicles/honda-dax125.webp":[74,64],"assets/vehicles/honda-crosscub110.webp":[74,61],"assets/vehicles/honda-supercub110pro.webp":[78,60]},"covers":{"assets/ct125.webp":[60,51],"assets/vehicles/honda-ct125.webp":[60,51],"assets/vehicles/honda-c125.webp":[43,61],"assets/vehicles/honda-supercub110.webp":[43,61],"assets/vehicles/honda-monkey125.webp":[58,58],"assets/vehicles/honda-msx.webp":[58,50],"assets/vehicles/honda-dax125.webp":[48,53],"assets/vehicles/honda-crosscub110.webp":[42,60],"assets/vehicles/honda-supercub110pro.webp":[43,61]}};const point=reviewedAnchors[l.id]?.[imagePath]||profile?.[BODY_NAV_IDS.indexOf(l.id)];return {x:Number(point?.[0]??l.x),y:Number(point?.[1]??l.y)};});
  scene.insertAdjacentHTML('beforeend','<svg class="bike-leaders" aria-hidden="true" focusable="false"></svg>'+locations.map((l,i)=>`<button class="bike-point" data-location="${esc(l.id)}" data-anchor-x="${anchors[i].x}" data-anchor-y="${anchors[i].y}" aria-label="${esc(l.label||l.name)}" title="${esc(l.name)}所在區域" style="left:${anchors[i].x}%;top:${anchors[i].y}%">${bodyQuickNumber(l.id)}<b>${esc(l.name)}</b></button>`).join(''));
  bodyNavLayout=()=>{
   const imageRect=img.getBoundingClientRect(),sceneRect=scene.getBoundingClientRect(),buttons=[...scene.querySelectorAll('.bike-point')];
   if(!imageRect.width||!imageRect.height||!buttons.length)return;
   const size=buttons[0].getBoundingClientRect().width||34;
   const actual=anchors.map(p=>({x:p.x*imageRect.width/100,y:p.y*imageRect.height/100}));
   const positions=positionBodyLabels(actual,imageRect.width,imageRect.height,size);
   // Keep the reviewed CT125 intake anchor near its component; square collision boxes must not send it to the footpeg.
   const intake=locations.findIndex(l=>l.id==='intake');
   if(imagePath.includes('ct125')&&intake>=0){
    const a=actual[intake],fits=p=>positions.every((q,j)=>j===intake||Math.hypot(p.x-q.x,p.y-q.y)>=size+4);
    let best=null,cost=Infinity;
    for(let y=size/2+3;y<=imageRect.height-size/2-3;y+=1)for(let x=size/2+3;x<=imageRect.width-size/2-3;x+=1){
     const c=(x-a.x)**2+(y-a.y)**2;if(c<cost&&fits({x,y})){best={x,y};cost=c;}
    }
    if(fits(a))best=a;if(best)positions[intake]=best;
   }

   const dx=imageRect.left-sceneRect.left,dy=imageRect.top-sceneRect.top;
   const svg=scene.querySelector('.bike-leaders');
   svg.setAttribute('viewBox',`0 0 ${sceneRect.width} ${sceneRect.height}`);
   svg.innerHTML=positions.map((p,i)=>{
    buttons[i].style.left=(p.x+dx)+'px';buttons[i].style.top=(p.y+dy)+'px';
    const a=actual[i];if(Math.hypot(p.x-a.x,p.y-a.y)<size/2+3)return '';
    const line=`x1="${a.x+dx}" y1="${a.y+dy}" x2="${p.x+dx}" y2="${p.y+dy}"`;
    return `<line class="bike-leader-halo" ${line}/><line ${line}/><circle cx="${a.x+dx}" cy="${a.y+dy}" r="3"/>`;
   }).join('');
  };
  if(typeof ResizeObserver==='function'){bodyNavObserver=new ResizeObserver(queueBodyNavigation);bodyNavObserver.observe(scene);}
  img.addEventListener('load',queueBodyNavigation,{once:true});
  queueBodyNavigation();
 }

 function hydrateManual(v,m,catalog){
  const edition=catalog.sourceEdition;
  const editionId=m.sourceEditions?.length?edition?.id:null;
  const ctx={vehicleId:v.id,variantId:m.id,vehicleName:v.name,variantName:m.name,editionId,sourceEditions:m.sourceEditions||[],editionLabel:editionId?edition.label:'',scope:v.id+'/'+m.id+(editionId?'/'+editionId:'')};
  window.MOTO_MANUAL_CONTEXT=ctx;
  $('#manual-app .brand-sub').textContent=v.name+' / '+m.name;
  $('#manual-vehicle-name').textContent=v.name;$('#manual-variant-name').textContent=m.name;
  document.querySelector('#manual-source-edition')?.remove();
  if(m.sourceEditions?.length){const label=document.createElement('label');label.id='manual-source-edition';label.className='manual-source-edition';label.innerHTML='<span>車台範圍</span><select aria-label="切換車台範圍">'+m.sourceEditions.map(e=>'<option value="'+esc(e.id)+'" '+(e.id===editionId?'selected':'')+'>'+esc(e.label)+'</option>').join('')+'</select>';$('#manual-app .vehicle-switches').prepend(label);label.querySelector('select').onchange=e=>{const p=route().params;p.set('edition',e.target.value);location.hash='#'+p.toString();};}
  $('#manual-app .scene-topline span:first-child').textContent=v.name;
  const img=$('#manual-app .bike-scene>img');img.src=asset(m.image||v.image);img.alt=v.name;
  window.GAGGLE_REFRESH_NAVIGATION=function(catalog){
   const quickOrder=['cockpit','seat','covers','engine','exhaust','rear'];const quickNames={cockpit:'前叉／把手／輪胎',seat:'油箱與座墊',covers:'車身與電系總成',engine:'進氣／引擎結合部件',exhaust:'排氣管',rear:'後輪與後避震'};const quickLocations=quickOrder.map(id=>catalog.locations.find(l=>l.id===id)).filter(Boolean).map(l=>({...l,name:quickNames[l.id],label:quickNames[l.id]}));
  renderBodyNavigation($('#manual-app .bike-scene'),img,quickLocations,m.image||v.image);
  $('#manual-app .location-links').innerHTML=quickLocations.map((l,i)=>`<button data-location="${esc(l.id)}"><span>${bodyQuickNumber(l.id)}</span>${esc(l.name)}</button>`).join('');
  $('#zone-cards').innerHTML=catalog.assemblies.map((a,i)=>`<button class="zone-btn" data-zone="${esc(a.id)}"><span class="zone-num">${String(i+1).padStart(2,'0')}</span><span><strong>${esc(a.name)}</strong><small>${esc(a.hint)}</small></span><span class="zone-arrow">↗</span></button>`).join('');
  };
  window.GAGGLE_REFRESH_NAVIGATION(catalog);
  const previous=$('#manual-model-specs');if(previous){const strip=previous.querySelector('.stat-strip');if(strip)previous.before(strip);previous.remove();}
  const details=document.createElement('details');details.id='manual-model-specs';details.className='manual-model-specs';details.innerHTML=basicInfoHTML(v,m);
  $('#manual-app .hero').before(details);
  document.querySelector('#manual-reference-atlas')?.remove();
  const referenceHTML=referenceAtlasHTML(v,m);if(referenceHTML){const reference=document.createElement('div');reference.id='manual-reference-atlas';reference.innerHTML=referenceHTML;details.after(reference);}
  document.querySelector('#model-data-review-notice')?.remove();
  const specs=$('#manual-app .stat-strip');specs.hidden=true;
  specs.innerHTML=(m.specs||[]).map(s=>{const content=`<span><span class="meta">${esc(s.label)}</span><span class="value">${esc(s.value)} <span>${esc(s.unit)}</span></span></span><span class="tiny">${esc(s.note).replace(/&lt;br&gt;/g,'<br>')}</span>`;return s.url?`<a class="stat-card" href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${content}</a>`:Number(s.page)>0?`<button class="stat-card" data-specpage="${Number(s.page)}" type="button">${content}</button>`:`<div class="stat-card">${content}</div>`;}).join('');
  details.append(specs);
 }
 async function enterManual(v,m,token){
  const edition=m.sourceEditions?.find(e=>e.id===route().params?.get('edition'))||m.sourceEditions?.[0];
  const scope=v.id+'/'+m.id+(edition?'/'+edition.id:'');
  const catalogPath=edition?.catalog||m.catalog;
  if(readyScope&&readyScope!==scope){location.reload();return;}
  if(readyScope===scope){remember(v,m,'manual');showManual();document.title=v.name+' / '+m.name+' · 維修圖鑑';window.MotoWorkshop.resume();return;}
  showGarage();$('#garage-content').innerHTML=breadcrumb(v,m)+`<div class="garage-loading" role="status">正在開啟 ${esc(v.name)} / ${esc(m.name)}…</div>`;
  if(pendingScope===scope&&enterPromise){await enterPromise;return;}
  pendingScope=scope;
  enterPromise=(async()=>{
   try{
    if(!catalogCache.has(scope)){window.MOTO_CATALOG=null;await loadScript(({"assets/catalogs/honda-monkey125/jb03.js":"assets/catalogs/honda-monkey125/jb03.js?v=86d8f3be9f47","assets/catalogs/honda-monkey125/jb05.js":"assets/catalogs/honda-monkey125/jb05.js?v=1c782f70c304","assets/catalogs/honda-monkey125/jb02.js":"assets/catalogs/honda-monkey125/jb02.js?v=88e036b04dc9","assets/catalogs/honda-dax125/jb04.js":"assets/catalogs/honda-dax125/jb04.js?v=d707aa284be2","assets/catalogs/honda-supercub110/ja44-j.js":"assets/catalogs/honda-supercub110/ja44-j.js?v=86d9e1b1fc90","assets/catalogs/honda-supercub110/ja44-k.js":"assets/catalogs/honda-supercub110/ja44-k.js?v=ae8f666a7534","assets/catalogs/honda-c125/ja48.js":"assets/catalogs/honda-c125/ja48.js?v=8d9b0b8d750c","assets/catalogs/honda-crosscub110/ja45-j.js":"assets/catalogs/honda-crosscub110/ja45-j.js?v=7d107dcac674"})[catalogPath]||catalogPath);const c=window.MOTO_CATALOG;
     if(!c||c.identity?.vehicleId!==v.id||c.identity?.variantId!==m.id)throw new Error('資料的車種或型號不符，已停止開啟。');
     if(edition&&c.sourceEdition?.id!==edition.id)throw new Error('資料的車台範圍不符，已停止開啟。');
     if(!Array.isArray(c.groups)||!c.groups.length||!Array.isArray(c.assemblies)||!Array.isArray(c.locations))throw new Error('手冊資料不完整。');
     if(!(c.identity?.variantId==='ja44'&&["assets/catalogs/release/ja44-j.69cca28b48df.js", "assets/catalogs/release/ja44-k.9d2957b8ff79.js", "assets/catalogs/release/ja44-l.828e7ad6d189.js", "assets/catalogs/release/ja44-j.ddd8940772e7.js", "assets/catalogs/release/ja44-k.7c3243efaef1.js", "assets/catalogs/release/ja44-l.ca90a53584bf.js"].includes(catalogPath))){
     if(!window.MOTO_APPLY_ENGINE_GENERATION_GUARD)await loadScript('assets/engine-generation-guard.js');
     window.MOTO_APPLY_ENGINE_GENERATION_GUARD(c);
     if(!window.MOTO_APPLY_VERIFIED_TORQUE_REFS)await loadScript('assets/torque-references.js?v=e09346139c7e');
     window.MOTO_APPLY_VERIFIED_TORQUE_REFS(c);
      if(!window.MOTO_APPLY_TORQUE_FIRST_PASS)await loadScript('assets/torque-first-pass.js');
      window.MOTO_APPLY_TORQUE_FIRST_PASS(c);
      if(!window.MOTO_APPLY_WORKSHOP_PROCEDURES)await loadScript('assets/workshop-procedures.js?v=ce2b9685e22f');
      window.MOTO_APPLY_WORKSHOP_PROCEDURES(c);
     }
     catalogCache.set(scope,c);
    }
    if(token!==routeGeneration)return;
    window.MOTO_CATALOG=catalogCache.get(scope);hydrateManual(v,m,window.MOTO_CATALOG);
    await loadScript('assets/app.state.a6831c2189a1.js');
    if(!window.MotoWorkshop||window.MotoWorkshop.scope!==scope)throw new Error('手冊未能完成初始化。請重新開啟網頁。');
    readyScope=scope;
    if(token!==routeGeneration){showGarage();return;}
    document.title=v.name+' / '+m.name+' · 維修圖鑑';
    remember(v,m,'manual');
    showManual();window.MotoWorkshop.resume();
   }catch(err){showGarage();errorPage(err.message,v.id)}finally{pendingScope='';enterPromise=null;}
  })();
  await enterPromise;
 }
 async function renderRoute(){
  const token=++routeGeneration,r=route();
  if(r.vehicleId&&r.variantId&&isArchivedWebModel(r.vehicleId,r.variantId)){navigate('models',r.vehicleId,null,true);return;}
  if(r.view==='manual'&&r.vehicleId&&r.variantId){
   const v=findVehicle(r.vehicleId),m=findModel(r.vehicleId,r.variantId);
   if(v&&m?.state==='ready'){await enterManual(v,m,token);return;}
  }
  showGarage();window.scrollTo({top:0,behavior:'instant'});
  if(r.view==='garage'){renderHome();return;}
  const v=findVehicle(r.vehicleId);if(!v){errorPage('找不到這個車種。');return;}
  if(!r.variantId){renderModels(v);return;}
  const m=findModel(v.id,r.variantId);if(!m){errorPage('這個車種沒有此型號，請重新選擇。',v.id);return;}
  renderWaiting(v,m);
 }
 function openDialog(html){$('#garage-dialog-body').innerHTML=html;$('#garage-dialog').showModal();}
 function uid(){return 'custom-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8)}
 function addVehicleForm(){
  openDialog(`<span class="garage-kicker">ADD MOTORCYCLE</span><h2>新增車種</h2><p>建立車種與型號入口。未加入對應手冊前，只顯示待加入頁面。</p><form class="garage-form" id="garage-add-vehicle"><label>品牌<input name="maker" placeholder="例如 HONDA" maxlength="70" required></label><label>車種<input name="vehicle" placeholder="例如另一款車種名稱" maxlength="70" required></label><label>第一個型號<input name="variant" placeholder="輸入型號或年份" maxlength="70" required></label><button class="garage-primary" type="submit">建立車種 →</button><p id="garage-form-status" class="garage-status" role="status"></p></form>`);
  $('#garage-add-vehicle').onsubmit=e=>{e.preventDefault();const form=new FormData(e.target);const name=cleanName(form.get('vehicle')),maker=cleanName(form.get('maker')),variant=cleanName(form.get('variant'));if(!name||!maker||!variant)return;
   if(vehicles().some(v=>v.name.toLowerCase()===name.toLowerCase()&&v.manufacturer.toLowerCase()===maker.toLowerCase())){$('#garage-form-status').textContent='車種已存在，請在該車種下新增型號。';return;}
   const v={id:uid(),name,manufacturer:maker,variants:[{id:uid(),name:variant,state:'pending'}]};custom.vehicles.push(v);const ok=write(REGISTRY_KEY,custom);$('#garage-dialog').close();navigate('models',v.id);if(!ok)notifyStorage();
  };
 }
 function addVariantForm(vId){const v=findVehicle(vId);if(!v)return;
  openDialog(`<span class="garage-kicker">ADD MODEL</span><h2>${esc(v.name)} · 新增型號</h2><p>型號保留自己的資料空間，不沿用其他型號的零件或扭力。</p><form class="garage-form" id="garage-add-variant"><label>型號<input name="variant" maxlength="70" placeholder="輸入型號或年份" required></label><button class="garage-primary" type="submit">新增型號 →</button><p id="garage-form-status" class="garage-status" role="status"></p></form>`);
  $('#garage-add-variant').onsubmit=e=>{e.preventDefault();const name=cleanName(new FormData(e.target).get('variant'));if(!name)return;if(v.variants.some(m=>m.name.toLowerCase()===name.toLowerCase())){$('#garage-form-status').textContent='這個型號已存在。';return;}
   const m={id:uid(),name,state:'pending'},local=custom.vehicles.find(a=>a.id===vId);if(local)local.variants.push(m);else(custom.variants[vId]??=[]).push(m);const ok=write(REGISTRY_KEY,custom);$('#garage-dialog').close();navigate('models',vId);if(!ok)notifyStorage();
  };
 }
 function notifyStorage(){const p=document.createElement('p');p.className='garage-error';p.textContent='此瀏覽器未允許儲存；新增入口目前只保留在這次開啟期間，請從管理車種匯出車庫設定。';$('#garage-content').appendChild(p)}
 function downloadJSON(data,name){const a=document.createElement('a'),url=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000)}
 function manageGarage(){
  openDialog(`<span class="garage-kicker">GARAGE SETTINGS</span><h2>管理車種</h2><p>車種下可以有多個型號；各型號使用自己的手冊與零件清單。</p>${vehicles().map(v=>`<div class="garage-manager-row"><div><b>${esc(v.manufacturer)} ${esc(v.name)}</b><small>${v.variants.map(m=>esc(m.name)).join(' / ')}</small></div><button data-add-variant="${esc(v.id)}">新增型號 ＋</button></div>`).join('')}<button class="garage-primary" id="garage-create-vehicle">新增車種 ＋</button><div class="garage-manager-actions"><button class="garage-secondary" id="garage-export">匯出車庫設定</button><button class="garage-secondary" id="garage-import">匯入車庫設定</button><input type="file" accept="application/json,.json" id="garage-import-file" hidden></div><p class="garage-status" id="garage-manage-status">車庫設定備份包含新增的車種入口；零件清單與筆記請進入對應手冊備份。</p>`);
  $('#garage-create-vehicle').onclick=()=>{$('#garage-dialog').close();addVehicleForm()};
  $('#garage-export').onclick=()=>downloadJSON({schema:'moto-garage-settings-1',custom},'Moto_車庫設定.json');
  $('#garage-import').onclick=()=>$('#garage-import-file').click();
  $('#garage-import-file').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{if(f.size>1e6)throw new Error('檔案過大');const d=JSON.parse(await f.text());if(d.schema!=='moto-garage-settings-1')throw new Error('不是車庫設定檔');const imported=cleanCustom(d.custom);
   custom=cleanCustom({vehicles:[...custom.vehicles,...imported.vehicles],variants:Object.fromEntries(CONFIG.vehicles.map(v=>[v.id,[...(custom.variants[v.id]||[]),...(imported.variants[v.id]||[])]]))});write(REGISTRY_KEY,custom);$('#garage-dialog').close();renderRoute();
  }catch(err){$('#garage-manage-status').textContent='無法匯入：'+err.message}};
 }
 document.addEventListener('click',e=>{
  const library=e.target.closest('[data-reference-vehicle]');if(library){navigate('library',library.dataset.referenceVehicle,library.dataset.referenceModel);return;}
  const resume=e.target.closest('[data-resume-last]');if(resume){const m=findModel(prefs.lastVehicle,prefs.lastVariant);if(m)navigate(prefs.lastView==='manual'&&m.state==='ready'?'manual':'library',prefs.lastVehicle,prefs.lastVariant,false,prefs.lastEdition?{edition:prefs.lastEdition}:{});return;}
  const filter=e.target.closest('[data-doc-filter]');if(filter){filterDocuments(filter.dataset.docFilter);return;}

  const home=e.target.closest('[data-garage-home]');if(home){e.preventDefault();navigate('garage');return;}
  const family=e.target.closest('[data-family]');if(family){navigate('models',family.dataset.family);return;}
  const switcher=e.target.closest('[data-model-switch]');if(switcher){const ctx=window.MOTO_MANUAL_CONTEXT;navigate('models',ctx?.vehicleId||prefs.lastVehicle);return;}
  const enter=e.target.closest('[data-enter-vehicle]');if(enter){const vId=enter.dataset.enterVehicle,mId=enter.dataset.enterModel,m=findModel(vId,mId);navigate(m?.state==='ready'?'manual':'library',vId,mId);return;}
  const add=e.target.closest('[data-add-variant]');if(add&&CONFIG.allowCatalogEditing){if($('#garage-dialog').open)$('#garage-dialog').close();addVariantForm(add.dataset.addVariant);return;}
 });
 const manageButton=$('#garage-manage');if(manageButton){manageButton.hidden=!CONFIG.allowCatalogEditing;if(CONFIG.allowCatalogEditing)manageButton.onclick=manageGarage;}
 $('#garage-dialog').onclick=e=>{if(e.target!==$('#garage-dialog'))return;const r=e.target.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)e.target.close()};
 window.MotoGarage={
  updateManualRoute(selection){const ctx=window.MOTO_MANUAL_CONTEXT,r=route();if(!ctx||r.view!=='manual'||r.vehicleId!==ctx.vehicleId||r.variantId!==ctx.variantId)return;try{history.replaceState({},'',routeHash('manual',ctx.vehicleId,ctx.variantId,{...selection,...(ctx.editionId?{edition:ctx.editionId}:{})}));lastLocation=location.href}catch{}},
  vehicles,navigate
 };
 let lastLocation=location.href;
 function onHistory(){if(lastLocation===location.href)return;lastLocation=location.href;renderRoute()}
 window.addEventListener('popstate',onHistory);window.addEventListener('hashchange',onHistory);
 // Always start in the garage unless an explicit deep link is supplied.
 // Preserve lastVehicle/lastVariant for the resume card; ignore legacy autoOpen.
 if(new URLSearchParams(location.hash.slice(1)).get('g')&&!new URLSearchParams(location.hash.slice(1)).get('vehicle')){const p=new URLSearchParams(location.hash.slice(1));history.replaceState({},'',routeHash('manual','honda-ct125','ja55',Object.fromEntries(p)));renderRoute();}
 else renderRoute();
})();
