export const RAD=Math.PI/180;
export const clamp=(n,min,max)=>Math.min(max,Math.max(min,n));
export const angle=n=>((n+180)%360+360)%360-180;
export const direction=(dx,dy)=>Math.atan2(dx,dy)/RAD;
export const round=(n,places=1)=>Math.round(n*10**places)/10**places;
export function point(x,y,d,a) {
  return {x:x+d*Math.sin(a*RAD),y:y+d*Math.cos(a*RAD)};
}
export function contains(s,x,y) {
  const dx=x-s.x,dy=y-s.y,d2=dx*dx+dy*dy;
  return d2<=s.range*s.range+1e-8 &&
    (s.fov>=360 || d2<1e-14 || Math.abs(angle(direction(dx,dy)-s.dir))<=s.fov/2+1e-8);
}
export function extent(s) {
  const endpoints=[point(s.x,s.y,s.range,s.dir-s.fov/2),point(s.x,s.y,s.range,s.dir+s.fov/2)];
  const outward=direction(s.x,s.y);
  if (s.fov===360 || Math.abs(angle(outward-s.dir))<=s.fov/2) endpoints.push(point(s.x,s.y,s.range,outward));
  return Math.max(Math.hypot(s.x,s.y),...endpoints.map(p=>Math.hypot(p.x,p.y)));
}
export function sameGeometry(a,b) {
  return a.x===b.x && a.y===b.y && a.range===b.range && a.fov===b.fov &&
    (a.fov===360 || angle(a.dir-b.dir)===0);
}
export function boundaryDistance(s,x,y) {
  const dx=x-s.x,dy=y-s.y,d=Math.hypot(dx,dy);
  const relative=Math.abs(angle(direction(dx,dy)-s.dir));
  let distance=relative<=s.fov/2 || s.fov===360?Math.abs(s.range-d):Infinity;
  if (s.fov>=360) return distance;
  for(const a of [s.dir-s.fov/2,s.dir+s.fov/2]) {
    const vx=Math.sin(a*RAD),vy=Math.cos(a*RAD);
    const along=clamp(dx*vx+dy*vy,0,s.range);
    distance=Math.min(distance,Math.hypot(dx-along*vx,dy-along*vy));
  }
  return distance;
}
