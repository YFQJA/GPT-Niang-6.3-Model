import {PI,TAU,sin,cos,pow,sqrt,max,min,abs,exp,atan2,clamp,lerp,smooth,bell,add,sub,mul,dot,cross,norm,mix,X,Y,Z,sides,flip,refl,rgb,tint,shade,spline,at,part,grid,ball,sections,frames,sweep,line,trace,torus,band,colors as C} from './form.mjs';

import {leg} from './legs.mjs';
import {objects} from './form.mjs';
import {hand,forearm} from './hands.mjs';
import {jewel} from './jewels.mjs';

const body=[
 [143,0,3,18,19],[169,0,3,16,18],[186,0,3,16.8,18.6],
 [192,0,3,23,21],[197,0,3,41,26],[202,0,3,57.8,29],[210,0,3,63,32],
 [220,0,3,62,34],[232,0,3,57,36],[244,0,3,53,38],[260,0,4,54,40],
 [278,0,5,49,38],[298,0,4,43,37],[321,0,4,37.5,34],[334,0,3,38.5,33.5],
 [350,0,1,45,35.5],[372,0,0,57,43],[392,0,0,63,44.7],[415,0,-1,65,45],
 [435,0,-2,62,44],[450,0,-1,44,39],[465,0,0,3,8]];
function torso(a,y,r=0,cloth=false){
 let [,x,z,w,d]=at(body,y),l=sin(a),f=cos(a),p=w*l;
 let b=bell(y-260,31.7)*smooth(197,223,y)*smooth(307,279,y),fill=cloth?27:15;
 let swell=b*(fill+(cloth?8:13)*bell(abs(l)-.5,.38));
 let out=pow(max(f,0),.63)*swell;
 let crease=cloth?0:1.25*bell(p,4)*smooth(202,226,y)*smooth(380,342,y);
 const blade=3.2*bell(abs(p)-22,16)*bell(y-242,34)-crease;
 return [(w+r+3*b)*l,y,z+(d+r)*f+out+min(0,f)*blade+max(0,f)*1.25*bell(y-325,20)]
}
export function backDepth(x,y){
 const [,cx,,w]=at(body,y),b=bell(y-260,31.7)*smooth(197,223,y)*smooth(307,279,y);
 const angle=PI-Math.asin(clamp((x-cx)/(w+3*b),-.998,.998));
 return torso(angle,y)[2]
}
export function bodyAndGown(){
 part('11 · Neck and shoulders');
 grid('skin',132,184,(u,v)=>torso(u*TAU,143+322*v),(u,v,p)=>{
  let x=abs(p[0]),y=p[1];
  let clavicle=bell(y-205+x*.13,2)*bell(x-29,19);
  return tint(C.skin,0xe393a6,.21*clavicle+.24*bell(y-178,16)+.13*bell(y-225,19)*bell(x-47,18)+.14*bell(y-352,12))
 },{seam:true,caps:true});
 for(let s of sides){arm(s);leg(s)}
 bodice();
}
function blendShoulder(s,rows){
 // Match tangent planes on the two overlapping shoulder patches.
 const field=(table,x,y,z)=>{
   const [,cx,cz,w,d]=at(table,y);
   return (Math.hypot((x-cx)/w,(z-cz)/d)-1)*Math.min(w,d);
 };
 const grad=(table,x,y,z)=>norm([
   field(table,x+.24,y,z)-field(table,x-.24,y,z),
   field(table,x,y-.24,z)-field(table,x,y+.24,z),
   field(table,x,y,z+.24)-field(table,x,y,z-.24)
 ]);
 for(let geo of objects.filter(o=>o.section==='11 · Neck and shoulders'||o.section==='12 · Arms')){
   const p=geo.p;
   for(let i=0;i<p.length;i+=3){
    const x=s*p[i],y=1008-p[i+1],z=p[i+2];if(x<33||y<201||y>244)continue;
    const dBody=field(body,x,y,z),dArm=field(rows,x,y,z),weight=1-smooth(2,10,abs(dBody-dArm));
    if(!weight)continue;
    let target=norm(mix(grad(body,x,y,z),grad(rows,x,y,z),clamp(.5+(dBody-dArm)*.059)));
    target[0]*=s;
    const alpha=weight*smooth(201,205,y)*smooth(244,229,y);
    geo.n.set(norm(mix(geo.n.slice(i,i+3),target,alpha)),i)
   }
 }
}
function arm(s){
 part('12 · Arms');
 const rows=[
 [200,49,2,2,3],[202,52,2,9,10],[208,56.5,2,15,15],[216,58,2,18,18],
 [232,61,2,18.85,19.3],[256,66,0,17.5,18.2],[280,72,-3,16.8,16.5],[303,80,-6,15.9,15.6],
 [324,89,-7,13.3,13.2],[341,97,-6,15.8,15],[357,108,-4,15,14.6],[377,123,-1,12.7,12],
 [397,137,2,10.8,10.5],[409,144,3,10.2,9.7],[414,147.9,3.9,10.2,9.43]];
 sections('skin',rows.map(([y,x,...a])=>[y,x*s,...a]),(u,v,p)=>tint(C.skin,0xef9da5,.24*bell(p[1]-323,15)+.35*bell(p[1]-450,25)+.17*bell(p[1]-257,15)),60,137,(a,v,p)=>flip(forearm(s*a,v,flip(p,s)),s));
 blendShoulder(s,rows);
 hand(s);
}
function bodice(){
 part('18 · Silk bodice');
 // The neckline widens from a narrow standing collar. The sides recede below the arms.
 const width=[[190,.35],[199,.42],[210,.52],[229,.84],[244,1.11],[267,1.39],[282,1.65],[306,1.71],[326,1.41],[347,.83],[362,.667],[381,.51],[395,.47]];
 const W=y=>at(width,y)[1];
 function dress(a,y,r=0){
  const p=torso(a,y,1.65+r,true),f=cos(a);
  let pleats=sin(a*18+y*.091)*bell(y-292,22)+sin(a*16-y*.06)*bell(y-363,28);
  p[2]+=.67*pleats*max(0,f)+.41*cos(a*13)*bell(y-242,20);
  return p
 }
 grid('silk',92,116,(u,v)=>{let y=lerp(192,395,v);return dress((2*u-1)*W(y),y)},(u,v,p)=>tint(C.white,C.lace,.32*bell(p[1]-288,12)+.21*bell(p[1]-368,14)));
 for(let s of sides){
  for(let inset of [0,.07]){
   trace('silver',t=>{let y=lerp(193,389,t);return dress(s*(W(y)-inset),y,.7)},inset?.49:.96,C.silver,7,73);
  }
  for(let i=0;i<18;i++){
    let y=208+i*10;
    const a=W(y)-.11,p=dress(s*a,y,1.4);
    jewel(p,1.94,3.84,[s*sin(a),0,cos(a)],C.pearl)
  }
  // Two straps follow the skin parametrically, through the shoulder turn
  // and the crossed back. A single silk ribbon joins both silver selvedges.
  const shoulder=[[.03,203],[.41,199.8],[.82,197.5],[1.23,196.55],[1.57,196.28],[1.93,197.1],[2.25,199.8],[2.42,206],[2.46,225],[2.36,247],[2.27,270],[2.25,290],[2.26,308],[2.42,323],[2.68,336],[3.142,345],[3.65,350],[4.12,358],[4.48,368],[4.78,381]];
  const strap=(t,u,offset=0)=>{
    const [a,y]=spline(shoulder,t),top=smooth(.18,.32,t),crossing=smooth(.60,.8,t);
    const width=(u-.5)*3.86;
    let b=a+width*lerp(.015,-.024,top)*(1-crossing);
    const h=y+width*(.27*bell(t-.23,.12)+crossing);
    const z=.97+.36*s+offset+2.5*bell(t,.115)+1.1*bell(t-.234,.064)-2.1*smooth(.93,1,t);
    const q=torso(b,h,z);
    q[0]+=width*bell(t-.21,.069)*.62;
    return flip(q,s)
  };
  grid('brocade',7,160,(u,v)=>strap(v,u),0xece2f7,{reverse:s<0});
  for(let j of [0,1])trace('silver',t=>strap(t,j,.11),.79,C.silver,9,166);
  for(let j=1;j<20;j++)ball('moonstone',strap(j/20,.5,.52),1.36,C.pearl,12,9);
  if(s>0)jewel(strap(.791,.5,1.12),3.6,6.3,[0,0,-1],C.pearl);
  for(let off of [-2,2]){
   const seam=[[0,208],[6,214],[-4,221],[6,228],[-5.3,235],[6.45,242],[-5,250],[5.5,258],[-5,266],[5,274],[0,284]];
   line('brocade',seam.map(([x,y])=>dress(s*(x+off)/54,y,1.31)),.67,off>0?0xd3c8db:0xf2edf5,6,50)
  }
 }
 for(let y of [207,219,234,250,266,282,299]){
  jewel(dress(0,y,2.17),y>=282?5.3:3.65,y>=282?8.31:4.92,Z,0xe5d9ef)
 }
 jewel(dress(0,307,1.87),2.9,4.74,Z,0xfffbff);
 part('19 · Standing collar');
 const collar=(a,v,r=0)=>{
  const y=lerp(172+4*pow(max(0,cos(a)),6)+sin(a*4)*1.44,198+7*pow(max(0,cos(a)),4),v);
  // Flare the collar over the transition from neck into shoulders.
  const plain=[(18.1+v*v*9.3+r)*sin(a),y,3+(20.15+12.9*v*v+r)*cos(a)];
  const q=torso(a,y,1.16+r);
  const g=smooth(188,197.9,y);
  return mix(plain,q,g*.93)
 };
 grid('brocade',76,18,(u,v)=>collar(TAU*u,v),0xe4daef,{seam:true});
 for(let v of [0,.91,1])trace('silver',t=>collar(t*TAU,v,.31),.9,C.silver,7,74,true);
 for(let j=0;j<12;j++){
  let a=j*PI/6;
  jewel(collar(a,.49,.87),3.65,7.05,[sin(a),0,cos(a)],j===0?0xcaa4d8:0xf7efff)
 }
}
