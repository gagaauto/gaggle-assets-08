'use strict';
const assetURL = path => location.hostname==='gagaauto.github.io'&&/^(manuals|assets\/source-evidence)\/diagnostic-pages-20261130\/ja48-/.test(path)?location.origin+'/gaggle-assets-01/'+path:location.hostname==='gagaauto.github.io'&&/^(manuals|assets\/source-evidence)\/(?:electrical-common|diagnostic-pages)-20261130\//.test(path)?location.origin+'/gaggle-assets-08/'+path:(window.MOTO_ASSET_URL ? window.MOTO_ASSET_URL(path) : path);
const MANUAL_CONTEXT = window.MOTO_MANUAL_CONTEXT;
if (!MANUAL_CONTEXT) throw new Error('請先選擇車種與型號');
const profileLabel = MANUAL_CONTEXT.vehicleName+' / '+MANUAL_CONTEXT.variantName+(MANUAL_CONTEXT.editionLabel?' · '+MANUAL_CONTEXT.editionLabel:'');
const storageKey = key => 'moto-workshop:'+MANUAL_CONTEXT.vehicleId+':'+MANUAL_CONTEXT.variantId+(MANUAL_CONTEXT.editionId?':'+MANUAL_CONTEXT.editionId:'')+':'+({ct125_saved:'saved',ct125_notes:'notes',ct125_pins:'pins',ct125_cart_v2:'cart'}[key]||key);
(function migrateLegacyJA55(){
 if(MANUAL_CONTEXT.vehicleId!=='honda-ct125'||MANUAL_CONTEXT.variantId!=='ja55')return;
 try{for(const key of ['ct125_saved','ct125_notes','ct125_pins','ct125_cart_v2']){
  const target=storageKey(key),old=localStorage.getItem(key);
  if(localStorage.getItem(target)===null&&old!==null)localStorage.setItem(target,old);
 }}catch{/* Original keys remain untouched; backup import is always available. */}
})();

const CATALOG = window.MOTO_CATALOG;
const catalogFix=window.GAGGLE_COMPONENT_CATALOG_PATCHES?.[CATALOG.identity.variantId];
if(catalogFix){
 if(CATALOG.documents.service.path!==catalogFix.expectedServicePath)throw Error('Unexpected service baseline');
 CATALOG.documents.service=structuredClone(catalogFix.document);
 for(const x of catalogFix.changes){
  const g=CATALOG.groups.find(g=>g.id===x.selector.group),p=x.selector.n==null?g:g?.parts.find(p=>p.n===x.selector.n&&p.sku===x.selector.sku);
  if(!p||p.manualPage!==x.old.manualPage||JSON.stringify(p.manualPages)!==JSON.stringify(x.old.manualPages))throw Error('Unexpected component baseline');
  p.manualPage=x.new.manualPage;p.manualPages=[...x.new.manualPages];
 }
}

for(const g of CATALOG.groups)if(g.id==='F-44'&&g.original==='メインパイプカバー'){g.title='主車架外護蓋';g.titleTranslation='主車架外護蓋';if(g.displayTitle)g.displayTitle='主車架外護蓋';}
/* FRAME_REAR_FENDER_NAVIGATION_20261130: only the two verified groups move. */
function correctBodyNavigation(catalog){
 const frame=catalog.groups.find(g=>g.id==='F-39'&&/車架/.test(g.title));
 const fender=catalog.groups.find(g=>g.id==='F-34'&&/後土除/.test(g.title));
 const body=catalog.locations.find(l=>l.id==='covers'),rear=catalog.locations.find(l=>l.id==='rear');
 if(!body||!rear)return;
 if(frame){for(const l of catalog.locations)l.groups=l.groups.filter(id=>id!==frame.id);body.groups.unshift(frame.id);body.preferred=frame.id;}
 if(fender){for(const l of catalog.locations)l.groups=l.groups.filter(id=>id!==fender.id);rear.groups.splice(Math.min(1,rear.groups.length),0,fender.id);}
 body.name='車身與車架';body.label='車架・側蓋・外裝';
 const seat=catalog.locations.find(l=>l.id==='seat');if(seat)seat.label=seat.label.replace(/・車架/g,'');
 if(fender&&!rear.label.includes('後土除'))rear.label+='・後土除';
 if(frame){frame.assembly='body';for(const [id,list] of Object.entries(catalog.regions))if(id!=='body')catalog.regions[id]=list.filter(code=>code!==frame.id);if(!catalog.regions.body.includes(frame.id))catalog.regions.body.push(frame.id);}
 if(fender){fender.assembly='rear';for(const [id,list] of Object.entries(catalog.regions))catalog.regions[id]=list.filter(code=>code!==fender.id);catalog.regions.rear.splice(Math.min(1,catalog.regions.rear.length),0,fender.id);}
 const bodyAssembly=catalog.assemblies.find(x=>x.id==='body'),rearAssembly=catalog.assemblies.find(x=>x.id==='rear');
 if(bodyAssembly){bodyAssembly.name='車身與車架';for(const section of bodyAssembly.sections)section.name=section.name.replace('車架與外裝','車身與車架');}
 if(fender&&rearAssembly){for(const a of catalog.assemblies)for(const section of a.sections)section.groups=section.groups.filter(id=>id!==fender.id);const section=rearAssembly.sections[0];if(section)section.groups.splice(Math.min(1,section.groups.length),0,fender.id);}
}
correctBodyNavigation(CATALOG);
// Battery is inside the vehicle body, while its assembly classification remains electrical.
const batteryQuickGroup=CATALOG.groups.find(g=>g.id==='F-37'&&/電瓶|電池/.test(g.title));
if(batteryQuickGroup){
 for(const l of CATALOG.locations)l.groups=l.groups.filter(id=>id!==batteryQuickGroup.id);
 const bodyQuick=CATALOG.locations.find(l=>l.id==='covers');
 if(bodyQuick){bodyQuick.groups.push(batteryQuickGroup.id);bodyQuick.name='車身與電池總成';bodyQuick.label='車架・外蓋・電瓶';}
}
if(!document.getElementById('component-related-style')){const style=document.createElement('style');style.id='component-related-style';style.textContent=`
#component-page-tools[hidden],#related-pages[hidden],#viewer-video-sources[hidden]{display:none!important}
.related-pages-heading{display:inline-flex;align-items:center;gap:6px;padding:6px 9px;margin-right:6px;border:1px solid #cbd2c5;border-radius:8px;color:#203d32;background:#f0f2e9;font-size:14px;font-weight:800;line-height:1.4;box-shadow:none;animation:none}
@keyframes related-page-shine{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}
@media(prefers-reduced-motion:reduce){.related-pages-heading{animation:none}}
`;document.head.appendChild(style);}



/* QUICK_LOCATION_PLACEMENT_20261130: navigation metadata only. */
function normalizeQuickLocations(catalog){
 const fixed={"F-1": ["cockpit"], "F-2": ["cockpit"], "F-3": ["cockpit"], "F-4": ["cockpit"], "F-7": ["cockpit"], "F-43": ["cockpit"], "F-44-20": ["cockpit"], "F-5": ["front"], "F-5-10": ["front"], "F-5-40": ["front"], "F-9": ["front"], "F-10": ["front"], "F-11": ["front"], "F-12": ["front"], "F-12-10": ["front"], "F-13": ["front"], "F-14-10": ["front"], "F-14-20": ["front"], "F-14-40": ["front"], "F-15": ["rear"], "F-17": ["rear"], "F-18": ["rear"], "F-19-10": ["rear"], "F-19-20": ["rear"], "F-19-30": ["rear"], "F-19-40": ["rear"], "F-32": ["rear"], "F-33": ["rear"], "F-34": ["rear"], "F-36": ["rear"], "F-36-1": ["rear"], "F-21": ["seat"], "F-23": ["seat"], "F-25": ["intake"], "F-26": ["intake"], "F-27": ["exhaust"], "F-22": ["covers"], "F-23-10": ["covers"], "F-24": ["covers"], "F-30": ["covers"], "F-31": ["covers"], "F-37": ["covers"], "F-38": ["covers"], "F-39": ["covers"], "F-44": ["covers"], "F-48": ["covers"], "F-49": ["covers"], "F-50": ["covers"], "F-50-1": ["covers"]};
 for(const l of catalog.locations){l.groups=[];l.partTargets={};l.entryLabels={};}
 for(const g of catalog.groups){
  let ids=g.id==='E-23'?['intake']:g.id.startsWith('E')?['engine']:fixed[g.id];
  if(g.id==='F-5-20')ids=['covers','front'];
  if(g.id==='F-29')ids=['engine','rear'];
  if(g.id==='F-35')ids=['cockpit','rear'];
  if(!ids)throw Error('Unreviewed quick location: '+g.id);
  for(const id of ids){const l=catalog.locations.find(x=>x.id===id);l.groups.push(g.id);
   if(g.id==='F-29'){const p=g.parts.find(p=>id==='engine'?/換檔/.test(p.name):/煞車/.test(p.name)&&/踏板|踏桿/.test(p.name)&&!/彈簧|蓋帽/.test(p.name));if(!p)throw Error('Missing pedal target');l.partTargets[g.id]=p.n;l.entryLabels[g.id]=id==='engine'?(g.parts.some(p=>/腳踏起動|腳踩起動|踩發/.test(p.name))?'換檔／踩發機構':'換檔踏桿'):'後煞車踏板';}
   if(g.id==='F-35'){const p=g.parts.find(p=>(id==='cockpit'?/右前|R前/:/右後|R後/).test(p.name)&&/方向燈/.test(p.name));if(!p)throw Error('Missing indicator target');l.partTargets[g.id]=p.n;l.entryLabels[g.id]=id==='cockpit'?'前方向燈':'後方向燈';}
  }
 }
 const quick=Object.fromEntries(catalog.locations.map(l=>[l.id,l]));
 for(const id of ['F-37','F-39','F-5-20']){const g=catalog.groups.find(g=>g.id===id);if(!g)continue;const unit=g.parts.find(p=>id==='F-37'?/^電瓶/.test(p.name)&&!/蓋|盒|束帶|固定|支架|托盤|緩衝|墊|橡膠|螺/.test(p.name):id==='F-39'?/^(主)?車架(本體)?(總成|組件|套件)/.test(p.name):/ABS.*(模組|調節器)|調節器總成/.test(p.name)&&!/固定|支架|托盤|軸套|緩衝|墊|橡膠|懸吊|螺|夾/.test(p.name));if(!unit)throw Error('Missing reviewed main unit '+id);quick.covers.partTargets[id]=unit.n;quick.covers.entryLabels[id]=id==='F-37'?'電瓶':id==='F-39'?g.title:'ABS 調節器本體';if(id==='F-5-20'){const pipe=g.parts.find(p=>/煞車.*管|制動.*管/.test(p.name)&&!/後煞車|後制動|固定|支架|軸套|夾|橡膠|螺/.test(p.name));quick.front.partTargets[id]=pipe?.n??unit.n;quick.front.entryLabels[id]=pipe?'ABS／煞車硬管':'ABS 調節器（關聯）';}}
 for(const l of catalog.locations)if(!l.groups.includes(l.preferred))l.preferred=l.groups[0];
}
normalizeQuickLocations(CATALOG);


/* ASSEMBLY_LOCATION_CONSISTENCY_20261130 */
function normalizeAssemblyNavigation(c){
 const byId=Object.fromEntries(c.assemblies.map(a=>[a.id,a])),engine=byId.engine,drive=byId.drivetrain;
 if(engine&&drive){engine.sections.push(...drive.sections);engine.name='引擎與變速';engine.hint='引擎・離合・換檔・起動';for(const g of c.groups)if(g.assembly==='drivetrain')g.assembly='engine';c.assemblies=c.assemblies.filter(a=>a.id!=='drivetrain');}
 const quick=Object.fromEntries(c.locations.map(l=>[l.id,l]));
 const cockpit={id:'cockpit',name:'把手與頭燈',hint:'後視鏡・把手・儀表',sections:[]};c.assemblies.unshift(cockpit);byId.cockpit=cockpit;
 function move(id,zone){const g=c.groups.find(g=>g.id===id);if(!g)return;for(const a of c.assemblies)for(const section of a.sections)section.groups=section.groups.filter(x=>x!==id);g.assembly=zone;const section=byId[zone].sections.find(s=>s.name===byId[zone].name);if(section)section.groups.push(id);else byId[zone].sections.push({name:byId[zone].name,groups:[id]});}
 for(const id of ['F-1','F-2','F-3','F-4','F-7','F-43'])move(id,'cockpit');
 for(const g of c.groups)if(/^E-/.test(g.id)&&g.id!=='E-23'&&g.assembly!=='engine')move(g.id,'engine');move('F-32','rear');move('F-10','front');move('F-5-40','front');move('F-26','intake');
 function add(zone,ids,label){const a=byId[zone],known=new Set(a.sections.flatMap(s=>s.groups)),valid=ids.filter(id=>c.groups.some(g=>g.id===id)&&!known.has(id));if(valid.length)a.sections.unshift({name:label,groups:valid});}
 for(const a of c.assemblies)for(const section of a.sections)section.groups=section.groups.filter(id=>id!=='F-29');add('engine',['F-29'],c.groups.find(g=>g.id==='F-29')?.parts.some(p=>/腳踏起動|腳踩起動|踩發/.test(p.name))?'換檔與踩發機構':'換檔機構');const pedal=c.groups.find(g=>g.id==='F-29');if(pedal)pedal.assembly='engine';
 add('body',['F-37','F-5-20','F-38'],c.groups.some(g=>g.id==='F-5-20')?'電瓶、ABS 與線束':'電瓶與線束');byId.body.name='車身與電池總成';
 add('rear',['F-29','F-35'],'後煞車踏板與方向燈');add('front',['F-35'],'前方向燈');add('rear',['F-36','F-36-1'],'尾燈與牌照燈');add('cockpit',['F-5','F-5-10'],'前煞車主缸');
 for(const a of c.assemblies){a.partTargets={};a.entryLabels={};const locId=a.id==='engine'?'engine':a.id==='cockpit'?'cockpit':a.id==='front'?'cockpit':a.id==='rear'?'rear':null;const loc=quick[locId];if(loc){for(const id of a.sections.flatMap(s=>s.groups)){if(loc.partTargets[id]!=null){a.partTargets[id]=loc.partTargets[id];a.entryLabels[id]=loc.entryLabels[id];}}}}
 for(const a of c.assemblies){const from=a.id==='body'||a.id==='electrical'?quick.covers:a.id==='front'?quick.front:null;if(from)for(const id of a.sections.flatMap(s=>s.groups)){if(from.partTargets[id]!=null){a.partTargets[id]=from.partTargets[id];a.entryLabels[id]=from.entryLabels[id];}}}
 for(const g of c.groups){if(g.id==='F-3'){const p=g.parts.find(p=>/後視鏡/.test(p.name)&&!/螺|蓋|套|固定|支架|座/.test(p.name));if(p)for(const target of [quick.cockpit,byId.cockpit]){target.partTargets[g.id]=p.n;target.entryLabels[g.id]='後視鏡總成';}}if(['F-5','F-5-10'].includes(g.id)){const p=g.parts.find(p=>/主缸|主泵|總泵|主汽缸/.test(p.name)&&!/螺|活塞|修理|支架|蓋|墊|彈簧/.test(p.name));if(p){if(!quick.cockpit.groups.includes(g.id))quick.cockpit.groups.push(g.id);for(const target of [quick.cockpit,byId.cockpit]){target.partTargets[g.id]=p.n;target.entryLabels[g.id]='前煞車主缸';}}}}
 const frameKeys=c.groups.find(g=>g.id==='F-39')?.parts.find(p=>/電門鎖總成|鎖具組|鑰匙套件|鑰匙與鎖組/.test(p.name));if(frameKeys){if(!quick.cockpit.groups.includes('F-39'))quick.cockpit.groups.push('F-39');add('cockpit',['F-39'],'鎖具與電門鎖');for(const target of [quick.cockpit,byId.cockpit]){target.partTargets['F-39']=frameKeys.n;target.entryLabels['F-39']='鎖具與電門鎖';}} const side=c.groups.find(g=>g.id==='F-24'),seatLock=side?.parts.find(p=>/座墊鎖芯/.test(p.name));if(seatLock){if(!quick.seat.groups.includes(side.id))quick.seat.groups.push(side.id);quick.seat.partTargets[side.id]=seatLock.n;quick.seat.entryLabels[side.id]='座墊鎖';} const abs=c.groups.find(g=>g.id==='F-5-20');if(abs)abs.assembly='body';
 const hornGroup=c.groups.find(g=>g.id==='F-38'),horn=hornGroup?.parts.find(p=>/^38110-/.test(p.sku)&&/喇叭/.test(p.name));if(horn){add('cockpit',['F-38'],'喇叭');if(!quick.cockpit.groups.includes('F-38'))quick.cockpit.groups.push('F-38');for(const target of [quick.cockpit,byId.cockpit]){target.partTargets['F-38']=horn.n;target.entryLabels['F-38']='喇叭';}}
 for(const a of c.assemblies){a.sections=a.sections.filter(s=>s.groups.length);if(!a.sections.some(s=>s.groups.includes(a.preferred)))a.preferred=a.sections[0]?.groups[0];}
 c.regions=Object.fromEntries(c.assemblies.map(a=>[a.id,[...new Set(a.sections.flatMap(s=>s.groups))]]));
}
normalizeAssemblyNavigation(CATALOG);
function exposeInletPipeNavigation(c){
 const inlet=c.groups.flatMap(g=>g.parts.filter(p=>/^1711[01]-/.test(p.sku)&&/進氣.*管/.test(p.name)).map(p=>({g,p})));
 const quick=c.locations.find(l=>l.id==='intake'),assembly=c.assemblies.find(a=>a.id==='intake');
 for(const {g,p} of inlet){
  if(quick){if(!quick.groups.includes(g.id))quick.groups.push(g.id);quick.partTargets[g.id]=p.n;quick.entryLabels[g.id]='進氣歧管／連接缸頭';}
  if(assembly){if(!assembly.sections.some(s=>s.groups.includes(g.id)))assembly.sections.push({name:'進氣歧管',groups:[g.id]});assembly.partTargets[g.id]=p.n;assembly.entryLabels[g.id]='進氣歧管／連接缸頭';}
 }
}
exposeInletPipeNavigation(CATALOG);
if(CATALOG.identity.variantId==='ja48'){
 const seat=CATALOG.locations.find(l=>l.id==='seat'),entry=window.GAGGLE_COMPONENT_NAVIGATION_ENTRIES?.ja48?.['F-23-10']?.find(e=>e.part===2&&e.sku==='35380-K0G-901');
 if(seat&&entry){if(!seat.groups.includes('F-23-10'))seat.groups.push('F-23-10');seat.partTargets['F-23-10']=entry.part;seat.entryLabels['F-23-10']=entry.label;}
}


/* INTEGRATED_SIX_ZONE_NAVIGATION_20261202 */
function canonicalElectricalPartName(p){
 const name=p.name||'',sku=p.sku||'';
 if(/固定|支架|懸吊|橡膠|軸套|間隔|緩衝|蓋|束帶|導線/.test(name))return '';
 if(/^3160[0-9]-/.test(sku)&&/整流|調壓|穩壓/.test(name))return '整流調壓器';
 if(/^31700-/.test(sku)&&/矽整流/.test(name))return '矽整流器';
 if(/^38770-/.test(sku)&&/PGM|ECU|ECM|引擎控制|引擎.*電腦/i.test(name))return '引擎控制電腦';
 if(!/繼電器/.test(name))return '';
 if(/起動|啟動|启动/.test(name))return '起動繼電器';
 if(/方向燈|轉向燈/.test(name))return '方向燈繼電器';
 if(/電源|主繼電器/.test(name))return '電源繼電器';
 return '';
}
function combineFleetNavigation(c){
 for(const g of c.groups)for(const p of g.parts){const name=canonicalElectricalPartName(p);if(name)p.name=name;}
 const canonical=id=>({front:'cockpit',intake:'engine',drivetrain:'engine'}[id]||id);
 function remember(gid,part,label){const g=c.groups.find(g=>g.id===gid),p=g?.parts.find(p=>p.n===part);if(!p)return;g.combinedNavigationEntries??=[];if(!g.combinedNavigationEntries.some(e=>e.part===part))g.combinedNavigationEntries.push({part,label:label||p.name});}
 function mergeMeta(a,b){a.partTargets??={};a.entryLabels??={};for(const [gid,part]of Object.entries(b.partTargets||{})){if(a.partTargets[gid]!=null&&a.partTargets[gid]!==part)remember(gid,part,b.entryLabels?.[gid]);else a.partTargets[gid]=part;}for(const [gid,label]of Object.entries(b.entryLabels||{}))if(!a.entryLabels[gid])a.entryLabels[gid]=label;}
 for(const [from,to,name,hint]of [['intake','engine','進氣／引擎部件','引擎・變速・離合・進氣・噴射'],['front','cockpit','前叉／把手／輪胎','把手・頭燈・三角台・前叉・前輪']]){
  const a=c.assemblies.find(x=>x.id===to),b=c.assemblies.find(x=>x.id===from);
  if(a){if(b){mergeMeta(a,b);a.sections.push(...b.sections);}a.name=name;a.hint=hint;}
  const q=c.locations.find(x=>x.id===to),old=c.locations.find(x=>x.id===from);
  if(q){if(old){mergeMeta(q,old);q.groups=[...new Set([...q.groups,...old.groups])];}q.name=name;q.label=name;}
 }
 for(const meta of [...c.assemblies,...c.locations])if(meta.id==='body'||meta.id==='covers'){meta.name='車身與電系總成';meta.label='車身與電系總成';if(meta.id==='body')meta.hint='車架・外蓋・電瓶・電系';}
 c.assemblies=c.assemblies.filter(a=>!['front','intake'].includes(a.id));c.locations=c.locations.filter(l=>!['front','intake'].includes(l.id));
 const quickOrder=['cockpit','engine','seat','covers','exhaust','rear'];c.locations.sort((a,b)=>quickOrder.indexOf(a.id)-quickOrder.indexOf(b.id));
 for(const g of c.groups)g.assembly=canonical(g.assembly);
 const lower=c.groups.find(g=>g.id==='F-9');
 if(lower){const p=lower.parts.find(p=>/^53219-/.test(p.sku||''));if(p){lower.displayTitle='三角台結構';p.name='下三角台總成';lower.assembly='cockpit';for(const a of c.assemblies)for(const section of a.sections)section.groups=section.groups.filter(id=>id!==lower.id);const a=c.assemblies.find(a=>a.id==='cockpit');a.sections.push({name:'下三角台',groups:[lower.id]});a.partTargets??={};a.entryLabels??={};a.partTargets[lower.id]=p.n;a.entryLabels[lower.id]='三角台結構';const q=c.locations.find(l=>l.id==='cockpit');q.groups=[...new Set([...q.groups,lower.id])];q.partTargets??={};q.entryLabels??={};q.partTargets[lower.id]=p.n;q.entryLabels[lower.id]='三角台結構';}}
 const upper=c.groups.find(g=>g.id==='F-7')?.parts.find(p=>/三角台/.test(p.name)&&!/螺|夾緊|墊|鎖帽/.test(p.name));if(upper){upper.name='上三角台總成';if(lower)lower.steeringUpperPart=upper.n;}
 const handle=c.groups.find(g=>g.id==='F-7');
 if(handle){handle.displayTitle='把手';for(const meta of [...c.assemblies,...c.locations]){meta.entryLabels??={};if((meta.groups||meta.sections.flatMap(s=>s.groups)).includes(handle.id))meta.entryLabels[handle.id]='把手';if(upper&&meta.partTargets?.[handle.id]===upper.n)delete meta.partTargets[handle.id];}}
 // Keep the verified lower-clamp group immediately after the handle group's
 // explicit upper-clamp entry. Do not manufacture an upper clamp for models
 // whose catalog has no such independent part.
 if(handle&&lower?.parts.some(p=>/^53219-/.test(p.sku||''))){
  const cockpit=c.assemblies.find(a=>a.id==='cockpit');
  if(cockpit){for(const section of cockpit.sections)section.groups=section.groups.filter(id=>id!==lower.id);const section=cockpit.sections.find(s=>s.groups.includes(handle.id));if(section)section.groups.splice(section.groups.indexOf(handle.id)+1,0,lower.id);}
  for(const q of c.locations)if(q.groups.includes(handle.id)&&q.groups.includes(lower.id)){q.groups=q.groups.filter(id=>id!==lower.id);q.groups.splice(q.groups.indexOf(handle.id)+1,0,lower.id);}
 }
 for(const meta of [...c.assemblies,...c.locations])for(const [gid,part]of Object.entries(meta.partTargets||{})){const p=c.groups.find(g=>g.id===gid)?.parts.find(p=>p.n===part),name=p&&canonicalElectricalPartName(p);if(name){meta.entryLabels??={};meta.entryLabels[gid]=name;}}

 for(const a of c.assemblies){const seen=new Set();for(const section of a.sections)section.groups=section.groups.filter(id=>{if(seen.has(id))return false;seen.add(id);return true});a.sections=a.sections.filter(s=>s.groups.length);const ids=a.sections.flatMap(s=>s.groups);if(!ids.includes(a.preferred))a.preferred=ids[0];}
 // A throttle-body entrance selects the assembly, never the first O-ring.
 const throttle=c.groups.find(g=>g.id==='E-23'),bodies=throttle?.parts.filter(p=>/^16400-/.test(p.sku||''))||[];
 if(bodies.length===1)for(const meta of [...c.assemblies,...c.locations]){const ids=meta.groups||meta.sections.flatMap(s=>s.groups);if(ids.includes(throttle.id)){meta.partTargets??={};meta.partTargets[throttle.id]=bodies[0].n;}}
 // Keep the native cylinder-head/body entry alongside the exact inlet-pipe alias.
 for(const meta of [...c.assemblies,...c.locations])for(const [gid,label]of Object.entries(meta.entryLabels||{}))if(/進氣歧管/.test(label)){remember(gid,meta.partTargets?.[gid],label);delete meta.partTargets[gid];delete meta.entryLabels[gid];}
 c.regions=Object.fromEntries(c.assemblies.map(a=>[a.id,a.sections.flatMap(s=>s.groups)]));
 window.GAGGLE_REFRESH_NAVIGATION?.(c);
}
combineFleetNavigation(CATALOG);
if(CATALOG.identity.variantId==='jb04'){
 const frame=CATALOG.groups.find(group=>group.id==='F-39');
 const body=frame?.parts.find(item=>item.n===2&&item.sku==='50010-K2W-J10ZD');
 if(body)for(const meta of [CATALOG.assemblies.find(a=>a.id==='body'),CATALOG.locations.find(l=>l.id==='covers')]){
  meta.partTargets??={};meta.entryLabels??={};
  meta.partTargets[frame.id]=body.n;meta.entryLabels[frame.id]='車架本體';
 }
}

const groups = CATALOG.groups;
const groupById = Object.fromEntries(groups.map(g => [g.id, g]));
const assemblies=CATALOG.assemblies;
const assemblyById=Object.fromEntries(assemblies.map(a=>[a.id,a]));
const locations=CATALOG.locations;
const locationById=Object.fromEntries(locations.map(l=>[l.id,l]));
const groupTitle=g=>g.displayTitle||g.title;
const selectedModuleTitle=g=>{if(g.id===activeGroup&&steeringBranch)return STEERING_STRUCTURE_LABEL;if(g.id===activeGroup&&!groupManualSelected){if(g.combinedNavigationEntries?.some(e=>e.part===activePart&&e.label==='上三角台'))return '上三角台';const p=g.parts.find(p=>p.n===activePart),name=p&&canonicalElectricalPartName(p);if(name)return name;}return groupTitle(g);};
const CART_ICON='<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3h2l2.2 11.5a2 2 0 0 0 2 1.5H18a2 2 0 0 0 2-1.6L22 7H6"/><circle cx="10" cy="21" r="1"/><circle cx="18" cy="21" r="1"/></svg>';
const zoneNames=Object.fromEntries(assemblies.map(a=>[a.id,a.name]));
const gOrder = CATALOG.regions;
const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
const safe = t => String(t ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const partKey = (gid,n) => gid+':'+n;
/* SITE_STATE_REFRESH_20261130 */
const storeReadErrors=new Set(),pendingStoreEntries={};
function loadStore(key){try{const x=JSON.parse(localStorage.getItem(storageKey(key))||'{}');if(!x||typeof x!=='object'||Array.isArray(x))throw Error('invalid store');storeReadErrors.delete(key);return x}catch{storeReadErrors.add(key);return {}}}
function latestStore(key){return {...loadStore(key),...(pendingStoreEntries[key]||{})}}
function saveStoreEntry(key,id,value){pendingStoreEntries[key]??={};pendingStoreEntries[key][id]=value;const data=latestStore(key);const ok=saveStore(key,data);if(ok)delete pendingStoreEntries[key];return {data,ok}}
function latestCart(){const out={};for(const item of Object.values(loadStore('ct125_cart_v2'))){const v=validateCartItem(item);if(v)out[cartKey(v.group,v.n,v.sku)]=v}return out}
function refreshWorkshopState(){
 const previousCart=JSON.stringify(cart),previousPins=JSON.stringify(pinEdits);saved=loadStore('ct125_saved');notes=latestStore('ct125_notes');pinEdits=latestStore('ct125_pins');cart=latestCart();
 if(previousCart!==JSON.stringify(cart)){updateCartUI();if(!$('#cart-overlay').hidden&&!document.activeElement?.matches('[data-cart-qty]'))renderCart()}
 const field=$('#my-note'),key=partKey(activeGroup,activePart);if(field&&document.activeElement!==field&&field.value!==(notes[key]||'')){field.value=notes[key]||'';$('#note-state').textContent='已更新為此瀏覽器的最新筆記'}
 if(previousPins!==JSON.stringify(pinEdits)&&!editing&&activeView==='diagram')renderViewer();refreshNumberJumpSetting();
}
window.addEventListener('pageshow',refreshWorkshopState);window.addEventListener('focus',refreshWorkshopState);
window.addEventListener('storage',e=>{if(e.key===null||['ct125_saved','ct125_notes','ct125_pins','ct125_cart_v2'].some(k=>e.key===storageKey(k)))refreshWorkshopState()});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')refreshWorkshopState()});
let saved=loadStore('ct125_saved'), notes=loadStore('ct125_notes'), pinEdits=loadStore('ct125_pins');
let activeLocation=null;
let cart=loadStore('ct125_cart_v2'),cartReturn=null,cartClearArmed=false;
const defaultPartNumber = group => group.parts.find(part => part.n === group.defaultPartNumber)?.n ?? group.parts[0]?.n;
let activeGroup=CATALOG.initialGroup||groups[0].id,activeZone=groupById[activeGroup].assembly,activePart=defaultPartNumber(groupById[activeGroup])??1,activeView='diagram',pageOverride=0;
let evidenceView=false, groupManualSelected=false;
const ja58GroupManuals={"E-3": "manuals/ja58-valve-train-zh-tw.pdf", "E-4": "manuals/ja58-timing-service-zh-tw.pdf", "E-6": "manuals/ja58-right-cover-service-zh-tw.pdf", "E-7": "manuals/ja58-centrifugal-clutch-service-zh-tw.pdf", "E-8": "manuals/ja58-shift-clutch-service-zh-tw.pdf", "E-9": "manuals/ja58-starter-clutch-zh-tw.pdf", "E-11": "manuals/ja58-alternator-service-zh-tw.pdf", "E-13": "manuals/ja58-starter-motor-service-zh-tw.pdf", "E-16": "manuals/ja58-crank-piston-service-r2-zh-tw.pdf", "E-19": "manuals/ja58-shift-service-zh-tw.pdf", "E-23": "manuals/ja58-throttle-body-zh-tw.pdf", "F-9": "manuals/ja58-steering-stem-zh-tw.pdf", "F-11": "manuals/ja58-fork-clamp-zh-tw.pdf", "F-10": "manuals/ja58-front-body-zh-tw.pdf", "F-14-40": "manuals/ja58-front-wheel-service-zh-tw.pdf", "F-18": "manuals/ja58-rear-brake-panel-zh-tw.pdf", "F-23": "manuals/ja58-seat-assembly-zh-tw.pdf", "F-23-10": "manuals/ja58-side-covers-zh-tw.pdf", "F-25": "manuals/ja58-body-air-zh-tw.pdf", "F-27": "manuals/ja58-muffler-service-zh-tw.pdf", "F-35": "manuals/ja58-turn-signals-assembly-zh-tw.pdf", "F-36": "manuals/ja58-rear-lighting-zh-tw.pdf", "E-17": "manuals/ja58-transmission-stack-zh-tw.pdf"};
function useGroupManual(){return groupManualSelected&&(group().procedureDocument?.preferGroupEntry===true||(CATALOG.identity?.vehicleId==='honda-c125'&&CATALOG.identity?.variantId==='ja58'&&ja58GroupManuals[activeGroup]===group().procedureDocument?.path));}
let zoom=1,pan={x:0,y:0},editing=false,modalReturn=null,onlyFasteners=false;
const group=()=>groupById[activeGroup],part=()=>group().parts.find(p=>p.n===activePart)||null;
let toastTimer;
function toast(text,duration=2600){$('#toast').classList.toggle('switch-mode-notice',duration===3000);$('#toast').textContent=text;$('#toast').classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('#toast').classList.remove('show'),duration)}
function saveStore(key,value){loadStore(key);if(storeReadErrors.has(key)){toast('原始儲存資料無法讀取，已保留原資料，未覆寫。');return false}try{localStorage.setItem(storageKey(key),JSON.stringify(value));return true}catch{toast('瀏覽器無法保存設定，請使用「匯出備份」。');return false}}
function resetZoom(){zoom=1;pan={x:0,y:0}}
function serviceEvidenceDocument(page){
 const service=CATALOG.documents.service;
 const reference=CATALOG.documents.reference;
 if(reference?.sourcePages?.includes(Number(page)))return reference;
 return service?.originalReference&&!service.sourcePages.includes(Number(page))?service.originalReference:service;
}
const ELECTRICAL_COMMON_GUIDES={"starter-relay":{"path":"manuals/electrical-common-20261130/starter-relay.85cd9409c1.pdf","imageDir":"assets/source-evidence/electrical-common-20261130/starter-relay.85cd9409c1","pages":1,"pageLabels":{"1":"起動繼電器共通拆裝與檢查"},"pdfPageBySource":{"1":1},"external":false,"referenceOnly":true,"commonProcedure":true,"electricalCommon":true,"procedureCompletionCredit":false,"title":"起動繼電器共通拆裝與檢查","sourceSha256":"85cd9409c121e21f85faf307e092db0fd94725ecb7842099b1fd95a06f6fa590","referenceLabel":"共通維修說明","pageNotices":{"1":"共通維修說明；接頭、固定方式、專用數值及檢查條件依本車規定。"}},"power-relay":{"path":"manuals/electrical-common-20261130/power-relay.1392f05e31.pdf","imageDir":"assets/source-evidence/electrical-common-20261130/power-relay.1392f05e31","pages":1,"pageLabels":{"1":"電源繼電器共通拆裝與檢查"},"pdfPageBySource":{"1":1},"external":false,"referenceOnly":true,"commonProcedure":true,"electricalCommon":true,"procedureCompletionCredit":false,"title":"電源繼電器共通拆裝與檢查","sourceSha256":"1392f05e311543f9b6c864c92891d57ca9b1043099b6967507c21d16951e6d01","referenceLabel":"共通維修說明","pageNotices":{"1":"共通維修說明；接頭、固定方式、專用數值及檢查條件依本車規定。"}},"regulator":{"path":"manuals/electrical-common-20261130/regulator.e05ed37820.pdf","imageDir":"assets/source-evidence/electrical-common-20261130/regulator.e05ed37820","pages":1,"pageLabels":{"1":"整流調壓器共通拆裝與檢查"},"pdfPageBySource":{"1":1},"external":false,"referenceOnly":true,"commonProcedure":true,"electricalCommon":true,"procedureCompletionCredit":false,"title":"整流調壓器共通拆裝與檢查","sourceSha256":"e05ed3782043963407afa60aedbf0d4311cabeecd93e132ceca82078a67dde73","referenceLabel":"共通維修說明","pageNotices":{"1":"共通維修說明；接頭、固定方式、專用數值及檢查條件依本車規定。"}},"silicon-diode":{"path":"manuals/electrical-common-20261130/silicon-diode.b4b060b0b4.pdf","imageDir":"assets/source-evidence/electrical-common-20261130/silicon-diode.b4b060b0b4","pages":1,"pageLabels":{"1":"矽整流器與二極體共通檢查"},"pdfPageBySource":{"1":1},"external":false,"referenceOnly":true,"commonProcedure":true,"electricalCommon":true,"procedureCompletionCredit":false,"title":"矽整流器與二極體共通檢查","sourceSha256":"b4b060b0b461a033e159fb5cadd78839fec8914dd2a60f5263076093b5cd6d75","referenceLabel":"共通維修說明","pageNotices":{"1":"共通維修說明；接頭、固定方式、專用數值及檢查條件依本車規定。"}},"flasher-relay":{"path":"manuals/electrical-common-20261130/flasher-relay.216f6efc80.pdf","imageDir":"assets/source-evidence/electrical-common-20261130/flasher-relay.216f6efc80","pages":1,"pageLabels":{"1":"方向燈繼電器共通拆裝與檢查"},"pdfPageBySource":{"1":1},"external":false,"referenceOnly":true,"commonProcedure":true,"electricalCommon":true,"procedureCompletionCredit":false,"title":"方向燈繼電器共通拆裝與檢查","sourceSha256":"216f6efc808185b9936cd9c761f80ae839d0bf1016654c44b9c420b98dc3dfa3","referenceLabel":"共通維修說明","pageNotices":{"1":"共通維修說明；接頭、固定方式、專用數值及檢查條件依本車規定。"}}};
window.GAGGLE_ELECTRICAL_GUIDES=ELECTRICAL_COMMON_GUIDES;
function electricalGuideForPart(p){
 if(group().id!=='F-38'||!p||p.isFastener||/懸吊|固定|緩衝|橡膠|支架|螺栓|螺絲/.test(p.name))return null;
 let key=/矽整流|二極體/.test(p.name)?'silicon-diode':/整流|調壓|穩壓/.test(p.name)?'regulator':/方向燈.*繼電|蜂鳴.*繼電/.test(p.name)?'flasher-relay':/起動.*繼電|啟動.*繼電/.test(p.name)?'starter-relay':/電源.*繼電|主繼電/.test(p.name)?'power-relay':null;
 return key?{id:'electrical-'+key,document:ELECTRICAL_COMMON_GUIDES[key]}:null;
}
function electricalFallbackGuide(){if(evidenceView||useGroupManual())return null;const p=part(),native=Number.isInteger(p?.manualPage)?p.manualPage:(group().manualPage||0);return native>0?null:electricalGuideForPart(p)?.document;}

function procedureDocument(){if(evidenceView)return serviceEvidenceDocument(pageOverride);const extra=electricalFallbackGuide();if(extra)return extra;return (useGroupManual()?null:part()?.procedureDocument)||group()?.procedureDocument||CATALOG.documents.service}
function usesSteeringGroupManual(){
 return steeringBranch==='upper'&&part()?.sku==='53100-K88-J40'&&!part().manualPage;
}
function procedurePage(){if(electricalFallbackGuide())return 1;
 if(usesSteeringGroupManual())return group().manualPage||0;const p=useGroupManual()?null:part();return Number.isInteger(p?.manualPage)?p.manualPage:(group().manualPage||0)}
function docLabel(kind,n,document=null){
 const d=document||CATALOG.documents[kind],printed=d.pageLabels?.[String(n)]||'';
 return (kind==='parts'?'零件目錄':(d.referenceLabel||'維修手冊'))+' · PDF p.'+n+(printed?' · '+(kind==='parts'?'書頁 ':'')+printed:'');
}
function pageImage(kind,n,document=null){return ((document||CATALOG.documents[kind]).imageDir||('assets/'+(kind==='parts'?'pages':'service')))+'/'+String(n).padStart(3,'0')+'.webp';}

function selectDocumentPage(doc, page, direction=0) {
 const available=doc.sourcePages,number=Number(page)||1;
 if(!available?.length)return Math.max(1,Math.min(doc.pages,number+direction));
 if(direction<0)return available.findLast(n=>n<number)??available[0];
 if(direction>0)return available.find(n=>n>number)??available.at(-1);
 return available.find(n=>n>=number)??available.at(-1);
}
let componentReferenceId=null;
const STEERING_STRUCTURE_LABEL='三角台結構';
let steeringBranch=null;
const upperMountSkus={
 ja48:'53130-K0G-900',ja58:'53130-K0G-900',
 ja42:'53110-K88-L20',ja45:'53110-K88-L20',ja60:'53110-K88-B50',ja61:'53110-K88-LC0',
 ja44:'53100-K88-J00',ja59:'53100-K88-J40'
};
function steeringBranchTarget(side){
 const id=side==='upper'?'F-7':'F-9';
 const g=groupById[id];
 const upperPart=groupById['F-9']?.steeringUpperPart;
 const p=side==='lower'?g?.parts.find(item=>/^53219-/.test(item.sku||'')):
  g?.parts.find(item=>upperPart?item.n===upperPart:item.sku===upperMountSkus[CATALOG.identity.variantId]);
 return p?{group:id,part:p.n,mount:side==='upper'&&!upperPart?p.name:null}:null;
}
function restoreSteeringBranch(h){
 const side=h.get('steering');
 if((side==='upper'||side==='lower')&&steeringBranchTarget(side)?.group===activeGroup)return side;
 const lower=steeringBranchTarget('lower');
 return lower?.group===activeGroup&&!groupManualSelected&&lower.part===activePart?'lower':null;
}
function selectSteeringBranch(side){
 const target=steeringBranchTarget(side);
 if(!target||steeringBranch===side)return;
 openGroup(target.group,target.part,{branch:side,view:activeView});
 document.querySelector('[data-steering-branch="'+side+'"]')?.focus({preventScroll:true});
}
function renderSteeringBranches(){
 let bar=document.getElementById('steering-branches');
 if(!bar){
  bar=document.createElement('div');bar.id='steering-branches';bar.className='assembly-shortcuts';
  bar.setAttribute('role','group');bar.setAttribute('aria-label',STEERING_STRUCTURE_LABEL);
  $('#assembly-shortcuts').before(bar);
 }
 bar.hidden=!steeringBranch;
 bar.replaceChildren();
 if(!steeringBranch)return;
 for(const [side,label] of [['upper','上三角台'],['lower','下三角台']]){
  const target=steeringBranchTarget(side);
  if(!target)continue;
  const button=document.createElement('button');
  const selected=side===steeringBranch;
  button.type='button';button.className='chip';button.dataset.steeringBranch=side;
  button.textContent=target.mount?'上部固定結構':label;
  button.setAttribute('aria-pressed',String(selected));
  if(selected){button.style.background='#203d32';button.style.outline='2px solid #c59e58';button.style.outlineOffset='-2px';}
  else{button.style.background='#eef2e7';button.style.color='#203d32';}
  button.onclick=()=>selectSteeringBranch(side);
  bar.appendChild(button);
 }
 const mount=steeringBranchTarget(steeringBranch)?.mount;
 if(mount){
  const text=document.createElement('span');text.textContent=mount;
  text.style.cssText='align-self:center;font-size:.9rem;color:#526550';
  bar.appendChild(text);
 }
}
function componentReferenceEntries(){const data=window.GAGGLE_COMPONENT_REFERENCES;if(!data)return [];const id=CATALOG.identity.variantId+'|'+activeGroup+'|'+(groupManualSelected?'*':activePart);return (data.routes[id]||[]).map(e=>({...e,document:data.guides[e.guide]})).filter(e=>e.document);}
function chosenComponentReference(){if(evidenceView||activeView!=='service'||componentReferenceId==='native')return null;const entries=componentReferenceEntries();const chosen=entries.find(e=>e.id===componentReferenceId);if(chosen)return chosen;const native=groupManualSelected?(group().manualPage||0):(Number.isInteger(part()?.manualPage)?part().manualPage:(group().manualPage||0));return !native?entries[0]||null:null;}
function openComponentReference(entry){componentReferenceId=entry.id;activeView='service';pageOverride=entry.page||1;evidenceView=false;resetZoom();renderViewer();}
function renderComponentReferenceControls(top){let box=document.getElementById('component-reference-tools');if(!box){box=document.createElement('div');box.id='component-reference-tools';box.style.cssText='display:flex;flex-wrap:nowrap;overflow-x:auto;scrollbar-width:none;align-items:center;gap:7px;padding:8px 0;border-top:1px solid #dedfd5';top.appendChild(box);}const entries=activeView==='service'?componentReferenceEntries():[];box.hidden=!entries.length;if(!entries.length){box.replaceChildren();return false;}box.innerHTML='<strong style="font-size:14px;flex-shrink:0;color:#203d32">診斷／檢查資料</strong>';const chosen=chosenComponentReference();for(const e of entries){const button=document.createElement('button');button.type='button';button.dataset.componentReference=e.id;button.className='chip';button.textContent=e.label;const on=chosen?.id===e.id;button.setAttribute('aria-pressed',String(on));button.style.cssText='font-size:14px;flex-shrink:0;white-space:nowrap;font-weight:700;padding:7px 10px;border:1px solid #bfcbb8;border-radius:7px;'+(on?'background:#244b3d;color:#fff':'background:#eef2e7;color:#244b3d');button.onclick=()=>openComponentReference(e);box.appendChild(button);}const native=Number.isInteger(part()?.manualPage)?part().manualPage:(group().manualPage||0);if(chosen&&(native||electricalGuideForPart(part()))){const button=document.createElement('button');button.type='button';button.className='chip';button.dataset.componentNative='';button.style.cssText='font-size:14px;flex-shrink:0;white-space:nowrap;font-weight:700;padding:7px 10px;border:1px solid #bfcbb8;border-radius:7px;background:#eef2e7;color:#244b3d';button.textContent=native?'返回維修頁':'共通維修說明';button.onclick=()=>{componentReferenceId='native';pageOverride=0;resetZoom();renderViewer()};box.appendChild(button);}return true;}

function pageInfo(){const ref=chosenComponentReference();if(ref){const document=ref.document,page=pageOverride||ref.page||1;return {kind:'service',page,document,componentReference:ref,src:pageImage('service',page,document)}}const g=group();if(activeView==='diagram')return {kind:'parts',page:g.pages[0],src:g.diagram};const kind=activeView==='parts'?'parts':'service';const document=kind==='service'?procedureDocument():CATALOG.documents.parts;const requested=pageOverride||(kind==='parts'?(part()?.sourcePage||g.pages[0]):procedurePage());const page=requested&&document.sourcePages?selectDocumentPage(document,requested):requested;return {kind,page,document,src:page&&!document.external?pageImage(kind,page,document):''}}
function documentLink(kind,page=1,document=null){const d=document||CATALOG.documents[kind];if(d.external){const u=new URL(d.path);if(d.pageFragment)u.hash=d.pageFragment+String(page||1);else u.searchParams.set(d.pageQuery||'page',String(page||1));return u.href}return assetURL(d.path)+'#page='+(d.pdfPageBySource?.[selectDocumentPage(d,page)]??(page||1))}
function pdfLink(info=pageInfo()){return documentLink(info.kind,info.page,info.document)}
function getPins(){const g=group(),arr=(g.pins||[]).filter(p=>!pinEdits[partKey(g.id,p.n)]);for(const p of g.parts){const v=pinEdits[partKey(g.id,p.n)];if(v)arr.push({n:p.n,x:v.x,y:v.y})}return arr.filter(p=>g.parts.some(q=>q.n===p.n))}
function syncHash(){
 window.MotoGarage?.updateManualRoute({g:activeGroup,p:useGroupManual()?null:activePart,z:activeZone,loc:activeLocation});
 const url=new URL(location.href);
 const hash=new URLSearchParams(url.hash.slice(1));
 if(steeringBranch&&hash.get('view')==='manual')hash.set('steering',steeringBranch);
 else if(hash.has('steering'))hash.delete('steering');
 else return;
 const next='#'+hash.toString();
 if(url.hash!==next){url.hash=next;history.replaceState(history.state,'',url);}

}
function clearPartFilters(){ $('#part-filter').value='';onlyFasteners=false;$('#fast-only').checked=false; }
function enterZone(zone,scroll=true){
 zone=({drivetrain:'engine',intake:'engine',front:'cockpit'}[zone]||zone);
 if(!gOrder[zone])return; steeringBranch=null;activeLocation=null;activeZone=zone;
 if(!gOrder[zone].includes(activeGroup))activeGroup=assemblyById[zone].preferred;
 groupManualSelected=true;activePart=defaultPartNumber(group());activeView='diagram';pageOverride=0;evidenceView=false;componentReferenceId=null;resetZoom();clearPartFilters();renderAll();
 revealSelected(false);if(scroll)scrollWorkspace();
}
function scrollWorkspace(){ $('#workspace-anchor').scrollIntoView({behavior:'instant',block:'start'}); }
function openGroup(code,n=null,{branch=null,view='diagram'}={}){
 if(!groupById[code])return;if(activeLocation&&!locationById[activeLocation].groups.includes(code))activeLocation=null;activeGroup=code;if(!gOrder[activeZone]?.includes(code))activeZone=group().assembly;
 groupManualSelected=n==null;activePart=group().parts.find(p=>p.n===n)?.n||defaultPartNumber(group());
 const lower=steeringBranchTarget('lower');
 steeringBranch=branch||(code===lower?.group&&n===lower.part?'lower':null);
 activeView=view;pageOverride=0;evidenceView=false;componentReferenceId=null;resetZoom();clearPartFilters();renderAll();revealSelected(false);
 requestAnimationFrame(()=>revealModule());
}
// Rect differences keep all terms in the same coordinate system, regardless of offsetParent.
function revealWithin(container,element){
 if(!container||!element)return;
 const c=container.getBoundingClientRect(),r=element.getBoundingClientRect();
 const contentTop=container.scrollTop+r.top-c.top-container.clientTop;
 const wanted=contentTop-(container.clientHeight-r.height)/2;
 container.scrollTo({top:Math.max(0,Math.min(container.scrollHeight-container.clientHeight,wanted)),behavior:'instant'});
}
function revealModule(){ revealWithin($('#module-list'),$('#module-list .module-button.active')); }
let selectionToken=0;
function revealSelected(outer=true){
 const token=++selectionToken;
 requestAnimationFrame(()=>{
  if(token!==selectionToken)return;
  const row=$('#part-list .part-button.active');if(!row)return;
  revealWithin($('#part-list'),row);
  if(outer){
   const r=row.getBoundingClientRect();const sticky=$('.topbar')?.getBoundingClientRect().bottom||0;
   const low=innerHeight-20,high=sticky+20;
   if(r.top<high||r.bottom>low){
    // On narrow screens the entire parts pane is below the diagram.
    window.scrollTo({top:Math.max(0,scrollY+r.top-high-20),behavior:'instant'});
   }
  }
 });
}
function highlightSelection(){
 $$('[data-pin]').forEach(b=>{const on=+b.dataset.pin===activePart;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)});
 $$('[data-jump-part]').forEach(b=>{const on=+b.dataset.jumpPart===activePart;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)});
}
function focusDiagramPart(n){
 if(activeView!=='diagram')return;
 const pin=getPins().find(h=>h.n===n),a=$('#artwork'),v=$('#viewer');if(!pin||!a||!a.offsetWidth)return;
 // Keep the selected callout visible even after panning/zooming away.
 if(zoom>1){pan={x:(.5-pin.x/100)*a.offsetWidth*zoom,y:(.5-pin.y/100)*a.offsetHeight*zoom};applyTransform()}
}
const NUMBER_JUMP_KEY='gaggle.numberJump.enabled';
let numberJumpEnabled=true;
function readNumberJumpSetting(){try{if(sessionStorage.getItem(NUMBER_JUMP_KEY+'.fallback')==='1')return sessionStorage.getItem(NUMBER_JUMP_KEY)!=='false';const v=localStorage.getItem(NUMBER_JUMP_KEY);if(v!==null)return v!=='false';return sessionStorage.getItem(NUMBER_JUMP_KEY)!=='false'}catch{try{return sessionStorage.getItem(NUMBER_JUMP_KEY)!=='false'}catch{return numberJumpEnabled}}}
function refreshNumberJumpSetting(){const value=readNumberJumpSetting();if(value!==numberJumpEnabled){numberJumpEnabled=value;renderNumberJumpSwitch()}}
numberJumpEnabled=readNumberJumpSetting();
function renderNumberJumpSwitch(){
 const heading=document.querySelector('.number-nav-label');if(!heading)return;
 heading.querySelector('strong').textContent='點選零件編號，查看索引詳解與對應維修頁面';
 let button=document.getElementById('number-jump-toggle');
 if(!button){
  const controls=document.createElement('div');controls.className='number-jump-controls';
  const count=document.getElementById('number-count');controls.append(count);
  button=document.createElement('button');button.type='button';button.id='number-jump-toggle';button.className='number-jump-toggle';button.setAttribute('role','switch');button.setAttribute('aria-label','點選零件編號，查看索引詳解與對應維修頁面，自動跳至零件');
  button.innerHTML='<span class="number-jump-track" aria-hidden="true"><span class="number-jump-thumb"></span></span><span class="number-jump-state"></span>';
  button.onclick=()=>{numberJumpEnabled=!numberJumpEnabled;let stored=false;try{localStorage.setItem(NUMBER_JUMP_KEY,String(numberJumpEnabled));stored=true}catch{}try{sessionStorage.setItem(NUMBER_JUMP_KEY,String(numberJumpEnabled));if(stored)sessionStorage.removeItem(NUMBER_JUMP_KEY+'.fallback');else sessionStorage.setItem(NUMBER_JUMP_KEY+'.fallback','1')}catch{}renderNumberJumpSwitch();toast(numberJumpEnabled?'已開啟自動跳轉：點選零件編號後，會跳至零件索引詳解。':'已關閉自動跳轉。檢視維修頁面時建議關閉。',3000)};
  controls.append(button);heading.append(controls);
 }
 button.setAttribute('aria-checked',String(numberJumpEnabled));button.querySelector('.number-jump-state').textContent=numberJumpEnabled?'已開啟':'已關閉';
 button.title=numberJumpEnabled?'點選編號時，自動跳至零件位置':'點選編號仍可選取零件，畫面保持原位';
}
window.addEventListener('storage',event=>{if(event.key===NUMBER_JUMP_KEY||event.key===null){try{sessionStorage.removeItem(NUMBER_JUMP_KEY+'.fallback');if(event.newValue===null)sessionStorage.removeItem(NUMBER_JUMP_KEY);else sessionStorage.setItem(NUMBER_JUMP_KEY,event.newValue)}catch{}refreshNumberJumpSetting()}});

function choosePart(n,fromDiagram=false){
 if(!group().parts.some(p=>p.n===n))return;groupManualSelected=false;activePart=n;pageOverride=0;evidenceView=false;componentReferenceId=null;
 clearPartFilters();renderPartList();renderDetail();
 // Do not rebuild the image when only selection changes; preserve zoom and load state.
 if(activeView==='diagram'){highlightSelection();if(!fromDiagram||numberJumpEnabled)focusDiagramPart(n)}else renderViewer();
 highlightModuleSelection();
 syncHash();if(!fromDiagram||numberJumpEnabled)revealSelected(!$('#modal').classList.contains('show'));
 $('#part-detail').scrollTop=0;
}
function selectComponentBranch(code,n){
 const jump=numberJumpEnabled,x=scrollX,y=scrollY;
 if(code===activeGroup)choosePart(n,true);else openGroup(code,n);
 revealSelected(jump);
 if(!jump){const restore=()=>window.scrollTo({left:x,top:y,behavior:'instant'});restore();requestAnimationFrame(()=>{restore();requestAnimationFrame(restore)});}
}
function setView(view,page=0,evidence=false){componentReferenceId=null;evidenceView=evidence;activeView=view;pageOverride=page;resetZoom();renderViewer()}
function renderAll(){renderNavigation();renderPartList();renderDetail();renderViewer();syncHash()}
function enterLocation(id){
 id=({intake:'engine',front:'cockpit'}[id]||id);
 const loc=locationById[id];if(!loc)return;
 activeLocation=id;openGroup(loc.preferred,loc.partTargets?.[loc.preferred]??null);scrollWorkspace();revealSelected(false);if(id==='covers')requestAnimationFrame(()=>$('#module-list').scrollTo({top:0,behavior:'instant'}));
}
function originalElectricalNavigationEntries(g){
 if(g.id==='F-4'&&!CATALOG.groups.some(x=>x.id==='F-3')){const parts=g.parts.filter(p=>/後視鏡/.test(p.name)&&!/螺|蓋|套|固定|支架|座/.test(p.name));return parts.length?[{part:parts[0].n,parts:parts.map(p=>p.n),label:'後視鏡總成'}]:[];}
 if(g.id!=='F-38')return g.parts.flatMap(p=>{let label='';if(/固定|螺|墊圈|墊片|支架|外蓋|蓋帽|軟管|拉索|彈簧|修理/.test(p.name))return [];if(canonicalElectricalPartName(p))label=canonicalElectricalPartName(p);else if(/(?:輪速|車速).*感測器/.test(p.name))label=p.name.replace(/總成|組件/g,'');else if(/怠速空氣控制閥/.test(p.name))label=p.name;else if(/燃油泵(?:總成|單元)/.test(p.name))label='燃油泵總成';else if(/鎖具組|鑰匙套件|鑰匙與鎖組|電門鎖總成/.test(p.name))label=p.name;else if(/座[墊席].*鎖(?:芯|扣組件|組件|總成)?$/.test(p.name))label=p.name;else if(/(?:前|驅動).*齒(?:盤|輪)/.test(p.name)&&g.id==='E-17')label='前齒盤';else if(/^4120[01]-/.test(p.sku||'')&&/(?:後|被動).*齒盤/.test(p.name)&&/^F-19/.test(g.id))label='後齒盤';return label?[{part:p.n,label}]:[];});
 return g.parts.filter(p=>!/支架|固定套|固定橡膠|緩衝|間隔套|軸套|懸吊|束帶|墊|開關|外蓋|拔取|導線/.test(p.name)).flatMap(p=>{let label='';if(/引擎.*(?:電腦|控制單元)|PGM.?FI.*單元|ECU|ECM/i.test(p.name))label=p.name;else if(/整流|調壓|穩壓/.test(p.name))label=/矽/.test(p.name)?'矽整流器':'整流調壓器';else if(/繼電器/.test(p.name))label=p.name.replace(/組件|總成/g,'');else if(/點火.*線圈/.test(p.name))label='點火線圈';else if(/智慧鑰匙.*控制單元/.test(p.name))label='智慧鑰匙控制單元';else if(/喇叭/.test(p.name))label='喇叭';else if(/偏航|加速度/.test(p.name))label=p.name.replace(/總成|組件/g,'');return label?[{part:p.n,label}]:[]});
}
function electricalNavigationEntries(g){
 const list=[...originalElectricalNavigationEntries(g),...(g.combinedNavigationEntries||[])],extras=window.GAGGLE_COMPONENT_NAVIGATION_ENTRIES?.[CATALOG.identity.variantId]?.[g.id]||[];
 for(const e of extras){if(!g.parts.some(p=>p.n===e.part&&p.sku===e.sku))throw Error('Unexpected component navigation target');if(!list.some(x=>x.part===e.part))list.push({part:e.part,label:e.label});}
 return list.map(e=>{const p=g.parts.find(p=>p.n===e.part),name=p&&canonicalElectricalPartName(p);return name?{...e,label:name}:e;});
}
function moduleEntrySelected(id,n){
 if(steeringBranch){const target=steeringBranchTarget('lower');return id===target?.group&&n===target.part;}
 if(id!==activeGroup)return false;
 const entries=electricalNavigationEntries(groupById[id]);if(!entries.length)return true;
 return n==null?(groupManualSelected||!entries.some(e=>(e.parts||[e.part]).includes(activePart))):(!groupManualSelected&&(entries.find(e=>e.part===n)?.parts||[n]).includes(activePart));
}
function highlightModuleSelection(){for(const b of $$('#module-list [data-group]')){const on=moduleEntrySelected(b.dataset.group,b.hasAttribute('data-nav-part')?+b.dataset.navPart:null);b.classList.toggle('active',on);b.setAttribute('aria-pressed',String(on));}}
function renderNavigation(){
 const loc=activeLocation?locationById[activeLocation]:null;
 const a=assemblyById[activeZone],codes=loc?loc.groups:gOrder[activeZone],entryMeta=loc||a;
 $$('[data-zone="drivetrain"]').forEach(b=>b.style.display='none');$$('[data-zone="engine"] strong').forEach(b=>b.textContent=assemblyById.engine.name);
 $$('[data-zone]').forEach(b=>{const on=!loc&&b.dataset.zone===activeZone;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)});
 $$('[data-location]').forEach(b=>{const on=!!loc&&b.dataset.location===loc.id;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on);if(b.dataset.location==='covers'){const item=locationById.covers;const label=b.querySelector('b');if(label)label.textContent=item.name;else{const text=[...b.childNodes].findLast(n=>n.nodeType===3);if(text)text.nodeValue=item.name;}b.setAttribute('aria-label',item.label||item.name);b.title=item.name+'所在區域';}});
 $$('[data-zone="body"] strong').forEach(x=>x.textContent=assemblyById.body.name);
 $('#zone-title').textContent=loc?loc.name:a.name;$('#zone-count').textContent=loc?'依車身位置瀏覽':'依總成瀏覽';
 $('#assembly-select').innerHTML=(loc?'<option value="" selected>切換其他總成</option>':'')+assemblies.map(x=>`<option value="${x.id}" ${!loc&&x.id===activeZone?'selected':''}>${safe(x.name)}</option>`).join('');
 let sections=loc?assemblies.flatMap(a=>a.sections.map(s=>({name:s.name,groups:s.groups.filter(id=>codes.includes(id))}))).filter(s=>s.groups.length):a.sections;
 if(loc?.id==='covers'&&batteryQuickGroup){const primary=[{name:assemblyById.electrical.name,groups:[batteryQuickGroup.id]},{name:assemblyById.body.name,groups:['F-39']}];sections=[...primary,...sections.map(section=>({...section,groups:section.groups.filter(id=>id!==batteryQuickGroup.id&&id!=='F-39')})).filter(section=>section.groups.length)];}
 if(loc){const shown=new Set();sections=sections.map(section=>({...section,groups:section.groups.filter(id=>{if(shown.has(id))return false;shown.add(id);return true})})).filter(section=>section.groups.length);}
 $('#module-list').innerHTML=sections.map(section=>`<div class="module-section-label">${safe(section.name)}</div>`+section.groups.map(id=>{const g=groupById[id],extras=electricalNavigationEntries(g).filter(e=>(!/喇叭/.test(e.label)||entryMeta.id==='cockpit')&&!(entryMeta.id==='cockpit'&&((id==='F-38'&&!/喇叭/.test(e.label))))),base={part:entryMeta?.partTargets?.[id]??null,label:entryMeta?.entryLabels?.[id]||(id==='F-38'?(g.parts.some(p=>/保險絲/.test(p.name))?'主線束／保險絲／故障指示排除':'主線束／故障指示排除'):groupTitle(g))};return [base,...extras.filter(e=>e.part!==base.part)].map(entry=>{const on=moduleEntrySelected(id,entry.part);return `<button class="module-button ${on?'active':''}" data-group="${safe(id)}" ${entry.part!=null?`data-nav-part="${entry.part}"`:''} aria-pressed="${on}"><span class="module-code">${safe(id)}</span><span class="module-name">${safe(entry.label)}</span><span class="module-count">↗</span></button>`}).join('')}).join('')).join('');
 $$('#module-list [data-group]').forEach(b=>b.onclick=()=>openGroup(b.dataset.group,b.hasAttribute('data-nav-part')?+b.dataset.navPart:null));
 renderSteeringBranches();
 const shortcuts=group().shortcuts||[];$('#assembly-shortcuts').hidden=!shortcuts.length;
 $('#assembly-shortcuts').innerHTML=shortcuts.map(s=>`<button type="button" class="chip" data-short-group="${safe(s.group)}" data-short-part="${s.part}">${safe(s.label)}</button>`).join('');
 $$('[data-short-group]').forEach(b=>b.onclick=()=>{selectComponentBranch(b.dataset.shortGroup,+b.dataset.shortPart)});
}

function renderNumberIndex(){
 renderNumberJumpSwitch();
 const g=group();$('#number-count').textContent=g.parts.length+' 個編號';
 $('#number-grid').innerHTML=g.parts.map(p=>`<button class="number-chip ${p.n===activePart?'active':''}" data-jump-part="${p.n}" aria-pressed="${p.n===activePart}" aria-label="跳至零件 ${p.n} ${safe(p.name)}" title="${safe(p.name)}">${p.n}</button>`).join('');
 $$('[data-jump-part]').forEach(b=>b.onclick=()=>choosePart(+b.dataset.jumpPart,true));
}
function fitArtwork(){const a=$('#artwork'),img=$('#artwork-img');if(!a||!img||!img.naturalWidth)return;const v=$('#viewer');let maxW=v.clientWidth-28,maxH=v.clientHeight-54;const ratio=img.naturalWidth/img.naturalHeight;const reading=activeView==='service';$('#viewer-content').classList.toggle('readable-procedure',reading);const w=reading?Math.min(img.naturalWidth,maxW):Math.min(maxW,maxH*ratio);a.style.width=w+'px';a.style.height=(w/ratio)+'px';applyTransform()}
function applyTransform(){const a=$('#artwork');if(a)a.style.transform=`translate(${pan.x}px,${pan.y}px) scale(${zoom})`;$('#zoom-label').textContent=Math.round(zoom*100)+'%';$('#viewer-content').style.touchAction=editing||zoom>1?'none':'pan-y'}
function documentPageNotice(doc,page,reader=false){
 if(doc?.pageNotices&&Object.prototype.hasOwnProperty.call(doc.pageNotices,String(page)))return doc.pageNotices[String(page)]||'';
 return reader?(doc?.readerNotice||doc?.procedureNotice||''):(doc?.procedureNotice||'');
}
function updateViewerHelp(){
 const diagram=activeView==='diagram';
 const help=$('#viewer-help'),status=help.parentElement,edit=$('#edit-pins');help.hidden=diagram&&!editing;const editVisible=!edit.hidden&&getComputedStyle(edit).display!=='none';status.style.display=diagram&&!editing&&!editVisible?'none':'';
 $('#viewer-help').textContent=editing&&diagram?'先從清單選零件，再點圖面設定該編號位置；只保存在本機。':diagram?'':(documentPageNotice(pageInfo().document,pageInfo().page)||'原頁可放大、拖移，也可直接開啟 PDF。');
}
function procedureSourceUrl(value){
 const base=new URL(location.href);
 const url=new URL(value,base);
 if(!['https:','http:'].includes(url.protocol))throw new Error('Unsupported source URL');
 const localHosts=['192.168.0.9','192.168.0.12','192.168.0.3','127.0.0.1','localhost'];
 if(['https:','http:'].includes(base.protocol)&&localHosts.includes(url.hostname)&&url.port==='64889'&&!url.username&&!url.password&&url.pathname.startsWith('/manuals/')){
  return new URL('manuals/'+url.pathname.slice('/manuals/'.length)+url.search+url.hash,base);
 }
 return url;
}
function procedureVideoLinks(doc,page){
 const listed=Array.isArray(doc?.videoSources)?doc.videoSources:[];
 const fallback=doc?.sourceVideoUrl||doc?.applicability?.sourceVideoUrl||doc?.sourceUrl;
 const videos=listed.length?listed:(fallback&&(/(?:youtube\.com|youtu\.be|bilibili\.com|vimeo\.com)/i.test(fallback))?[{url:fallback}]:[]);
 const original=doc?.sourceUrl&&!/(?:youtube\.com|youtu\.be|bilibili\.com|vimeo\.com)/i.test(doc.sourceUrl)?[{url:doc.sourceUrl,kind:'illustration'}]:[];
 const rows=[...videos,...original,...(Array.isArray(doc?.illustrationSources)?doc.illustrationSources.map(row=>({...row,kind:'illustration'})):[])];
 const found=new Map();
 for(const row of rows){
  if(row.page&&Number(row.page)!==Number(page))continue;
  try{const url=procedureSourceUrl(row.url);if(!['https:','http:'].includes(url.protocol))continue;
   const seconds=Number.isInteger(row.seconds)&&row.seconds>=0?row.seconds:null;
   if(seconds!==null&&/(^|\.)(youtube\.com|youtu\.be)$/.test(url.hostname))url.searchParams.set('t',seconds+'s');
   const time=seconds===null?'':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
   found.set(url.href,{href:url.href,label:(row.kind==='illustration'?'查看圖解來源':'觀看來源影片')+(time?' · '+time:'')+(row.context?' · '+row.context:'')+' ↗',title:row.title||url.href});
  }catch{}
 }
 return [...found.values()];
}

let commonReaderOrigin=null;
function commonProcedureEntries(doc,page){
 const data=window.GAGGLE_COMMON_SUPPLEMENTS;if(!data||!doc?.path||doc.commonProcedure)return [];
 const key=CATALOG.identity.variantId+'|'+doc.path+'#'+page;
 return (data.routes[key]||[]).map(id=>({id,document:data.guides[id]})).filter(x=>x.document);
}
function openCommonProcedure(entry,originDocument,originPage){
 commonReaderOrigin={document:originDocument,page:originPage};
 openDocumentReader('service',1,entry.document);
}

function renderProcedureVideoLinks(doc,page,reader=false){
 const id=reader?'reader-video-sources':'viewer-video-sources';let box=$('#'+id);
 if(!box){box=document.createElement('div');box.id=id;box.className=reader?'reader-toolbar video-source-links':'viewer-footer video-source-links';box.setAttribute('aria-label','維修圖解原始來源');box.style.cssText='flex-wrap:wrap;gap:8px 16px';const before=reader?$('#reader-canvas'):$('#viewer-page-info').parentNode;before.parentNode.insertBefore(box,before);}
 const links=procedureVideoLinks(doc,page),common=commonProcedureEntries(doc,page);const electrical=!reader&&doc&&page?electricalGuideForPart(part()):null;if(electrical&&electrical.document.path!==doc.path&&!common.some(e=>e.id===electrical.id))common.push(electrical);box.hidden=!links.length&&!common.length&&!(reader&&doc?.commonProcedure&&commonReaderOrigin);
 box.innerHTML=links.map(link=>`<a class="text-link" href="${safe(link.href)}" target="_blank" rel="noopener noreferrer" title="${safe(link.title)}">${safe(link.label)}</a>`).join('');
 for(const entry of common){const button=document.createElement('button');button.type='button';button.className='common-procedure-button';button.dataset.commonProcedure=entry.id;button.style.cssText='padding:10px 14px;border:2px solid #b28a3e;border-radius:8px;background:#fff3ce;color:#203d32;font:inherit;font-size:16px;font-weight:800;line-height:1.5;text-align:left;max-width:100%;box-shadow:0 2px 5px #71552222';button.textContent='施工說明｜'+entry.document.title;button.onclick=()=>openCommonProcedure(entry,doc,page);box.appendChild(button);}
 if(reader&&doc?.commonProcedure&&commonReaderOrigin){const button=document.createElement('button');button.type='button';button.className='text-link';button.dataset.commonReturn='';button.textContent='返回本車施工頁';button.onclick=()=>{const origin=commonReaderOrigin;openDocumentReader('service',origin.page,origin.document)};box.appendChild(button);}

}
function renderManualErratum(doc,page,reader=false){
 const id=reader?'reader-manual-erratum':'viewer-manual-erratum';let box=$('#'+id);
 const matches=doc?.path==='manuals/research_20261023/ja65_service.pdf'&&[18,187].includes(Number(page));
 if(!box&&!matches)return;
 if(!box){box=document.createElement('p');box.id=id;box.setAttribute('role','note');box.style.cssText='margin:0;padding:10px 16px;background:#fff1dc;color:#643d16;border-left:4px solid #b87328;font-size:14px;line-height:1.6';const before=reader?$('#reader-canvas'):$('#viewer-page-info').parentNode;before.parentNode.insertBefore(box,before);}
 box.hidden=!matches;
 box.textContent=matches?'圖鑑更正：前輪速感知器固定螺栓（90117-KZZ-J80，M6×14）使用 10 N·m，螺栓須換新。依本書 PDF p187 施工圖核對；p18 總表的 1.0 N·m 更正為 10 N·m。原始掃描保留。':'';
}
function clutchGearNote(doc,page,model){
 const prefix='manuals/research_20261023/';
 const name=doc?.path?.startsWith(prefix)?doc.path.slice(prefix.length):doc?.path;
 const matches=(file,pages)=>name===file&&pages.includes(Number(page));
 let gears;
 if(['ja42','ja44','ja45'].includes(model)&&(
   matches('early110-one-way-service.pdf',[2])||matches('early110-subgear-complete.pdf',[2])||
   matches('ja07_old110_clutch_9_17_23_excerpt.pdf',[4])))gears=[17,69];
 if(['ja59','ja60','ja61'].includes(model)&&(
   matches('new110-clutch-outer-factory-sequence.pdf',[1,2,3])||
   matches('cc110_china2023_service_user_20261027.pdf',[60,61,62])))gears=[19,65];
 if(model==='ja55'&&matches('manuals/service_manual.pdf',[60]))gears=[20,67];
 if(model==='ja65'&&matches('ja65_service.pdf',[69,70,71,72]))gears=[19,65];
 if(model==='jb04'&&(matches('jb04_centrifugal_clutch_removal_local.pdf',[1])||
   matches('jb04_clutch_subgear_local.pdf',[1])))gears=[19,65];
 if(['ja58','ja71'].includes(model)&&matches('ja65_service.pdf',[71,72]))gears=[21,72];
 if(['jc61','jc75'].includes(model)&&matches('grom_jc61_2013_service.pdf',[48]))gears=[20,67];
 if(model==='ja48'&&matches('c125a_2019_service_user_20261025.pdf',[195,199]))gears=[22,74];
 if(model==='jb02'&&matches('monkey_jb02_2019_service.pdf',[184,205]))gears=[20,67];
 if(['jb03','jb05'].includes(model)&&matches('monkey2022_service.pdf',[61,62]))gears=[25,76];
 if(model==='jc92'&&matches('grom2022_service.pdf',[70,71]))gears=[25,76];
 return gears?`原廠一次減速齒數｜主動齒輪 ${gears[0]} 齒，離合器外鼓從動齒輪 ${gears[1]} 齒。`:'';
}
function renderClutchGearNote(doc,page,reader=false){
 const id=reader?'reader-clutch-gear-note':'viewer-clutch-gear-note';
 const note=clutchGearNote(doc,page,MANUAL_CONTEXT.variantId);
 let box=$('#'+id);
 if(!box&&!note)return;
 if(!box){
  box=document.createElement('p');
  box.id=id;
  box.className='viewer-help';
  box.setAttribute('role','note');
  box.style.cssText='margin:0;padding:8px 16px;line-height:1.6';
  const before=reader?$('#reader-canvas'):$('#viewer-page-info').parentNode;
  before.parentNode.insertBefore(box,before);
 }
 box.textContent=note;
 box.hidden=!note;
}
/* Persistent progress only for existing horizontal option rails; never creates a scroll mode. */
const optionScrollProgress=window.GAGGLE_OPTION_SCROLL_PROGRESS||(()=>{
 const states=new Map();let pending=0,serial=0;
 const style=document.getElementById('option-scroll-progress-style')||document.createElement('style');style.id='option-scroll-progress-style';style.textContent=`
 .option-scroll-progress{position:relative;display:block;box-sizing:border-box;height:8px;min-height:8px;margin-top:0;margin-bottom:7px;padding:0;border:1px solid #cbd2bf;border-radius:999px;background:#ececdf;touch-action:none;cursor:pointer;flex:none;overflow:hidden}
 .option-scroll-progress[hidden]{display:none!important}
 .option-scroll-progress-thumb{position:absolute;left:0;top:0;bottom:0;border-radius:999px;background:#3b5a47;box-shadow:inset 0 0 0 1px #a78b55;pointer-events:auto}
 .option-scroll-progress:focus-visible{outline:2px solid #a78b55;outline-offset:3px}
 .option-scroll-rail{scrollbar-width:none}
 .option-scroll-rail::-webkit-scrollbar{display:none}
 `;if(!style.isConnected)document.head.appendChild(style);
 function visible(rail){return rail.isConnected&&!rail.hidden&&!rail.closest('[hidden]')&&rail.getClientRects().length>0;}
 function eligible(rail){
  if(rail.matches('.option-scroll-progress')||rail.closest('#module-list,#part-list,#reader-canvas,.full-image-wrap'))return false;
  const css=getComputedStyle(rail);
  return /^(auto|scroll)$/.test(css.overflowX)&&css.display==='flex'&&css.flexWrap==='nowrap'&&rail.children.length>1&&Array.from(rail.children).some(x=>x.matches('button,a,[role="tab"]'));
 }
 function position(s){
  const {rail,track,thumb}=s;
  if(!rail.isConnected){track.remove();s.resize?.disconnect();s.mutation?.disconnect();states.delete(rail);return;}
  if(rail.nextElementSibling!==track)rail.after(track);
  const max=Math.max(0,rail.scrollWidth-rail.clientWidth),show=visible(rail)&&eligible(rail)&&max>1;
  track.hidden=!show;if(!show)return;
  const rr=rail.getBoundingClientRect(),pr=rail.parentElement.getBoundingClientRect(),pc=getComputedStyle(rail.parentElement);
  track.style.width=rr.width+'px';track.style.marginLeft=(rr.left-pr.left-parseFloat(pc.borderLeftWidth||0)-parseFloat(pc.paddingLeft||0))+'px';
  const width=track.clientWidth,w=Math.min(width,Math.max(32,width*rail.clientWidth/rail.scrollWidth));
  const ratio=Math.max(0,Math.min(1,rail.scrollLeft/max));thumb.style.width=w+'px';thumb.style.transform='translateX('+((width-w)*ratio)+'px)';
  track.setAttribute('aria-valuenow',String(Math.round(ratio*100)));track.setAttribute('aria-valuetext',Math.round(ratio*100)+'%');
 }
 function attach(rail){
  let s=states.get(rail);if(s){position(s);return;}
  if(!rail.id)rail.id='option-scroll-rail-'+(++serial);
  const track=document.createElement('div'),thumb=document.createElement('span');track.className='option-scroll-progress';thumb.className='option-scroll-progress-thumb';track.appendChild(thumb);track.dataset.scrollProgressFor=rail.id;track.hidden=true;track.tabIndex=0;track.setAttribute('role','scrollbar');track.setAttribute('aria-label','橫向選項捲動位置');track.setAttribute('aria-controls',rail.id);track.setAttribute('aria-orientation','horizontal');track.setAttribute('aria-valuemin','0');track.setAttribute('aria-valuemax','100');rail.classList.add('option-scroll-rail');
  s={rail,track,thumb,frame:0,drag:null};states.set(rail,s);
  const update=()=>{if(!s.frame)s.frame=requestAnimationFrame(()=>{s.frame=0;position(s)});};
  const move=x=>{const max=rail.scrollWidth-rail.clientWidth,r=track.getBoundingClientRect(),travel=track.clientWidth-thumb.offsetWidth;if(max>0&&travel>0)rail.scrollLeft=Math.max(0,Math.min(max,(x-r.left-(s.drag?.offset??thumb.offsetWidth/2))*max/travel));position(s);};
  track.addEventListener('pointerdown',event=>{if(event.button!==0)return;event.preventDefault();track.focus({preventScroll:true});s.drag={id:event.pointerId,offset:event.target===thumb?event.clientX-thumb.getBoundingClientRect().left:thumb.offsetWidth/2};track.setPointerCapture(event.pointerId);move(event.clientX);});
  track.addEventListener('pointermove',event=>{if(s.drag?.id===event.pointerId){event.preventDefault();move(event.clientX);}});
  const release=event=>{if(s.drag?.id!==event.pointerId)return;s.drag=null;if(track.hasPointerCapture(event.pointerId))track.releasePointerCapture(event.pointerId);};
  track.addEventListener('pointerup',release);track.addEventListener('pointercancel',release);track.addEventListener('lostpointercapture',()=>{s.drag=null});
  track.addEventListener('keydown',event=>{const max=rail.scrollWidth-rail.clientWidth,step=Math.max(40,rail.clientWidth/4),values={ArrowLeft:rail.scrollLeft-step,ArrowRight:rail.scrollLeft+step,PageUp:rail.scrollLeft-rail.clientWidth,PageDown:rail.scrollLeft+rail.clientWidth,Home:0,End:max};if(!(event.key in values))return;event.preventDefault();rail.scrollLeft=Math.max(0,Math.min(max,values[event.key]));position(s);});
  rail.addEventListener('scroll',update,{passive:true});
  if(window.ResizeObserver){s.resize=new ResizeObserver(update);s.resize.observe(rail);}
  if(window.MutationObserver){s.mutation=new MutationObserver(update);s.mutation.observe(rail,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['hidden']});}
  position(s);
 }
 function sync(){
  pending=0;
  // Named reader rails plus existing nowrap/overflow option containers; omit image pan and vertical lists.
  const candidates=new Set(document.querySelectorAll('#component-reference-tools,#related-pages,#viewer-video-sources,#reader-video-sources,#manual-app [id],#manual-app [role="tablist"],#manual-app .chips'));
  for(const rail of candidates)if(eligible(rail))attach(rail);
  for(const s of states.values())position(s);
 }
 function schedule(){if(!pending)pending=requestAnimationFrame(sync);}
 window.addEventListener('resize',schedule,{passive:true});return window.GAGGLE_OPTION_SCROLL_PROGRESS={schedule};
})();

function renderViewer(){
 const g=group(),v=pageInfo();$('#breadcrumb').textContent='車身導覽 / '+(activeLocation?locationById[activeLocation].name:zoneNames[activeZone]);$('#module-title').textContent=selectedModuleTitle(g);$('#module-original').textContent=selectedModuleTitle(g)===groupTitle(g)?g.original:'';$('#module-original').hidden=selectedModuleTitle(g)!==groupTitle(g);$('#module-original').title=g.namingNote||('原廠圖組名稱：'+g.title);$('#module-code').textContent=g.id;
 renderNumberIndex();
 $$('[data-view]').forEach(b=>{b.classList.toggle('active',b.dataset.view===activeView);b.setAttribute('aria-selected',b.dataset.view===activeView)});
 $('#viewer-page-info').textContent=v.page?docLabel(v.kind,v.page,v.document):'目前未建立維修程序對應';
 $('#viewer-open-pdf').disabled=!v.page;
 const selfAuthoredIllustration=v.kind==='service'&&v.document?.applicability?.factoryOriginal===false;
 $('#viewer-open-pdf').textContent=v.componentReference?'開啟繁中資料 PDF ↗':v.document?.electricalCommon?'開啟共通維修 PDF ↗':selfAuthoredIllustration?'開啟拆裝示意圖 ↗':'閱讀原廠頁面 ↗';
 renderProcedureVideoLinks(v.kind==='service'?v.document:null,v.page);
 renderClutchGearNote(v.kind==='service'?v.document:null,v.page);
 renderManualErratum(v.kind==='service'?v.document:null,v.page);
 if(v.kind==='service'&&v.document.unavailable){$('#viewer-content').innerHTML='<div class="placeholder"><strong>維修手冊原頁面</strong><p>'+safe(v.document.unavailableText||'完整本文尚未收錄；已核對的共用鎖點與通用表可由零件備註開啟來源。')+'</p><a class="primary-button" href="'+safe(v.document.path)+'" target="_blank" rel="noopener noreferrer">' +safe(v.document.linkLabel||'原廠授權手冊資訊 ↗')+'</a></div>'}else if(v.kind==='service'&&v.document.external&&v.page){$('#viewer-content').innerHTML='<div class="placeholder"><strong>維修手冊原頁面</strong><p>此程序以線上原頁查閱；引用車型見下方來源標示，扭力證據仍由零件備註獨立追溯。</p><a class="primary-button" href="'+safe(documentLink(v.kind,v.page,v.document))+'" target="_blank" rel="noopener noreferrer">開啟原廠手冊 p.'+v.page+' ↗</a></div>'}else if(!v.page){$('#viewer-content').innerHTML='<div class="placeholder">這個零件尚未建立指定的維修程序對應。<br>可切換「分解圖原頁面」，或開啟完整手冊查閱。</div>'}else{
 const pinHtml=activeView==='diagram'?getPins().map((h,i)=>{const p=g.parts.find(p=>p.n===h.n);return `<button class="diagram-point ${activePart===h.n?'active':''}" style="left:${h.x}%;top:${h.y}%" data-pin="${h.n}" aria-pressed="${activePart===h.n}" title="#${h.n} ${safe(p.name)}${' · '+safe(torqueText(p))+' · '+safe(torqueBasis(p))}" aria-label="零件${h.n}：${safe(p.name)}">${h.n}</button>`}).join(''):'';
 $('#viewer-content').innerHTML=`<div class="artwork" id="artwork"><img id="artwork-img" src="${safe(assetURL(v.src))}" alt="${safe(g.title)}${activeView==='diagram'?'分解圖':v.document?.electricalCommon?'共通維修說明':selfAuthoredIllustration?'自製拆裝示意圖':'原廠頁面'}" draggable="false">${pinHtml}</div>`;
 $('#artwork-img').onload=fitArtwork;$('#artwork-img').onerror=()=>{$('#viewer-content').innerHTML='<div class="placeholder">圖面未能載入。請檢查連線並重新整理頁面。<br><a class="text-link" href="'+safe(pdfLink())+'" target="_blank">開啟原始 PDF</a></div>'};
 $$('[data-pin]').forEach(b=>b.onclick=e=>{e.stopPropagation();choosePart(+b.dataset.pin,true)});fitArtwork();
 }
 const diagram=activeView==='diagram';$('#edit-pins').hidden=!diagram;$('#edit-pins').classList.toggle('active',editing);$('#edit-pins').textContent=editing?'完成位置編輯':'調整編號位置';
 updateViewerHelp();
 const nav=$('#page-controls');nav.hidden=diagram||!v.page;
 if(!diagram){const total=v.document.pages;$('#page-number').max=total;$('#page-number').value=v.page||1;$('#page-total').textContent='/ '+total;$('#page-prev').disabled=!v.page||selectDocumentPage(v.document,v.page,-1)===v.page;$('#page-next').disabled=!v.page||selectDocumentPage(v.document,v.page,1)===v.page;
 let related=v.componentReference?v.componentReference.pages:v.document?.electricalCommon?Array.from({length:v.document.pages},(_,i)=>i+1):v.kind==='parts'?g.pages:(evidenceView?[v.page]:!v.page?[]:[...new Set(!useGroupManual()&&!usesSteeringGroupManual()&&Array.isArray(part()?.manualPages)?part().manualPages:(g.manualPages||[]))]);const continuation=v.document.continuationPages?.[v.page];if(continuation)related=[...new Set([...related,...continuation])];$('#related-pages').innerHTML=(related.length?'<span class="related-pages-heading">此部件相關頁面</span>':'')+related.map(n=>`<button class="chip ${n===v.page?'selected':''}" data-relpage="${n}">p.${n}</button>`).join('');$$('[data-relpage]').forEach(b=>b.onclick=()=>{pageOverride=+b.dataset.relpage;resetZoom();renderViewer()});}
 const top=document.getElementById('component-page-tools')||(()=>{const x=document.createElement('div');x.id='component-page-tools';x.style.cssText='display:flex;flex-direction:column;gap:10px;padding:12px 16px;background:#fafaf5;border-bottom:1px solid #dedfd5';const content=$('#viewer');content.parentNode.insertBefore(x,content);return x})();
 const relatedBox=$('#related-pages');top.appendChild(relatedBox);relatedBox.hidden=diagram||!v.page||!relatedBox.childElementCount;relatedBox.style.cssText='display:flex;flex-wrap:wrap;align-items:center;gap:8px';
 const sources=$('#viewer-video-sources');if(sources)top.appendChild(sources);
 const hasReferences=renderComponentReferenceControls(top);top.hidden=relatedBox.hidden&&(!sources||sources.hidden)&&!hasReferences;
 applyTransform();
 optionScrollProgress.schedule();
}
const TORQUE_PRESENTATION_LABELS={specified:'專用扭力',standard:'本田原廠通用扭力'};
function torqueCasePresentation(p,c){
 return {...p,...c,torqueCases:undefined,torquePresentation:c.torquePresentation,standardRuleId:c.standardRuleId,torqueStatus:c.torqueStatus||(p.torqueStatus==='specified-multi'?'specified':p.torqueStatus)};
}
function torquePresentationKinds(p,seen=new Set()){
 if(!p||seen.has(p))return [];
 const next=new Set(seen);next.add(p);
 // Each position is resolved before any parent presentation override.
 if(p.torqueCases?.length)return [...new Set(p.torqueCases.flatMap(c=>torquePresentationKinds(torqueCasePresentation(p,c),next)))];
 const explicit=p.torquePresentation?.basis;
 if(explicit==='specified'||explicit==='standard')return [explicit];
 if(p.torqueStatus==='specified'||p.torqueStatus==='specified-multi')return ['specified'];
 if(p.torqueStatus==='standard')return ['standard'];
 const rule=(CATALOG.standardTorques||[]).find(r=>r.id===p.standardRuleId);
 if(p.torqueStatus==='reference'&&rule&&Number.isFinite(p.torque)&&p.torque===rule.torque)return ['standard'];
 if(p.torqueStatus==='related'&&p.torqueRefParts?.length)return [...new Set(p.torqueRefParts.flatMap(r=>torquePresentationKinds(groupById[r.group]?.parts.find(x=>x.n===r.part),next)))];
 // Unsupported records require explicit reviewed data, never a fabricated default.
 return [];
}
function torqueBasis(p){return torquePresentationKinds(p).map(k=>TORQUE_PRESENTATION_LABELS[k]).join('／')}
function torqueBadges(p){return torquePresentationKinds(p).map(k=>`<span class="torque-badge basis-${k}">${TORQUE_PRESENTATION_LABELS[k]}</span>`).join('')}
const TORQUE_CONTEXT_CLASSIFICATION_LABELS=new Set(["Honda 原廠手冊相同凸輪軸定位鎖點", "Honda 原廠手冊相同反光片鎖點", "Honda 原廠手冊相同後貨架鎖點", "Honda 原廠手冊相同感測器鎖點", "Honda 原廠手冊相同護蓋鎖點參考", "Honda 通用", "Honda 通用扭力", "JA45 原廠儀表拆裝程序", "P 版同鎖點參考", "原廠專用", "原廠手冊同感測器鎖點參考", "原廠手冊同構造鎖點參考", "原廠手冊外蓋鎖點專用值", "原廠手冊相同儀表固定鎖點專用值", "原廠手冊相同頭燈調整鎖點", "原廠手冊開關外殼鎖點專用值", "參考扭力", "同構造原廠手冊鎖點參考", "同鎖點參考", "專用", "專用參考", "專用扭力", "本田原廠通用扭力", "本車原廠2-10專用值", "本車原廠通用扭力", "武川原車固定件裝配圖", "武川官方影片原廠螺絲參考", "相同儀表外部固定鎖點", "相同原廠濾網蓋之廠商說明書參考", "相同原廠鎖點之廠商說明書參考", "通用"]);
function torqueCondition(p){
 if(typeof p?.torquePresentation?.condition==='string')return p.torquePresentation.condition;
 const value=typeof p?.torqueContext==='string'?p.torqueContext.trim():'';
 return TORQUE_CONTEXT_CLASSIFICATION_LABELS.has(value)?'':value;
}
function torqueText(p){
 if(p.torqueCases?.length)return p.torqueCases.map(c=>{const note=torqueCondition(torqueCasePresentation(p,c));return c.torque+(note?'（'+note+'）':'')}).join(' / ')+' N·m（依位置）';
 if(p.torque!==null&&p.torque!==undefined){const note=torqueCondition(p);return `${p.torque} N·m${note?'（'+note+'）':''}`}
 return p.torqueDisplay||(p.isFastener?'來源未涵蓋／待確認':'不適用（非鎖付件）');
}
function hasTorque(p){return (p.torque!==null&&p.torque!==undefined)||!!p.torqueCases?.length;}
function torqueSearchText(p){return [p.name,p.original,p.sku,...(p.aliases||[]),...[...(p.serviceNotes||[]),...(p.procedureServiceNotes||[])].map(n=>n.text),torqueText(p),torqueBasis(p),p.torqueName,p.torqueNote,...(p.torqueCases||[]).map(c=>c.label+' '+c.torque)].join(' ');}

const serviceNoteLabels={thread:'螺紋規格',limit:'使用／更換限度',replace:'拆卸後換新品',threadlock:'螺絲固定劑',lubricate:'潤滑要求',assembly:'裝配要求',inspection:'檢查／調整',reference:'參考資料與適用條件'};
function serviceNoteSource(r,compact=false){
 if(r.path&&/^manuals\/[A-Za-z0-9_./-]+\.pdf$/.test(r.path)&&!r.path.includes('..'))return `<a class="text-link" href="${safe(assetURL(r.path))}${r.page?'#page='+Number(r.page):''}" target="_blank" rel="noopener noreferrer">${safe(r.title||'參考原文')}${r.page?' · p.'+Number(r.page):''} ↗</a>`;
 if(r.url&&/^https?:\/\//i.test(r.url))return `<a class="text-link" href="${safe(r.url)}${r.page?'#page='+Number(r.page):''}" target="_blank" rel="noopener noreferrer">${safe(r.title||'參考原文')}${r.page?' · p.'+Number(r.page):''} ↗</a>`;
 const localPdf = /^(manuals\/[A-Za-z0-9_./-]+\.pdf)(?:#page=([1-9]\d*))?$/.exec(r.url||'');
 if(localPdf&&!localPdf[1].includes('..'))return serviceNoteSource({path:localPdf[1],page:localPdf[2]||r.page,title:r.title},compact);
 if(!CATALOG.documents[r.kind]||!Number.isInteger(Number(r.page))||Number(r.page)<1)return `<small>${safe(r.title||'參考資料')}</small>`;
 return compact?`<small>${safe(docLabel(r.kind,r.page))}</small>`:`<button class="text-link" data-sref="${Number(r.page)}" data-skind="${safe(r.kind)}">${safe(docLabel(r.kind,r.page))} ↗</button>`;
}
function partServiceNotes(p,compact=false){
 const notes=[...(p.serviceNotes||[]),...(p.procedureServiceNotes||[])];if(!notes.length)return '';
 return `<${compact?'span':'section'} class="part-service-notes ${compact?'compact':''}" ${compact?'':'aria-label="維修備註與參考來源"'}>${notes.map(n=>`<${compact?'span':'div'} class="service-note note-${safe(n.kind)}"><b>${safe(serviceNoteLabels[n.kind]||'維修備註')}</b><span>${safe(n.text)}</span>${(n.sources||[]).map(r=>serviceNoteSource(r,compact)).join('')}</${compact?'span':'div'}>`).join('')}</${compact?'span':'section'}>`;
}

function partQuantityText(qty){const value=String(qty??'—').trim()||'—';return '使用數量：'+value+(/^\d+$/.test(value)?' 件':'');}
const partColumnChassis = {
 "honda-dax125/jb04": {"S":"JB06-100","T":"JB06-110"},
 "honda-dax125/jb06": {"P":"JB04-100"},
 "honda-c125/ja48": {"K":"JA48-100"},
 "honda-c125/ja58": {"N":"JA58-100"},
 "honda-monkey125/jb02": {"K":"JB02-100"},
 "honda-msx/jc75": {"G":"JC61-130"},
 "honda-msx/jc92": {"M":"JC92-100"},
 "honda-ct125/ja65": {
  "P": "JA65-100",
  "S": "JA65-110"
 },
 "honda-c125/ja71": {
  "N": "JA58-100",
  "R": "JA71-100"
 },
 "honda-monkey125/jb03": {
  "N": "JB03-100",
  "S": "JB05-100"
 },
 "honda-monkey125/jb05": {
  "N": "JB03-100",
  "S": "JB05-100"
 }
};
function partEditionLabels(part){
 const activeEdition=CATALOG.sourceEdition;
 const editions=MANUAL_CONTEXT.sourceEditions?.length?MANUAL_CONTEXT.sourceEditions:activeEdition?[activeEdition]:[];
 const chassis=partColumnChassis[MANUAL_CONTEXT.vehicleId+'/'+MANUAL_CONTEXT.variantId]||{};
 const quantities=part.quantities||{};
 const listed=value=>/^\(?[1-9]\d*\)?$/.test(String(value).trim());
 const knownColumns=new Set();
 const labels=editions.flatMap(edition=>{
  const column=edition.column||(edition.id===activeEdition?.id?activeEdition.column:edition.id.toUpperCase());
  if(!column)return [];
  knownColumns.add(column);
  const quantity=Object.keys(quantities).length?quantities[column]:edition.id===activeEdition?.id?String(part.qty??'').split(/\s*或\s*/)[0]:null;
  return listed(quantity)?[column.split(':')[0]+' · '+edition.label]:[];
 });
 for(const [column,quantity] of Object.entries(quantities)){
  if(!listed(quantity))continue;
  if(chassis[column])labels.push(column+' · '+chassis[column]);
  else if(!knownColumns.has(column))labels.push(column);
 }
 return [...new Set(labels)];
}
function partEditionMarkup(part){
 const labels=partEditionLabels(part);
 const chassis=partColumnChassis[MANUAL_CONTEXT.vehicleId+'/'+MANUAL_CONTEXT.variantId]||{};
 const editions=MANUAL_CONTEXT.sourceEditions||[];
 const zero=Object.entries(part.quantities||{}).filter(([,qty])=>String(qty).trim()==='0').map(([column])=>{
  const edition=editions.find(e=>e.column===column);
  const label=edition?.label||chassis[column];
  return label?column.split(':')[0]+' · '+label:column;
 });
 return (labels.length?'<span class="qty-tag part-editions">原廠列載版本 '+safe(labels.join('；'))+'</span>':'')+
  (zero.length?'<span class="qty-tag part-editions">原廠數量 0：'+safe(zero.join('；'))+'</span>':'');
}


function currentPartEditionMarkup(part){
 const active=CATALOG.sourceEdition;
 const editions=MANUAL_CONTEXT.sourceEditions||[];
 const rows=[part,...(part.alternatives||[])];
 const columns=new Set(rows.flatMap(row=>Object.keys(row.quantities||{})));
 if(!active?.column&&!editions.length&&!columns.size)return '';

 const model=MANUAL_CONTEXT.vehicleId+'/'+MANUAL_CONTEXT.variantId;
 const chassis=partColumnChassis[model]||{};
 const ranges=[...new Set([
  ...editions.map(e=>(e.column||e.id.toUpperCase()).split(':')[0]+'＝'+e.label),
  ...Object.entries(chassis).filter(([column])=>columns.has(column)).map(([column,label])=>column+'＝'+label)
 ])];
 const label=active?.label||MANUAL_CONTEXT.editionLabel;
 const column=(active?.column||editions.find(e=>e.id===MANUAL_CONTEXT.editionId)?.column||MANUAL_CONTEXT.editionId||'').split(':')[0].toUpperCase();
 const current=label?'<p class="name-note"><strong>目前版本</strong> '+safe(column?'［'+column+'］'+label:label)+'</p>':'';
 const mapping=ranges.length?'<p class="name-note"><strong>代號對照</strong> '+safe(ranges.join('；'))+'</p>':'';
 const check=model==='honda-crosscub110/ja45'||model==='honda-crosscub110/ja60'
  ? '選料時核對車台號、一般版或熊本熊版，以及料號。'
  : '選料時核對車台號與料號。';
 return current+mapping+'<p class="name-note">字母是原廠零件目錄的版本代號。'+check+'</p>';
}


function partFitmentMarkup(part){
 return part.fitment ? '<span class="qty-tag part-fitment">車台號碼 '+safe(part.fitment)+'</span>' : '';
}

function partSkuOptions(part){
 const rows=new Map();
 for(const row of [part,...(part.alternatives||[])]){
  if(!rows.has(row.sku))rows.set(row.sku,new Set());
  const conditions=rows.get(row.sku);
  const condition=[partEditionLabels(row).join('；'),row.fitment?'車台號碼 '+row.fitment:''].filter(Boolean).join(' · ');
  if(condition)conditions.add(condition);
 }
 return [...rows].map(([sku,conditions])=>'<option value="'+safe(sku)+'">'+safe([sku,...conditions].join(' ｜ '))+'</option>').join('');
}

function renderPartList(){
 const g=group(),q=$('#part-filter').value.trim().toLowerCase();const items=g.parts.filter(p=>(!onlyFasteners||p.isFastener||hasTorque(p)||p.torqueStatus==='procedure')&&(!q||[p.n,torqueSearchText(p),...[p,...(p.alternatives||[])].flatMap(x=>[x.sku,x.fitment,...partEditionLabels(x)])].join(' ').toLowerCase().includes(q)));
 const el=$('#part-list'),top=el.scrollTop;
 el.innerHTML=items.length?items.map(p=>`<div class="part-entry ${p.n===activePart?'selected':''}"><button class="part-button ${p.n===activePart?'active':''}" data-part="${p.n}" aria-pressed="${p.n===activePart}"><span class="part-num">${String(p.n).padStart(2,'0')}</span><span class="part-meta"><strong>${safe(p.name)}</strong></span></button><div class="part-row-sku"><code>${safe(p.sku)}</code><button class="row-copy-sku" data-row-copy-sku="${p.n}" aria-label="複製型號 ${safe(p.sku)}" title="複製型號"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M15 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h3"/></svg></button><span class="qty-tag">${safe(partQuantityText(p.qty))}</span></div><div class="part-row-facts">${partEditionMarkup(p)}${partFitmentMarkup(p)}<span class="part-torque ${hasTorque(p)?'found':p.torqueStatus==='unresolved'?'pending':'neutral'}">扭力: ${safe(torqueText(p))}</span>${partServiceNotes(p,true)}${torqueBadges(p)}</div><div class="part-row-actions"><button class="row-add" data-row-add="${p.n}" aria-label="加入零件 ${p.n} ${safe(p.name)} 至清單" title="加入清單">${CART_ICON}<span>加入</span></button><button class="row-tools" data-row-tools="${p.n}" aria-label="零件 ${p.n} 的原文、替代料號與筆記" title="原文、替代料號與筆記">⋯</button></div></div>`).join(''):'<div class="empty">沒有符合條件的零件。</div>';
 el.scrollTop=top;$$('[data-part]').forEach(b=>b.onclick=()=>choosePart(+b.dataset.part));$$('[data-row-add]').forEach(b=>b.onclick=()=>addCart(g.id,+b.dataset.rowAdd));
 $$('[data-row-copy-sku]').forEach(b=>b.onclick=()=>copySkuText(g.parts.find(p=>p.n===+b.dataset.rowCopySku).sku,b));
 $$('[data-row-tools]').forEach(b=>b.onclick=()=>{choosePart(+b.dataset.rowTools);showModal('原文、替代料號與筆記','<div id="part-tools-host"></div>');$('#part-tools-host').append($('#part-detail'));});
 $('#part-count').textContent=items.length+' / '+g.parts.length;updateCartUI();
}


function jb04InspectionMarkup(p){
 if(MANUAL_CONTEXT.vehicleId!=='honda-dax125'||MANUAL_CONTEXT.variantId!=='jb04')return '';
 const brakeFluid=['煞車油液位檢查','brake',[1]];
 const pads=['煞車來令片磨耗檢查','brake',[2]];
 const tires=['輪胎檢查','tire',[1,2]];
 const entry={
  'F-5-10:45513-HA2-006':brakeFluid,'F-15:43511-K1N-V01':brakeFluid,
  'F-12:06455-KPP-902':pads,'F-17:06435-K26-G01':pads,
  'F-4:53140-K0F-T00':['油門握把檢查','throttle',[1]],
  'F-14-40:44711-K26-B05':tires,'F-19-40:42711-K26-B05':tires,
 }[activeGroup+':'+p.sku];
 if(!entry)return '';
 const [title,section,pages]=entry;
 const stem='jb04-'+section+'-inspection-zh-tw';
 const pdf=assetURL('manuals/research_20261023/'+stem+'.pdf');
 const images=pages.map(page=>{
  const base='assets/source-evidence/'+stem+'/00'+page;
  const label=pages.length>1?'放大檢查圖 '+page:'放大檢查圖';
  return '<p><a class="text-link" href="'+safe(assetURL(base+'.png'))+'" target="_blank" rel="noopener">'+label+'</a></p><img loading="lazy" style="display:block;width:100%;height:auto" src="'+safe(assetURL(base+'.webp'))+'" alt="'+title+'">';
 }).join('');
 return '<details class="original-info jb04-brake-inspection"><summary>'+title+'</summary><p><a class="text-link" href="'+safe(pdf)+'" download>下載檢查 PDF</a></p>'+images+'</details>';
}

function renderDetail(){
 const p=part();if(!p){$('#part-detail').innerHTML='<div class="empty">點選零件查看資料。</div>';return}
 const key=partKey(activeGroup,p.n),known=hasTorque(p),standard=torquePresentationKinds(p).includes('standard');
 const other=(p.alternatives||[]).map(a=>`<div class="alt-row"><code>${safe(a.sku)}</code><span>× ${safe(a.qty??'—')}${partEditionMarkup(a)}${partFitmentMarkup(a)}</span><button class="text-link" data-altpage="${a.sourcePage}">p.${a.sourcePage}</button></div>`).join('');
 const sources=(p.torqueSources||[]).filter((v,i,a)=>a.findIndex(x=>x.kind===v.kind&&x.page===v.page)===i);
 const cases=(p.torqueCases||[]).map(c=>`<div class="torque-case"><span>${safe(c.label)}${torqueBadges(torqueCasePresentation(p,c))}${torqueCondition(torqueCasePresentation(p,c))?`<small>${safe(torqueCondition(torqueCasePresentation(p,c)))}</small>`:''}</span><b>${c.torque} <small>N·m</small></b><button class="text-link" data-case-page="${c.page}">原頁 p.${c.page}</button></div>`).join('');
 const related=(p.torqueRefParts||[]).map(r=>{const item=groupById[r.group]?.parts.find(x=>x.n===r.part);return item?`<button class="chip" data-relgroup="${safe(r.group)}" data-relpart="${r.part}">查 #${r.part} ${safe(item.name)}</button>`:''}).join('');
 const amount=p.torqueCases?.length?'依安裝位置':p.torque!==null?`${p.torque} <small>N·m</small>`:safe(p.torqueDisplay);
 $('#part-detail').innerHTML=`<div class="detail-header"><div><span class="detail-number">零件 ${String(p.n).padStart(2,'0')} · 數量 ${safe(p.qty??'未讀取')}</span><h4>${safe(p.name)}</h4></div></div>
 ${partEditionMarkup(p)}${partFitmentMarkup(p)}${currentPartEditionMarkup(p)}${partServiceNotes(p)}${jb04InspectionMarkup(p)}<p class="part-original">${safe(p.original)}</p>${p.fitmentNote?'<p class="name-note">'+safe(p.fitmentNote)+'</p>':''}${p.nameNote?`<p class="name-note">${safe(p.nameNote)}</p>`:''}<div class="detail-cart-bar"><div class="detail-quantity"><button id="qty-decrease" aria-label="減少加入數量">−</button><input id="add-qty" type="number" min="1" max="999" value="1" aria-label="加入清單數量"><button id="qty-increase" aria-label="增加加入數量">＋</button></div><button class="add-current" id="add-current">${CART_ICON} 加入清單</button></div><div class="in-cart-status" id="in-cart-status"></div><div class="sku-row"><code class="sku">${safe(p.sku)}</code><button class="text-link" id="copy-sku">複製</button></div>
 <div class="torque-panel ${known?'':'unknown'} ${standard?'standard-panel':''}">${torqueBadges(p)}<strong class="${known&&!p.torqueCases?.length?'':'text-amount'}">${amount}</strong>${cases}<p>${safe(p.torqueName)}${p.torqueName&&p.torqueNote?'：':''}${safe(p.torqueNote)}</p>${standard?`<div class="standard-match">對應：${safe(p.torqueName)}${Number(p.torquePage)>0?'<br>'+safe(docLabel('service',p.torquePage)):''}</div>`:''}</div>
 <div class="source-actions"><button class="chip" id="back-to-diagram">回到分解圖 ↑</button><button class="chip" id="to-part-page">分解圖原頁面 p.${p.sourcePage}</button>${sources.filter(x=>x.kind==='service').map(x=>`<button class="chip" data-sref="${x.page}" data-skind="${x.kind}">維修手冊 p.${x.page}</button>`).join('')}${procedurePage()?'<button class="chip" id="to-service-page">維修圖解 ↗</button>':''}${p.isFastener||standard?'<button class="chip" id="view-standard-table">原廠通用表</button>':''}${related}</div>
 ${other?`<details class="original-info"><summary>其他列載料號</summary>${other}<p>選料前請核對原頁適用條件。</p></details>`:''}${p.alternatives?.length?`<label class="variant-select-label">清單料號<select id="add-sku" aria-label="選擇加入清單的料號">${partSkuOptions(p)}</select></label>`:''}
 <details class="note-area"><summary>我的維修備註</summary><textarea id="my-note" placeholder="記錄替換料件、拆裝心得或待辦事項…">${safe(notes[key]||'')}</textarea><div class="note-save" id="note-state">備註保存在此瀏覽器，可從「匯出備份」帶走。</div></details>`;
 $('#add-current').onclick=()=>addCart(activeGroup,p.n,clampQty($('#add-qty').value),$('#add-sku')?.value||p.sku);
 $('#qty-decrease').onclick=()=>{$('#add-qty').value=clampQty(+( $('#add-qty').value)-1)};
 $('#qty-increase').onclick=()=>{$('#add-qty').value=clampQty(+( $('#add-qty').value)+1)};
 $('#add-qty').onchange=e=>e.target.value=clampQty(e.target.value);
 if($('#add-sku'))$('#add-sku').onchange=updateCartUI;updateCartUI();
 $('#back-to-diagram').onclick=()=>{setView('diagram');requestAnimationFrame(()=>$('#viewer').scrollIntoView({block:'center',behavior:'instant'}))};
 $('#to-part-page').onclick=()=>setView('parts',p.sourcePage);
 $$('[data-sref]').forEach(b=>b.onclick=()=>setView(b.dataset.skind==='parts'?'parts':'service',+b.dataset.sref,true));
 $$('[data-case-page]').forEach(b=>b.onclick=()=>{const page=Number(b.dataset.casePage);const d=part()?.procedureDocument;const local=!!(d&&!d.external&&!d.unavailable&&d.imageDir&&(Array.isArray(d.sourcePages)?d.sourcePages.map(Number).includes(page):page>0&&page<=Number(d.pages)));setView('service',page,!local)});
 if($('#to-service-page'))$('#to-service-page').onclick=()=>setView('service',procedurePage());
 if($('#view-standard-table'))$('#view-standard-table').onclick=()=>showStandardTable(p.standardRuleId||'');
 $$('[data-relgroup]').forEach(b=>b.onclick=()=>openGroup(b.dataset.relgroup,+b.dataset.relpart));
 $$('[data-altpage]').forEach(b=>b.onclick=()=>setView('parts',+b.dataset.altpage));
 $('#my-note').oninput=e=>{const result=saveStoreEntry('ct125_notes',key,e.target.value);notes=result.data;$('#note-state').textContent=result.ok?'已儲存到此瀏覽器':'尚未儲存，內容仍保留在此頁；請匯出備份。'};
 $('#copy-sku').onclick=async()=>{try{if(!navigator.clipboard)throw new Error();await navigator.clipboard.writeText(p.sku);toast('已複製料號')}catch{const t=document.createElement('textarea');t.value=p.sku;t.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(t);t.select();let ok=false;try{ok=document.execCommand('copy')}catch{}t.remove();toast(ok?'已複製料號':'請選取上方料號文字後複製。')}};
}

function restorePartTools(){const home=$('#part-tools-home'),detail=$('#part-detail');if(home&&detail&&detail.parentElement!==home)home.append(detail);}
function showModal(title,body){restorePartTools();if(!$('#cart-overlay').hidden)closeCart(false);modalReturn=document.activeElement;$('#modal-title').textContent=title;$('#modal-body').innerHTML=body;$('#modal').classList.add('show');document.body.style.overflow='hidden';$('#modal-close').focus()}
function closeModal(){restorePartTools();$('#modal').classList.remove('show');document.body.style.overflow='';modalReturn?.focus()}
function standardTableHtml(selected=''){
 return `<div class="standard-table-wrap"><table class="standard-table"><thead><tr><th>原廠通用類別</th><th>扭力 N·m</th></tr></thead><tbody>${(CATALOG.standardTorques||[]).map(r=>`<tr class="${r.id===selected?'matched':''}"><td>${safe(r.label)}<small>${safe(r.original)}</small></td><td><b>${r.torque}</b></td></tr>`).join('')}</tbody></table></div>`;
}
function showStandardTable(selected=''){
 const source=CATALOG.standardTorques?.[0],sourcePage=source?.page||0;
 showModal('原廠通用扭力',`<p class="modal-text"><b>專用值優先；沒有專用值，才依種類與螺紋直徑套用本表。</b><br>螺紋直徑不是扳手尺寸。${source?.url?'數值來源：'+safe(source.sourceTitle):sourcePage?'數值來源：'+safe(docLabel('service',sourcePage)):'本型號通用表尚未確認'}。</p>${standardTableHtml(selected)}<p class="modal-text">${safe(CATALOG.torquePolicy.limits)} 原廠另訂裝配程序的項目，仍依該程序處理。</p>${sourcePage?`<button class="small-btn primary" id="standard-source">查看原廠表 · PDF p.${sourcePage} ↗</button>`:''}`);
 if($('#standard-source'))$('#standard-source').onclick=()=>{if(source?.url){window.open(assetURL(source.url),'_blank','noopener,noreferrer');return}closeModal();setView('service',sourcePage,true);scrollWorkspace();revealSelected(true)};
}
function showTorque(){
 const records=groups.flatMap(g=>g.parts.filter(p=>p.isFastener||hasTorque(p)||p.torqueStatus==='procedure').map(p=>({g,p})));
 const count=k=>records.filter(({p})=>hasTorque(p)&&torquePresentationKinds(p).includes(k)).length;
 showModal('扭力速查',`<p class="modal-text"><b>${count('specified')} 項專用扭力 · ${count('standard')} 項本田原廠通用扭力</b><br>同一零件含不同鎖點時，依各位置顯示；每列均可回到對應零件。</p><div class="torque-filter-row"><input class="modal-search" id="torque-filter" placeholder="搜尋部位、零件、數值、料號" aria-label="搜尋扭力"><select id="torque-basis-filter" aria-label="篩選扭力來源"><option value="all">全部</option><option value="specified">專用扭力</option><option value="standard">本田原廠通用扭力</option></select><button class="small-btn" id="torque-standards">通用表</button></div><div id="torque-list"></div>`);
 const render=()=>{const q=$('#torque-filter').value.toLowerCase(),basis=$('#torque-basis-filter').value;const matches=records.filter(({g,p})=>(basis==='all'||torquePresentationKinds(p).includes(basis))&&[g.title,g.id,torqueSearchText(p)].join(' ').toLowerCase().includes(q));
 $('#torque-list').innerHTML=matches.map(({g,p})=>`<button class="torque-row" data-tgroup="${g.id}" data-tpart="${p.n}"><b>${safe(groupTitle(g))}<small>${g.id} · #${p.n}</small></b><span>${safe(p.name)}${torqueBadges(p)}</span><strong>${safe(torqueText(p))}<small>${p.torqueExternalSources?.length?'維修文件見零件備註':p.torquePage?'維修原頁 p.'+p.torquePage:'查看配對緊固件'}</small></strong></button>`).join('')||'<p class="modal-text">沒有符合條件的項目。</p>';
 $$('[data-tgroup]').forEach(b=>b.onclick=()=>{closeModal();openGroup(b.dataset.tgroup,+b.dataset.tpart);scrollWorkspace();revealSelected(true)})};
 render();$('#torque-filter').oninput=render;$('#torque-basis-filter').onchange=render;$('#torque-standards').onclick=()=>showStandardTable();
}

function showDocs(){
 showModal('原廠手冊',`<p class="modal-text">已收錄的原廠資料。離線文件可翻頁、放大與下載；線上手冊由原頁連結查閱。</p><div class="doc-options"><button class="doc-option" data-doc-kind="parts"><b>零件目錄 ↗</b><span>${CATALOG.documents.parts.pages} 頁 · 分解圖、料號、數量與索引。</span></button><button class="doc-option" data-doc-kind="service"><b>維修手冊 ↗</b><span>${CATALOG.documents.service.unavailable?(CATALOG.documents.service.unavailableText||'完整本文尚未收錄 · 授權出版資訊'):CATALOG.documents.service.pages+' 頁 · '+(CATALOG.documents.service.external?'線上原頁查閱':'規格、扭力、拆裝圖解與電路圖。')}</span></button></div><p class="modal-text">部分共通作業需配合原廠基礎手冊。個別零件的適用性與完整施工條件，以原頁為準。</p>${CATALOG.documents.service.unavailable?'':'<div class="source-actions"><button class="chip" id="wiring-open">全車線路圖</button><button class="chip" id="schedule-open">保養週期表</button></div>'}`);
 $$('[data-doc-kind]').forEach(b=>b.onclick=()=>{const k=b.dataset.docKind;closeModal();openDocumentReader(k,1)});
 if($('#wiring-open'))$('#wiring-open').onclick=()=>{closeModal();openDocumentReader('service',CATALOG.quickPages?.wiring||1,serviceEvidenceDocument(CATALOG.quickPages?.wiring||1))};
 if($('#schedule-open'))$('#schedule-open').onclick=()=>{closeModal();openDocumentReader('service',CATALOG.quickPages?.schedule||1,serviceEvidenceDocument(CATALOG.quickPages?.schedule||1))};
}
function showFavorites(){openCart()}

function showSettings(){
 showModal('設定與備份',`<p class="backup-model">${safe(profileLabel)}</p><p class="modal-text">此型號的零件清單、數量、維修備註與圖上位置，保存在目前的瀏覽器。換裝置時請匯出備份。</p><div class="settings-actions"><button class="small-btn primary" id="export-settings">匯出備份</button><label class="small-btn" for="import-settings">匯入備份</label><input type="file" id="import-settings" accept="application/json,.json" hidden></div><p class="modal-text">支援匯入舊版收藏：每筆收藏會加入清單 1 件，原有備註與位置不變。重複匯入不累加數量。</p><p class="modal-text" id="settings-result" role="status"></p>`);
 $('#export-settings').onclick=()=>{downloadBlob(new Blob([JSON.stringify({schema:'moto-workshop-settings-1',vehicleId:MANUAL_CONTEXT.vehicleId,variantId:MANUAL_CONTEXT.variantId,editionId:MANUAL_CONTEXT.editionId||null,vehicleName:MANUAL_CONTEXT.vehicleName,variantName:MANUAL_CONTEXT.variantName,cart,notes,pins:pinEdits},null,2)],{type:'application/json'}),MANUAL_CONTEXT.vehicleName+'_'+MANUAL_CONTEXT.variantName+'_零件清單與維修筆記.json');$('#settings-result').textContent='備份已匯出。'};
 $('#import-settings').onchange=async e=>{const f=e.target.files[0];if(!f)return;try{
 if(f.size>2e6)throw new Error('檔案過大');const x=JSON.parse(await f.text());if(!['ct125-settings-1','ct125-settings-2','moto-workshop-settings-1'].includes(x.schema))throw new Error('不是可辨識的手冊備份');
 if(x.schema==='moto-workshop-settings-1'){
  if((x.editionId||null)!==(MANUAL_CONTEXT.editionId||null))throw new Error('備份的車台範圍不同，請切換至對應車台範圍');
  if(x.vehicleId!==MANUAL_CONTEXT.vehicleId||x.variantId!==MANUAL_CONTEXT.variantId)throw new Error('備份的車種或型號不同，請先切換到 '+String(x.vehicleName||x.vehicleId)+' / '+String(x.variantName||x.variantId));
 }else if(MANUAL_CONTEXT.vehicleId!=='honda-ct125'||MANUAL_CONTEXT.variantId!=='ja55')throw new Error('舊 CT125 備份只能匯入 JA55');
 cart=latestCart();notes=latestStore('ct125_notes');pinEdits=latestStore('ct125_pins');
 const valid=k=>{if(typeof k!=='string')return false;const[id,n]=k.split(':');return groupById[id]?.parts.some(p=>p.n===+n)};
 if(x.schema==='ct125-settings-1')for(const[k,v]of Object.entries(x.saved||{}))if(valid(k)&&v===true){const[id,n]=k.split(':'),p=groupById[id].parts.find(p=>p.n===+n);const key=cartKey(id,+n,p.sku);if(!cart[key])cart[key]={group:id,n:+n,sku:p.sku,qty:1};}
 for(const item of Object.values(x.cart||{})){const good=validateCartItem(item);if(good)cart[cartKey(good.group,good.n,good.sku)]=good;}
 for(const[k,v]of Object.entries(x.notes||{}))if(valid(k)&&typeof v==='string')notes[k]=v.slice(0,20000);
 for(const[k,v]of Object.entries(x.pins||{}))if(valid(k)&&v&&Number.isFinite(v.x)&&Number.isFinite(v.y)&&v.x>=0&&v.x<=100&&v.y>=0&&v.y<=100)pinEdits[k]={x:v.x,y:v.y};
  const stored=[saveStore('ct125_cart_v2',cart),saveStore('ct125_notes',notes),saveStore('ct125_pins',pinEdits)];renderAll();updateCartUI();$('#settings-result').textContent=stored.every(Boolean)?'已匯入清單、數量、備註與圖面位置。':'部分內容無法永久儲存，請保留此頁並先匯出備份。';
 }catch(err){$('#settings-result').textContent='無法匯入：'+err.message}};
}

function fullViewer(){
 const v=pageInfo();if(!v.page)return;
 if(activeView!=='diagram') {openDocumentReader(v.kind,v.page,v.document);return;}
 const g=group();
 const hp=getPins().map(h=>{const p=g.parts.find(p=>p.n===h.n);return `<button class="diagram-point ${h.n===activePart?'active':''}" style="left:${h.x}%;top:${h.y}%" data-full-pin="${h.n}" aria-label="零件 ${h.n} ${safe(p.name)}">${h.n}</button>`}).join('');
 showModal(selectedModuleTitle(g)+' · 放大分解圖',`<div class="full-controls" style="flex-wrap:wrap;align-items:center"><button class="small-btn primary" id="full-return">回到選取零件 ↗</button><div class="full-zoom-controls" role="group" aria-label="分解圖縮放" style="display:flex;gap:6px;align-items:center;white-space:nowrap;margin-left:auto"><button class="small-btn" type="button" id="full-minus" aria-label="縮小分解圖">−</button><button class="small-btn" type="button" id="full-fit" aria-label="分解圖適合畫面">適合</button><button class="small-btn" type="button" id="full-plus" aria-label="放大分解圖">＋</button><span id="full-scale-label" style="min-width:35px;text-align:right;font-size:11px;font-variant-numeric:tabular-nums" aria-live="polite">100%</span></div></div><div class="full-image-wrap"><div class="full-artwork" id="full-artwork"><img id="full-image" src="${safe(assetURL(v.src))}" alt="${safe(g.title)}分解圖">${hp}</div></div><div class="full-selected" id="full-selected" aria-live="polite"></div><div class="number-grid full-number-grid">${g.parts.map(p=>`<button class="number-chip ${p.n===activePart?'active':''}" data-full-index="${p.n}" aria-label="零件${p.n}">${p.n}</button>`).join('')}</div>`);
 const select=n=>{
  choosePart(n,false);const p=part();
  $('#full-selected').innerHTML=`<div class="full-selected-info"><b>#${p.n} ${safe(p.name)}</b><span>${safe(p.sku)}</span><span class="full-selected-torque">扭力值：${safe(torqueText(p))}${p.torqueStatus!=='not-applicable'?' · '+safe(torqueBasis(p)):''}</span></div><div class="full-selected-actions"><button class="small-btn" id="full-copy-sku" aria-label="複製料號 ${safe(p.sku)}">複製料號</button><button class="small-btn primary" id="full-add-cart" aria-label="將零件 ${p.n} ${safe(p.name)} 加入清單">${CART_ICON} 加入清單</button></div><small id="full-cart-status" class="full-cart-status"></small>`;
  $('#full-copy-sku').onclick=e=>copySkuText(p.sku,e.currentTarget);
  $('#full-add-cart').onclick=()=>addCart(g.id,p.n);
  updateFullViewerCartUI();
  $$('[data-full-pin],[data-full-index]').forEach(b=>{const on=+(b.dataset.fullPin||b.dataset.fullIndex)===n;b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)});
 };
 $$('[data-full-pin]').forEach(b=>b.onclick=()=>select(+b.dataset.fullPin));$$('[data-full-index]').forEach(b=>b.onclick=()=>select(+b.dataset.fullIndex));
 const wrap=$('.full-image-wrap'),art=$('#full-artwork');
 let diagramScale=1,diagramPinch=null,diagramPan=null;
 wrap.style.touchAction='pan-x pan-y';
 const fitDiagram=scale=>{diagramScale=Math.max(.75,Math.min(4,scale));art.classList.remove('enlarged');art.style.width=Math.round(wrap.clientWidth*diagramScale)+'px';$('#full-scale-label').textContent=Math.round(diagramScale*100)+'%';$('#full-minus').disabled=diagramScale<=.75;$('#full-plus').disabled=diagramScale>=4};
 const zoomDiagram=delta=>{diagramPinch=null;diagramPan=null;const r=wrap.getBoundingClientRect(),before=art.getBoundingClientRect(),x=r.left+wrap.clientWidth/2,y=r.top+wrap.clientHeight/2,nx=(x-before.left)/before.width,ny=(y-before.top)/before.height;fitDiagram(Math.round((diagramScale+delta)*100)/100);const after=art.getBoundingClientRect();wrap.scrollLeft+=after.left+nx*after.width-x;wrap.scrollTop+=after.top+ny*after.height-y};
 $('#full-minus').onclick=()=>zoomDiagram(-.25);$('#full-plus').onclick=()=>zoomDiagram(.25);$('#full-fit').onclick=()=>{diagramPinch=null;diagramPan=null;fitDiagram(1);wrap.scrollTo(0,0)};
 const startPinch=touches=>{const a=touches[0],b=touches[1],r=art.getBoundingClientRect();diagramPinch={ids:[a.identifier,b.identifier],distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)),scale:diagramScale,nx:((a.clientX+b.clientX)/2-r.left)/r.width,ny:((a.clientY+b.clientY)/2-r.top)/r.height};diagramPan=null};
 wrap.addEventListener('touchstart',e=>{if(e.touches.length>=2){startPinch(e.touches);e.preventDefault()}},{passive:false});
 wrap.addEventListener('touchmove',e=>{
  if(e.touches.length>=2){if(!diagramPinch)startPinch(e.touches);let a=Array.from(e.touches).find(t=>t.identifier===diagramPinch.ids[0]),b=Array.from(e.touches).find(t=>t.identifier===diagramPinch.ids[1]);if(!a||!b){startPinch(e.touches);a=e.touches[0];b=e.touches[1]}
   const s=diagramPinch;fitDiagram(s.scale*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/s.distance);const r=art.getBoundingClientRect();wrap.scrollLeft+=r.left+s.nx*r.width-(a.clientX+b.clientX)/2;wrap.scrollTop+=r.top+s.ny*r.height-(a.clientY+b.clientY)/2;e.preventDefault();
  }else if(e.touches.length===1&&diagramPan){const t=e.touches[0];wrap.scrollLeft+=diagramPan.x-t.clientX;wrap.scrollTop+=diagramPan.y-t.clientY;diagramPan={x:t.clientX,y:t.clientY};e.preventDefault()}
 },{passive:false});
 wrap.addEventListener('touchend',e=>{if(e.touches.length>=2)startPinch(e.touches);else if(e.touches.length===1&&(diagramPinch||diagramPan)){const t=e.touches[0];diagramPinch=null;diagramPan={x:t.clientX,y:t.clientY}}else{diagramPinch=null;diagramPan=null}});
 wrap.addEventListener('touchcancel',()=>{diagramPinch=null;diagramPan=null});

 $('#full-return').onclick=()=>{closeModal();revealSelected(true)};select(activePart);
}
function normalized(t){return String(t??'').normalize('NFKC').toLowerCase().replace(/左邊|左邊的/g,'左側').replace(/右邊|右邊的/g,'右側').replace(/外殼/g,'車殼').replace(/[·・／/]/g,' ')}
function searchAll(q){q=normalized(q).trim();if(!q)return[];const terms=q.split(/\s+/),hit=t=>terms.every(w=>normalized(t).includes(w));let out=[];
 for(const g of groups){
  if(hit([g.id,g.title,g.displayTitle||'',g.original,...(g.aliases||[])].join(' ')))out.push({g,p:null});
  for(const p of g.parts){if(hit([p.n,p.name,p.original,p.sku,...(p.aliases||[]),torqueText(p),torqueBasis(p),p.torqueName,...(p.torqueCases||[]).map(c=>c.label+' '+c.torque),...(p.alternatives||[]).map(a=>a.sku)].join(' ')))out.push({g,p})}
 }
 return out.sort((a,b)=>(a.p?1:0)-(b.p?1:0));
}
function openSearchItem(item){if(!item)return;const{g,p}=item;openGroup(g.id,p?.n);$('#global-results').classList.remove('visible');$('#global-search').value='';scrollWorkspace();revealSelected(true);}
function showSearch(q){
 const el=$('#global-results');if(!q.trim()){el.classList.remove('visible');return}const records=searchAll(q);
 el.innerHTML=(records.length?records.slice(0,10).map(({g,p},i)=>`<button class="suggest" data-search-result="${i}"><strong>${safe(p?p.name:groupTitle(g))}</strong><span>${safe(zoneNames[g.assembly])} / ${safe(g.title)} · ${safe(p?'#'+p.n+' '+p.sku:g.id)}</span></button>`).join(''):'<div class="empty">沒有符合的項目。可開啟「全部圖組」按總成瀏覽。</div>')+`<button class="search-all-link" id="show-all-search">查看全部結果（${records.length}） ↗</button>`;
 el.classList.add('visible');$$('[data-search-result]').forEach(b=>b.onclick=()=>openSearchItem(records[+b.dataset.searchResult]));
 $('#show-all-search').onclick=()=>showAllSearch(q);
}
function showAllSearch(q){
 $('#global-results').classList.remove('visible');showModal('搜尋全部圖組與零件',`<input class="modal-search" id="full-search" aria-label="搜尋全部零件" value="${safe(q)}"><p class="modal-text" id="full-search-count"></p><div id="full-search-list"></div>`);
 const render=()=>{const records=searchAll($('#full-search').value);$('#full-search-count').textContent='找到 '+records.length+' 個結果（不受目前總成或緊固件篩選限制）';$('#full-search-list').innerHTML=records.map(({g,p},i)=>`<button class="suggest" data-full-search="${i}"><strong>${safe(p?p.name:groupTitle(g))}</strong><span>${safe(zoneNames[g.assembly])} / ${safe(g.title)} · ${safe(p?'#'+p.n+' '+p.sku:g.id)}</span></button>`).join('');$$('[data-full-search]').forEach(b=>b.onclick=()=>{closeModal();openSearchItem(records[+b.dataset.fullSearch])})};render();$('#full-search').oninput=render;
}
function showAllGroups(){
 showModal('全部圖組',`<p class="modal-text">依原廠目錄逐組整理，共 ${groups.length} 組。每組只有一個主要總成，不再分散到車身前中後段。</p><input class="modal-search" id="group-index-filter" placeholder="找圖組，例如：車殼、變速、排氣" aria-label="篩選全部圖組"><div id="group-index"></div>`);
 const render=()=>{const q=normalized($('#group-index-filter').value).trim();$('#group-index').innerHTML=assemblies.map(a=>{const list=gOrder[a.id].map(id=>groupById[id]).filter(g=>!q||normalized([g.id,g.title,g.displayTitle||'',g.original,...(g.aliases||[])].join(' ')).includes(q));if(!list.length)return'';return `<section class="index-assembly"><h4>${safe(a.name)} <small>${list.length} 組</small></h4><div class="index-grid">${list.map(g=>`<button class="index-item" data-index-group="${g.id}"><span>${safe(groupTitle(g))}</span><small>${g.id} · ${g.parts.length} 個編號</small></button>`).join('')}</div></section>`}).join('')||'<div class="empty">沒有符合的圖組。</div>';$$('[data-index-group]').forEach(b=>b.onclick=()=>{closeModal();openGroup(b.dataset.indexGroup);scrollWorkspace();revealSelected(false)})};render();$('#group-index-filter').oninput=render;
}
function changeZoom(delta){zoom=Math.min(5,Math.max(.7,Math.round((zoom+delta)*100)/100));if(zoom<=1)pan={x:0,y:0};applyTransform()}
function stepPage(delta){const v=pageInfo();pageOverride=selectDocumentPage(v.document,v.page,delta);resetZoom();renderViewer()}
// All pointer coordinates are relative to the original artwork, including pan/zoom.
let dragging=null,moved=false;
$('#viewer-content').addEventListener('pointerdown',e=>{if(e.target.closest('button')||!$('#artwork'))return;if(zoom<=1&&!editing)return;dragging={x:e.clientX,y:e.clientY,panX:pan.x,panY:pan.y};moved=false;e.currentTarget.setPointerCapture(e.pointerId)});
$('#viewer-content').addEventListener('pointermove',e=>{if(!dragging)return;const dx=e.clientX-dragging.x,dy=e.clientY-dragging.y;if(Math.abs(dx)+Math.abs(dy)>4)moved=true;if(!editing&&zoom>1){pan={x:dragging.panX+dx,y:dragging.panY+dy};applyTransform()}});
$('#viewer-content').addEventListener('pointerup',e=>{if(editing&&activeView==='diagram'&&!moved&&!e.target.closest('button')&&part()) {const r=$('#artwork')?.getBoundingClientRect();if(r){const x=(e.clientX-r.left)/r.width*100,y=(e.clientY-r.top)/r.height*100;if(x>=0&&x<=100&&y>=0&&y<=100){const result=saveStoreEntry('ct125_pins',partKey(activeGroup,activePart),{x,y});pinEdits=result.data;renderViewer();if(result.ok)toast('編號 '+activePart+' 的位置已儲存')}}}dragging=null});
$('#viewer-content').addEventListener('pointercancel',()=>dragging=null);
$('#viewer').addEventListener('wheel',e=>{if(e.ctrlKey){e.preventDefault();changeZoom(e.deltaY>0?-.15:.15)}},{passive:false});
$('#edit-pins').onclick=()=>{editing=!editing;renderViewer()};
$('#assembly-select').onchange=e=>enterZone(e.target.value,false);$('#all-groups').onclick=showAllGroups;
$$('[data-zone]').forEach(b=>b.onclick=()=>enterZone(b.dataset.zone));$$('[data-location]').forEach(b=>b.onclick=()=>enterLocation(b.dataset.location));$('#hero-browse').onclick=showAllGroups;$('#hero-cart').onclick=openCart;$('#parts-cart-open').onclick=openCart;$$('[data-view]').forEach(b=>b.onclick=()=>setView(b.dataset.view));
$('#part-filter').oninput=renderPartList;$('#fast-only').onchange=e=>{onlyFasteners=e.target.checked;renderPartList()};
$('#zoom-out').onclick=()=>changeZoom(-.25);$('#zoom-in').onclick=()=>changeZoom(.25);$('#zoom-reset').onclick=()=>{resetZoom();applyTransform()};$('#zoom-full').onclick=fullViewer;$('#viewer-open-pdf').onclick=()=>{const v=pageInfo();openDocumentReader(v.kind,v.page,v.document)};
$('#page-prev').onclick=()=>stepPage(-1);$('#page-next').onclick=()=>stepPage(1);$('#page-number').onchange=e=>{const v=pageInfo();pageOverride=selectDocumentPage(v.document,parseInt(e.target.value,10));resetZoom();renderViewer()};
['torque-open','jump-torque'].forEach(id=>$('#'+id).onclick=showTorque);['favorite-open'].forEach(id=>$('#'+id).onclick=showFavorites);$('#settings-open').onclick=showSettings;
$('#modal-close').onclick=closeModal;$('#modal').onclick=e=>{if(e.target===$('#modal'))closeModal()};
$('#global-search').oninput=e=>showSearch(e.target.value);document.addEventListener('click',e=>{if(!e.target.closest('.search-box'))$('#global-results').classList.remove('visible')});
$$('[data-specpage]').forEach(b=>b.onclick=()=>{setView('service',+b.dataset.specpage,true);scrollWorkspace();revealSelected(true)});
let resizeTimer;window.addEventListener('resize',()=>{clearTimeout(resizeTimer);resizeTimer=setTimeout(()=>{if(window.matchMedia('(max-width:700px)').matches&&editing){editing=false;renderViewer()}else{fitArtwork();updateViewerHelp()}},80)});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('#document-reader').hidden){return}if(e.key==='Escape'){closeModal();$('#global-results').classList.remove('visible');if(editing){editing=false;renderViewer()}}if(e.key==='Enter'&&document.activeElement===$('#global-search')){$('#global-results button')?.click()}if(e.key==='Tab'&&$('#modal').classList.contains('show')){const focus=$$('#modal button:not([disabled]),#modal a[href],#modal input:not([hidden]),#modal textarea,#modal select');const first=focus[0],last=focus[focus.length-1];if(e.shiftKey&&document.activeElement===first){last?.focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===last){first?.focus();e.preventDefault()}}});

try{const h=new URLSearchParams(location.hash.slice(1));if(groupById[h.get('g')]){activeGroup=h.get('g');groupManualSelected=!h.has('p');activeZone=groupById[activeGroup].assembly;activePart=group().parts.find(p=>p.n===+h.get('p'))?.n||defaultPartNumber(group());{const restoredLoc=({front:'cockpit',intake:'engine'}[h.get('loc')]||h.get('loc'));if(locationById[restoredLoc]?.groups.includes(activeGroup))activeLocation=restoredLoc}steeringBranch=restoreSteeringBranch(h)}}catch{}
initCart();renderAll();revealSelected(false);revealModule();


// In-page reader uses the exact packaged page images, so navigation works even
// where the browser has no embedded PDF plug-in. Original PDFs remain available.
let readerState={kind:'service',page:1,zoom:1},readerReturn=null,readerBaseWidth=0;
function fitReader(){
 const image=$('#reader-image'),canvas=$('#reader-canvas');
 if(!image.naturalWidth||$('#document-reader').hidden)return;
 const pad=innerWidth<701?24:48;
 readerBaseWidth=readerState.kind==='service'?Math.min(image.naturalWidth,Math.max(200,canvas.clientWidth-pad)):Math.min(image.naturalWidth,Math.max(200,canvas.clientWidth-pad),Math.max(200,canvas.clientHeight-pad)*image.naturalWidth/image.naturalHeight);
 image.style.width=Math.round(readerBaseWidth*readerState.zoom)+'px';image.style.height='auto';
 $('#reader-scale-label').textContent=Math.round(readerState.zoom*100)+'%';canvas.classList.toggle('zoomed',readerState.zoom>1);
}
function renderReader(){resetReaderTouch();
 const {kind,page}=readerState,doc=readerState.document||CATALOG.documents[kind],total=doc.pages;
 $('#reader-title').textContent=doc.commonProcedure?doc.title:(kind==='parts'?'零件目錄':'維修手冊');
 $('#reader-to-workspace').hidden=!!doc.commonProcedure;
 renderProcedureVideoLinks(kind==='service'?doc:null,page,true);
 renderClutchGearNote(kind==='service'?doc:null,page,true);
 renderManualErratum(kind==='service'?doc:null,page,true);
 let noticeBox=$('#reader-procedure-notice');
 if(!noticeBox){noticeBox=document.createElement('p');noticeBox.id='reader-procedure-notice';noticeBox.className='viewer-help';noticeBox.setAttribute('role','note');noticeBox.style.cssText='margin:0;padding:8px 16px';const canvas=$('#reader-canvas');canvas.parentNode.insertBefore(noticeBox,canvas);}
 const notice=kind==='service'?documentPageNotice(doc,page,true):'';noticeBox.textContent=notice;noticeBox.hidden=!notice;
 $('#reader-page-label').textContent=docLabel(kind,page,doc);$('#reader-kind').value=kind;
 $('#reader-page').value=page;$('#reader-page').max=total;$('#reader-total').textContent='/ '+total;
 $('#reader-prev').disabled=selectDocumentPage(doc,page,-1)===page;$('#reader-next').disabled=selectDocumentPage(doc,page,1)===page;
 $('#reader-download').textContent=doc.pdfPageBySource?'下載繁中 PDF':'下載原始 PDF';
 const img=$('#reader-image');img.onload=fitReader;
 img.onerror=()=>toast('這一頁未能載入，請檢查連線或下載原始 PDF 查閱。');
 img.alt=(kind==='parts'?'零件目錄':'維修手冊')+' 第 '+page+' 頁';
 img.src=assetURL(pageImage(kind,page,doc));
 $('#reader-canvas').scrollTo(0,0);if(img.complete)fitReader();
 optionScrollProgress.schedule();
}
function openDocumentReader(kind,page=1,sourceDocument=null){
 const doc=sourceDocument||CATALOG.documents[kind];
 if(!doc?.commonProcedure)commonReaderOrigin=null;
 if(doc?.unavailable){const d=doc;showModal('維修手冊原頁面','<p class="modal-text">'+safe(d.unavailableText||'完整維修手冊尚未收錄，請核對已取得的來源資料。')+'</p><a class="primary-button" href="'+safe(d.path)+'" target="_blank" rel="noopener noreferrer">'+safe(d.linkLabel||'原廠手冊資訊 ↗')+'</a>');return;}
 if(doc?.external){showModal('維修手冊原頁面','<p class="modal-text">這份手冊以線上原頁查閱，目前尚未收錄完整離線 PDF。</p><a class="primary-button" href="'+safe(documentLink(kind,page,doc))+'" target="_blank" rel="noopener noreferrer">開啟維修手冊 p.'+(page||1)+' ↗</a>');return}
 readerReturn=document.activeElement;
 readerState={kind:kind==='parts'?'parts':'service',page:1,zoom:1,document:doc};
 readerState.page=selectDocumentPage(doc,page);
 $('#document-reader').hidden=false;document.body.style.overflow='hidden';
 renderReader();$('#reader-close').focus();
}
function closeDocumentReader(){resetReaderTouch();commonReaderOrigin=null;
 $('#document-reader').hidden=true;document.body.style.overflow=$('#modal').classList.contains('show')?'hidden':'';
 readerReturn?.focus();
}
function readerTurn(delta){readerState.page=selectDocumentPage(readerState.document||CATALOG.documents[readerState.kind],readerState.page,delta);renderReader()}
function readerZoom(delta){readerState.zoom=Math.max(.75,Math.min(4,Math.round((readerState.zoom+delta)*100)/100));fitReader()}
$('#reader-close').onclick=closeDocumentReader;$('#reader-prev').onclick=()=>readerTurn(-1);$('#reader-next').onclick=()=>readerTurn(1);
$('#reader-page').onchange=e=>{readerState.page=selectDocumentPage(readerState.document||CATALOG.documents[readerState.kind],parseInt(e.target.value,10));renderReader()};
$('#reader-kind').onchange=e=>{const kind=e.target.value;closeDocumentReader();openDocumentReader(kind,1)};
$('#reader-minus').onclick=()=>readerZoom(-.25);$('#reader-plus').onclick=()=>readerZoom(.25);$('#reader-fit').onclick=()=>{resetReaderTouch();readerState.zoom=1;readerState.fitToWidth=true;fitReader();$('#reader-canvas').scrollTo(0,0)};
$('#reader-download').onclick=()=>{
 const a=document.createElement('a');a.href=assetURL((readerState.document||CATALOG.documents[readerState.kind]).path);
 const source=readerState.document||CATALOG.documents[readerState.kind];a.download=(source.referenceOnly||(readerState.kind==='service'&&source.path!==CATALOG.documents.service.path))?source.path.split('/').pop():MANUAL_CONTEXT.vehicleName+'_'+MANUAL_CONTEXT.variantName+(readerState.kind==='parts'?'_Parts_Catalog.pdf':'_Service_Manual.pdf');
 document.body.appendChild(a);a.click();a.remove();
};
$('#reader-to-workspace').onclick=()=>{const {kind,page,document}=readerState;closeDocumentReader();setView(kind==='parts'?'parts':'service',page,(document===CATALOG.documents.service||document===CATALOG.documents.service?.originalReference));scrollWorkspace();revealSelected(true)};
// Expanded reader: preserve the document point beneath the two-finger midpoint.
let readerPinch=null,readerTouchPan=null;
const readerTouchCanvas=$('#reader-canvas');
function resetReaderTouch(){readerPinch=null;readerTouchPan=null}
function beginReaderPinch(touches){
 const a=touches[0],b=touches[1],r=$('#reader-image').getBoundingClientRect();
 const x=(a.clientX+b.clientX)/2,y=(a.clientY+b.clientY)/2;
 readerPinch={ids:[a.identifier,b.identifier],distance:Math.max(1,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)),zoom:readerState.zoom,nx:(x-r.left)/r.width,ny:(y-r.top)/r.height};readerTouchPan=null;
}
readerTouchCanvas.addEventListener('touchstart',e=>{
 if(e.touches.length>=2&&$('#reader-image').naturalWidth){beginReaderPinch(e.touches);e.preventDefault()}
},{passive:false});
readerTouchCanvas.addEventListener('touchmove',e=>{
 if(e.touches.length>=2){
  if(!readerPinch)beginReaderPinch(e.touches);
  let a=Array.from(e.touches).find(t=>t.identifier===readerPinch.ids[0]),b=Array.from(e.touches).find(t=>t.identifier===readerPinch.ids[1]);
  if(!a||!b){beginReaderPinch(e.touches);a=e.touches[0];b=e.touches[1]}
  const s=readerPinch,x=(a.clientX+b.clientX)/2,y=(a.clientY+b.clientY)/2;
  readerState.zoom=Math.max(.75,Math.min(4,s.zoom*Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)/s.distance));fitReader();
  const r=$('#reader-image').getBoundingClientRect();readerTouchCanvas.scrollLeft+=r.left+s.nx*r.width-x;readerTouchCanvas.scrollTop+=r.top+s.ny*r.height-y;e.preventDefault();
 }else if(e.touches.length===1&&readerTouchPan){
  const t=e.touches[0];readerTouchCanvas.scrollLeft+=readerTouchPan.x-t.clientX;readerTouchCanvas.scrollTop+=readerTouchPan.y-t.clientY;readerTouchPan={x:t.clientX,y:t.clientY};e.preventDefault();
 }
},{passive:false});
readerTouchCanvas.addEventListener('touchend',e=>{
 if(e.touches.length>=2){beginReaderPinch(e.touches)}
 else if(e.touches.length===1&&(readerPinch||readerTouchPan)){const t=e.touches[0];readerPinch=null;readerTouchPan={x:t.clientX,y:t.clientY}}
 else resetReaderTouch();
});
readerTouchCanvas.addEventListener('touchcancel',resetReaderTouch);
let readerDrag=null;
$('#reader-canvas').addEventListener('pointerdown',e=>{
 if(readerState.zoom<=1||e.pointerType!=='mouse'||e.button!==0)return;
 const c=e.currentTarget;readerDrag={x:e.clientX,y:e.clientY,left:c.scrollLeft,top:c.scrollTop};c.setPointerCapture(e.pointerId);c.classList.add('dragging');e.preventDefault();
});
$('#reader-canvas').addEventListener('pointermove',e=>{if(readerDrag){const c=e.currentTarget;c.scrollLeft=readerDrag.left-e.clientX+readerDrag.x;c.scrollTop=readerDrag.top-e.clientY+readerDrag.y}});
['pointerup','pointercancel'].forEach(ev=>$('#reader-canvas').addEventListener(ev,()=>{readerDrag=null;$('#reader-canvas').classList.remove('dragging')}));
window.addEventListener('resize',()=>{if(!$('#document-reader').hidden)fitReader()});
document.addEventListener('keydown',e=>{
 if($('#document-reader').hidden)return;
 if(e.key==='Escape'){e.preventDefault();closeDocumentReader();return}
 const inInput=/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName);
 if(!inInput){if(e.key==='ArrowLeft'){e.preventDefault();readerTurn(-1)}if(e.key==='ArrowRight'){e.preventDefault();readerTurn(1)}if(e.key==='+'||e.key==='=')readerZoom(.25);if(e.key==='-')readerZoom(-.25)}
 if(e.key==='Tab'){const focus=$$('#document-reader button:not([disabled]),#document-reader select,#document-reader input,#reader-canvas');const first=focus[0],last=focus.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus()}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus()}}
});
document.getElementById('boot-overlay')?.remove();
document.documentElement.dataset.manualReady='true';


// Local parts basket: no checkout, prices or network writes.
function clampQty(value){const n=Math.floor(Number(value));return Number.isFinite(n)?Math.max(1,Math.min(999,n)):1;}
function cartKey(g,n,sku){return g+':'+n+':'+sku;}
function validateCartItem(item){
 if(!item||typeof item!=='object')return null;
 const g=groupById[item.group];let p=g?.parts.find(p=>p.n===Number(item.n));
 // Original E/F F-7 source rows merged switch #2 into holder #7; keep old SKU-based cart entries usable.
 if(MANUAL_CONTEXT.vehicleId==='honda-msx'&&MANUAL_CONTEXT.variantId==='jc61'&&['e','f'].includes(MANUAL_CONTEXT.editionId)&&item.group==='F-7'&&Number(item.n)===7&&item.sku==='35100-K26-601')p=g?.parts.find(p=>p.n===2&&p.sku===item.sku);
 if(!p)return null;
 if(![p,...(p.alternatives||[])].some(v=>v.sku===item.sku))return null;
 return {group:g.id,n:p.n,sku:item.sku,qty:clampQty(item.qty)};
}
function initCart(){
 const clean={};for(const item of Object.values(cart)){const valid=validateCartItem(item);if(valid)clean[cartKey(valid.group,valid.n,valid.sku)]=valid;}cart=clean;
 let first=true;try{first=localStorage.getItem(storageKey('ct125_cart_v2'))===null}catch{}
 if(first){for(const [key,on] of Object.entries(saved)){if(on!==true)continue;const[id,n]=key.split(':'),p=groupById[id]?.parts.find(p=>p.n===+n);if(p)cart[cartKey(id,p.n,p.sku)]={group:id,n:p.n,sku:p.sku,qty:1};}saveStore('ct125_cart_v2',cart);}
 $('#cart-close').onclick=()=>closeCart();$('#cart-continue').onclick=()=>closeCart();
 $('#cart-overlay').onclick=e=>{if(e.target===$('#cart-overlay'))closeCart()};
 $('#cart-export').onclick=exportCart;$('#cart-copy').onclick=copyCart;
 $('#cart-clear').onclick=()=>{
  cart=latestCart();if(!Object.keys(cart).length)return;
  if(!cartClearArmed){cartClearArmed=true;$('#cart-clear').textContent='再按一次確認清空';return;}
  const before=cart;cart={};cartClearArmed=false;const ok=saveStore('ct125_cart_v2',cart);if(!ok)cart=before;renderCart();updateCartUI();if(ok)toast('零件清單已清空');
 };
 document.addEventListener('keydown',e=>{
  if($('#cart-overlay').hidden)return;
  if(e.key==='Escape'){e.preventDefault();closeCart();return;}
  if(e.key==='Tab'){
   const elems=$$('#cart-drawer button:not([disabled]),#cart-drawer input:not([disabled]),#cart-drawer a[href]').filter(el=>el.getClientRects().length);
   const first=elems[0],last=elems.at(-1);
   if(e.shiftKey&&document.activeElement===first){last?.focus();e.preventDefault()}else if(!e.shiftKey&&document.activeElement===last){first?.focus();e.preventDefault()}
  }
 });
}
function cartRecords(){return Object.entries(cart).map(([key,item])=>({key,item,g:groupById[item.group],p:groupById[item.group]?.parts.find(p=>p.n===item.n)})).filter(x=>x.g&&x.p);}
function updateFullViewerCartUI(){
 const button=$('#full-add-cart'),status=$('#full-cart-status'),p=part();
 if(!button||!status||!p)return;
 const qty=cart[cartKey(activeGroup,activePart,p.sku)]?.qty||0;
 status.textContent=qty?'清單已有 '+qty+' 件；每次加入 1 件':'每次加入 1 件';
 button.classList.toggle('in-basket',qty>0);button.title='將目前選取的零件加入清單，每次 1 件';
}
function updateCartUI(){
 const records=cartRecords(),total=records.reduce((sum,r)=>sum+r.item.qty,0);
 $$('[data-cart-count]').forEach(el=>{el.textContent=total;el.setAttribute('aria-label','清單共 '+total+' 件')});
 if($('#in-cart-status')&&part()){
  const sku=$('#add-sku')?.value||part().sku,selected=cart[cartKey(activeGroup,activePart,sku)];
  $('#in-cart-status').textContent=selected?'已加入清單 · '+selected.qty+' 件':'';
 }
 $$('[data-row-add]').forEach(button=>{const n=+button.dataset.rowAdd,qty=records.filter(r=>r.item.group===activeGroup&&r.item.n===n).reduce((sum,r)=>sum+r.item.qty,0);button.classList.toggle('in-basket',qty>0);const span=button.querySelector('span');if(span)span.textContent=qty?String(qty):'加入';button.title=qty?'清單已有 '+qty+' 件；點擊再加入 1 件':'加入清單';});
 updateFullViewerCartUI();
}
function addCart(id,n,quantity=1,sku=null){
 const g=groupById[id],p=g?.parts.find(p=>p.n===n);if(!p)return;
 const selected=sku||p.sku;if(![p,...(p.alternatives||[])].some(v=>v.sku===selected))return;
 cart=latestCart();const before=JSON.parse(JSON.stringify(cart));
 const key=cartKey(id,n,selected),old=cart[key]?.qty||0,qty=clampQty(old+clampQty(quantity));
 cart[key]={group:id,n,sku:selected,qty};if(!saveStore('ct125_cart_v2',cart)){cart=before;updateCartUI();return}updateCartUI();
 if(!$('#cart-overlay').hidden)renderCart();
 const trigger=$('#favorite-open');trigger.classList.remove('cart-bump');void trigger.offsetWidth;trigger.classList.add('cart-bump');
 toast(qty===old?'此項數量已達上限':p.name+' 已加入清單');
}
function openCart(){
 cart=latestCart();updateCartUI();
 if($('#modal').classList.contains('show'))closeModal();cartReturn=document.activeElement;cartClearArmed=false;
 $('#cart-overlay').hidden=false;document.body.style.overflow='hidden';renderCart();$('#cart-close').focus();
}
function closeCart(restore=true){
 $('#cart-overlay').hidden=true;document.body.style.overflow=$('#modal').classList.contains('show')||!$('#document-reader').hidden?'hidden':'';
 if(restore&&cartReturn?.isConnected)cartReturn.focus({preventScroll:true});
}
function renderCart(){
 const records=cartRecords(),total=records.reduce((sum,r)=>sum+r.item.qty,0);
 $('#cart-summary').textContent=profileLabel+(records.length?' · 本型號的備料清單':' · 尚未加入零件');
 $('#cart-kind-count').textContent=records.length+' 項零件';$('#cart-unit-count').textContent='共 '+total+' 件';
 $('#cart-clear').textContent='清空清單';cartClearArmed=false;
 $('#cart-export').disabled=!records.length;$('#cart-copy').disabled=!records.length;$('#cart-clear').disabled=!records.length;
 $('#cart-body').innerHTML=records.length?records.map(({key,item,g,p})=>`<article class="cart-item" data-cart-item="${safe(key)}">
  <div class="cart-item-art"><img src="${safe(assetURL(g.diagram))}" alt="${safe(groupTitle(g))}分解圖" loading="lazy"><span>#${p.n}</span></div>
  <div class="cart-item-info"><div class="cart-item-overline">${safe(g.id)} · ${safe(groupTitle(g))}</div><h3>${safe(p.name)}</h3><div class="cart-sku-line"><p class="cart-sku">${safe(item.sku)}</p><button class="text-link cart-copy-sku" data-cart-action="copy-sku" data-cart-key="${safe(key)}" aria-label="複製料號 ${safe(item.sku)}">複製料號</button></div><p class="cart-torque">扭力: ${safe(torqueText(p))}${hasTorque(p)?' · '+safe(torqueBasis(p)):''}</p>${partServiceNotes(p,true)}<div class="cart-item-controls"><div class="cart-stepper"><button data-cart-action="minus" data-cart-key="${safe(key)}" aria-label="減少 ${safe(p.name)} 數量" ${item.qty<=1?'disabled':''}>−</button><input type="number" min="1" max="999" inputmode="numeric" value="${item.qty}" data-cart-qty="${safe(key)}" aria-label="${safe(p.name)} 清單數量"><button data-cart-action="plus" data-cart-key="${safe(key)}" aria-label="增加 ${safe(p.name)} 數量" ${item.qty>=999?'disabled':''}>＋</button></div><button class="text-link" data-cart-action="goto" data-cart-key="${safe(key)}">回到零件 ↗</button><button class="cart-remove" data-cart-action="remove" data-cart-key="${safe(key)}" aria-label="移除 ${safe(p.name)}">移除</button></div></div></article>`).join(''):`<div class="cart-empty"><div class="cart-empty-icon">${CART_ICON}</div><h3>清單還是空的</h3><p>先找到這次需要的零件。</p><button class="small-btn primary" id="cart-empty-browse">開始選零件 ↗</button></div>`;
 if($('#cart-empty-browse'))$('#cart-empty-browse').onclick=()=>{closeCart();scrollWorkspace()};
 $$('[data-cart-action]').forEach(b=>b.onclick=()=>{
  cart=latestCart();const before=JSON.parse(JSON.stringify(cart));const key=b.dataset.cartKey,item=cart[key],action=b.dataset.cartAction;if(!item){renderCart();updateCartUI();return;}
  if(action==='copy-sku'){copySkuText(cart[key].sku,b);return;}
  if(action==='goto'){const id=item.group,n=item.n;closeCart(false);openGroup(id,n);scrollWorkspace();revealSelected(true);requestAnimationFrame(()=>$('#part-list .part-button.active')?.focus({preventScroll:true}));return;}
  if(action==='remove')delete cart[key];else item.qty=clampQty(item.qty+(action==='plus'?1:-1));
  if(!saveStore('ct125_cart_v2',cart))cart=before;const y=$('#cart-body').scrollTop;renderCart();$('#cart-body').scrollTop=y;updateCartUI();
  const next=$$('[data-cart-action]').find(b=>b.dataset.cartKey===key&&b.dataset.cartAction===action&&!b.disabled);(next||$('#cart-close')).focus({preventScroll:true});
 });
 $$('[data-cart-qty]').forEach(input=>input.onchange=()=>{const key=input.dataset.cartQty;cart=latestCart();if(!cart[key]){renderCart();updateCartUI();return}const before=JSON.parse(JSON.stringify(cart));cart[key].qty=clampQty(input.value);if(!saveStore('ct125_cart_v2',cart))cart=before;input.value=cart[key].qty;updateCartUI();const total=cartRecords().reduce((sum,r)=>sum+r.item.qty,0);$('#cart-unit-count').textContent='共 '+total+' 件';const parent=input.closest('.cart-stepper');parent.querySelector('[data-cart-action="minus"]').disabled=cart[key].qty<=1;parent.querySelector('[data-cart-action="plus"]').disabled=cart[key].qty>=999;});
}
function downloadBlob(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function exportCart(){
 cart=latestCart();
 const records=cartRecords();if(!records.length)return;
 const header=['車種','型號','圖組','圖組名稱','零件編號','中文名稱','日文原名','料號','清單數量','原圖使用數量','扭力','依據','零件目錄PDF頁','維修手冊扭力頁','施工備註'];
 const cell=value=>{let text=String(value??'');if(/^[=+@-]/.test(text))text="'"+text;return '"'+text.replace(/"/g,'""')+'"'};
 const rows=records.map(({item,g,p})=>[MANUAL_CONTEXT.vehicleName,MANUAL_CONTEXT.variantName,g.id,g.title,p.n,p.name,p.original,item.sku,item.qty,p.qty,torqueText(p),torqueBasis(p),p.sourcePage,p.torquePage||'',p.torqueNote]);
 downloadBlob(new Blob(['\uFEFF'+[header,...rows].map(row=>row.map(cell).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),MANUAL_CONTEXT.vehicleName+'_'+MANUAL_CONTEXT.variantName+'_零件清單.csv');toast('零件清單已匯出');
}
async function copyCart(){
 cart=latestCart();
 const records=cartRecords();if(!records.length)return;
 const text=profileLabel+' 零件清單\n\n'+records.map(({item,g,p},i)=>`${i+1}. ${p.name}\n料號：${item.sku}\n清單數量：${item.qty}\n${g.id} #${p.n} · ${torqueText(p)} · ${torqueBasis(p)}\n零件目錄 p.${p.sourcePage}${p.torquePage?'／扭力原文 p.'+p.torquePage:''}`).join('\n\n');
 try{if(!navigator.clipboard)throw new Error();await navigator.clipboard.writeText(text);toast('已複製清單')}catch{const el=document.createElement('textarea');el.value=text;el.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(el);el.select();const ok=document.execCommand('copy');el.remove();toast(ok?'已複製清單':'瀏覽器未允許複製，請改用匯出清單。')}
}

// Platform lifecycle: leaving a model hides every dialog; scoped data stays intact.
window.MotoWorkshop = {
 scope:MANUAL_CONTEXT.scope||MANUAL_CONTEXT.vehicleId+'/'+MANUAL_CONTEXT.variantId,
 resume(){
  refreshWorkshopState();
  const h=new URLSearchParams(location.hash.slice(1)),gid=h.get('g');
  if(groupById[gid]){activeGroup=gid;groupManualSelected=!h.has('p');activeZone=groupById[gid].assembly;activePart=group().parts.find(p=>p.n===Number(h.get('p')))?.n||defaultPartNumber(group());const resumeLoc=({front:'cockpit',intake:'engine'}[h.get('loc')]||h.get('loc'));activeLocation=locationById[resumeLoc]?.groups.includes(gid)?resumeLoc:null;steeringBranch=restoreSteeringBranch(h);activeView='diagram';pageOverride=0;evidenceView=false;componentReferenceId=null;resetZoom();clearPartFilters();}
  renderAll();fitArtwork();revealSelected(false);updateCartUI();
 },
 pause(){closeModal();closeCart(false);if(!$('#document-reader').hidden)closeDocumentReader();$('#global-results').classList.remove('visible');editing=false;document.body.style.overflow='';},
 selection(){return {g:activeGroup,p:useGroupManual()?null:activePart,z:activeZone,loc:activeLocation}},
 storageKey
};

async function copySkuText(sku,button){
 let ok=false;
 try{if(navigator.clipboard){await navigator.clipboard.writeText(sku);ok=true;}}catch{}
 if(!ok){const el=document.createElement('textarea');el.value=sku;el.style.cssText='position:fixed;left:-9999px;top:0';document.body.appendChild(el);el.select();try{ok=document.execCommand('copy');}catch{}el.remove();button?.focus({preventScroll:true});}
 toast(ok?'已複製料號 '+sku:'瀏覽器未允許複製，請選取料號文字。');
}

// Mobile list touch routing. Keep native scrollbars; route excess finger travel
// to the page explicitly because iOS can latch a gesture to the inner scroller.
function installMobileListTouchScrolling(){
 const controllers=[];
 for(const id of ['module-list','part-list']){
  const list=document.getElementById(id);if(!list)continue;
  let gesture=null,frame=0,velocity=0,lastFrame=0,started=0,blockClickUntil=0;
  const now=()=>performance.now();
  const allowed=()=>window.matchMedia('(max-width:700px)').matches&&!list.closest('[hidden],[inert]')&&document.body.style.overflow!=='hidden';
  function stop(){if(frame)cancelAnimationFrame(frame);frame=0;gesture=null;velocity=0;}
  function move(distance){
   const max=Math.max(0,list.scrollHeight-list.clientHeight);
   const before=Math.max(0,Math.min(max,list.scrollTop));
   const target=Math.max(0,Math.min(max,before+distance));
   list.scrollTop=target;
   const rest=distance-(target-before),pageBefore=window.scrollY;
   if(Math.abs(rest)>.01)window.scrollBy({top:rest,left:0,behavior:'instant'});
   return Math.abs(target-before)+Math.abs(window.scrollY-pageBefore);
  }
  function glide(time){
   frame=0;if(!allowed()||time-started>700)return;
   const dt=Math.min(32,Math.max(1,time-lastFrame));lastFrame=time;
   if(move(velocity*dt)<.1)return;
   velocity*=Math.pow(.94,dt/16.67);
   if(Math.abs(velocity)>.025)frame=requestAnimationFrame(glide);
  }
  list.addEventListener('touchstart',event=>{
   stop();blockClickUntil=0;
   if(!allowed()||event.touches.length!==1)return;
   const t=event.touches[0],r=list.getBoundingClientRect();
   // Leave the native scrollbar gutter available for direct thumb dragging.
   if(t.clientX>=r.right-Math.max(12,list.offsetWidth-list.clientWidth))return;
   gesture={id:t.identifier,x:t.clientX,y:t.clientY,lastY:t.clientY,time:now(),axis:null,distance:0};
  },{passive:true});
  list.addEventListener('touchmove',event=>{
   if(!gesture)return;
   if(!allowed()||event.touches.length!==1){stop();return;}
   const t=event.touches[0];if(t.identifier!==gesture.id){stop();return;}
   const dx=t.clientX-gesture.x,dy=t.clientY-gesture.y;
   if(!gesture.axis){
    if(Math.abs(dx)+Math.abs(dy)<3)return;
    if(Math.abs(dx)>Math.abs(dy)){stop();return;}
    gesture.axis='vertical';
   }
   const time=now(),distance=gesture.lastY-t.clientY,dt=Math.max(1,time-gesture.time);
   // Non-passive from the first vertical move, before Safari latches scrolling.
   if(event.cancelable)event.preventDefault();
   move(distance);
   const sample=Math.max(-3,Math.min(3,distance/dt));
   velocity=gesture.distance?velocity*.45+sample*.55:sample;
   gesture.distance+=Math.abs(distance);gesture.lastY=t.clientY;gesture.time=time;
  },{passive:false});
  list.addEventListener('touchend',event=>{
   if(!gesture)return;
   if(event.touches.length){stop();return;}
   const finished=gesture;gesture=null;
   if(finished.axis!=='vertical'||finished.distance<6){velocity=0;return;}
   blockClickUntil=now()+350;
   if(now()-finished.time>90||Math.abs(velocity)<.08||!allowed())return;
   if(window.matchMedia('(prefers-reduced-motion:reduce)').matches)return;
   started=lastFrame=now();frame=requestAnimationFrame(glide);
  },{passive:true});
  list.addEventListener('touchcancel',stop,{passive:true});
  list.addEventListener('click',event=>{
   if(now()<blockClickUntil){event.preventDefault();event.stopImmediatePropagation();}
  },true);
  // A new interaction or page/layout change must never leave a list gliding.
  document.addEventListener('touchstart',()=>{if(frame)stop();},{capture:true,passive:true});
  document.addEventListener('pointerdown',()=>{if(frame)stop();},true);
  for(const name of ['resize','pagehide','blur'])window.addEventListener(name,stop);
  controllers.push(stop);
 }
 return ()=>controllers.forEach(stop=>stop());
}
installMobileListTouchScrolling();

// iOS fades native overlay scrollbars. These mobile-only controls stay visible
// and move the actual list scrollTop; wheel, keys and touch share one position.
function installMobilePersistentScrollbars(){
 for(const id of ['module-list','part-list']){
  const list=document.getElementById(id);if(!list)continue;
  const pane=list.closest('.pane');if(!pane)continue;
  const track=document.createElement('div'),thumb=document.createElement('div');
  track.className='mobile-list-scrollbar';thumb.className='mobile-list-scrollthumb';
  track.setAttribute('role','scrollbar');track.setAttribute('aria-controls',id);
  track.setAttribute('aria-label',id==='module-list'?'總成目錄滑桿':'零件清單滑桿');
  track.setAttribute('aria-orientation','vertical');track.setAttribute('aria-valuemin','0');
  track.tabIndex=0;track.appendChild(thumb);pane.appendChild(track);
  let pending=0,drag=null;
  const max=()=>Math.max(0,list.scrollHeight-list.clientHeight);
  function update(){
   pending=0;if(!window.matchMedia('(max-width:700px)').matches)return;
   const m=max(),r=list.getBoundingClientRect(),p=pane.getBoundingClientRect();
   track.style.top=(r.top-p.top-pane.clientTop+pane.scrollTop)+'px';
   track.style.height=list.clientHeight+'px';
   track.hidden=m<=1;track.setAttribute('aria-valuemax',String(Math.round(m)));
   track.setAttribute('aria-valuenow',String(Math.round(Math.max(0,Math.min(m,list.scrollTop)))));
   const h=Math.min(list.clientHeight,Math.max(38,list.clientHeight*list.clientHeight/Math.max(1,list.scrollHeight)));
   thumb.style.height=h+'px';thumb.style.transform='translateY('+(m?(track.clientHeight-h)*Math.max(0,Math.min(m,list.scrollTop))/m:0)+'px)';
  }
  function schedule(){if(!pending)pending=requestAnimationFrame(update);}
  function setFromDrag(y){
   const travel=Math.max(1,track.clientHeight-thumb.clientHeight);
   list.scrollTop=Math.max(0,Math.min(max(),drag.top+(y-drag.y)*max()/travel));update();
  }
  track.addEventListener('pointerdown',event=>{
   if(event.pointerType==='mouse'&&event.button!==0)return;
   if(!window.matchMedia('(max-width:700px)').matches)return;
   event.preventDefault();
   if(event.target!==thumb){
    const r=track.getBoundingClientRect(),travel=Math.max(1,track.clientHeight-thumb.clientHeight);
    list.scrollTop=Math.max(0,Math.min(max(),(event.clientY-r.top-thumb.clientHeight/2)*max()/travel));
   }
   drag={id:event.pointerId,y:event.clientY,top:list.scrollTop};track.setPointerCapture(event.pointerId);update();
  });
  track.addEventListener('pointermove',event=>{if(drag&&drag.id===event.pointerId){event.preventDefault();setFromDrag(event.clientY);}});
  function release(event){if(drag&&drag.id===event.pointerId){if(track.hasPointerCapture(event.pointerId))track.releasePointerCapture(event.pointerId);drag=null;}}
  track.addEventListener('pointerup',release);track.addEventListener('pointercancel',release);track.addEventListener('lostpointercapture',()=>{drag=null;});
  track.addEventListener('keydown',event=>{
   const steps={ArrowUp:-40,ArrowDown:40,PageUp:-list.clientHeight,PageDown:list.clientHeight,Home:-max(),End:max()};
   if(!(event.key in steps))return;event.preventDefault();list.scrollTop+=steps[event.key];update();
  });
  list.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);
  if(window.ResizeObserver){const observer=new ResizeObserver(schedule);observer.observe(list);observer.observe(pane);}
  if(window.MutationObserver)new MutationObserver(schedule).observe(list,{childList:true,subtree:true,characterData:true});
  update();
 }
}
installMobilePersistentScrollbars();

optionScrollProgress.schedule();
