import {types,vehicles,mounts,profiles,starters,templates,available,patterns} from './catalog.js';
import {clamp,angle,round} from './geometry.js';

export const LIMIT=128;
export const VERSION=1;
export const copy=value=>JSON.parse(JSON.stringify(value));
export const uid=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
export const defaultPrefs=()=>({
  mode:'coverage',view:'top',zone:'wind',selected:null,assembly:null,coverageMode:'clear',beamOpacity:50,zoom:'auto',
  pan:{x:0,y:0},placementZoom:1,placementPan:{x:0,y:0},placementLabels:'id',coverageLabels:'id',
  placementStyle:'wedges',aimLines:false,ghosts:true,counts:'sensors',filters:Object.keys(types),
  snap:true,restore:true,inventory:'type'
});
export function dimensions(d) {
  const v=vehicles[d.body];
  return {...v,l:d.length||v.l,w:d.width||v.w};
}
export function origin(d,id) {
  const v=dimensions(d),z=mounts[id]||mounts.free;
  return {x:round(z.x*v.w,5),y:round((typeof z.y==='function'?z.y(v):z.y)*v.l,5)};
}
export function profileFor(d,id) {return profiles[id]||d.custom.find(p=>p.id===id);}
export function newDesign(name='Project Aurora',body='sedan',starter='fusion') {
  const d={id:uid(),name,body,starter,length:null,width:null,custom:[],sensors:[],assemblies:[],seq:{camera:0,radar:0,lidar:0,ultra:0},prefs:defaultPrefs(),updated:Date.now()};
  applyStarter(d,starter);
  return d;
}
export function nextIdentity(d,type) {
  const n=++d.seq[type];
  return {id:types[type].prefix+n,style:(n-1)%patterns.length,shade:(Math.floor((n-1)/patterns.length)*2+n-1)%types[type].colours.length};
}
export const appearance=s=>({colour:s.colour||types[s.type].colours[s.shade],dash:patterns[s.style]||[]});
function initialName(p,z) {
  if(z.id==='free')return p.name;
  if(z.group==='glass'&&p.type==='camera'){
    const labels={camwide:'Windscreen wide camera',cammid:'Windscreen medium camera',camnarrow:'Windscreen telephoto camera',cam12:'Windscreen 12 MP telephoto'};
    return labels[p.id]||'Windscreen '+p.name.toLowerCase();
  }
  return z.name+' '+types[p.type].name.toLowerCase();
}
export function addSensor(d,id,zone,overrides={}) {
  const p=profileFor(d,id);
  if(!p||d.sensors.length>=LIMIT) return null;
  const z=mounts[zone]||mounts.free;
  const s={...origin(d,z.id),dir:z.dir,fov:p.fov,zone:z.id,
    name:initialName(p,z),
    hidden:false,assembly:null,colour:null,...overrides,profile:id,type:p.type,range:p.range,...nextIdentity(d,p.type)};
  d.sensors.push(s);return s;
}
export function applyStarter(d,key) {
  d.starter=key;
  d.assemblies=[];
  d.sensors=[];
  for(const [p,z,a,x] of starters[key].items) {
    const change={};
    if(a!=null)change.dir=angle(a);
    if(x!=null)change.x=round(x*dimensions(d).w,5);
    addSensor(d,p,z,change);
  }
  d.prefs.selected=null;d.prefs.assembly=null;
}
export function changeBody(d,body,l=null,w=null) {
  const old=dimensions(d);
  const anchors=new Map(d.sensors.map(s=>[s.id,origin(d,s.zone)]));
  d.body=body;d.length=l;d.width=w;
  const now=dimensions(d);
  for(const s of d.sensors) {
    const from=anchors.get(s.id);
    if(!available(s.zone,body)) {
      s.zone='free';s.x=round(s.x*now.w/old.w,5);s.y=round(s.y*now.l/old.l,5);continue;
    }
    const to=origin(d,s.zone);
    s.x=round(to.x+(s.x-from.x)*now.w/old.w,5);
    s.y=round(to.y+(s.y-from.y)*now.l/old.l,5);
  }
  for(const a of d.assemblies) if(!available(a.zone,body))a.zone='free';
}
export function mirrorName(name) {
  return name.replace(/\bleft\b|\bright\b/gi,word=>{
    const other=word.toLowerCase()==='left'?'right':'left';
    return word[0]===word[0].toUpperCase()?other[0].toUpperCase()+other.slice(1):other;
  });
}
export function cloneSensor(d,s,mode='exact',assembly=null) {
  const mirrored=mode==='mirror';
  const p=addSensor(d,s.profile,mirrored?mounts[s.zone].mirror:s.zone,{
    x:mirrored?-s.x:round(s.x+(mode==='offset'?.10:0),5),y:s.y,
    zone:mirrored?mounts[s.zone].mirror:s.zone,dir:mirrored?angle(-s.dir):s.dir,
    fov:s.fov,hidden:s.hidden,assembly,colour:s.colour,
    name:mirrored?mirrorName(s.name):s.name
  });
  return p;
}
export function moveSensor(d,s,zone) {
  Object.assign(s,origin(d,zone),{zone});
}
export function placeAssembly(d,key,zone,paired=false) {
  const t=templates[key],z=mounts[zone]||mounts[t.home];
  if(d.sensors.length+t.items.length*(paired?2:1)>LIMIT)return null;
  const assembly={id:uid(),name:t.name,zone:z.id};
  d.assemblies.push(assembly);
  const anchor=origin(d,z.id);
  for(const [key,,relative,x] of t.items) {
    const isSide=key==='camforward'||key==='camback';
    addSensor(d,key,z.id,{x:round(anchor.x+(x||0)*dimensions(d).w,5),y:anchor.y,
      dir:angle(z.dir+(relative===180?0:(relative??0)*(isSide&&z.x>0?-1:1))),
      assembly:assembly.id});
  }
  if(paired)cloneAssembly(d,assembly,'mirror');
  return assembly;
}
export function cloneAssembly(d,a,mode) {
  const members=d.sensors.filter(s=>s.assembly===a.id);
  if(d.sensors.length+members.length>LIMIT)return null;
  const mirrored=mode==='mirror';
  const b={id:uid(),name:mirrored?mirrorName(a.name)+' · mirrored':a.name+' copy',zone:mirrored?mounts[a.zone].mirror:a.zone};
  d.assemblies.push(b);
  for(const s of members)cloneSensor(d,s,mode,b.id);
  return b;
}
export function moveAssembly(d,a,target,stack=false) {
  const old=origin(d,a.zone),next=origin(d,target);
  for(const s of d.sensors.filter(s=>s.assembly===a.id)) {
    if(stack)Object.assign(s,next);
    else {s.x=round(s.x+next.x-old.x,5);s.y=round(s.y+next.y-old.y,5);}
    s.zone=target;
  }
  a.zone=target;
}
export function visible(d) {
  return d.sensors.filter(s=>!s.hidden&&d.prefs.filters.includes(s.type));
}

function fail(message='This file does not contain a supported design.') {throw new Error(message);}
const validName=(v,fallback)=>typeof v==='string'&&v.trim()?v.trim().slice(0,80):fallback;
const validColour=v=>typeof v==='string'&&/^#[\da-f]{6}$/i.test(v)?v:null;
const has=(obj,k)=>Object.hasOwn(obj,k);
const between=(n,lo,hi)=>Number.isFinite(n)&&n>=lo&&n<=hi;
const safeID=(id)=>typeof id==='string'&&/^[\w-]{1,90}$/.test(id);
const invalidSensor=()=>fail('A sensor has invalid coordinates, direction or field of view.');
function readPrefs(incoming,d) {
  const p=defaultPrefs();
  if(!incoming||typeof incoming!=='object') return p;
  const selections={
    mode:['placement','coverage'],view:['top','front','glass','left','right','rear','roof'],
    coverageMode:['standard','clear','overlap','individual'],placementStyle:['markers','arrows','wedges'],
    placementLabels:['id','name','both','selected','none'],coverageLabels:['id','name','both','selected','none'],
    counts:['sensors','types'],inventory:['type','zone']
  };
  for(const [k,allowed] of Object.entries(selections))if(allowed.includes(incoming[k]))p[k]=incoming[k];
  for(const k of ['snap','restore','aimLines','ghosts'])if(typeof incoming[k]==='boolean')p[k]=incoming[k];
  if(has(mounts,incoming.zone)&&available(incoming.zone,d.body)) p.zone=incoming.zone;
  if(d.sensors.some(s=>s.id===incoming.selected))p.selected=incoming.selected;
  if(d.assemblies.some(a=>a.id===incoming.assembly))p.assembly=incoming.assembly;
  if(incoming.zoom==='auto'||between(incoming.zoom,.6,1600))p.zoom=incoming.zoom;
  if(between(incoming.beamOpacity,0,100))p.beamOpacity=Math.round(incoming.beamOpacity);
  if(between(incoming.placementZoom,1,4))p.placementZoom=incoming.placementZoom;
  for(const k of ['pan','placementPan'])if(between(incoming[k]?.x,-3500,3500)&&between(incoming[k]?.y,-3500,3500))p[k]=incoming[k];
  if(Array.isArray(incoming.filters))p.filters=[...new Set(incoming.filters.filter(t=>has(types,t)))];
  return p;
}
function current(raw) {
  if(!raw||!has(vehicles,raw.body)||!Array.isArray(raw.sensors)||raw.sensors.length>LIMIT)fail();
  const d=newDesign(validName(raw.name,'Imported design'),raw.body,'empty');
  if(safeID(raw.id))d.id=raw.id;
  if(has(starters,raw.starter))d.starter=raw.starter;
  if(raw.length!=null&&!between(raw.length,2,9)||raw.width!=null&&!between(raw.width,1.1,3.5))fail('The imported vehicle dimensions are outside the supported limits.');
  d.length=raw.length??null;d.width=raw.width??null;
  const seen=new Set();
  if(raw.custom!=null&&(!Array.isArray(raw.custom)||raw.custom.length>256))fail();
  for(const p of raw.custom||[]) {
    if(!p||!has(types,p.type)||!safeID(p.id)||has(profiles,p.id)||seen.has(p.id)||!between(p.fov,1,360)||!between(p.range,.1,600))fail('A custom profile is invalid.');
    seen.add(p.id);
    d.custom.push({id:p.id,type:p.type,name:validName(p.name,'Custom '+types[p.type].name),fov:p.fov,range:p.range,grade:'Custom'});
  }
  seen.clear();
  if(raw.assemblies!=null&&(!Array.isArray(raw.assemblies)||raw.assemblies.length>LIMIT))fail();
  for(const a of raw.assemblies||[]) {
    if(!a||!safeID(a.id)||seen.has(a.id)||!has(mounts,a.zone))fail('An assembly is invalid.');
    seen.add(a.id);d.assemblies.push({id:a.id,name:validName(a.name,'Sensor assembly'),zone:a.zone});
  }
  seen.clear();
  for(const s of raw.sensors) {
    const profile=s&&profileFor(d,s.profile);
    if(!s||!has(types,s.type)||profile?.type!==s.type||
       !between(s.x,-40,40)||!between(s.y,-40,40)||!Number.isFinite(s.dir)||
       !between(s.fov,1,360)||!has(mounts,s.zone))invalidSensor();
    const n=Number(String(s.id).slice(1));
    if(!Number.isInteger(n)||n<1||n>1e8||s.id!==types[s.type].prefix+n||seen.has(s.id))fail('A sensor identifier is invalid or duplicated.');
    seen.add(s.id);
    d.seq[s.type]=Math.max(d.seq[s.type],n);
    d.sensors.push({id:s.id,type:s.type,profile:s.profile,name:validName(s.name,profile.name),zone:s.zone,x:s.x,y:s.y,dir:angle(s.dir),
      fov:s.fov,range:profile.range,hidden:s.hidden===true,assembly:d.assemblies.some(a=>a.id===s.assembly)?s.assembly:null,
      colour:validColour(s.colour),style:Number.isInteger(s.style)&&patterns[s.style]?s.style:(n-1)%patterns.length,
      shade:Number.isInteger(s.shade)&&types[s.type].colours[s.shade]?s.shade:(n-1)%types[s.type].colours.length});
  }
  for(const t in types)if(Number.isInteger(raw.seq?.[t])&&between(raw.seq[t],0,1e8))d.seq[t]=Math.max(d.seq[t],raw.seq[t]);
  d.prefs=readPrefs(raw.prefs,d);
  d.updated=Number.isFinite(raw.updated)?raw.updated:Date.now();
  return d;
}
const legacyDimensions={sedan:[4.8,1.9],suv:[4.9,2],hatch:[4.35,1.8],van:[5.3,2.05]};
const legacyPoints=[
  ['wind',0,.24],['roofFront',0,.17],['roof',0,0],['roofBack',0,-.18],['rearGlass',0,-.28],['spoiler',0,-.29],
  ['bumper',0,.50],['frontCornerL',-.47,.47],['frontCornerR',.47,.47],['rear',0,-.50],
  ['rearCornerL',-.47,-.47],['rearCornerR',.47,-.47],['mirrorL',-.59,.16],['mirrorR',.59,.16],
  ['pillarBL',-.50,0],['pillarBR',.50,0],['roofFrontL',-.36,.18],['roofFrontR',.36,.18],
  ['roofBackL',-.36,-.18],['roofBackR',.36,-.18],['fenderL',-.51,.31],['fenderR',.51,.31],
  ['headlightL',-.43,.47],['headlightR',.43,.47],['tailLightL',-.43,-.47],['tailLightR',.43,-.47]
];
function legacy(raw) {
  const body=raw.vehicle||raw.settings?.vehicle;
  if(!has(legacyDimensions,body)||!Array.isArray(raw.sensors)||raw.sensors.length>64)fail('This version 6 vehicle or sensor list is invalid.');
  const d=newDesign(validName(raw.name,'Imported v6 design'),body,'empty');
  const [l,w]=legacyDimensions[body];d.length=l;d.width=w;
  for(const s of raw.sensors) {
    if(!s||!has(profiles,s.key)||!between(s.x,-40,40)||!between(s.y,-40,40)||
       !Number.isFinite(s.angle)||!between(s.h,1,360))invalidSensor();
    let closest='free',distance=.20;
    for(const [id,x,y] of legacyPoints) {
      const candidate=Math.hypot(s.x-x*w,s.y-y*l);
      if(candidate<distance){closest=id;distance=candidate;}
    }
    if(closest==='bumper'&&profiles[s.key].type==='radar')closest='grille';
    const sensor=addSensor(d,s.key,closest,{x:s.x,y:s.y,dir:angle(s.angle),fov:s.h});
    if(typeof s.name==='string')sensor.name=validName(s.name,sensor.name);
    if(s.id===raw.selected)d.prefs.selected=sensor.id;
  }
  return d;
}
export function importDesigns(raw) {
  if(raw?.version===6)return {designs:[legacy(raw)],legacy:true};
  if(raw?.app!=='ADAS Studio'||raw.version!==VERSION)fail();
  const items=raw.designs??[raw.design];
  if(!Array.isArray(items)||!items.length||items.length>150)fail();
  return {designs:items.map(current),legacy:false};
}
export const wrap=(items,all=false)=>({app:'ADAS Studio',version:VERSION,...(all?{designs:items}:{design:items[0]})});

const sitePath=typeof document==='undefined'?'/':new URL('./',import.meta.url).pathname;
export const STORAGE_KEY='adas-studio-garage-v1'+(sitePath==='/'?'':':'+sitePath);
const DATABASE='adas-studio'+(sitePath==='/'?'':':'+sitePath);
let database;
function db() {
  if(!database)database=new Promise((resolve,reject)=>{
    try {
      const request=indexedDB.open(DATABASE,1);
      request.onupgradeneeded=()=>request.result.createObjectStore('garage');
      request.onsuccess=()=>resolve(request.result);
      request.onerror=()=>reject(request.error);
      request.onblocked=()=>reject(new Error('Garage storage is blocked.'));
    } catch(e){reject(e);}
  });
  return database;
}
async function storeRequest(mode,fn) {
  const base=await db();
  return new Promise((resolve,reject)=>{
    const tx=base.transaction('garage',mode),request=fn(tx.objectStore('garage'));
    tx.oncomplete=()=>resolve(request.result);
    tx.onabort=()=>reject(tx.error||new Error('Storage transaction was interrupted.'));
    tx.onerror=()=>reject(tx.error||request.error);
  });
}
export async function loadGarage() {
  let main=null,backup=null,failed=false;
  try{main=await Promise.race([storeRequest('readonly',s=>s.get('current')),new Promise(resolve=>setTimeout(()=>resolve(null),900))]);}catch{failed=true;}
  try{backup=JSON.parse(localStorage.getItem(STORAGE_KEY));}catch{failed=true;}
  const candidates=[main,backup].filter(Boolean).sort((a,b)=>(b.time||0)-(a.time||0));
  for(const data of candidates)try{
    return {items:importDesigns(data).designs,active:data.active,recovered:failed};
  }catch{failed=true;}
  return {items:[],active:null,recovered:failed};
}
function mergeGarage(previous,items,active,changes,removed,time) {
  const stored=Array.isArray(previous?.designs)?previous.designs.filter(item=>item&&safeID(item.id)&&has(vehicles,item.body)&&Array.isArray(item.sensors)):[];
  const next=new Map((stored.length?stored:items).map(item=>[item.id,item]));
  for(const id of removed)next.delete(id);
  for(const item of items)if(changes.has(item.id))next.set(item.id,item);
  if(!next.size)for(const item of items)next.set(item.id,item);
  return {...wrap([...next.values()],true),active,time};
}
async function updateDatabase(items,active,changes,removed,time) {
  const base=await db();
  return new Promise((resolve,reject)=>{
    const tx=base.transaction('garage','readwrite'),store=tx.objectStore('garage');
    const request=store.get('current');
    request.onsuccess=()=>{
      const previous=request.result;
      store.put(mergeGarage(previous,items,active,changes,removed,Math.max(time,previous?.time||0)),'current');
    };
    tx.oncomplete=()=>resolve(true);
    tx.onabort=()=>reject(tx.error||new Error('Storage transaction was interrupted.'));
    tx.onerror=()=>reject(tx.error||request.error);
  });
}
export async function saveGarage(items,active,changes=new Set(items.map(item=>item.id)),removed=new Set()) {
  const snapshot=copy(items),time=Date.now();
  let backed=false;
  try{
    let previous;
    try{previous=JSON.parse(localStorage.getItem(STORAGE_KEY));}catch{}
    const data=mergeGarage(previous,snapshot,active,changes,removed,time);
    localStorage.setItem(STORAGE_KEY,JSON.stringify(data));
    backed=true;
  }catch{}
  try{
    const committed=await Promise.race([updateDatabase(snapshot,active,changes,removed,time),new Promise(resolve=>setTimeout(()=>resolve(false),1100))]);
    return committed||backed;
  }catch{return backed;}
}
