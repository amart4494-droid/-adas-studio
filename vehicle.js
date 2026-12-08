import {dimensions} from './model.js';

const TIRE='#0b121a', GLASS='#172e40', EDGE='#b4cbd6', TRIM='#46596d';
const light='#c4f6ff', brake='#ff647f';
const path=(c,d,fill,stroke,width=.006)=>{
  const p=typeof d==='string'?new Path2D(d):d;
  if(fill){c.fillStyle=fill;c.fill(p);}
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke(p);}
};
function box(c,x,y,w,h,r,fill,stroke,sw=.006) {
  const p=new Path2D();p.roundRect(x,y,w,h,r);path(c,p,fill,stroke,sw);
}
function gradient(c,x,y,X,Y,stops) {
  const g=c.createLinearGradient(x,y,X,Y);for(const [p,colour] of stops)g.addColorStop(p,colour);return g;
}
function bodyPaint(c,v) {
  return gradient(c,-.52,0,.52,.13,[[0,'#435565'],[.10,v.tone],[.25,'#c2d5dc'],[.53,'#94b1bf'],[.72,'#738fa3'],[.94,'#a7bfca'],[1,'#475b6a']]);
}
function glassPaint(c) {
  return gradient(c,-.42,-.2,.38,.3,[[0,'#416079'],[.24,'#233c50'],[.52,'#132a3a'],[.78,'#243e50'],[1,'#50768a']]);
}
export function bodyPath(v) {
  return new Path2D(`M${-v.nose} -.496 Q-.48 -.51 -.49 -.37 Q-.505 -.29 -.482 -.15 L-.47 .12 Q-.51 .22 -.498 .36 Q-.49 .492 ${-v.tail} .499 H${v.tail} Q.49 .492 .498 .36 Q.51 .22 .47 .12 L.482 -.15 Q.505 -.29 .49 -.37 Q.48 -.51 ${v.nose} -.496 Z`);
}
function plan(c,v,roofOnly) {
  const g=-v.glass,r=-v.roof,b=-v.rear,d=-v.deck;
  const roofEnd=b-.035;
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    for(const a of v.ax) {
      box(c,.417,-a-.080,.105,.160,.028,TIRE,'#667a89');
      for(let i=0;i<3;i++)path(c,`M${.455+i*.018} ${-a-.073}V${-a+.073}`,null,'#233443',.004);
    }
    path(c,`M.43 ${g+.028}L.556 ${g+.032}Q.646 ${g+.05} .604 ${g+.12}L.46 ${g+.09}Z`,bodyPaint(c,v),EDGE,.008);
    path(c,`M.56 ${g+.074}L.6 ${g+.08}L.582 ${g+.106}L.504 ${g+.089}`,null,light,.005);
    c.restore();
  }
  path(c,bodyPath(v),bodyPaint(c,v),'#d4e3e8',.010);
  path(c,`M-.39 -.459 Q0 -.496 .39 -.459 L.43 -.394 Q0 -.432 -.43 -.394Z`,'#43586a','#8097ab');
  path(c,`M-.34 -.401 Q0 -.429 .34 -.401 L.39 ${g-.003} Q0 ${g+.015} -.39 ${g-.003}Z`,gradient(c,0,-.45,0,g,[[0,'#a9bec7'],[1,'#6d8797']]),'#bbd0d9');
  path(c,`M-.424 ${g}Q0 ${g-.043} .424 ${g}L.349 ${r+.005}Q0 ${r-.023} -.349 ${r+.005}Z`,glassPaint(c),'#9eb8c8',.007);
  path(c,`M-.376 ${g+.016}Q0 ${g-.016} .376 ${g+.016}M-.307 ${r-.012}Q0 ${r-.032} .307 ${r-.012}`,null,'#7498aa',.005);
  path(c,`M-.075 ${r-.004}L-.05 ${r-.048}H.05L.075 ${r-.004}Z`,'#0b1722','#577787',.005);
  const isPickup=v.name==='Dual-cab pickup';
  const isVan=v.name==='Van';
  for(const side of [-1,1]){
    c.save();c.scale(side,1);
    path(c,`M.34 ${r}L.424 ${g+.024}Q.49 .005 .43 ${b+.015}L.32 ${b-.018}Q.405 .02 .34 ${r}Z`,glassPaint(c),'#93aebe',.008);
    path(c,`M.39 .005L.452 .016 M.381 ${b-.055}L.449 ${b-.035}`,null,'#081922',.014);
    path(c,`M.448 ${g-.013}Q.473 .06 .454 ${b-.01} M.478 .014L.495 .018`,null,'#465f71',.006);
    path(c,`M.482 -.311L.435 -.348L.174 -.435L.200 -.459Q.38 -.462 .475 -.395Z`,'#183344','#86aabc',.007);
    path(c,`M.462 -.383Q.35 -.445 .206 -.446`,null,light,.014);
    path(c,`M.456 -.365L.392 -.393M.374 -.402L.308 -.423`,null,'#60a6c1',.008);
    path(c,`M.477 .381Q.395 .467 .186 .482L.20 .449Q.377 .439 .466 .365Z`,'#432f48','#c27a91');
    path(c,`M.459 .399Q.36 .46 .205 .467`,null,brake,.011);
    c.restore();
  }
  path(c,`M-.341 ${r+.007}Q0 ${r-.020} .341 ${r+.007}L.347 ${roofEnd}Q0 ${roofEnd+.029} -.347 ${roofEnd}Z`,
    gradient(c,-.39,0,.38,.05,[[0,'#69889a'],[.16,'#abd0df'],[.36,'#88a8b9'],[.78,'#7397ab'],[1,'#b9d1d9']]),'#d0e0e6',.007);
  if(!isVan)box(c,-.251,r+.043,.502,Math.min(.18,(b-r)*.46),.045,glassPaint(c),'#8faebd');
  if(isPickup){
    path(c,`M-.355 ${b+.014}H.355L.391 .432H-.391Z`,'#1c303f','#a9c0cd',.012);
    for(let x=-.28;x<.3;x+=.08)path(c,`M${x} ${b+.025}V.421`,null,'#415b6f',.008);
    path(c,'M-.405 .43H.405M-.34 .472H.34',null,'#617b8d',.008);
  } else {
    path(c,`M-.346 ${roofEnd+.014}Q0 ${roofEnd+.04} .346 ${roofEnd+.014}L.389 ${d-.010}Q0 ${d+.011} -.389 ${d-.010}Z`,glassPaint(c),EDGE,.006);
    path(c,`M-.36 ${d+.012}Q0 ${d+.038} .36 ${d+.012}L.41 .462Q0 .49 -.41 .462Z`,bodyPaint(c,v),'#899fab');
    path(c,'M-.23 .482H.23',null,'#ec5e77',.006);
  }
  if(roofOnly||v.tall>=.40)for(const x of [-.345,.345]) {
    path(c,`M${x} ${r+.026}V${roofEnd-.02}`,null,'#263e51',.018);
    path(c,`M${x} ${r+.03}V${roofEnd-.023}`,null,'#bccfd8',.006);
  }
  path(c,'M-.297 -.486H.296M-.285 .488H.285',null,'#e1edf0',.006);
}
function fascia(c,v,view) {
  const rear=view==='rear',glass=view==='glass';
  const height=v.tall, roof=-.32-height*.28;
  if(glass){
    path(c,'M-.48 .32L-.43 -.37Q0 -.48 .43 -.37L.48 .32Z',bodyPaint(c,v),EDGE,.010);
    path(c,'M-.47 .27L-.37 -.34Q0 -.42 .37 -.34L.47 .27Z',glassPaint(c),EDGE,.009);
    path(c,'M-.36 -.315Q0 -.38 .36 -.315 M-.408 .216Q0 .249 .408 .216',null,'#76a0b7',.010);
    path(c,'M-.37 .247L-.05 .225 M-.16 .252L.29 .233',null,'#141f2b',.015);
    path(c,'M-.14 -.37H.14L.104 -.225H-.104Z','#101e2a','#82a6b8',.008);
    for(const x of [-.075,0,.075]){const a=new Path2D();a.ellipse(x,-.285,.022,.018,0,0,Math.PI*2);path(c,a,'#539fbf','#badfe9',.007);}
    box(c,-.13,-.20,.26,.055,.019,TRIM,'#728da0',.01);
    return;
  }
  for(const x of [-.48,.367])box(c,x,.19,.115,.32,.032,TIRE,'#657786');
  path(c,`M-.5 .40V.19Q-.48 .005 -.404 -.032L-.312 ${roof+.048}Q0 ${roof-.06} .312 ${roof+.048}L.404 -.032Q.48 .005 .5 .19V.40Q.46 .48 .38 .48H-.38Q-.46 .48 -.5 .40Z`,bodyPaint(c,v),EDGE,.012);
  path(c,`M-.363 -.03L-.289 ${roof+.065}Q0 ${roof-.016} .289 ${roof+.065}L.363 -.03Q0 .024 -.363 -.03Z`,glassPaint(c),'#a1bbcc',.009);
  path(c,`M-.28 ${roof+.11}Q.02 ${roof+.032} .281 ${roof+.09} M-.32 -.043Q0 -.006 .329 -.043`,null,'#709aac',.010);
  for(const q of [-1,1]){
    c.save();c.scale(q,1);
    path(c,'M.379 -.055L.511 -.105Q.569 -.055 .522 .008L.426 .009Z',bodyPaint(c,v),EDGE,.007);
    path(c,rear?'M.48 .08L.46 .22L.12 .192L.13 .11Z':'M.478 .096L.45 .221L.14 .183L.17 .12Z',GLASS,'#8db7cc',.008);
    path(c,'M.457 .133L.368 .158L.19 .155',null,rear?brake:light,.019);
    path(c,'M.429 .194L.312 .176',null,rear?'#ff9faa':'#4f9bb4',.008);
    c.restore();
  }
  if(rear){
    path(c,'M-.4 .05Q0 .09 .4 .05M-.444 .298H.444 M-.47 .39H.47',null,'#405b70',.013);
    box(c,-.152,.24,.304,.092,.022,'#223647','#a5bbc8');
    path(c,'M-.25 -.03Q0 -.007 .25 -.03',null,brake,.008);
  }else{
    path(c,'M-.344 .205Q0 .238 .344 .205L.286 .370H-.286Z','#0e1b27','#8fa5b6',.010);
    for(let y=.241;y<.375;y+=.026)path(c,`M-.28 ${y}H.28`,null,'#426276',.006);
    path(c,'M-.411 .383Q0 .424 .411 .383L.348 .454H-.348Z','#172a39','#8ba8ba',.010);
    box(c,-.09,.284,.18,.036,.012,'#7c9aa9','#c3d7de');
  }
  path(c,'M-.359 .466H.359',null,'#b3c8d3',.011);
}
function side(c,v,right) {
  const g=-v.glass,r=-v.roof,b=-v.rear,d=-v.deck,t=-.20-v.tall*.59;
  c.save();if(right)c.scale(-1,1);
  const isPickup=v.name==='Dual-cab pickup';
  const isVan=v.name==='Van';
  const roofStart=isVan?r-.065:r;
  path(c,`M-.497 .379Q-.51 .235 -.473 .106L${g} .021L${roofStart} ${t+.06}Q${r+.06} ${t} ${r+.15} ${t}H${b-.05}L${isPickup?b:d-.025} ${isPickup?.025:-.087}L.475 ${isPickup?.027:.020}Q.504 .162 .499 .386Z`,
    gradient(c,0,t,0,.43,[[0,'#afc5ce'],[.38,v.tone],[.55,'#b6cbd5'],[.83,'#6c8b9d'],[1,'#3b5669']]),EDGE,.010);
  path(c,`M${g+.026} .009L${roofStart+.033} ${t+.081}Q${r+.06} ${t+.027} ${r+.16} ${t+.027}H${b-.052}L${isPickup?b-.006:d-.044} -.012L.016 .011Z`,glassPaint(c),'#a1bbcc',.009);
  path(c,`M${roofStart+.056} ${t+.067}L${g+.065} .004M.008 ${t+.035}L.019 .026M${b-.035} ${t+.052}L${b+.006} .014`,null,'#112433',.015);
  if(isVan)path(c,`M.047 ${t+.023}H${b-.047}L${d-.049} -.01H.047Z`,'#7d98a7','#a6beca');
  path(c,`M${g+.044} .031L${g+.074} .322H${isPickup?b-.03:d-.075}L${b-.03} .026M-.012 .037L-.008 .327M-.47 .299H.475`,null,'#3b5e72',.009);
  for(const x of v.doors===4?[-.06,.19]:[-.02])box(c,x,.076,.064,.019,.008,'#284759','#b6cfda');
  path(c,`M${g+.016} -.045L${g+.091} -.014L${g+.087} .038L${g+.036} .024Z`,bodyPaint(c,v),EDGE,.007);
  for(const a of v.ax) {
    const x=-a;
    const tyre=new Path2D();tyre.ellipse(x,.372,.108,.172,0,0,Math.PI*2);
    path(c,tyre,TIRE,'#748e9c',.011);
    const rim=new Path2D();rim.ellipse(x,.372,.072,.116,0,0,Math.PI*2);
    path(c,rim,'#2d4556','#abc1ca',.009);
    for(let i=0;i<8;i++){
      const k=i*Math.PI/4;
      path(c,`M${x} .372L${x+.065*Math.cos(k)} ${.372+.105*Math.sin(k)}`,null,'#94afb9',.010);
    }
    const hub=new Path2D();hub.ellipse(x,.372,.019,.030,0,0,Math.PI*2);path(c,hub,'#d6e2e6',null);
  }
  path(c,'M-.493 .127L-.428 .115L-.394 .153L-.478 .172Z','#27495a','#9fc1d3');
  path(c,'M-.486 .141L-.417 .133',null,light,.014);
  path(c,'M.480 .075L.427 .081L.426 .172L.489 .161Z','#4b3952','#b8788a');
  path(c,'M.480 .111L.44 .123',null,brake,.015);
  c.restore();
}
export function drawVehicle(c,d,view,cx,cy,w,h) {
  if(w<.12||h<.12)return;
  const v=dimensions(d);
  c.save();c.translate(cx,cy);c.scale(w,h);c.lineJoin='round';c.lineCap='round';
  if(view==='top'||view==='roof')plan(c,v,view==='roof');
  else if(view==='left'||view==='right')side(c,v,view==='right');
  else fascia(c,v,view);
  c.restore();
}
