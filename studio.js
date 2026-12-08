import {types,vehicles,views,groups,mounts,available,profiles,starters,templates,patterns,patternNames,references} from './catalog.js';
import {angle,clamp,direction,extent,round,sameGeometry} from './geometry.js';
import {LIMIT,copy,uid,dimensions,origin,profileFor,newDesign,applyStarter,addSensor,appearance,changeBody,
  cloneSensor,moveSensor,placeAssembly,cloneAssembly,moveAssembly,visible,wrap,importDesigns,loadGarage,saveGarage} from './model.js';
import {Diagram,hitBoundary,viewFor,overlapColours} from './renderer.js';
import {drawVehicle} from './vehicle.js';

const $=id=>document.getElementById(id);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icons={
  garage:'M3 11 12 4l9 7v9H3z M7 16l1-3h8l1 3v3H7z M7 17h10',
  menu:'M5 7h14M5 12h14M5 17h14',more:'M5 12h.01m7 0h.01m7 0h.01',
  undo:'M9 5 4 10l5 5M4 10h10a5 5 0 0 1 0 10h-3',
  redo:'m15 5 5 5-5 5m5-5H10a5 5 0 0 0 0 10h3',
  car:'M4 15l2-5 2-3h8l2 3 2 5v4h-3v-2H7v2H4zM5 14h14M8 15.5h.01m8 0h.01',
  top:'M8 20h8l2-2V6l-2-2H8L6 6v12zM7 9h10M7 15h10M5 8H3m16 0h2',
  front:'M3 18v-5l2-2 2-5h10l2 5 2 2v5H3zM5 11h14M5 14h3m8 0h3',
  glass:'M4 18 7 7q5-2 10 0l3 11H4zM14 7l-1 3h-2l-1-3',
  left:'M3 16v-3l5-2 4-4h5l4 5v4H3zM6 16a2 2 0 1 0 4 0m5 0a2 2 0 1 0 4 0',
  right:'M21 16v-3l-5-2-4-4H7l-4 5v4h18zM5 16a2 2 0 1 0 4 0m5 0a2 2 0 1 0 4 0',
  rear:'M4 17v-5l3-6h10l3 6v5zM4 12h16M5 14h3m8 0h3m-7 0h2',
  roof:'M5 7h14v10H5zM8 5v14m8-14v14m-5-7h2',
  layers:'m12 4 9 5-9 5-9-5zM3 13l9 5 9-5M3 17l9 5 9-5',
  pin:'M19 10c0 4-7 10-7 10S5 14 5 10a7 7 0 1 1 14 0zM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  map:'M12 12 5 5a10 10 0 0 1 14 0zM12 12v9M3 12h18',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  collapse:'M9 4v5H4m16 0h-5V4m0 16v-5h5M4 15h5v5',
  camera:'M4 7h4l2-2h4l2 2h4v12H4zM15.5 12.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0z',
  radar:'M12 19h.01M8 15a6 6 0 0 1 8 0M5 11a10 10 0 0 1 14 0M2 7a14 14 0 0 1 20 0',
  lidar:'M4 7h16v10H4zM7 10h10M7 13h10M7 7l2-3m8 3-2-3M8 20h8',
  ultra:'M9 12a3 3 0 1 1 6 0 3 3 0 0 1-6 0zM6 7a7 7 0 0 0 0 10M18 7a7 7 0 0 1 0 10',
  plus:'M12 5v14m-7-7h14',minus:'M5 12h14',edit:'M5 19h4l11-11-4-4L5 15zM14 6l4 4',
  target:'M12 3v4m0 10v4m-9-9h4m10 0h4M18 12a6 6 0 1 1-12 0 6 6 0 0 1 12 0z',
  list:'M8 6h12M8 12h12m-12 6h12M4 6h.01m0 6h.01m0 6h.01',chevron:'m8 10 4 4 4-4',
  arrow:'M12 19V5m-5 5 5-5 5 5',back:'M19 12H5m6-6-6 6 6 6',
  close:'m6 6 12 12M18 6 6 18',
  eye:'M2 12s4-6 10-6 10 6 10 6-4 6-10 6-10-6-10-6zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  eyeoff:'m4 4 16 16M2 12s4-6 10-6 10 6 10 6m-3 3a11 11 0 0 1-7 3c-6 0-10-6-10-6',
  mirror:'M12 3v18M9 6v12H3zM15 6v12h6z',copy:'M8 8h12v12H8zM16 5V4H4v12h1',
  check:'m5 12 4 4 10-10',bin:'M4 6h16m-12 0V4h8v2M6 6l1 14h10l1-14M10 10v6m4-6v6',
  gear:'M12 4v3m0 10v3M4 12h3m10 0h3M7 7l2 2m6 6 2 2m0-10-2 2m-6 6-2 2M17 12a5 5 0 1 1-10 0 5 5 0 0 1 10 0z',
  export:'M12 16V4m-4 4 4-4 4 4M4 14v6h16v-6',import:'M12 4v12m-4-4 4 4 4-4M4 14v6h16v-6',
  info:'M12 11v5m0-8h.01m9 4a9 9 0 1 1-18 0 9 9 0 0 1 18 0z',
  cursor:'M4 4l7 16 2-7 7-2z',
  file:'M6 3h9l4 4v14H6zM14 3v5h5M9 13h7m-7 4h7'
};
const I=(name,rotation)=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"${rotation==null?'':` style="transform:rotate(${rotation}deg)"`}><path d="${icons[name]||icons.pin}"/></svg>`;
const button=(act,label,opts={})=>{
  const {icon,cls='',val,pressed,title,disabled=false}=opts;
  return `<button type="button" class="${cls}" data-act="${act}"${val==null?'':` data-val="${esc(val)}"`}${pressed==null?'':` aria-pressed="${pressed}"`}${title?` aria-label="${esc(title)}" title="${esc(title)}"`:''}${disabled?' disabled':''}>${icon?I(icon):''}${label?`<span>${esc(label)}</span>`:''}</button>`;
};
const iconButton=(act,title,icon,val,pressed)=>button(act,'',{icon,val,pressed,title,cls:'icon-btn'});
const toggle=(act,val,label,active,icon)=>button(act,label,{icon,val,pressed:val===active});
const statText=s=>`${round(s.fov)}° · ${round(s.range)} m`;
const rangeBasis=p=>({
  Manufacturer:'Manufacturer-published',Reported:'Published in literature',Custom:'User-defined'
}[p.grade]||'Representative');
const badge=(t)=>` style="--sensor:${types[t].colours[0]}"`;
const swatch=s=>{
  const {colour,dash}=appearance(s);
  return `<svg class="swatch" aria-hidden="true" viewBox="0 0 28 20"><path d="M2 10H26" stroke="${colour}" stroke-width="2.6" stroke-linecap="round" stroke-dasharray="${dash.join(' ')}"/></svg>`;
};

const canvas=$('diagram'), diagram=new Diagram(canvas), dialog=$('sheet');
let garage=[],d=null,undo=[],redo=[],sheet=null,stack=[],frame=0,saveTimer=0,toastTimer=0,slider=null,pendingUpdate=null;
let offlineReady=false,storageWarning=false,knownDesigns=new Map(),knownActive=null;
const ui={iso:null,drag:null,expanded:false,free:false,flash:null};
const selected=()=>d?.sensors.find(s=>s.id===d.prefs.selected);
const assembly=()=>d?.assemblies.find(a=>a.id===d.prefs.assembly);


function status(){
  const e=$('app-status');e.className='app-status'+(storageWarning?' warn':offlineReady?' ready':'');
  e.lastElementChild.textContent=storageWarning?'Storage issue':offlineReady?'Offline ready':'Local garage';
}
function notify(message) {
  const toast=$('toast');
  toast.textContent=message;toast.classList.add('show');clearTimeout(toastTimer);
  dialog.querySelector('.inside-toast')?.remove();
  if(dialog.open){
    const p=document.createElement('div');p.className='inside-toast';p.setAttribute('role','status');p.textContent=message;dialog.append(p);
  }
  toastTimer=setTimeout(()=>{toast.classList.remove('show');dialog.querySelector('.inside-toast')?.remove();},2700);
}
function saveSoon() {
  clearTimeout(saveTimer);saveTimer=setTimeout(saveNow,150);
}
async function saveNow() {
  clearTimeout(saveTimer);saveTimer=0;
  if(!d)return false;
  const previous=knownDesigns,previousActive=knownActive;
  const current=new Map(garage.map(item=>[item.id,JSON.stringify(item)]));
  const changes=new Set([...current].filter(([id,text])=>previous.get(id)!==text).map(([id])=>id));
  const removed=new Set([...previous.keys()].filter(id=>!current.has(id)));
  if(!changes.size&&!removed.size&&previousActive===d.id)return !storageWarning;
  knownDesigns=current;knownActive=d.id;
  const ok=await saveGarage(garage,d.id,changes,removed);
  if(!ok&&knownDesigns===current){knownDesigns=previous;knownActive=previousActive;}
  if(!ok&&!storageWarning)notify('Garage could not be saved. Export a JSON backup.');
  storageWarning=!ok;status();return ok;
}
function commit(before) {
  undo.push(before);if(undo.length>60)undo.shift();
  redo=[];d.updated=Date.now();saveSoon();
}
function mutation(fn,message,refresh=true) {
  const before=copy(d);
  fn();
  if(JSON.stringify(before)!==JSON.stringify(d))commit(before);
  if(refresh)refreshAll();
  if(message)notify(message);
}
function travel(back) {
  const from=back?undo:redo,to=back?redo:undo;
  if(!from.length)return;
  to.push(copy(d));const snap=from.pop();
  for(const type in types)snap.seq[type]=Math.max(snap.seq[type],d.seq[type]);
  Object.assign(d,snap);
  if(!d.sensors.some(s=>s.id===ui.iso))ui.iso=null;
  saveSoon();refreshAll();
}
function pref(fn) {fn(d.prefs);saveSoon();refreshAll();}
function schedule() {
  if(!frame)frame=requestAnimationFrame(()=>{
    frame=0;if(d)diagram.draw(d,ui);
  });
}
function select(s,{zone=true}={}) {
  if(!s)return;
  d.prefs.selected=s.id;
  d.prefs.assembly=s.assembly;
  if(zone)d.prefs.zone=s.zone;
  if(ui.iso&&ui.iso!==s.id)ui.iso=s.id;
  saveSoon();refreshAll(false);
}
function animateInstall() {
  schedule();
  if(ui.flash&&performance.now()-ui.flash.at<380)requestAnimationFrame(animateInstall);
  else ui.flash=null;
}
function focusSensor(s,mode) {
  select(s);
  d.prefs.mode=mode;
  if(mode==='placement'){
    d.prefs.view=viewFor(s.zone);d.prefs.placementZoom=1;d.prefs.placementPan={x:0,y:0};
  }
  close();refreshAll();
}
function setZone(id,view=false) {
  if(!mounts[id])return;
  d.prefs.zone=id;d.prefs.selected=null;d.prefs.assembly=null;ui.iso=null;ui.free=false;
  if(view){d.prefs.mode='placement';d.prefs.view=viewFor(id);}
  saveSoon();refreshAll(false);
}
const currentZone=()=>mounts[d.prefs.zone]||mounts.wind;
const countZones=id=>d.sensors.filter(s=>s.zone===id);
function setDesign(next) {
  d=next;undo=[];redo=[];ui.iso=null;ui.free=false;
  close();refreshAll();saveSoon();
}
const coverageStyles={clear:'Outlines',standard:'Filled',overlap:'Overlap',individual:'Single sensor'};
const aimBadge=s=>`Aim ${s.dir}° · drag wedge`;
const sensorFilters=()=>Object.entries(types).map(([k,t])=>
  button('filter',t.name,{icon:k,val:k,pressed:d.prefs.filters.includes(k),cls:'tech'}).replace('class="','style="--sensor:'+t.colours[0]+'" class="')
).join('');

const beamOpacityControl=value=>`<div class="opacity-field">
  <label for="beam-opacity">Beam opacity</label>
  <output id="beam-opacity-value" for="beam-opacity">${value}%</output>
  <input id="beam-opacity" type="range" min="0" max="100" step="1" value="${value}" aria-valuetext="${value}%">
</div>`;

function refreshAll(updateSheet=true) {
  if(!d)return;
  const p=d.prefs,placement=p.mode==='placement',s=selected();
  $('project').textContent=d.name;
  $('project').title=d.name+' · design settings';
  $('design-summary').textContent=dimensions(d).name+' · '+countLabel(d.sensors.length);
  $('main-mode').innerHTML=toggle('mode','coverage','Map',p.mode)+toggle('mode','placement','Placement',p.mode);
  $('diagram-tools').innerHTML=ui.expanded?button('expand','Done',{cls:'quiet'}):
    button(placement?'views':'map-style',placement?views[p.view]:coverageStyles[p.coverageMode],{icon:'chevron',cls:'quiet choice',title:placement?'Placement view':'Map style'})+
    button('export-image','PNG',{icon:'export',val:p.mode,cls:'quiet png-action',title:'Export current diagram as PNG'});
  $('map-badge').textContent=placement?(ui.free?'Tap to place sensor':p.placementStyle==='wedges'&&s&&s.fov<360&&['top','roof'].includes(p.view)?aimBadge(s):p.placementStyle==='wedges'?'Placement · angle guide':'Mounting points'):
    p.coverageMode==='overlap'?'Geometric overlap':'Nominal coverage';
  $('map-tools').innerHTML=`<div class="map-tool-group">
    ${placement?iconButton('recentre','Reset placement view','target'):
      button('quick-scale',p.zoom===10?'All':'Near',{
        title:p.zoom===10?'All · Fit visible sensors':'Near · 10 m reference radius',cls:'quick-scale'
      })+button('zoom-list',p.zoom==='auto'?'Auto':`${round(p.zoom)} m`,{title:'Map scale and zoom'})}
    ${iconButton('zoom-out','Zoom out','minus')}
    ${iconButton('zoom-in','Zoom in','plus')}
  </div>`;
  if(placement)$('map-note').innerHTML='';
  else if(p.coverageMode==='overlap'){
    $('map-note').innerHTML=`<div class="overlap-key">${overlapColours.map((c,i)=>`<span><i style="background:${c}"></i>${i===4?'4+':i}</span>`).join('')}</div>`+
      button('count-mode',p.counts==='sensors'?'Sensors':'Technologies',{title:'Switch overlap counting metric'});
  }else $('map-note').innerHTML='';
  renderDock();
  if(updateSheet&&sheet&&dialog.open)renderSheet();
  schedule();
}
function renderDock(){
  const s=selected(),z=currentZone(),placement=d.prefs.mode==='placement';
  const context=s?button('sensor',s.id+' · '+s.name,{icon:'edit',cls:'sensor-context',title:'Edit '+s.id+' '+s.name}):
    placement?button('mount-detail',z.name,{icon:'pin',cls:'sensor-context',title:'Choose mounting point'}):'';
  $('dock').innerHTML=`${context?`<div class="context-row">${context}
    ${s?`<span class="sensor-stats">${statText(s)}</span>${iconButton('isolate',ui.iso?'Show all sensors':'Isolate selected sensor','eye',s.id,!!ui.iso)}`:''}
  </div>`:''}
  <div class="action-row${placement?'':' map-actions'}">
    ${button('picker','Add sensor',{icon:'plus',cls:'primary'})}
    ${button('inventory','Sensors',{icon:'list',cls:'quiet'})}
    ${placement?button('mount-detail','Mounts',{icon:'pin',cls:'quiet'}):''}
  </div>`;
}
function open(kind,args={},push=false){
  if(push&&sheet)stack.push(sheet);else if(!push)stack=[];
  sheet={kind,args};
  if(!dialog.open)dialog.showModal();
  renderSheet(false);
}
function close(){
  sheet=null;stack=[];
  if(dialog.open)dialog.close();
}
function backSheet() {
  if(!stack.length){close();return;}
  sheet=stack.pop();renderSheet(false);
}
dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
dialog.addEventListener('click',e=>{if(e.target===dialog)close();});
function row(act,val,title,detail='',icon='',extra='') {
  return `<button type="button" class="pick-card" data-act="${act}" data-val="${esc(val)}"${extra}>${icon?I(icon):''}<span class="item-text"><strong>${esc(title)}</strong>${detail?`<small>${esc(detail)}</small>`:''}</span></button>`;
}
function sensorRow(s) {
  return `<div class="item${s.id===d.prefs.selected?' on':''}"><button data-act="open-sensor" data-val="${s.id}" aria-label="Edit ${s.id} ${esc(s.name)}">
  ${swatch(s)}<span class="item-text"><strong>${s.id} · ${esc(s.name)}</strong><small>${statText(s)} · ${esc(mounts[s.zone].name)}</small></span></button>
  ${iconButton('visibility',s.hidden?'Show '+s.id:'Hide '+s.id,s.hidden?'eyeoff':'eye',s.id,!s.hidden)}
  ${iconButton('isolate',ui.iso===s.id?'Exit isolation':'Isolate '+s.id,'target',s.id,ui.iso===s.id)}</div>`;
}
function countLabel(n){return n===1?'1 sensor':n+' sensors';}
function zoneRows(match=d.prefs.zone) {
  const z=mounts[match]||mounts.wind;
  const list=Object.values(mounts).filter(m=>m.group===z.group&&available(m.id,d.body));
  return list.map(m=>row('set-zone',m.id,m.name,countLabel(countZones(m.id).length),'pin',` aria-pressed="${m.id===match}"`)).join('');
}
function splitButtons(...html){return '<div class="grid2">'+html.join('')+'</div>';}
const SBTN=(act,name,ico,val)=>button(act,name,{icon:ico,val,cls:'secondary'});
function sensorDetails(s) {
  const p=profileFor(d,s.profile),a=appearance(s);
  const slider=(k,n,min,max,step,disabled=false)=>`<div class="slider"><label for="range-${k}">${n}</label><input id="range-${k}" data-slider="${k}" aria-label="${n} slider" type="range" min="${min}" max="${max}" step="${step}" value="${s[k]}" ${disabled?'disabled':''}><input data-number="${k}" aria-label="${n} value" type="number" inputmode="${k==='dir'?'text':'decimal'}" min="${min}" max="${max}" step="${step}" value="${s[k]}" ${disabled?'disabled':''}></div>`;
  const directionPad=[[-45,'Front-left'],[0,'Forward'],[45,'Front-right'],[-90,'Left'],[null,''],[90,'Right'],[-135,'Rear-left'],[180,'Rear'],[135,'Rear-right']];
  return `<label class="field">Sensor name<input id="sensor-name" maxlength="80" placeholder="${esc(p.name)}" value="${esc(s.name)}" autocomplete="off"></label>
  ${slider('dir','Direction (°)',-180,180,1,s.fov===360)}
  ${slider('fov','Horizontal field of view (°)',1,360,1)}
  <div class="item">${row('change-profile',s.id,p.name,round(p.range)+' m · '+rangeBasis(p),s.type,badge(s.type))}
  ${iconButton('profile-info','About '+p.name,'info',p.id)}</div>
  <details><summary>Quick aim</summary><div class="aim-grid">${directionPad.map(([v,n])=>v===null?'<span></span>':`<button class="icon-btn" data-act="aim" data-val="${v}" aria-label="${n}" ${s.fov===360?'disabled':''}>${I('arrow',v)}</button>`).join('')}</div></details>
  ${splitButtons(SBTN('show-coverage','View coverage','map'),SBTN('locate','Locate on vehicle','pin'))}
  <details><summary>Placement and sensor actions</summary><div class="sheet-list">
  <div class="split">${row('move-list',s.id,mounts[s.zone].name,'Mounting position','pin')}</div>

    ${splitButtons(SBTN('centre-mount','Centre on mount','target'),SBTN('free-move','Free placement','cursor'))}
    <div class="aim-grid">${directionPad.filter(([v])=>[0,-90,90,180].includes(v)).map(([v,n])=>`<button data-act="nudge" data-val="${v}" aria-label="Nudge ${n.toLowerCase()}">${I('arrow',v)}</button>`).join('')}</div>
    ${splitButtons(SBTN('duplicate-sensor','Duplicate exactly','copy','exact'),SBTN('duplicate-sensor','Duplicate +10 cm','copy','offset'),
      SBTN('duplicate-sensor','Mirror sensor','mirror','mirror'),SBTN('visibility',s.hidden?'Show':'Hide',s.hidden?'eyeoff':'eye',s.id))}
    ${a&&s.assembly?SBTN('assembly','Open assembly','layers'):''}
    ${button('remove-sensor','Remove sensor',{icon:'bin',cls:'secondary danger'})}
  </div></details>
  <details><summary>Appearance</summary><div>
    <label class="field">Sensor colour <input id="sensor-colour" type="color" value="${a.colour}"></label>
    <label class="field">Outline pattern<select id="sensor-pattern">${patternNames.map((n,i)=>`<option value="${i}" ${s.style===i?'selected':''}>${n}</option>`).join('')}</select></label>
    ${SBTN('reset-colour','Use automatic colour','check')}
  </div></details>`;
}
const searchWords=text=>text.normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
function matchesSearch(words,text){
  const terms=searchWords(text);
  return words.every(word=>terms.some(term=>term.includes(word)));
}
function profileCard(p,change){
  return `<div class="item">${row(change?'use-profile':'install',p.id,p.name,statText(p)+' · '+rangeBasis(p),p.type,badge(p.type))}
  ${iconButton('profile-info','About '+p.name,'info',p.id)}</div>`;
}
function pickerResults(args){
  const words=searchWords(args.query||'');
  if(!words.length)return '';
  const profilesFound=[...Object.values(profiles),...d.custom].filter(p=>
    (!args.change||p.type===args.type)&&matchesSearch(words,`${p.name} ${types[p.type].name} ${p.note||''}`));
  const mountsFound=args.change?[]:Object.values(mounts).filter(m=>
    m.id!=='free'&&available(m.id,d.body)&&matchesSearch(words,`${m.name} ${groups[m.group]||''}`));
  return (mountsFound.length?`<h3>Mounting points</h3><div class="sheet-list">${mountsFound.map(m=>
    row('picker-zone',m.id,m.name,'Use this mounting point','pin',` aria-pressed="${m.id===d.prefs.zone}"`)
  ).join('')}</div>`:'')+(profilesFound.length?`<h3>Sensor profiles</h3><div class="sheet-list quick-profiles">${profilesFound.map(p=>profileCard(p,args.change)).join('')}</div>`:'')+
    (!profilesFound.length&&!mountsFound.length?'<p class="status-line">No matches. Try a model, sensor type or mounting point.</p>':'');
}
function syncPickerSearch(){
  const args=sheet.args,searching=!!searchWords(args.query||'').length;
  $('picker-browse').hidden=searching;
  $('picker-results').innerHTML=searching?pickerResults(args):'';
  $('picker-results').hidden=!searching;
}
function picker(args) {
  const tech=args.type||'camera';
  const pool=[...Object.values(profiles),...d.custom].filter(p=>p.type===tech);
  const quick=pool.filter(p=>p.grade==='Representative').slice(0,6);
  const specialised=pool.filter(p=>p.grade==='Representative'&&!quick.includes(p));
  const verified=pool.filter(p=>p.source);
  const custom=pool.filter(p=>p.grade==='Custom');
  const card=p=>profileCard(p,args.change);
  const location=Object.entries(groups).map(([g,label])=>{
    const points=Object.values(mounts).filter(m=>m.group===g&&m.id!=='free'&&available(m.id,d.body));
    return points.length?`<optgroup label="${label}">${points.map(m=>
      `<option value="${m.id}" ${m.id===d.prefs.zone?'selected':''}>${esc(m.name)}</option>`
    ).join('')}</optgroup>`:'';
  }).join('');
  return `${args.change?'':`<label class="field">Mounting point<select id="picker-mount" aria-label="Mounting point">${location}
    <option value="free" ${d.prefs.zone==='free'?'selected':''}>${args.position?'Selected point':'Vehicle centre'}</option>
  </select></label>`}
  <label class="field picker-search">Search <input id="picker-search" type="search" maxlength="100" autocomplete="off" value="${esc(args.query||'')}" placeholder="${args.change?'Search sensor profiles':'e.g. AT128 or rear bumper'}"></label>
  <div id="picker-results" ${searchWords(args.query||'').length?'':'hidden'}>${pickerResults(args)}</div>
  <div id="picker-browse" ${searchWords(args.query||'').length?'hidden':''}>
  <div class="split type-tabs">${Object.entries(types).filter(([k])=>!args.change||k===tech).map(([k,t])=>button('picker-type',k==='ultra'?'Ultrasonic':t.name,{icon:k,val:k,pressed:k===tech,cls:'type-panel'}).replace('class="','style="--sensor:'+t.colours[0]+'" class="')).join('')}</div>
  <div class="sheet-list quick-profiles">${quick.map(card).join('')}</div>
  ${!args.change?`<details><summary>Multiple sensors and assemblies</summary><div>
    <label class="status-line"><input type="checkbox" id="repeat-install" ${args.repeat?'checked':''}> Keep picker open after adding</label>
    <label class="status-line"><input type="checkbox" id="paired" ${args.paired?'checked':''}> Install a mirrored pair</label>
    ${SBTN('assemblies','Assemblies','layers')}${SBTN('free-add','Place on diagram','cursor')}
  </div></details>`:''}
  ${specialised.length?`<details><summary>Specialised profiles</summary><div class="sheet-list">${specialised.map(card).join('')}</div></details>`:''}
  ${verified.length?`<details><summary>Supplier profiles</summary><div class="sheet-list">${verified.map(card).join('')}</div></details>`:''}
  ${custom.length?`<details open><summary>Your profiles</summary><div class="sheet-list">${custom.map(card).join('')}</div></details>`:''}
  ${!args.change?SBTN('custom-profile','New custom profile','plus',tech):''}</div>`;
}
function optionsPanel(){
  return `<div class="sheet-list">
  ${splitButtons(button('undo','Undo',{icon:'undo',cls:'secondary',disabled:!undo.length}),button('redo','Redo',{icon:'redo',cls:'secondary',disabled:!redo.length}))}
  ${row('expand','','Toggle full-screen diagram','','expand')}
  ${row('export-json' ,'design','Export design','JSON backup of the current vehicle','export')}
  ${row('export-json','all','Export garage','JSON backup of all vehicles','export')}
  ${row('import','', 'Import design or garage','ADAS Studio and version 6 JSON','import')}
  ${row('export-image','placement','Export placement image','PNG with legend','camera')}
  ${row('export-image','coverage','Export coverage image','PNG, using the active coverage style','map')}
  ${row('vehicle-settings','','Vehicle settings','Dimensions and starting layout','car')}
  ${row('settings','','Application settings','Labels, snapping and display','gear')}
  ${row('reference','','References','Sensor specifications and visual sources','file')}
  ${row('help','','Help & iPhone installation','Controls, offline play and map geometry','info')}
  ${pendingUpdate?row('update','','Install update','Save the current design and reload','import'):''}</div>`;
}
function settingSelect(id,title,values,current) {
  return `<label class="field">${title}<select id="${id}">${Object.entries(values).map(([k,n])=>`<option value="${k}" ${current===k?'selected':''}>${n}</option>`).join('')}</select></label>`;
}
function renderSheet(keep=true){
  if(!sheet||!d)return;
  const body=$('sheet-body'),scroll=keep?body.scrollTop:0,p=d.prefs,s=selected(),a=assembly(),z=currentZone(),args=sheet.args;
  const samePane=keep&&body.dataset.kind===sheet.kind;
  const disclosures=samePane?Array.from(body.querySelectorAll('details'),x=>x.open):[];
  let title='',html='';
  switch(sheet.kind){
    case 'options':title='More options';html=optionsPanel();break;
    case 'design':
      title=d.name;html=`<div class="sheet-list">
      ${row('rename-design',d.id,'Rename design','','edit')}
      ${row('vehicles','','Vehicle',dimensions(d).name,'car')}
      ${row('starters','','Starting layout',starters[d.starter].name,'layers')}
      ${row('vehicle-settings','','Dimensions and reset','','gear')}
      </div>`;break;
    case 'views':
      title='Placement view';html='<div class="grid3">'+Object.entries(views)
        .map(([k,n])=>toggle('view',k,n,p.view,k)).join('')+'</div>'+beamOpacityControl(p.beamOpacity);break;
    case 'map-style':
      title='Map style';html=`${beamOpacityControl(p.beamOpacity)}<div class="grid2 style-picks">${Object.entries(coverageStyles)
        .map(([k,n])=>toggle('coverage-mode',k,n,p.coverageMode)).join('')}</div>
        <h3>Visible technologies</h3><div class="grid2 filter-picks">${sensorFilters()}</div>
        ${SBTN('all','Show all technologies','layers')}
        ${settingSelect('coverageLabels','Labels',{id:'Sensor ID',name:'Name',both:'ID and name',selected:'Selected only',none:'None'},p.coverageLabels)}`;break;
    case 'garage':
      title='Your garage';html=SBTN('new-design','New design','plus')+`<div class="gallery" style="margin-top:10px">`+
      [...garage].sort((x,y)=>y.updated-x.updated).map(item=>`<article class="tile"><button data-act="open-design" data-val="${item.id}"><canvas data-preview="${item.id}" width="260" height="126" aria-hidden="true"></canvas>${esc(item.name)}<small>${esc(vehicles[item.body].name)} · ${countLabel(item.sensors.length)}</small></button><div class="tile-actions">
        ${iconButton('rename-design','Rename '+item.name,'edit',item.id)}${iconButton('copy-design','Duplicate '+item.name,'copy',item.id)}${iconButton('delete-design','Delete '+item.name,'bin',item.id)}</div></article>`).join('')+'</div>';break;
    case 'new':
      title='New design';html=`<form data-form="new"><label class="field">Design name<input name="name" required maxlength="80" placeholder="My sensor build"></label>
      ${settingSelect('new-body','Vehicle',Object.fromEntries(Object.entries(vehicles).map(([k,v])=>[k,v.name])),'sedan')}
      ${settingSelect('new-starter','Starting architecture',Object.fromEntries(Object.entries(starters).map(([k,v])=>[k,v.name])),'empty')}
      <button class="primary full" type="submit">Create design</button></form>`;break;
    case 'rename':
      title='Rename design';html=`<form data-form="rename"><label class="field">Design name<input id="rename-name" name="name" maxlength="80" required value="${esc(garage.find(x=>x.id===args.id)?.name)}"></label><button class="primary full" type="submit">Save name</button></form>`;break;
    case 'vehicles':
      title='Choose a vehicle';html=`<div class="gallery">${Object.entries(vehicles).map(([k,v])=>`<article class="tile"><button data-act="body" data-val="${k}" aria-pressed="${d.body===k}"><canvas data-body-preview="${k}" width="260" height="126" aria-hidden="true"></canvas>${v.name}<small>${v.l.toFixed(2)} × ${v.w.toFixed(2)} m</small></button></article>`).join('')}</div>`;break;
    case 'vehicle-settings':
      title='Vehicle settings';{
        const v=dimensions(d);
        html=`<form data-form="dimensions"><div class="grid2"><label class="field">Length (m)<input inputmode="decimal" name="length" type="number" min="2" max="9" step=".01" required value="${v.l}"></label><label class="field">Width (m)<input inputmode="decimal" name="width" type="number" min="1.1" max="3.5" step=".01" required value="${v.w}"></label></div>
        <button class="primary full" type="submit">Save dimensions</button></form>
        <div class="sheet-list" style="margin-top:9px">
        ${row('reset-dims','','Use body dimensions','Return to representative dimensions','car')}
        ${row('starters','','Starting architecture','Choose a different editable layout','layers')}
        ${row('starter',d.starter,'Reset starting architecture','Replace the current sensor arrangement','undo')}
        ${row('clear','','Clear all sensors','Keep the vehicle and custom profiles','bin')}</div>`;
      }break;
    case 'starters':
      title='Starting architecture';html='<p class="status-line">Choose a generic layout and edit any sensor.</p><div class="sheet-list">'+Object.entries(starters).map(([k,x])=>row('starter',k,x.name,x.note+' · '+countLabel(x.items.length),'layers',` aria-pressed="${d.starter===k}"`)).join('')+'</div>';break;
    case 'settings':{
      title='Application settings';const labels={id:'ID only',name:'Custom name only',both:'ID and custom name',selected:'Selected sensor only',none:'No labels'};
      html=`${settingSelect('placementLabels','Placement labels',labels,p.placementLabels)}
      ${settingSelect('coverageLabels','Coverage labels',labels,p.coverageLabels)}
      ${settingSelect('placementStyle','Placement diagram',{markers:'Markers only',arrows:'Markers and aim',wedges:'Markers and angle guides'},p.placementStyle)}
      ${[['snap','Snap dragged sensors to mounting points'],['aimLines','Show central aiming lines'],['ghosts','Faint context in Individual mode'],['restore','Restore the previous design on launch']].map(([k,n])=>`<label class="pick-card item"><input class="setting-check" type="checkbox" id="${k}" ${p[k]?'checked':''}> ${n}</label>`).join('')}`;
      break;
    }
    case 'reference':
      title='References';html=`<p class="status-line">Profiles use representative envelopes unless marked Manufacturer or Reported. Camera range is a sandbox assumption. LiDAR reflectivity conditions appear in supplier profiles. Scan-line count does not set horizontal field of view or range.</p>
      ${[...references,...Object.values(profiles).filter(x=>x.source).map(x=>[x.name,x.source,x.note])].map(([name,url,note])=>`<details><summary>${esc(name)}</summary><div><p class="status-line">${esc(note)}</p><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">Open source</a></div></details>`).join('')}`;break;
    case 'help':
      title='Play & install';html=`<h3>Install on iPhone</h3><p class="status-line">Open this HTTPS page in Safari. Tap Share, then Add to Home Screen. Turn on Open as Web App if shown. Open the icon once while online and wait for Offline ready.</p>
      <h3>Build a coverage map</h3><p class="status-line">Choose Add sensor to search or browse profiles and mounting points. Use Sensors or tap a field to edit an installed sensor. Tap Near for a 10 m view, All to fit the visible fields, or PNG to export the current diagram. In Top view, drag the selected circle to move it. Drag the wedge or its arrow to aim. Set the field of view in the sensor editor.</p>
      <h3>Read the map</h3><p class="status-line">Tap a coverage boundary to see its sensors. Pinch or pan the map. Press the radius button for a preset. The map shows nominal horizontal geometry. Vertical visibility, vehicle obstruction, target reflectivity, light, weather and perception software affect actual detection.</p>
      <h3>Keep your designs</h3><p class="status-line">The garage saves on this device. Export a JSON backup before changing browser, address or device.</p>`;break;
    case 'mount':
      title=z.name;html=`<p class="status-line">${groups[z.group]} · ${countLabel(countZones(z.id).length)} installed</p>
      ${splitButtons(button('picker','Add sensor',{icon:'plus',cls:'primary'}),SBTN('assemblies','Assemblies','layers'))}
      <div class="sheet-list" style="margin-top:8px">${countZones(z.id).map(sensorRow).join('')}</div>
      <details ${args.points?'open':''}><summary>Detailed mounting points</summary><div class="sheet-list">${zoneRows(z.id)}</div></details>
      <details><summary>Other vehicle areas</summary><div class="sheet-list">${Object.entries(groups).map(([id,n])=>row('mount-group',id,n,'','pin')).join('')}</div></details>
      ${SBTN('free-add','Unrestricted placement','cursor')}`;break;
    case 'points':
      title=groups[args.group]||'Mounting points';
      html='<div class="sheet-list">'+Object.values(mounts).filter(m=>m.group===args.group&&available(m.id,d.body)).map(m=>row('set-zone',m.id,m.name,countLabel(countZones(m.id).length),'pin')).join('')+'</div>';break;
    case 'picker':title=args.change?'Change profile':'Add sensor';html=picker(args);break;
    case 'profile-info':{
      const q=profileFor(d,args.id);title=q.name;
      const context=q.grade==='Custom'?'Range set when you created this profile.':q.source?
        'The map uses the listed distance as a nominal sector radius. Actual range can vary with aim, target and test conditions.':
        'Range is a representative modelling assumption.';
      html=`<p class="status-line">${statText(q)} · ${rangeBasis(q)}</p>
      ${q.note?`<p class="status-line">${esc(q.note)}</p>`:''}<p class="status-line">${context}</p>
      ${q.source?`<a href="${esc(q.source)}" target="_blank" rel="noopener noreferrer">Open source specification</a>`:''}`;break;}
    case 'custom':
      title='Custom profile';html=`<form data-form="custom"><label class="field">Profile name<input name="name" maxlength="80" required></label>
      ${settingSelect('custom-tech','Technology',Object.fromEntries(Object.entries(types).map(([k,t])=>[k,t.name])),args.type||'camera')}
      <div class="grid2"><label class="field">Horizontal FoV (°)<input name="fov" type="number" min="1" max="360" inputmode="decimal" value="90" required></label>
      <label class="field">Model range (m)<input name="range" type="number" min=".1" max="600" step=".1" inputmode="decimal" value="50" required></label></div>
      <button class="primary full" type="submit">Save profile</button></form>`;break;
    case 'sensor':
      title=s?s.id+' · '+types[s.type].name:'Sensor';html=s?sensorDetails(s):'<p class="status-line">Choose a sensor from the inventory.</p>';break;
    case 'assemblies':
      title='Sensor assemblies';html=`<div class="sheet-list">${d.assemblies.map(x=>row('open-assembly',x.id,x.name,countLabel(d.sensors.filter(s=>s.assembly===x.id).length)+' · '+mounts[x.zone].name,'layers')).join('')}</div>
      ${d.sensors.length?SBTN('make-assembly','Group installed sensors','plus'):''}<h3>Assembly templates</h3><p class="status-line">Install together, then edit any sensor individually.</p>
      <label class="status-line"><input type="checkbox" id="template-here" ${args.here?'checked':''}> Install at ${esc(z.name)}</label>
      <div class="sheet-list">${Object.entries(templates).map(([k,x])=>row('add-assembly',k,x.name,countLabel(x.items.length)+' · '+mounts[x.home].name,'layers')).join('')}</div>`;break;
    case 'make-assembly':
      title='Group installed sensors';
      html=`<form data-form="assembly"><label class="field">Assembly name<input name="name" required maxlength="80" placeholder="Mirror camera assembly"></label>
      <div class="sheet-list">${d.sensors.map(item=>`<label class="pick-card item"><input name="member" type="checkbox" value="${item.id}" ${item.zone===z.id&&!item.assembly?'checked':''}> ${swatch(item)}<span class="item-text"><strong>${item.id} · ${esc(item.name)}</strong><small>${esc(mounts[item.zone].name)}${item.assembly?' · In an assembly':''}</small></span></label>`).join('')}</div>
      <button class="primary full" type="submit" style="margin-top:8px">Create assembly</button></form>`;break;
    case 'assembly':{
      title=a?.name||'Sensor assembly';
      const members=a?d.sensors.filter(x=>x.assembly===a.id):[];
      html=a?`<label class="field">Assembly name<input id="assembly-name" maxlength="80" value="${esc(a.name)}"></label><p class="status-line">${esc(mounts[a.zone].name)} · ${countLabel(members.length)}</p>
      ${splitButtons(SBTN('move-assembly-list','Move assembly','pin'),SBTN('clone-assembly','Duplicate','copy','exact'),SBTN('clone-assembly','Mirror','mirror','mirror'),SBTN('assembly-hide','Hide all','eyeoff','hide'),SBTN('assembly-hide','Show all','eye','show'),button('remove-assembly','Remove',{icon:'bin',cls:'secondary danger'}))}
      <h3>Individual sensors</h3><div class="sheet-list">${members.map(sensorRow).join('')}</div>`:'';
      break;}
    case 'move':{
      title=args.assembly?'Move assembly':'Move sensor';
      html=`<p class="status-line">${args.assembly?'Relative offsets are preserved unless you stack all members.':'The sensor moves to the centre of the chosen mount and keeps its aiming direction.'}</p>
      ${args.assembly?`<label class="status-line"><input id="stack-move" type="checkbox" ${args.stack?'checked':''}> Stack all members at the exact target</label>`:SBTN('free-move','Unrestricted placement','cursor')}
      ${Object.entries(groups).filter(([k])=>k!=='free').map(([k,n])=>`<details ${k===z.group?'open':''}><summary>${n}</summary><div class="sheet-list">${Object.values(mounts).filter(m=>m.group===k&&available(m.id,d.body)).map(m=>row('move-target',m.id,m.name,'','pin')).join('')}</div></details>`).join('')}`;break;}
    case 'inventory': {
      title='Sensor inventory';
      const by=p.inventory==='zone';
      const buckets=Object.entries(by?groups:types).map(([k,v])=>[by?v:v.name,d.sensors.filter(s=>(by?mounts[s.zone].group:s.type)===k)]).filter(([,items])=>items.length);
      html=`${splitButtons(button('group-inventory','By technology',{val:'type',pressed:!by}),button('group-inventory','By zone',{val:'zone',pressed:by}))}
      ${splitButtons(SBTN('show-inventory','Show all','eye'),SBTN('hide-inventory','Hide all','eyeoff'))}
      ${d.assemblies.length?SBTN('assemblies','Assemblies','layers'):''}${buckets.map(([name,items])=>`<details open><summary>${esc(name)} · ${items.length}</summary><div class="sheet-list">${items.map(sensorRow).join('')}</div></details>`).join('')}
      ${!d.sensors.length?'<p class="status-line">No sensors installed.</p>':''}`;break;}
    case 'cluster':
    case 'boundary':{
      const boundary=sheet.kind==='boundary';
      const items=(args.ids||[]).map(id=>d.sensors.find(s=>s.id===id)).filter(Boolean);
      title=boundary?'Shared coverage boundary':'Sensors at this position';
      const identical=boundary&&items.some((s,i)=>items.slice(i+1).some(other=>sameGeometry(s,other)));
      html=(identical?'<p class="status-line">Some sensors have identical coverage geometry.</p>':'')+
      (boundary&&items.length>1?SBTN('cycle-boundary','Cycle highlighted sensor','target'):'')+
      '<div class="sheet-list">'+items.map(sensorRow).join('')+'</div>';
      break;}
    case 'zoom':
      title='Map radius';html=`<p class="status-line">Reference radius from the map centre. Auto fits visible fields.</p>
      <div class="grid3">${[['close','Close'],[5,'5 m'],[10,'10 m'],[25,'25 m'],[50,'50 m'],[100,'100 m'],[200,'200 m'],[300,'300 m'],[600,'600 m'],['auto','Auto']].map(([k,n])=>button('map-zoom',n,{val:k,pressed:p.zoom===k,cls:'secondary'})).join('')}</div>
      <div class="grid2" style="margin-top:8px">${SBTN('fit-selected','Fit selected','target')}${SBTN('map-zoom','Fit visible','map','auto')}${SBTN('recentre','Recentre','target')}${SBTN('map-zoom','Reset view','undo','auto')}</div>`;break;
    case 'confirm':
      title=args.title;html=`<p class="status-line">${esc(args.note)}</p><div class="grid2">${SBTN('back-sheet','Cancel')}${button('confirm',args.label||'Continue',{cls:'primary'})}</div>`;break;
    case 'share':
      title='Export ready';html=`<p class="status-line">${esc(args.file.name)}</p><div class="grid2">${SBTN('download-file','Save file','import')}${navigator.canShare?.({files:[args.file]})?SBTN('share-file','Share','export'):''}</div>`;break;
  }
  $('sheet-title').textContent=title;$('sheet-back').hidden=!stack.length;
  body.innerHTML=html;body.dataset.kind=sheet.kind;
  if(disclosures.length)body.querySelectorAll('details').forEach((el,i)=>{if(i<disclosures.length)el.open=disclosures[i];});
  body.scrollTop=scroll;
  renderPreviews();
}
function renderPreviews() {
  for(const canvas of dialog.querySelectorAll('canvas[data-preview],canvas[data-body-preview]')){
    const item=garage.find(x=>x.id===canvas.dataset.preview)||{body:canvas.dataset.bodyPreview,sensors:[]};
    const c=canvas.getContext('2d'),v=dimensions(item),w=canvas.width,h=canvas.height;
    if(canvas.dataset.bodyPreview)drawVehicle(c,item,'left',w/2,h*.45,w*.83,h*.75);
    else{
      const sc=h*.83/v.l;
      drawVehicle(c,item,'top',w/2,h/2,v.w*sc,v.l*sc);
      for(const s of item.sensors){
        c.fillStyle=appearance(s).colour;c.beginPath();c.arc(w/2+s.x*sc,h/2-s.y*sc,3,0,Math.PI*2);c.fill();
      }
    }
  }
}
function confirm(title,note,run,label) {open('confirm',{title,note,run,label},true);}
function mapSensors() {
  let sensors=visible(d);
  if(ui.iso)sensors=sensors.filter(s=>s.id===ui.iso);
  if(d.prefs.coverageMode==='individual')sensors=sensors.filter(s=>s.id===d.prefs.selected);
  return sensors;
}
const defaultZone={top:'wind',front:'grille',glass:'wind',left:'mirrorL',right:'mirrorR',rear:'rear',roof:'roofFront'};
function validFocusSensor() {
  const s=selected();
  if(!s)notify('Choose a sensor first.');
  return s;
}
function chooseBody(val) {
  if(d.body===val){close();return;}
  const old=dimensions(d);
  const probe=copy(d);changeBody(probe,val);
  const substantial=d.sensors.some((s,i)=>s.zone!==probe.sensors[i].zone||Math.hypot(probe.sensors[i].x-s.x,probe.sensors[i].y-s.y)>.28);
  const go=()=>{
    mutation(()=>changeBody(d,val));
    if(!available(d.prefs.zone,val))d.prefs.zone=defaultZone[d.prefs.view];
    close();refreshAll();notify(vehicles[val].name+' selected');
  };
  if(substantial)confirm('Change vehicle?',`Some mounting points shift with the new body. A mount unavailable on the new body becomes free placement. Current body length ${old.l.toFixed(2)} m.`,go,'Change vehicle');
  else go();
}
function selectAndOpen(s){
  select(s);open('sensor',{},!!sheet);
}
function act(name,val) {
  const s=selected(),a=assembly(),p=d.prefs,z=currentZone();
  switch(name){
    case 'options':case 'garage':case 'vehicles':case 'starters':case 'inventory':case 'design':case 'views':case 'map-style':
      open(name,{},!!sheet);break;
    case 'settings':case 'vehicle-settings':case 'help':case 'reference':open(name,{},true);break;
    case 'mount-detail':open('mount',{points:true},!!sheet);break;
    case 'mount-group':open('points',{group:val},true);break;
    case 'set-zone':
      setZone(val,true);
      open('mount',{points:true},false);break;
    case 'free-add':
      setZone('free',true);ui.free=true;close();refreshAll();notify('Tap anywhere in Top view to place a sensor');break;
    case 'free-move':
      if(!s)break;
      ui.free=s.id;p.mode='placement';p.view='top';p.placementZoom=1;p.placementPan={x:0,y:0};
      close();refreshAll();notify('Tap a new position for '+s.id);break;
    case 'picker':open('picker',{type:'camera',position:ui.free&&typeof ui.free==='object'?ui.free:null},!!sheet);break;
    case 'picker-type':sheet.args.type=val;renderSheet(false);break;
    case 'picker-zone':
      sheet.args.position=null;sheet.args.query='';
      setZone(val);renderSheet(false);$('picker-mount').focus();break;
    case 'profile-info':open('profile-info',{id:val},true);break;
    case 'custom-profile':open('custom',{type:val},true);break;
    case 'install':{
      const paired=sheet.args.paired;
      if(d.sensors.length+(paired?2:1)>LIMIT){notify('This design already has the maximum '+LIMIT+' sensors.');break;}
      const position=sheet.args.position;
      let installed;
      mutation(()=>{
        installed=addSensor(d,val,z.id,position?{...position,zone:'free'}:{});
        if(!installed)return;
        if(paired)cloneSensor(d,installed,'mirror');
        p.selected=installed.id;p.assembly=null;ui.iso=null;ui.flash={id:installed.id,at:performance.now()};animateInstall();
      },null,false);
      if(installed){
        if(!sheet.args.repeat)close();
        refreshAll();notify(installed.id+(paired?' and mirror installed':' installed'));
      }
      break;}
    case 'sensor':if(validFocusSensor())open('sensor',{},!!sheet);break;
    case 'open-sensor':selectAndOpen(d.sensors.find(x=>x.id===val));break;
    case 'change-profile':if(s)open('picker',{change:s.id,type:s.type},true);break;
    case 'use-profile':{
      const q=profileFor(d,val);if(!q||!s)break;
      if(q.type!==s.type){notify('Choose a profile of the same technology, or install a new sensor.');break;}
      mutation(()=>Object.assign(s,{profile:val,fov:q.fov,range:q.range}),null,false);
      backSheet();refreshAll();break;}
    case 'assemblies':open('assemblies',{here:sheet?.kind==='picker'||sheet?.kind==='mount'},!!sheet);break;
    case 'make-assembly':open('make-assembly',{},true);break;
    case 'assembly':if(a)open('assembly',{},!!sheet);break;
    case 'open-assembly':
      p.assembly=val;saveSoon();open('assembly',{},true);break;
    case 'add-assembly':{
      const template=templates[val],here=sheet.args.here,zone=here?z.id:template.home;
      if(d.sensors.length+template.items.length>LIMIT){notify('There is no space for the complete assembly.');break;}
      mutation(()=>{
        const group=placeAssembly(d,val,zone);
        p.assembly=group.id;p.zone=zone;p.selected=d.sensors.find(s=>s.assembly===group.id)?.id;
        p.mode='placement';p.view=viewFor(zone);ui.iso=null;
      },null,false);
      open('assembly',{},true);refreshAll();notify(template.name+' installed');break;}
    case 'clone-assembly':{
      if(!a)break;
      let group;
      mutation(()=>{
        group=cloneAssembly(d,a,val);if(!group)return;
        p.assembly=group.id;p.zone=group.zone;p.selected=d.sensors.find(s=>s.assembly===group.id)?.id;
        if(p.mode==='placement')p.view=viewFor(group.zone);
      },null);
      notify(group?(val==='mirror'?'Assembly mirrored':'Assembly duplicated'):'There is no space for the complete assembly.');break;}
    case 'assembly-hide':
      if(a)mutation(()=>{for(const x of d.sensors.filter(s=>s.assembly===a.id))x.hidden=val==='hide';ui.iso=null;},val==='hide'?'Assembly hidden':'Assembly visible');break;
    case 'remove-assembly':
      if(a)confirm('Remove assembly?','All sensors in '+a.name+' will be removed. You can undo this from the toolbar.',()=>{
        mutation(()=>{d.sensors=d.sensors.filter(s=>s.assembly!==a.id);d.assemblies=d.assemblies.filter(x=>x!==a);p.assembly=null;p.selected=null;ui.iso=null;});
        close();
      },'Remove assembly');break;
    case 'move-assembly-list':open('move',{assembly:true},true);break;
    case 'move-list':open('move',{},true);break;
    case 'move-target':
      if(sheet.args.assembly&&a)mutation(()=>{moveAssembly(d,a,val,sheet.args.stack);p.zone=val;p.view=viewFor(val);},null,false);
      else if(s)mutation(()=>{moveSensor(d,s,val);p.zone=val;p.view=viewFor(val);},null,false);
      backSheet();refreshAll();notify('Moved to '+mounts[val].name);break;
    case 'centre-mount':if(s)mutation(()=>moveSensor(d,s,s.zone),'Centred on '+mounts[s.zone].name);break;
    case 'nudge':
      if(s)mutation(()=>{
        s.x=round(clamp(s.x+Math.sin(+val*Math.PI/180)*.02,-40,40),4);
        s.y=round(clamp(s.y+Math.cos(+val*Math.PI/180)*.02,-40,40),4);
      },'Moved 2 cm',false);
      schedule();break;
    case 'aim':if(s&&s.fov<360)mutation(()=>{s.dir=angle(+val);});break;
    case 'duplicate-sensor':{
      if(!s)break;
      let newSensor;
      mutation(()=>{newSensor=cloneSensor(d,s,val,s.assembly&&val!=='mirror'?s.assembly:null);
        if(newSensor){p.selected=newSensor.id;p.zone=newSensor.zone;p.assembly=newSensor.assembly;ui.iso=null;if(val==='mirror'&&p.mode==='placement')p.view=viewFor(newSensor.zone);}
      });
      notify(newSensor?newSensor.id+(val==='mirror'?' mirrored':' duplicated'):'Sensor limit reached');break;}
    case 'remove-sensor':
      if(s){
        mutation(()=>{d.sensors=d.sensors.filter(x=>x!==s);p.selected=null;if(ui.iso===s.id)ui.iso=null;d.assemblies=d.assemblies.filter(a=>d.sensors.some(x=>x.assembly===a.id));},null,false);
        if(stack.length)backSheet();else close();refreshAll();notify(s.id+' removed');
      }break;
    case 'visibility':{
      const item=d.sensors.find(x=>x.id===val);
      if(item)mutation(()=>{item.hidden=!item.hidden;if(item.hidden&&ui.iso===val)ui.iso=null;},item.hidden?'Sensor shown':'Sensor hidden');
      break;}
    case 'reset-colour':if(s)mutation(()=>{s.colour=null;});break;
    case 'group-inventory':pref(x=>{x.inventory=val;});break;
    case 'show-inventory':case 'hide-inventory':
      mutation(()=>{for(const s of d.sensors)s.hidden=name==='hide-inventory';ui.iso=null;p.filters=Object.keys(types);});break;
    case 'isolate':{
      const target=d.sensors.find(x=>x.id===val);
      if(!target)break;
      if(ui.iso===val){ui.iso=null;refreshAll();break;}
      select(target);
      if(target.hidden)mutation(()=>{target.hidden=false;},null,false);
      if(!p.filters.includes(target.type))p.filters.push(target.type);
      ui.iso=val;p.mode='coverage';
      close();saveSoon();refreshAll();notify(val+' isolated');break;}
    case 'filter':
      pref(x=>{x.filters=x.filters.includes(val)?x.filters.filter(t=>t!==val):[...x.filters,val];ui.iso=null;});break;
    case 'all':pref(x=>{x.filters=Object.keys(types);ui.iso=null;});break;
    case 'show-coverage':if(s)focusSensor(s,'coverage');break;
    case 'locate':if(s)focusSensor(s,'placement');break;
    case 'mode':
      pref(x=>{x.mode=val;ui.free=false;});break;
    case 'view':
      if(sheet?.kind==='views')close();
      pref(x=>{x.view=val;x.placementZoom=1;x.placementPan={x:0,y:0};ui.free=false;
        if(val!=='top'&&!s)x.zone=defaultZone[val];
      });break;
    case 'coverage-mode':
      if(sheet?.kind==='map-style')close();
      pref(x=>{x.coverageMode=val;if(val==='individual'&&!selected())x.selected=mapSensors()[0]?.id||visible(d)[0]?.id||null;});break;
    case 'count-mode':pref(x=>{x.counts=x.counts==='sensors'?'types':'sensors';});break;
    case 'cycle-boundary':{
      const ids=sheet.args.ids,next=ids[(ids.indexOf(p.selected)+1)%ids.length];
      select(d.sensors.find(x=>x.id===next));renderSheet();break;}
    case 'expand':
      close();
      ui.expanded=!ui.expanded;$('app').classList.toggle('expanded',ui.expanded);refreshAll();break;
    case 'zoom-list':open('zoom');break;
    case 'quick-scale':
      p.zoom=p.zoom===10?'auto':10;p.pan={x:0,y:0};saveSoon();refreshAll();
      $('map-tools').querySelector('[data-act="quick-scale"]').focus();break;
    case 'zoom-in':case 'zoom-out':zoomBy(name==='zoom-in'?1.45:1/1.45);refreshAll();break;
    case 'map-zoom':
      p.zoom=val==='auto'?'auto':val==='close'?3:+val;p.pan={x:0,y:0};saveSoon();close();refreshAll();break;
    case 'fit-selected':
      if(s){p.zoom=round(Math.max(2,extent(s)*1.05),1);p.pan={x:0,y:0};close();saveSoon();refreshAll();}
      else notify('Choose a sensor first.');break;
    case 'recentre':
      if(p.mode==='coverage')p.pan={x:0,y:0};else{p.placementZoom=1;p.placementPan={x:0,y:0};}
      close();saveSoon();refreshAll();break;
    case 'undo':close();travel(true);break;
    case 'redo':close();travel(false);break;
    case 'new-design':open('new',{},true);break;
    case 'open-design':setDesign(garage.find(x=>x.id===val));break;
    case 'rename-design':open('rename',{id:val||d.id},!!sheet);break;
    case 'copy-design':{
      const clone=copy(garage.find(x=>x.id===val));clone.id=uid();clone.name=(clone.name+' copy').slice(0,80);clone.updated=Date.now();
      garage.push(clone);setDesign(clone);notify('Design duplicated');break;}
    case 'delete-design':{
      const target=garage.find(x=>x.id===val);
      confirm('Delete design?',target.name+' will be removed from this device.',()=>{
        garage=garage.filter(x=>x.id!==val);
        if(!garage.length)garage.push(newDesign('New vehicle','sedan','empty'));
        if(d.id===target.id)setDesign(garage[0]);
        open('garage');saveSoon();notify('Design deleted');
      },'Delete design');break;}
    case 'body':chooseBody(val);break;
    case 'starter':{
      const run=()=>{mutation(()=>{applyStarter(d,val);ui.iso=null;});close();notify(starters[val].name+' loaded');};
      if(d.sensors.length)confirm('Replace sensor layout?','The selected architecture replaces the current sensors. This operation can be undone.',run,'Load layout');else run();break;}
    case 'clear':
      if(d.sensors.length)confirm('Clear all sensors?','The current vehicle and custom profiles will be kept.',()=>{
        mutation(()=>{applyStarter(d,'empty');ui.iso=null;});close();notify('Sensors cleared');
      },'Clear sensors');else notify('This vehicle is already empty.');break;
    case 'reset-dims':mutation(()=>changeBody(d,d.body));notify('Representative dimensions restored');break;
    case 'import':$('import-file').click();break;
    case 'export-json':{
      const all=val==='all',file=new File([JSON.stringify(wrap(all?garage:[d],all),null,2)],all?'ADAS-Studio-Garage.json':filename(d.name)+'.json',{type:'application/json'});
      open('share',{file},true);break;}
    case 'export-image':exportImage(val);break;
    case 'download-file':download(sheet.args.file);break;
    case 'share-file':navigator.share?.({files:[sheet.args.file]}).catch(err=>{if(err.name!=='AbortError')notify('Sharing is unavailable. Choose Save file.');});break;
    case 'confirm':sheet.args.run();break;
    case 'back-sheet':backSheet();break;
    case 'close-sheet':close();break;
    case 'update':installUpdate();break;
  }
}
document.addEventListener('click',e=>{
  const target=e.target.closest('[data-act]');
  if(!target||target.disabled||!d)return;
  act(target.dataset.act,target.dataset.val);
});
const formNumber=(form,name,lo,hi)=>clamp(Number(new FormData(form).get(name)),lo,hi);
document.addEventListener('submit',e=>{
  const form=e.target,kind=form.dataset.form;if(!kind)return;e.preventDefault();
  const name=new FormData(form).get('name')?.trim().slice(0,80);
  if((kind==='new'||kind==='rename'||kind==='custom'||kind==='assembly')&&!name){notify('Enter a name to continue.');return;}
  if(kind==='new'){
    const design=newDesign(name,$('new-body').value,$('new-starter').value);
    garage.push(design);setDesign(design);notify('Design created');
  }else if(kind==='rename'){
    const target=garage.find(x=>x.id===sheet.args.id);
    if(target===d)mutation(()=>{d.name=name;},null,false);
    else{target.name=name;target.updated=Date.now();saveSoon();}
    if(stack.length)backSheet();else close();
    refreshAll();notify('Design renamed');
  }else if(kind==='dimensions'){
    const l=formNumber(form,'length',2,9),w=formNumber(form,'width',1.1,3.5);
    const go=()=>{mutation(()=>changeBody(d,d.body,l,w));close();notify('Vehicle dimensions saved');};
    const old=dimensions(d);
    if(d.sensors.length&&Math.max(Math.abs(l-old.l),Math.abs(w-old.w))>.32)confirm('Move mounts with the body?','Sensor positions are adjusted to remain relative to the new dimensions.',go,'Save dimensions');else go();
  }else if(kind==='assembly'){
    const ids=new FormData(form).getAll('member'),members=d.sensors.filter(s=>ids.includes(s.id));
    if(!members.length){notify('Choose at least one installed sensor.');return;}
    const group={id:uid(),name,zone:members[0].zone};
    mutation(()=>{
      for(const item of members)item.assembly=group.id;
      d.assemblies=d.assemblies.filter(a=>d.sensors.some(s=>s.assembly===a.id));
      d.assemblies.push(group);d.prefs.assembly=group.id;d.prefs.selected=members[0].id;d.prefs.zone=group.zone;
    },null,false);
    open('assembly',{},false);refreshAll();notify('Assembly created');
  }else if(kind==='custom'){
    const type=$('custom-tech').value;
    const profile={id:'custom-'+uid(),name,type,fov:formNumber(form,'fov',1,360),range:formNumber(form,'range',.1,600),grade:'Custom'};
    if(d.custom.length>=256){notify('Custom profile limit reached.');return;}
    mutation(()=>d.custom.push(profile),null,false);
    backSheet();if(sheet?.kind==='picker')sheet.args.type=type;
    renderSheet();notify('Custom profile saved');
  }
});
function setNumeric(s,key,value) {
  if(!Number.isFinite(value))return;
  if(key==='dir')s.dir=angle(Math.round(value));
  if(key==='fov')s.fov=clamp(Math.round(value),1,360);
}
function finishSlider(){
  if(!slider)return;
  const before=slider;slider=null;
  if(JSON.stringify(before)!==JSON.stringify(d))commit(before);
}
function updateDirectionControls(s){
  for(const el of dialog.querySelectorAll('[data-number="dir"],[data-slider="dir"],[data-act="aim"]'))el.disabled=s.fov===360;
}
document.addEventListener('input',e=>{
  const input=e.target;
  if(input.id==='picker-search'&&sheet?.kind==='picker'){
    sheet.args.query=input.value;
    syncPickerSearch();
    return;
  }
  if(input.id==='beam-opacity'&&d){
    const value=input.valueAsNumber;
    d.prefs.beamOpacity=value;
    const label=value+'%';
    input.setAttribute('aria-valuetext',label);
    $('beam-opacity-value').textContent=label;
    saveSoon();schedule();
    return;
  }
  const s=selected(),key=input.dataset.slider||input.dataset.number;
  if(!s||!key||input.value===''||!Number.isFinite(input.valueAsNumber))return;
  const value=input.valueAsNumber;
  if(value<+input.min||value>+input.max)return;
  slider??=copy(d);
  setNumeric(s,key,value);
  const partner=input.dataset.slider?'number':'slider';
  const control=dialog.querySelector(`[data-${partner}="${key}"]`);
  if(control)control.value=key==='dir'?value:s[key];
  if(key==='fov')updateDirectionControls(s);
  schedule();renderDock();
});
document.addEventListener('change',e=>{
  if(!d)return;
  const el=e.target,s=selected(),a=assembly(),p=d.prefs,id=el.id;
  if(el.dataset.slider){finishSlider();return;}
  if(el.dataset.number&&s){
    if(el.value!==''&&Number.isFinite(el.valueAsNumber)){
      slider??=copy(d);
      setNumeric(s,el.dataset.number,el.valueAsNumber);
    }
    finishSlider();
    el.value=s[el.dataset.number];
    const range=dialog.querySelector(`[data-slider="${el.dataset.number}"]`);if(range)range.value=el.value;
    if(el.dataset.number==='fov')updateDirectionControls(s);
    renderDock();schedule();return;
  }
  if(id==='sensor-name'&&s){
    mutation(()=>{s.name=el.value.trim().slice(0,80)||s.name;},null,false);
    el.value=s.name;renderDock();schedule();
  }else if(id==='assembly-name'&&a){
    mutation(()=>{a.name=el.value.trim().slice(0,80)||a.name;},null,false);el.value=a.name;$('sheet-title').textContent=a.name;renderDock();
  }else if(id==='sensor-colour'&&s){mutation(()=>{s.colour=el.value;},null,false);refreshAll(false);}
  else if(id==='sensor-pattern'&&s){mutation(()=>{s.style=+el.value;},null,false);refreshAll(false);}
  else if(['placementLabels','coverageLabels','placementStyle'].includes(id)){p[id]=el.value;saveSoon();refreshAll(false);}
  else if(el.classList.contains('setting-check')){p[id]=el.checked;saveSoon();refreshAll(false);}
  else if(id==='picker-mount'){
    if(el.value!=='free')sheet.args.position=null;
    setZone(el.value);
  }
  else if(id==='repeat-install')sheet.args.repeat=el.checked;
  else if(id==='paired')sheet.args.paired=el.checked;
  else if(id==='template-here')sheet.args.here=el.checked;
  else if(id==='stack-move')sheet.args.stack=el.checked;
});
document.addEventListener('focusout',e=>{if(e.target.dataset.slider||e.target.dataset.number)finishSlider();});
$('import-file').addEventListener('change',async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  try{
    if(file.size>6e6)throw Error('This file is larger than the 6 MB import limit.');
    const payload=importDesigns(JSON.parse(await file.text()));
    for(const item of payload.designs){
      item.id=uid();item.updated=Date.now();garage.push(item);
    }
    setDesign(payload.designs[0]);
    notify(payload.legacy?'Version 6 imported. Mounting points inferred.':payload.designs.length>1?'Garage imported':'Design imported');
  }catch(err){notify(err instanceof SyntaxError?'This file is not valid JSON.':err.message||'Could not import the design.');}
});
function filename(text){return text.trim().replace(/[^a-z0-9]+/gi,'-').replace(/^-|-$/g,'')||'ADAS-Studio';}
function download(file) {
  const link=document.createElement('a'),url=URL.createObjectURL(file);
  link.href=url;link.download=file.name;document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
}
function exportImage(mode) {
  const clone=copy(d),source=sheet;clone.prefs.mode=mode;
  const {width,height}=diagram.size();
  if(!width||!height){notify('Open the diagram first.');return;}
  const dpi=900/Math.max(width,height);
  const scene=document.createElement('canvas');
  scene.width=Math.round(width*dpi);scene.height=Math.round(height*dpi);
  const image=new Diagram(scene);
  image.draw(clone,{...ui,drag:null,flash:null},{size:{width,height,dpi},export:true});
  image.exportCanvas().toBlob(blob=>{
    if(!blob){notify('Image export could not be created.');return;}
    if(sheet!==source)return;
    open('share',{file:new File([blob],filename(clone.name)+'-'+mode+'.png',{type:'image/png'})},!!source);
  },'image/png');
}

const pointers=new Map();
let gesture=null,lastTap=null;
const relative=e=>{
  const {left,top}=canvas.getBoundingClientRect();
  return {x:e.clientX-left,y:e.clientY-top};
};
const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const dist=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y);
function zoomBy(factor,anchor=null) {
  const p=d.prefs, map=p.mode==='coverage';
  const t=diagram.transform(d,diagram.w,diagram.h,map);
  if(map){
    const scale=t.radius;
    const next=clamp(round(scale/factor,2),.6,1600);
    if(anchor){
      const dx=anchor.x-diagram.w/2,dy=anchor.y-diagram.h/2;
      const nextSc=Math.min(diagram.w,diagram.h)*.445/next;
      p.pan.x=clamp(p.pan.x+dx*(1/t.sc-1/nextSc),-3500,3500);
      p.pan.y=clamp(p.pan.y-dy*(1/t.sc-1/nextSc),-3500,3500);
    }
    p.zoom=next;
  }else{
    const previous=p.placementZoom;
    p.placementZoom=clamp(round(previous*factor,3),1,4);
    if(anchor){
      const delta=p.placementZoom/previous;
      p.placementPan.x+=(1-delta)*(anchor.x-diagram.w/2-p.placementPan.x);
      p.placementPan.y+=(1-delta)*(anchor.y-diagram.h/2-p.placementPan.y);
    }
    if(p.placementZoom===1)p.placementPan={x:0,y:0};
  }
  saveSoon();schedule();
}
function nearest(points,p,filter=()=>true) {
  return points.filter(filter).map(x=>[x,dist(p,x)]).filter(([x,d])=>d<=x.r).sort((a,b)=>a[1]-b[1])[0]?.[0];
}
function startPointer(e) {
  if(!d||!diagram.project||e.button>0)return;
  const pt=relative(e);
  pointers.set(e.pointerId,pt);
  canvas.setPointerCapture(e.pointerId);
  if(pointers.size===2){
    if(gesture?.before&&gesture.moved)commit(gesture.before);
    const [a,b]=pointers.values();
    gesture={kind:'pinch',centre:mid(a,b),dist:Math.max(1,dist(a,b)),moved:true};
    ui.drag=null;
    return;
  }
  if(pointers.size>2)return;
  const map=d.prefs.mode==='coverage',s=selected();
  const editing=!ui.free;
  let hit=editing?nearest(diagram.handles,pt):null;
  const marker=nearest(diagram.hits,pt,x=>x.kind!=='zone');
  if(hit?.kind==='move'&&marker?.kind==='cluster')hit={...hit,marker};
  if(!hit&&!map&&!ui.free&&marker?.kind==='sensor'&&s?.id===marker.ids[0])hit={kind:'move',...marker};
  if(!hit&&!marker&&editing&&s&&diagram.canDragWedge(pt))hit={kind:'aim'};
  gesture={kind:hit?.kind||'pan',start:pt,last:pt,pointer:e.pointerId,moved:false,hit,marker};
  if(hit) {
    gesture.before=copy(d);
    gesture.x=s.x;gesture.y=s.y;
    gesture.zone=s.zone;
    gesture.world=diagram.world(pt.x,pt.y);
    if(hit.kind==='aim'){
      const origin=map?diagram.screen(s.x,s.y):diagram.projected(s);
      gesture.angleOffset=angle(direction(pt.x-origin.x,origin.y-pt.y)-s.dir);
    }
  }
}
function movePointer(e) {
  if(!pointers.has(e.pointerId)||!gesture)return;
  const pt=relative(e);pointers.set(e.pointerId,pt);
  const g=gesture,p=d.prefs,map=p.mode==='coverage';
  if(g.kind==='pinch'){
    if(pointers.size!==2)return;
    const [a,b]=pointers.values(),newDist=Math.max(1,dist(a,b)),centre=mid(a,b);
    if(map){
      const t=diagram.transform(d,diagram.w,diagram.h,true);
      p.pan.x=clamp(p.pan.x-(centre.x-g.centre.x)/t.sc,-3500,3500);p.pan.y=clamp(p.pan.y+(centre.y-g.centre.y)/t.sc,-3500,3500);
    }else if(p.placementZoom>1){
      p.placementPan.x+=centre.x-g.centre.x;p.placementPan.y+=centre.y-g.centre.y;
    }
    zoomBy(newDist/g.dist,centre);g.dist=newDist;g.centre=centre;return;
  }
  if(g.pointer!==e.pointerId)return;
  if(!g.moved&&dist(pt,g.start)<5)return;
  g.moved=true;ui.drag=g.kind;
  const s=selected();
  if(g.kind==='pan'){
    const dx=pt.x-g.last.x,dy=pt.y-g.last.y;
    if(map){
      const sc=diagram.project.sc;
      p.pan.x=clamp(p.pan.x-dx/sc,-3500,3500);p.pan.y=clamp(p.pan.y+dy/sc,-3500,3500);
    }else if(p.placementZoom>1){
      p.placementPan.x=clamp(p.placementPan.x+dx,-800,800);p.placementPan.y=clamp(p.placementPan.y+dy,-800,800);
    }
  }else if(s&&g.kind==='move'){
    const v=dimensions(d);
    if(p.view==='top'||p.view==='roof') {
      const world=diagram.world(pt.x,pt.y);
      let x=clamp(g.x+world.x-g.world.x,-40,40),y=clamp(g.y+world.y-g.world.y,-40,40),zone=g.zone;
      if(p.snap){
        let best=.13, snap=null;
        for(const z of Object.values(mounts).filter(z=>z.id!=='free'&&available(z.id,d.body))){
          const pos=origin(d,z.id),delta=Math.hypot(pos.x-x,pos.y-y);
          if(delta<best-1e-8||Math.abs(delta-best)<1e-8&&z.id===g.zone){best=delta;snap={...pos,zone:z.id};}
        }
        if(snap){x=snap.x;y=snap.y;zone=snap.zone;}
      }
      s.x=round(x,5);s.y=round(y,5);s.zone=zone;p.zone=zone;
    }else if(p.view==='left'||p.view==='right'){
      s.y=round(clamp(g.y+(p.view==='right'?1:-1)*(pt.x-g.start.x)*v.l/diagram.project.carW,-40,40),5);
    }else {
      s.x=round(clamp(g.x+(p.view==='rear'?-1:1)*(pt.x-g.start.x)*v.w/diagram.project.carW,-40,40),5);
    }
  }else if(s){
    const o=map?diagram.screen(s.x,s.y):diagram.projected(s);
    const current=direction(pt.x-o.x,o.y-pt.y);
    if(g.kind==='aim'&&dist(pt,o)>=12){
      s.dir=angle(Math.round(current-g.angleOffset));
      if(!map&&p.placementStyle==='wedges')$('map-badge').textContent=aimBadge(s);
    }
  }
  g.last=pt;schedule();
}
function endPointer(e,cancel=false) {
  const pt=pointers.get(e.pointerId);if(!pt)return;
  pointers.delete(e.pointerId);
  const g=gesture;if(!g)return;
  if(g.kind==='pinch'){
    if(!pointers.size){gesture=null;refreshAll();saveSoon();}
    return;
  }
  if(g.pointer!==e.pointerId)return;
  gesture=null;ui.drag=null;
  if(g.moved){
    if(g.before&&JSON.stringify(g.before)!==JSON.stringify(d))commit(g.before);
    if(g.kind==='move'&&selected()?.zone!==g.zone)notify('Snapped to '+mounts[selected().zone].name);
    saveSoon();refreshAll();
  }else if(!cancel)tapMap(pt,g);
}
function tapMap(pt,g){
  const map=d.prefs.mode==='coverage',world=diagram.world(pt.x,pt.y);
  if(!map&&ui.free){
    const s=d.sensors.find(s=>s.id===ui.free);
    const coords={x:round(clamp(world.x,-40,40),5),y:round(clamp(world.y,-40,40),5)};
    if(s){
      mutation(()=>Object.assign(s,coords,{zone:'free'}),'Position updated');ui.free=false;refreshAll();
    }else{
      ui.free=coords;open('picker',{type:'camera',position:coords});ui.free=false;refreshAll();
    }
    return;
  }
  if(g.hit&&g.hit.kind!=='move')return;
  if(g.marker){
    if(g.marker.ids.length>1)open('cluster',{ids:g.marker.ids});
    else{
      const s=d.sensors.find(x=>x.id===g.marker.ids[0]);
      if(d.prefs.selected===s.id)open('sensor');else select(s);
    }
    return;
  }
  if(map){
    const candidates=hitBoundary(mapSensors(),world.x,world.y,9/diagram.project.sc);
    if(candidates.length>1){open('boundary',{ids:candidates.map(s=>s.id)});return;}
    if(candidates.length===1){selectAndOpen(candidates[0]);return;}
  }else{
    const z=nearest(diagram.hits,pt,x=>x.kind==='zone');
    if(z){const was=d.prefs.zone===z.id&&!selected();setZone(z.id);if(was)open('mount',{points:true});return;}
  }
  if(lastTap&&performance.now()-lastTap.at<330&&dist(lastTap,pt)<22){zoomBy(1.5,pt);lastTap=null;refreshAll();return;}
  lastTap={...pt,at:performance.now()};
}
canvas.addEventListener('pointerdown',startPointer);
canvas.addEventListener('pointermove',movePointer);
canvas.addEventListener('pointerup',e=>endPointer(e));
canvas.addEventListener('pointercancel',e=>endPointer(e,true));
canvas.addEventListener('lostpointercapture',e=>endPointer(e,true));
canvas.addEventListener('wheel',e=>{
  e.preventDefault();zoomBy(e.deltaY<0?1.13:1/1.13,relative(e));refreshAll(false);
},{passive:false});
canvas.addEventListener('keydown',e=>{
  if(['+','=','-'].includes(e.key)){
    e.preventDefault();zoomBy(e.key==='-'?1/1.45:1.45);
  }else if(e.key==='Enter'){e.preventDefault();open('inventory');}
});
function installUpdate(){
  if(!pendingUpdate)return;
  saveNow().then(ok=>{
    if(!ok){notify('Export your design before installing this update.');return;}
    navigator.serviceWorker.addEventListener('controllerchange',()=>location.reload(),{once:true});
    pendingUpdate.postMessage({type:'ACTIVATE'});
  });
}
async function pwa() {
  if(!('serviceWorker' in navigator)||!window.isSecureContext)return;
  try{
    const registration=await navigator.serviceWorker.register('./sw.js',{updateViaCache:'none'});
    const check=()=>{
      if(registration.waiting&&navigator.serviceWorker.controller&&registration.waiting!==pendingUpdate){
        pendingUpdate=registration.waiting;notify('An update is available in Options.');
        if(sheet?.kind==='options')renderSheet();
      }
    };
    const ping=async()=>{
      const worker=registration.active;
      if(!worker)return;
      const channel=new MessageChannel();
      channel.port1.onmessage=e=>{if(e.data?.ready){offlineReady=true;status();}channel.port1.close();};
      worker.postMessage({type:'READY'},[channel.port2]);
    };
    registration.addEventListener('updatefound',()=>{
      registration.installing?.addEventListener('statechange',()=>{check();ping();});
    });
    navigator.serviceWorker.addEventListener('controllerchange',()=>{ping();});
    await navigator.serviceWorker.ready;ping();check();
    window.addEventListener('online',()=>registration.update().catch(()=>{}));
  }catch{}
}
const observer=new ResizeObserver(schedule);
observer.observe($('map'));
function keyboardViewport(){
  const viewport=window.visualViewport;
  if(!viewport)return;
  const keyboard=document.activeElement?.matches('input:not([type=range]):not([type=checkbox]),textarea,select');
  dialog.style.setProperty('--keyboard-height',keyboard?`${Math.max(0,window.innerHeight-viewport.height-viewport.offsetTop)}px`:'0px');
}
window.visualViewport?.addEventListener('resize',keyboardViewport);
dialog.addEventListener('focusout',()=>requestAnimationFrame(keyboardViewport));
window.addEventListener('pagehide',()=>{finishSlider();if(saveTimer)saveNow();});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'){finishSlider();if(saveTimer)saveNow();}else schedule();});
window.addEventListener('keydown',e=>{
  if(!d||dialog.open||e.target.matches('input,select,textarea'))return;
  if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==='z'){e.preventDefault();travel(!e.shiftKey);}
});
for(const [id,icon] of [['options','menu'],['sheet-back','back'],['sheet-close','close']])$(id).innerHTML=I(icon);
document.querySelector('.brand').addEventListener('click',e=>{e.preventDefault();if(d)open('garage');});
document.querySelector('.garage-btn').innerHTML=I('garage');
const saved=await loadGarage();
garage=saved.items;
const existing=!!garage.length;
if(!existing)garage=[newDesign()];
d=garage.find(s=>s.id===saved.active)||garage[0];
if(existing){knownDesigns=new Map(garage.map(item=>[item.id,JSON.stringify(item)]));knownActive=d.id;}
refreshAll();
if(saved.recovered&&!existing)notify('Saved garage unavailable. A new design is open.');
if(existing&&!d.prefs.restore)open('garage');
status();saveSoon();pwa();
