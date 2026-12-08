import {types,mounts,groups,available,views} from './catalog.js';
import {dimensions,origin,appearance,visible} from './model.js';
import {RAD,angle,point,extent,round,boundaryDistance,direction,contains} from './geometry.js';
import {drawVehicle,bodyPath} from './vehicle.js';

const INK='#101a25', PALE='#bdcbd7', ACCENT='#cdf774';
export const overlapColours=['#101c29','#19475e','#2b788d','#856aae','#efb968'];
const makeCanvas=()=>document.createElement('canvas');
const dot=(c,x,y,r,fill,stroke,width=1)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}};
function line(c,x,y,X,Y,colour,width=1,dash=[]) {
  c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=colour;c.lineWidth=width;c.setLineDash(dash);c.stroke();c.setLineDash([]);
}
function label(c,text,x,y,{ink=PALE,fill=null,size=11,align='left',strong=false}={}) {
  c.font=`${strong?700:550} ${size}px system-ui,sans-serif`;
  c.textBaseline='middle';c.textAlign=align;
  if (fill) {
    const w=c.measureText(text).width+11;
    c.fillStyle=fill;c.beginPath();c.roundRect(x-(align==='center'?w/2:5),y-9,w,18,4);c.fill();
  }
  c.fillStyle=ink;c.fillText(text,x,y);
}
function sector(c,x,y,r,dir,fov) {
  const a=dir*RAD-Math.PI/2, half=fov*RAD/2;
  c.beginPath();
  if(fov>=360)c.arc(x,y,r,0,Math.PI*2);
  else {c.moveTo(x,y);c.arc(x,y,r,a-half,a+half);c.closePath();}
}
function directionLine(c,x,y,px,py,col,dir) {
  line(c,x,y,px,py,col,1.15,[4,4]);
  c.save();c.translate(px,py);c.rotate(dir*RAD);c.fillStyle=col;c.beginPath();c.moveTo(0,-8);c.lineTo(6,5);c.lineTo(0,2.5);c.lineTo(-6,5);c.closePath();c.fill();c.restore();
}
export function radiusFor(d,iso){
  const p=d.prefs;
  if(typeof p.zoom==='number')return p.zoom;
  const single=p.coverageMode==='individual';
  const fields=visible(d).filter(s=>(!iso||s.id===iso)&&(!single||p.selected===s.id||p.ghosts&&!iso&&p.beamOpacity>0));
  return Math.max(5,...fields.map(extent))*1.05;
}
// The original map appearance is the midpoint of the opacity control.
export function beamAlpha(normal,level,max=1) {
  const ratio=level/50;
  return ratio<=1?normal*ratio:normal+(max-normal)*(ratio-1);
}
function stepFor(span) {
  const aim=span/4,exp=10**Math.floor(Math.log10(aim)),q=aim/exp;
  return (q>=5?5:q>=2?2:1)*exp;
}
function pathMetric(s,x,y) {return boundaryDistance(s,x,y);}
export function hitBoundary(sensors,x,y,tolerance) {
  return sensors.map(s=>[s,pathMetric(s,x,y)]).filter(([,d])=>d<=tolerance).sort((a,b)=>a[1]-b[1]).map(([s])=>s);
}
function isSide(view){return view==='left'||view==='right';}
function isPlan(view){return view==='top'||view==='roof';}
export function relevant(zone,view) {
  if(isPlan(view))return view==='top'||zone.group==='roof'||zone.group==='free';
  if(view==='front')return ['front','glass','roof'].includes(zone.group);
  if(isSide(view))return zone.group===view;
  return view===zone.group;
}
export const viewFor=zone=>({front:'front',glass:'glass',roof:'roof',left:'left',right:'right',rear:'rear',free:'top'}[mounts[zone]?.group]||'top');

function grouped(items,threshold) {
  const clusters=[];
  for(const item of items) {
    const cluster=clusters.find(g=>g.some(other=>Math.hypot(item.x-other.x,item.y-other.y)<threshold));
    if(cluster)cluster.push(item);
    else clusters.push([item]);
  }
  return clusters;
}
function trimmed(text,n){return text.length>n?text.slice(0,n-1)+'…':text;}
export function sensorLabel(s,mode,selected,limit=23) {
  if(mode==='none'||mode==='selected'&&!selected)return '';
  if(mode==='name')return trimmed(s.name,limit);
  if(mode==='both'||mode==='selected')return trimmed(s.id+' · '+s.name,limit);
  return s.id;
}
// Intersect the two sector edges and the range arc with the viewport edges.
export function fieldInFrame(s,left,bottom,right,top,filled) {
  const inside=(x,y)=>x>=left&&x<=right&&y>=bottom&&y<=top;
  if(inside(s.x,s.y))return true;
  if(filled&&[[left,bottom],[left,top],[right,bottom],[right,top]].some(([x,y])=>contains(s,x,y)))return true;
  const edges=[left,right].map(value=>({value,cross:'x',along:'y',min:bottom,max:top}))
    .concat([bottom,top].map(value=>({value,cross:'y',along:'x',min:left,max:right})));
  const endpoints=s.fov<360?[s.dir-s.fov/2,s.dir+s.fov/2].map(a=>point(s.x,s.y,s.range,a)):[];
  return edges.some(({value,cross,along,min,max})=>{
    const offset=value-s[cross],square=s.range**2-offset**2;
    if(square>=0){
      const offsetAlong=Math.sqrt(square);
      for(const q of [s[along]-offsetAlong,s[along]+offsetAlong]){
        if(q>=min&&q<=max&&(s.fov===360||
          Math.abs(angle(direction(cross==='x'?offset:q-s.x,cross==='y'?offset:q-s.y)-s.dir))<=s.fov/2+1e-8))return true;
      }
    }
    return endpoints.some(end=>{
      const t=offset/(end[cross]-s[cross]);
      const q=s[along]+t*(end[along]-s[along]);
      return t>=0&&t<=1&&q>=min&&q<=max;
    });
  });
}

function wrapLabel(c,text,maxWidth) {
  const lines=[];
  let line='';
  for(const word of text.split(/\s+/u)){
    const next=line?line+' '+word:word;
    if(c.measureText(next).width<=maxWidth){line=next;continue;}
    if(line)lines.push(line);
    line='';
    for(const character of word){
      if(line&&c.measureText(line+character).width>maxWidth){lines.push(line);line='';}
      line+=character;
    }
  }
  if(line)lines.push(line);
  return lines;
}
export class Diagram {
  constructor(canvas){this.canvas=canvas;this.ctx=canvas.getContext('2d');this.hits=[];this.raster=makeCanvas();}
  size() {
    const rect=this.canvas.getBoundingClientRect();
    const width=Math.round(rect.width),height=Math.round(rect.height),dpi=Math.min(window.devicePixelRatio||1,2);
    if(width&&height&&(this.canvas.width!==Math.round(width*dpi)||this.canvas.height!==Math.round(height*dpi))){
      this.canvas.width=Math.round(width*dpi);this.canvas.height=Math.round(height*dpi);
    }
    return {width,height,dpi};
  }
  draw(d,ui,options={}) {
    const {width:w,height:h,dpi}=options.size||this.size();
    if(!w||!h)return;
    this.hits=[];this.handles=[];this.aimArea=null;this.legendSensors=[];this.w=w;this.h=h;
    this.d=d;this.ui=ui;this.exporting=!!options.export;
    const c=this.ctx;c.setTransform(dpi,0,0,dpi,0,0);c.lineJoin='round';c.lineCap='round';
    const back=c.createRadialGradient(w*.52,h*.41,8,w*.52,h*.41,Math.max(w,h)*.76);
    back.addColorStop(0,'#142330');back.addColorStop(1,'#0b131e');
    c.fillStyle=back;c.fillRect(0,0,w,h);
    if(d.prefs.mode==='coverage')this.cover(d,ui,w,h);else this.place(d,ui,w,h);
  }
  transform(d,w,h,coverage) {
    const v=dimensions(d),p=d.prefs;
    if(coverage) {
      const radius=radiusFor(d,this.ui.iso);
      const sc=Math.min(w,h)*.445/radius;
      return {sc,cx:w*.5-p.pan.x*sc,cy:h*.5+p.pan.y*sc,carW:v.w*sc,carH:v.l*sc,radius};
    }
    const zoom=p.placementZoom,vw=p.view;
    let sc=Math.min(w*.52/v.w,h*.76/v.l);
    if(vw==='roof')sc*=1.18;
    let cw=v.w*sc,ch=v.l*sc;
    if(!isPlan(vw)) {
      cw=Math.min(w*(isSide(vw)?.80:.71),isSide(vw)?590:460);
      ch=Math.min(h*(vw==='glass'?.51:.52),isSide(vw)?cw*v.tall*.68:cw*.68);
    }
    return {sc:sc*zoom,cx:w*.5+p.placementPan.x,cy:h*.50+p.placementPan.y,carW:cw*zoom,carH:ch*zoom};
  }
  screen(x,y){const {cx,cy,sc}=this.project;return {x:cx+x*sc,y:cy-y*sc};}
  world(x,y){const {cx,cy,sc}=this.project;return {x:(x-cx)/sc,y:(cy-y)/sc};}
  projected(s) {
    const t=this.project, v=dimensions(this.d),vw=this.d.prefs.view;
    if(this.d.prefs.mode==='coverage'||isPlan(vw))return this.screen(s.x,s.y);
    const zone=mounts[s.zone]||mounts.free;
    const side=isSide(vw),reverse=vw==='right'||vw==='rear';
    const x=side?(-s.y/v.l):s.x/v.w;
    let face=zone.face;
    if(vw==='front'&&zone.group==='glass')face=-.23+(zone.face+.36)*.55;
    if(vw==='rear'&&zone.group==='roof')face=-.39;
    return {x:t.cx+(reverse?-x:x)*t.carW,y:t.cy+face*t.carH};
  }
  iterateGrid(w,h,g,cx,cy) {
    const c=this.ctx;c.strokeStyle='#29405475';c.lineWidth=.65;c.beginPath();
    for(let x=((cx%g)+g)%g;x<w;x+=g){c.moveTo(x,0);c.lineTo(x,h);}
    for(let y=((cy%g)+g)%g;y<h;y+=g){c.moveTo(0,y);c.lineTo(w,y);}
    c.stroke();
  }
  place(d,ui,w,h) {
    const c=this.ctx,p=d.prefs,vw=p.view,v=dimensions(d);
    const t=this.project=this.transform(d,w,h,false);
    this.iterateGrid(w,h,25,t.cx,t.cy);
    const b=Math.max(16,Math.min(w-16,t.cx));
    line(c,b,30,b,h-22,'#486476',.85,[4,7]);
    const bodyArea=c.createRadialGradient(t.cx,t.cy,0,t.cx,t.cy,Math.max(t.carW,t.carH)*.77);
    bodyArea.addColorStop(0,'#729bae28');bodyArea.addColorStop(1,'#19304400');
    c.fillStyle=bodyArea;c.fillRect(0,0,w,h);
    drawVehicle(c,d,vw,t.cx,t.cy,t.carW,t.carH);
    const all=visible(d);
    const filter=ui.iso?all.filter(s=>s.id===ui.iso):all;
    const sensors=filter.filter(s=>relevant(mounts[s.zone],vw));
    const selected=sensors.find(s=>s.id===p.selected);
    const zone=p.zone;
    const primary=Object.values(mounts).filter(z=>z.id!=='free'&&available(z.id,d.body)&&relevant(z,vw));
    const zones=primary.filter(z=>z.major||(vw==='glass'||vw==='roof')||z.id===zone);
    const colour=selected?appearance(selected).colour:ACCENT;
    if(selected&&isPlan(vw)&&p.placementStyle==='wedges'){
      const pt=this.projected(selected);
      sector(c,pt.x,pt.y,67,selected.dir,selected.fov);
      c.save();
      c.globalAlpha=beamAlpha(37/255,p.beamOpacity,.65);c.fillStyle=colour;c.fill();
      c.globalAlpha=beamAlpha(176/255,p.beamOpacity);c.strokeStyle=colour;c.lineWidth=1.1;c.stroke();
      c.restore();
    }
    for(const z of zones){
      const pt=this.projected({...origin(d,z.id),zone:z.id});
      this.hits.push({kind:'zone',id:z.id,...pt,r:20});
      const count=d.sensors.filter(s=>s.zone===z.id).length;
      const active=zone===z.id;
      if(count&&sensors.some(s=>s.zone===z.id)&&!active)continue;
      dot(c,pt.x,pt.y,active?12:6,active?'#172c23':'#142431',active?ACCENT:'#b0c8d5',active?1.6:1);
      if(active)dot(c,pt.x,pt.y,3,ACCENT);else if(count)dot(c,pt.x,pt.y,2,'#9db5c7');
    }
    if(isPlan(vw)){
      const length=Math.round(v.l*100)/100;
      label(c,'FRONT',b,22,{ink:'#a9bece',align:'center',size:10,strong:true});
      if(t.carH<h*.82)label(c,`${length.toFixed(2)} m`,b,h-18,{ink:'#8da7ba',align:'center',size:10});
      if(w>=350&&p.placementZoom===1&&vw==='top'){
        for(const [id,word,left] of [['grille','GRILLE',false],['mirrorL','MIRROR',true],['wind','WINDSCREEN',false],['rear','REAR BUMPER',false],['roof','ROOF',true]]){
          const a=this.projected({...origin(d,id),zone:id});
          const x=left?t.cx-t.carW*.64-10:t.cx+t.carW*.64+10;
          const y=a.y+(id==='grille'?-5:0);
          line(c,a.x+(left?-10:10),a.y,x+(left?4:-5),y,'#5f7a8b',.75,[3,4]);
          label(c,word,left?x-c.measureText(word).width:x,y,{ink:id===zone?ACCENT:'#95adbe',size:9,strong:id===zone});
        }
      }
    } else label(c,views[vw].toUpperCase(),w/2,h*.87,{ink:'#95adbe',align:'center',size:10,strong:true});
    this.markers(sensors,s=>this.projected(s),false,26);
    if(this.exporting)this.legendSensors=sensors.filter(s=>{
      const {x,y}=this.projected(s);
      if(x>=-14&&x<=w+14&&y>=-14&&y<=h+14)return true;
      return s===selected&&isPlan(vw)&&p.placementStyle==='wedges'&&p.beamOpacity>0&&
        fieldInFrame({...s,x,y:-y,range:67},0,-h,w,0,true);
    }).map(sensor=>({sensor}));
    if(selected&&!this.exporting&&isPlan(vw))this.drawHandles(selected,67,false,p.placementStyle);
  }
  cover(d,ui,w,h) {
    const c=this.ctx,p=d.prefs,mode=p.coverageMode;
    const t=this.project=this.transform(d,w,h,true);
    const list=visible(d), actual=ui.iso?list.filter(s=>s.id===ui.iso):list;
    const selected=actual.find(s=>s.id===p.selected)||null;
    const fields=mode==='individual'?actual.filter(s=>s.id===p.selected):actual;
    if(mode==='overlap'&&p.beamOpacity>0)this.paintOverlap(fields,t,w,h,p.counts);
    const step=stepFor(t.radius),px=step*t.sc;
    this.iterateGrid(w,h,Math.max(px,25),t.cx,t.cy);
    const maxDraw=Math.max(Math.hypot(t.cx,t.cy),Math.hypot(w-t.cx,h-t.cy),Math.hypot(t.cx,h-t.cy),Math.hypot(w-t.cx,t.cy));
    const ringLabels=[];
    if(px>10)for(let i=1;i<=Math.min(100,Math.ceil(maxDraw/px));i++){
      dot(c,t.cx,t.cy,px*i,null,i%2?'#5f7a8e46':'#6593ad68',.85);
      const x=t.cx+px*i*Math.SQRT1_2,y=t.cy+px*i*Math.SQRT1_2;
      if(x>36&&x<w-43&&y>35&&y<h-66)ringLabels.push({x,y,text:`${round(i*step,2)} m`});
    }
    if(p.beamOpacity>0&&mode==='individual'&&p.ghosts&&!ui.iso){
      for(const s of actual.filter(s=>s!==selected))this.field(s,{opacity:beamAlpha(.16,p.beamOpacity,.35),fill:false});
    }
    const ordered=fields.filter(s=>s!==selected).concat(selected&&fields.includes(selected)?[selected]:[]);
    if(p.beamOpacity>0&&(mode==='standard'||mode==='individual')){
      for(const s of ordered)this.field(s,{fill:true,opacity:beamAlpha(s===selected?.22:.115,p.beamOpacity,s===selected?.65:.45)});
    }
    if(mode!=='overlap')for(const s of ordered) {
      if(p.beamOpacity>0)this.field(s,{opacity:beamAlpha(s===selected?1:selected?.52:.89,p.beamOpacity,selected&&s!==selected?.68:1),fill:false,strong:s===selected});
      if((p.aimLines||s===selected)&&s.fov<360){
        const a=this.screen(s.x,s.y);const b=this.screen(...Object.values(point(s.x,s.y,s.range,s.dir)));
        line(c,a.x,a.y,b.x,b.y,appearance(s).colour+(s===selected?'b9':'70'),.9,[2,6]);
      }
    }
    drawVehicle(c,d,'top',t.cx,t.cy,t.carW,t.carH);
    this.markers(mode==='overlap'?fields:ordered,s=>this.screen(s.x,s.y),true,13);
    for(const {x,y,text} of ringLabels)label(c,text,x,y,{ink:'#a1b7c8',fill:'#0a1522ba',size:10,align:'center'});
    if(mode!=='overlap')this.arcLabels(ordered,selected,p.coverageLabels,w,h,
      ringLabels.map(({x,y,text})=>({x,y,w:text.length*6+11})));
    if(this.exporting){
      const {x:left,y:top}=this.world(0,0),{x:right,y:bottom}=this.world(w,h);
      const inFrame=(s,filled)=>fieldInFrame(s,left,bottom,right,top,filled);
      const marker=s=>{
        const {x,y}=this.screen(s.x,s.y);
        return x>=-14&&x<=w+14&&y>=-14&&y<=h+14;
      };
      this.legendSensors=fields.filter(s=>marker(s)||p.beamOpacity>0&&inFrame(s,mode!=='clear')).map(s=>({sensor:s}));
      if(mode==='individual'&&p.beamOpacity>0&&p.ghosts&&!ui.iso){
        this.legendSensors.push(...actual.filter(s=>s!==selected&&inFrame(s,false)).map(s=>({sensor:s,ghost:true})));
      }
    }
    if(selected&&!this.exporting&&mode!=='overlap')this.drawHandles(selected,selected.range*t.sc,true,'wedges');
    label(c,'N ↑',w-28,24,{ink:'#c6d5df',align:'center',size:11,strong:true});
    const bar=step*t.sc;
    line(c,13,h-17,13+bar,h-17,'#a4bbc9',1.4);
    line(c,13,h-20,13,h-14,'#a4bbc9',1);
    line(c,13+bar,h-20,13+bar,h-14,'#a4bbc9',1);
    label(c,step+' m',13+bar+8,h-17,{size:10});
  }
  field(s,{opacity,fill,strong}) {
    const t=this.project,c=this.ctx,pt=this.screen(s.x,s.y),a=appearance(s);
    c.save();c.globalAlpha=opacity;
    sector(c,pt.x,pt.y,s.range*t.sc,s.dir,s.fov);
    if(fill){c.fillStyle=a.colour;c.fill();}
    else{
      if(strong){c.strokeStyle='#101724';c.lineWidth=5;c.stroke();}
      c.strokeStyle=a.colour;c.lineWidth=strong?2.3:1.25;c.setLineDash(a.dash);c.stroke();
    }
    c.restore();
  }
  paintOverlap(sensors,t,w,h,metric) {
    const c=this.ctx,grid=4;
    const rw=Math.ceil(w/grid),rh=Math.ceil(h/grid);
    const key=JSON.stringify([w,h,t.cx,t.cy,t.sc,metric,dimensions(this.d).l,dimensions(this.d).w,this.d.body,sensors.map(s=>[s.type,s.x,s.y,s.fov,s.dir,s.range])]);
    if(this.rasterKey!==key) {
      const rc=this.raster;rc.width=rw;rc.height=rh;
      const x=rc.getContext('2d'),counts=new Uint8Array(rw*rh);
      for(const s of sensors){
        const center=this.screen(s.x,s.y),r=s.range*t.sc,r2=r*r,mid=point(0,0,1,s.dir),cos=Math.cos(s.fov*RAD/2);
        const flag=1<<Object.keys(types).indexOf(s.type);
        const xs=Math.max(0,Math.floor((center.x-r)/grid)),xe=Math.min(rw,Math.ceil((center.x+r)/grid));
        const ys=Math.max(0,Math.floor((center.y-r)/grid)),ye=Math.min(rh,Math.ceil((center.y+r)/grid));
        for(let iy=ys;iy<ye;iy++) {
          const yy=center.y-(iy+.5)*grid;
          for(let ix=xs;ix<xe;ix++){
            const xx=(ix+.5)*grid-center.x,dist=xx*xx+yy*yy;
            if(dist<=r2&&(s.fov===360||xx*mid.x+yy*mid.y>=cos*Math.sqrt(dist)-1e-9)) {
              const i=iy*rw+ix;
              if(metric==='types')counts[i]|=flag;else counts[i]=Math.min(4,counts[i]+1);
            }
          }
        }
      }
      const image=x.createImageData(rw,rh),rgb=overlapColours.map(h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)));
      for(let i=0;i<counts.length;i++){
        let count=counts[i];
        if(metric==='types')count=(count&1)+((count>>1)&1)+((count>>2)&1)+((count>>3)&1);
        image.data.set([...rgb[count],count?255:112],i*4);
      }
      x.putImageData(image,0,0);this.rasterKey=key;
    }
    const p=new Path2D();p.rect(0,0,w,h);
    if(t.carW>.3&&t.carH>.3)p.addPath(bodyPath(dimensions(this.d)),new DOMMatrix([t.carW,0,0,t.carH,t.cx,t.cy]));
    c.save();c.clip(p,'evenodd');c.globalAlpha=beamAlpha(216/255,this.d.prefs.beamOpacity);c.imageSmoothingEnabled=false;c.drawImage(this.raster,0,0,rw*grid,rh*grid);c.restore();
  }
  markers(sensors,position,coverage,threshold) {
    const c=this.ctx,p=this.d.prefs;
    const selected=p.selected;
    const items=sensors.map(s=>({s,...position(s)})).filter(p=>p.x>-30&&p.y>-30&&p.x<this.w+30&&p.y<this.h+30);
    const clusters=grouped(items,threshold);
    for(const group of clusters) {
      const notable=group.find(i=>i.s.id===selected);
      const hasSelected=!!notable;
      const a=notable||group[0],colour=appearance(a.s).colour;
      const x=group.reduce((n,i)=>n+i.x,0)/group.length,y=group.reduce((n,i)=>n+i.y,0)/group.length;
      const many=group.length>1;
      if(many) {
        const r=coverage?10:14;
        const colours=[...new Map(group.map(({s})=>[s.type,types[s.type].colours[0]])).values()];
        dot(c,x,y,r+3,'#0b1523',hasSelected?'#e8f9ff':'#0a1620',hasSelected?1:2);
        for(const [i,col] of colours.entries()){
          c.beginPath();c.arc(x,y,r,i*Math.PI*2/colours.length-.10,(i+1)*Math.PI*2/colours.length-.10);
          c.strokeStyle=col;c.lineWidth=2.5;c.stroke();
        }
        label(c,String(group.length),x,y+.1,{align:'center',ink:'#f1f8fd',strong:true,size:coverage?9:12});
      } else {
        const r=coverage?4:8;
        if(hasSelected)dot(c,x,y,r+5,'#152331',colour+'91',1);
        dot(c,x,y,r,'#101b27',colour,hasSelected?2.5:1.75);
        if(!coverage){
          if(a.s.type==='radar')line(c,x-3,y,x+3,y,colour,1.6,appearance(a.s).dash);
          else dot(c,x,y,2.3,colour);
          c.beginPath();c.arc(x,y,11,-1.45,1.45);c.setLineDash(appearance(a.s).dash);c.strokeStyle=colour;c.lineWidth=1.05;c.stroke();c.setLineDash([]);
        }
        const mode=coverage?p.coverageLabels:p.placementLabels;
        const tag=sensorLabel(a.s,mode,hasSelected,!coverage&&this.w<360?12:20);
        if(tag&&!coverage&&(!hasSelected||!this.ui.drag)){
          const off=x+this.w*.28>this.w-8?-13:13;
          label(c,tag,x+off,y-12,{ink:colour,fill:'#0c1622ee',align:off<0?'center':'left',strong:hasSelected,size:10});
        }
      }
      const flash=this.ui.flash;
      if(flash&&group.some(({s})=>s.id===flash.id)){
        const phase=Math.min(1,(performance.now()-flash.at)/380);
        if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches)dot(c,x,y,12+phase*16,null,colour+Math.round(200*(1-phase)).toString(16).padStart(2,'0'),2);
      }
      this.hits.push({kind:many?'cluster':'sensor',ids:group.map(i=>i.s.id),x,y,r:many?23:20});
    }
  }
  arcLabels(fields,selected,mode,w,h,occupied) {
    const c=this.ctx,t=this.project;
    const sorted=selected?[selected,...fields.filter(s=>s!==selected)]:fields;
    for(const s of sorted) {
      const active=s===selected,tag=sensorLabel(s,mode,active,w<390?20:35);
      if(!tag)continue;
      const sc=s.range*t.sc;
      if(sc<13&&!active)continue;
      const a=this.screen(s.x,s.y);
      const size=active?11:10,tw=tag.length*size*.54+12;
      const offsets=s.fov===360?[55,-55,115,-115,165,20]:[0,-.32,.32,-.48,.48,-.21,.21].map(v=>v*s.fov);
      for(const [i,offset] of offsets.entries()){
        const pt=point(0,0,sc,s.dir+offset);
        const ax=a.x+pt.x,ay=a.y-pt.y;
        if(ax<5||ay<22||ax>w-5||ay>h-18)continue;
        const x=Math.max(tw/2+4,Math.min(w-tw/2-4,ax)),y=ay+(ay<30?10:-10);
        if(occupied.some(b=>Math.abs(x-b.x)<(tw+b.w)/2&&Math.abs(y-b.y)<19))continue;
        occupied.push({x,y,w:tw});
        if(i>0||x!==ax)line(c,ax,ay,x,y,appearance(s).colour+'70',.8);
        label(c,tag,x,y,{ink:appearance(s).colour,fill:'#101424f5',align:'center',size,strong:active});
        break;
      }
    }
  }
  drawHandles(s,r,coverage,style) {
    const c=this.ctx,pos=coverage?this.screen(s.x,s.y):this.projected(s),colour=appearance(s).colour;
    const make=(a,r)=>{const v=point(0,0,r,a);return{x:pos.x+v.x,y:pos.y-v.y};};
    const inView=p=>p.x>10&&p.y>10&&p.x<this.w-10&&p.y<this.h-10;
    const arrow=make(s.dir,coverage?Math.min(57,Math.max(31,r*.55)):Math.min(43,r));
    if(!coverage)this.handles.push({kind:'move',...pos,r:17});
    if(s.fov<360&&style!=='markers') {
      if(inView(arrow)){
        dot(c,arrow.x,arrow.y,10,'#102433',colour,1.4);
        directionLine(c,pos.x,pos.y,arrow.x,arrow.y,colour,s.dir);
        this.handles.push({kind:'aim',...arrow,r:22});
      }
      if(style==='wedges'){
        this.aimArea={...pos,r:coverage?Math.min(r,90):r,dir:s.dir,fov:s.fov};
      }
    }
  }
  canDragWedge(pt) {
    const a=this.aimArea;
    if(!a)return false;
    const dx=pt.x-a.x,dy=a.y-pt.y,distance=Math.hypot(dx,dy);
    if(distance<19||distance>a.r+9)return false;
    const slack=Math.atan2(7,distance)/RAD;
    return Math.abs(angle(direction(dx,dy)-a.dir))<=a.fov/2+slack;
  }
  exportCanvas() {
    const d=this.d,p=d.prefs,map=p.mode==='coverage',overlap=map&&p.coverageMode==='overlap';
    const styles={clear:'Outlines',standard:'Filled',overlap:'Overlap',individual:'Single sensor'};
    const result=makeCanvas(),c=result.getContext('2d');
    const width=900,scale=Math.min(width/this.w,width/this.h);
    const frameWidth=Math.round(this.w*scale),frameHeight=Math.round(this.h*scale);
    const columns=3,columnWidth=(width-44)/columns;
    const measure=(text,font,size)=>{c.font=`${font} ${size}px system-ui,sans-serif`;return wrapLabel(c,text,width-44);};
    const title=measure(d.name,700,19);
    const geometry=map?`Nominal horizontal coverage · ${styles[p.coverageMode]} · ${round(this.project.radius)} m reference radius`:`Placement · ${views[p.view]}`;
    const entries=this.legendSensors.map(entry=>{
      const {sensor,ghost}=entry;
      c.font='550 13px system-ui,sans-serif';
      return {a:appearance(sensor),ghost,lines:wrapLabel(c,
        sensor.id+' · '+sensor.name+(ghost?' (context)':''),columnWidth-45)};
    });
    const rows=[];
    for(let i=0;i<entries.length;i+=columns){
      const items=entries.slice(i,i+columns);
      rows.push({items,height:Math.max(...items.map(item=>item.lines.length))*17+8});
    }
    const header=22+title.length*23+26+(overlap?51:0);
    const total=rows.reduce((n,row)=>n+row.height,0);
    result.width=width;result.height=frameHeight+header+(total||24)+16;
    c.fillStyle='#0a121e';c.fillRect(0,0,width,result.height);
    c.drawImage(this.canvas,(width-frameWidth)/2,0,frameWidth,frameHeight);
    let y=frameHeight+22;
    for(const text of title){label(c,text,22,y,{ink:'#f0f5fa',strong:true,size:19});y+=23;}
    label(c,geometry,22,y,{ink:'#bdcbd7',size:13});y+=29;
    if(overlap){
      overlapColours.forEach((colour,i)=>{
        const x=22+i*58;c.fillStyle=colour;c.fillRect(x,y-7,16,14);
        label(c,i===4?'4+':String(i),x+22,y);
      });
      label(c,(p.counts==='types'?'Technologies':'Sensors')+' · approximate raster',22,y+21);y+=49;
    }
    if(!entries.length)label(c,'No sensors in this view',22,y,{size:13});
    for(const {items,height} of rows){
      items.forEach(({a,ghost,lines},i)=>{
        const x=22+i*columnWidth;
        line(c,x,y,x+26,y,a.colour,ghost?1.1:2,a.dash);
        lines.forEach((text,i)=>label(c,text,x+35,y+i*17,{ink:ghost?'#a8bbca':a.colour,size:13}));
      });
      y+=height;
    }
    return result;
  }
}
