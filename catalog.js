export const types = {
  camera: {name:'Camera', prefix:'C', colours:['#60ddff','#a0bbff','#1bafff','#74f5e7','#8cd2ff','#447dff']},
  radar: {name:'Radar', prefix:'R', colours:['#ffc661','#ff965a','#ffe391','#f9a32d','#ffba9e','#ed812d']},
  lidar: {name:'LiDAR', prefix:'L', colours:['#c3a1ff','#a683ff','#efafff','#9575f2','#e0ccff','#d184fc']},
  ultra: {name:'Ultrasonic', prefix:'U', colours:['#80efa8','#4ed7a0','#b0ec77','#39bfae','#c2ffb3','#73ca73']}
};
export const patterns = [[],[12,6],[5,4],[1.5,4],[10,4,2,4],[16,4,4,4],[7,3,2,3,2,3],[3,6],[18,8,2,8],[8,8,4,4],[2,3,2,7]];
export const patternNames = ['Solid','Long dash','Short dash','Dotted','Dash–dot','Long–short','Dash–double dot','Spaced dash','Spaced dash–dot','Mixed dash','Mixed dot'];
export const vehicles = {
  sedan:{name:'Sedan', l:4.84,w:1.88, nose:.34,tail:.37, glass:.29,roof:.15,rear:-.28,deck:-.40, ax:[.29,-.30], tall:.30, doors:4, tone:'#6e95a7'},
  hatch:{name:'Hatchback',l:4.32,w:1.80,nose:.34,tail:.44,glass:.31,roof:.17,rear:-.37,deck:-.47,ax:[.30,-.32],tall:.35,doors:4,tone:'#7690a9'},
  compact:{name:'Compact SUV',l:4.46,w:1.86,nose:.41,tail:.45,glass:.30,roof:.15,rear:-.37,deck:-.46,ax:[.30,-.31],tall:.42,doors:4,tone:'#819a9b'},
  suv:{name:'Large SUV',l:5.08,w:2.01,nose:.45,tail:.46,glass:.29,roof:.15,rear:-.40,deck:-.48,ax:[.30,-.32],tall:.48,doors:4,tone:'#779ba5'},
  coupe:{name:'Coupé',l:4.59,w:1.92,nose:.29,tail:.37,glass:.24,roof:.10,rear:-.24,deck:-.42,ax:[.28,-.28],tall:.26,doors:2,tone:'#8295bc'},
  wagon:{name:'Station wagon',l:4.90,w:1.89,nose:.36,tail:.44,glass:.29,roof:.14,rear:-.40,deck:-.47,ax:[.30,-.32],tall:.33,doors:4,tone:'#7e9fa7'},
  pickup:{name:'Dual-cab pickup',l:5.34,w:1.98,nose:.44,tail:.48,glass:.32,roof:.22,rear:-.12,deck:-.16,ax:[.32,-.29],tall:.44,doors:4,tone:'#9c9690'},
  mpv:{name:'People mover',l:5.14,w:1.94,nose:.41,tail:.48,glass:.37,roof:.20,rear:-.41,deck:-.48,ax:[.33,-.32],tall:.50,doors:4,tone:'#959db5'},
  van:{name:'Van',l:5.36,w:2.03,nose:.45,tail:.48,glass:.40,roof:.25,rear:-.42,deck:-.48,ax:[.34,-.32],tall:.57,doors:2,tone:'#9da8ad'}
};
export const views = {top:'Top',front:'Front',glass:'Windscreen',left:'Left',right:'Right',rear:'Rear',roof:'Roof'};
export const groups = {front:'Front exterior', glass:'Windscreen',roof:'Roof',left:'Left side',right:'Right side',rear:'Rear exterior',free:'Free placement'};
export const mounts = {};
function mount(id, name, group, x, y, dir, face, mirror=id, major=false) {
  mounts[id]={id,name,group,x,y,dir,face,mirror,major};
}
mount('upper','Upper front bumper','front',0,.50,0,.38);
mount('lower','Lower front bumper','front',0,.50,0,.47);
mount('bumper','Front bumper centre','front',0,.50,0,.41);
mount('grilleUpper','Upper grille','front',0,.49,0,.23);
mount('grilleLower','Lower grille','front',0,.50,0,.33);
mount('grille','Grille centre','front',0,.50,0,.28,undefined,true);
mount('bonnet','Bonnet','front',0,.39,0,.07);
mount('wind','Upper windscreen centre','glass',0,v=>v.roof,0,-.36,undefined,true);
mount('mirrorHousing','Rear-view mirror housing','glass',0,v=>v.roof,0,-.22);
mount('windAssembly','Windscreen sensor assembly','glass',0,v=>v.roof,0,-.29);
mount('windLower','Lower windscreen centre','glass',0,v=>v.glass,0,.28);
mount('roofFront','Front roof centre','roof',0,v=>v.roof-.025,0,-.5,undefined,true);
mount('roof','Roof centre','roof',0,v=>(v.roof+v.rear)/2,0,-.54);
mount('roofBack','Rear roof centre','roof',0,v=>v.rear+.05,180,-.5);
mount('roofSpoiler','Roof spoiler','roof',0,v=>v.rear,180,-.41);
mount('rearGlass','Rear window','rear',0,v=>(v.rear+v.deck)/2,180,-.20,undefined,true);
mount('rearGlassUpper','Upper rear window','rear',0,v=>v.rear,180,-.34);
mount('spoiler','Rear spoiler','rear',0,v=>v.deck,180,.04);
mount('tailgate','Tailgate / boot lid','rear',0,-.48,180,.18);
mount('rearUpper','Upper rear bumper','rear',0,-.50,180,.33);
mount('rearLower','Lower rear bumper','rear',0,-.50,180,.47);
mount('rear','Rear bumper centre','rear',0,-.50,180,.41,undefined,true);
mount('free','Free placement','free',0,0,0,0);
for (const [code, side, sign, opposite] of [['L','Left',-1,'R'],['R','Right',1,'L']]) {
  const pair=(base,name,group,x,y,dir,face,major=false)=>mount(base+code,side+' '+name,group==='side'?side.toLowerCase():group,sign*x,y,dir===180?180:sign*dir,face,base+opposite,major);
  pair('frontCorner','front bumper corner','front',.44,.47,45,.40,true);
  pair('headlight','headlight','front',.39,.46,20,.14);
  pair('windUpper','upper windscreen','glass',.30,v=>v.roof,0,-.36);
  pair('windLow','lower windscreen','glass',.34,v=>v.glass,0,.27);
  pair('roofFront','front roof corner','roof',.35,v=>v.roof-.025,45,-.50);
  pair('roofEdge','roof edge','roof',.38,v=>(v.roof+v.rear)/2,90,-.5);
  pair('roofBack','rear roof corner','roof',.34,v=>v.rear+.04,135,-.5);
  pair('mirror','mirror','side',.60,v=>v.glass-.045,90,-.06,true);
  pair('fender','front fender','side',.50,v=>v.ax[0],90,.12);
  pair('pillarA','A-pillar','side',.43,v=>v.roof+.03,60,-.27);
  pair('pillarB','B-pillar','side',.47,0,90,-.28,true);
  pair('pillarC','C-pillar','side',.46,v=>v.rear+.06,120,-.27);
  pair('pillarD','D-pillar','side',.46,v=>v.rear-.035,135,-.24);
  pair('doorFront','front door','side',.50,.12,90,.18);
  pair('doorBack','rear door','side',.50,-.15,90,.18);
  pair('window','side window','side',.48,-.09,90,-.12);
  pair('sill','side sill','side',.50,-.02,90,.42);
  pair('quarter','rear quarter panel','side',.50,-.31,120,.13);
  pair('tailLight','tail light','rear',.38,-.47,150,.13);
  pair('rearCorner','rear bumper corner','rear',.44,-.47,135,.41,true);
}
export function available(id,v) {
  return !(id.startsWith('pillarD') && !['wagon','van','suv','mpv'].includes(v)) &&
    !(id.startsWith('doorBack') && ['coupe','van'].includes(v));
}
export const profiles = {};
const add=(type,rows)=>rows.forEach(([id,name,fov,range,note='',source='',grade='Representative'])=>{
  profiles[id]={id,type,name,fov,range,note,source,grade};
});
add('camera',[
  ['camwide','Wide-angle camera',120,110,'8 megapixels, representative.'],
  ['cammid','Medium-angle camera',60,150,'8 megapixels, representative.'],
  ['camnarrow','Long-range telephoto',30,250,'8 megapixels, representative.'],
  ['cam2','Parking fisheye',190,20,'2 megapixels, representative.'],
  ['camsur','Surround-view camera',180,25,'3 megapixels, representative.'],
  ['camrear','Rear-view camera',150,65,'5 megapixels, representative.'],
  ['cambumper','Front bumper camera',200,15,'2 megapixels, representative.'],
  ['camultra','Ultra-wide camera',200,45],
  ['camwind','Front windscreen camera',90,140,'8 megapixels, representative.'],
  ['cam45','Narrow-angle camera',45,180],
  ['cam12','12 MP telephoto',45,280,'12 megapixels, representative.'],
  ['camside','Side-view camera',150,55],
  ['camforward','Forward-facing side camera',90,85],
  ['camback','Rearward-facing side camera',120,85]
]);
add('radar',[
  ['radlong','Front long-range radar',40,260],['radcorner','Corner radar',150,90],
  ['rad4d','4D imaging radar',120,300],['radmedium','Front medium-range radar',90,130],
  ['radshort','Short-range radar',130,40],['radrear','Rear corner radar',150,80],
  ['radwide','Wide-angle radar',170,75],['radimage','Long-range imaging radar',100,450],
  ['bosch','Bosch front radar',120,300,'300 m variant and ±60° horizontal field. Published envelopes can have different limits at different angles.','https://www.bosch-mobility.com/media/global/solutions/passenger-cars-and-light-commercial-vehicles/driver-assistance-systems/multi-camera-system/front-radar-plus/front-radar_product_onepager_en.pdf','Manufacturer'],
  ['arbe','Arbe Phoenix',120,300,'Supplier publishes 120° azimuth and 300 m long range. The drawing uses a nominal sector.','https://arberobotics.com/perception-radar/','Manufacturer'],
  ['ars540','Continental ARS540',120,300,'Published technical-literature figures. Range and FoV are envelope maxima.','https://doi.org/10.3390/vehicles6010012','Reported']
]);
add('lidar',[
  ['lidarfront','Forward LiDAR · 128-line',120,200],
  ['lidarnear','Near-field solid-state LiDAR',150,45],
  ['lidar360','360° roof LiDAR',360,150],
  ['lidarlong','Long-range LiDAR',110,280],
  ['lidarultra','Ultra-long-range LiDAR',100,480],
  ['lidarwide','Wide-angle LiDAR',160,100],
  ['lidarside','Side-facing LiDAR',145,60],
  ['lidarrear','Rear-facing LiDAR',135,65],
  ['lidar192','192-line LiDAR',115,230],
  ['lidar520','520-line LiDAR',120,320],
  ['lidar896','896-line LiDAR',125,375],
  ['at128','Hesai AT128',120,210,'210 m at 10% target reflectivity. 128 channels.','https://www.hesaitech.com/product/at128/','Manufacturer'],
  ['atx','Hesai ATX',120,230,'Current product page lists 230 m at 10% target reflectivity.','https://www.hesaitech.com/product/atx/','Manufacturer'],
  ['ot128','Hesai OT128',360,200,'200 m at 10% target reflectivity.','https://www.hesaitech.com/product/ot128/','Manufacturer'],
  ['m3','RoboSense M3',120,300,'300 m at 10% target reflectivity. RoboSense describes the scan as equivalent to 500 beams.','https://www.robosense.ai/en/rslidar/','Manufacturer'],
  ['scala3','Valeo SCALA 3',120,200,'200 m at 10% target reflectivity.','https://www.valeo.com/en/catalogue/cda/long-range-lidar-sensors-valeo-scala-gen-3/','Manufacturer'],
  ['falcon','Seyond Falcon K1',120,250,'250 m at 10% target reflectivity. Supplier lists 500 m as a separate maximum.','https://seyond.com/products/falcon-k/','Manufacturer'],
  ['etx','Legacy ETX-style envelope',120,400,'Representative envelope retained for legacy compatibility.']
]);
add('ultra',[
  ['ultra','Parking ultrasonic',70,5],
  ['ultrawide','Wide-angle parking sensor',110,4],
  ['ultranear','Short-range proximity',85,1.8]
]);
export const starters = {
  empty:{name:'Empty vehicle',note:'Start with a clean body',items:[]},
  basic:{name:'Basic ADAS',note:'Forward camera and radar',items:[['camwind','wind'],['radlong','grille']]},
  conventional:{name:'Conventional ADAS',note:'Front and rear assistance'},
  parking:{name:'Parking & surround view',note:'Four cameras and two parking arrays'},
  vision:{name:'Camera-based intelligent driving',note:'Multi-camera architecture'},
  fusion:{name:'Mainstream sensor fusion',note:'Cameras, radar and forward LiDAR'},
  advanced:{name:'Advanced Chinese intelligent driving',note:'Imaging radar and supplementary LiDAR'},
  flagship:{name:'Multi-LiDAR flagship',note:'All-round camera, radar and LiDAR'},
  experiment:{name:'Experimental 360° system',note:'Roof scanner, cameras and ring radar'}
};
const corners=[['radcorner','frontCornerL'],['radcorner','frontCornerR'],['radrear','rearCornerL'],['radrear','rearCornerR']];
const surround=[['camsur','bumper'],['camsur','mirrorL'],['camsur','mirrorR'],['camsur','rear']];
const triple=[['camwide','wind'],['cammid','wind'],['camnarrow','wind']];
const sides=[['camforward','mirrorL',-35],['camforward','mirrorR',35],['camback','pillarBL',-140],['camback','pillarBR',140]];
const park=(rear=false)=>[-.38,-.12,.12,.38].map(x=>['ultra',rear?'rear':'bumper',rear?180:0,x]);
starters.conventional.items=[...starters.basic.items,...corners.slice(2),['camrear','rearGlass']];
starters.parking.items=[...surround,...park(),...park(true)];
starters.vision.items=[...triple,...sides,['camrear','rearGlass'],...surround];
starters.fusion.items=[...triple,...sides,['camrear','rearGlass'],['radlong','grille'],...corners,['lidarfront','roofFront']];
starters.advanced.items=[...starters.vision.items,['rad4d','grille'],...corners,['lidarlong','roofFront'],['lidarnear','frontCornerL'],['lidarnear','frontCornerR']];
starters.flagship.items=[...starters.advanced.items,['lidarside','roofEdgeL'],['lidarside','roofEdgeR'],['lidarrear','roofBack'],...park(),...park(true)];
starters.experiment.items=[['lidar360','roof'],...surround,...corners,['radwide','grille'],['radwide','rear']];
export const templates = {
  dual:{name:'Dual forward-camera array',home:'wind',items:triple.slice(0,2)},
  triple:{name:'Triple forward-camera array',home:'wind',items:triple},
  camrad:{name:'Camera + radar',home:'grille',items:[['camwide'],['rad4d']]},
  camlid:{name:'Camera + LiDAR',home:'grille',items:[['camwide'],['lidarfront']]},
  mixed:{name:'Camera + radar + LiDAR',home:'grille',items:[['camwide'],['rad4d'],['lidarfront']]},
  mirror:{name:'Dual-direction side cameras',home:'mirrorL',items:[['camforward',null,55],['camback',null,-55]]},
  roof:{name:'Multi-LiDAR roof array',home:'roofFront',items:[['lidarfront'],['lidarside',null,-75,-.30],['lidarside',null,75,.30]]},
  parkfront:{name:'Front parking array',home:'bumper',items:park()},
  parkrear:{name:'Rear parking array',home:'rear',items:park(true)}
};
export const references = [
  ['Texas Instruments · diagram on p. 3','https://www.ti.com/lit/wp/spry353/spry353.pdf#page=3','Restrained fills and an overhead silhouette.'],
  ['Bosch · surround sensor portfolio','https://www.semi.org/sites/semi.org/files/2020-09/S2-1.%20Robert%20Bosch_Frank%20Mack.pdf#page=18','Technology colours and separate near and far sensing extents.'],
  ['MathWorks · bird’s-eye coverage','https://www.mathworks.com/help/driving/ug/visualize-sensor-coverage-detections-and-tracks.html','Individual origins and scaled plan geometry.'],
  ['Huawei HIMA · Luxeed S7 manual','https://hima.auto/dam/hima-site/cn/zhijie/service/pdf/s7-product-manual-2026-20260312.pdf#page=195','Physical mount callouts grouped by body area.'],
  ['RoboSense · automotive LiDAR catalogue','https://www.robosense.ai/en/rslidar/','Range at specified target reflectivity and separate scan specifications.'],
  ['AITO M9 EV · China owner’s manual','https://hima.auto/dam/hima-site/cn/wenjie/service/pdf/m9ev-product-manual-20240918.pdf#page=153','Sensor-location drawings separate cameras, bumper radars and parking sensors.'],
  ['ZF · surround sensor portfolio','https://press.zf.com/press/en/media/media_34112.html','Illustrates different form factors for cameras, radar and solid-state LiDAR.'],
  ['Mobileye Drive · sensor configuration','https://static.mobileye.com/website/common/files/Mobileye%20Drive-onepage-JAP-W.pdf#page=4','Numbered sensor callouts with distinct positions around the vehicle.'],
  ['Zeekr 9X · China-market H9','https://www.zeekrgroup.com/news/202507091','Manufacturer announcement covering the distributed five-LiDAR arrangement.'],
  ['NIO EC7 · Aquila','https://www.nio.com/ec7','Manufacturer sensor inventory for the fully equipped version.'],
  ['XPeng X9 · hardware table','https://s-cdn.xpeng.com/commoncms/prod/2026-11-11/9a7e88ebb89d4f16979d8343322f3e0e.pdf','Vehicle hardware table and surround-view camera feature.'],
  ['Li Auto L9 · AD Max launch','https://ir.lixiang.com/zh-hant/news-releases/news-release-details/li-auto-inc-unveils-li-l9-its-flagship-smart-suv/','Launch specification lists front LiDAR, cameras, front radar and ultrasonics.'],
  ['Xiaomi SU7 · 2026 range','https://ir.mi.com/system/files-encrypted/nasdaq_kms/assets/2026/03/24/6-22-11/Xiaomi%20Corp_25Q4_ER_CHN%20vF.pdf#page=25','Manufacturer investor presentation records standard LiDAR for the new-generation range.'],
  ['BYD Denza Z9GT · European hardware','https://media.byd.com/denza-confirms-intelligent-drive-tech-for-europe-in-2027/?lang=eng','Hardware inventory distinguishes forward, lateral, surround and rear cameras.']
];
