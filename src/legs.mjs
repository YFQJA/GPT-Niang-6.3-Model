import {PI,TAU,sin,cos,pow,sqrt,max,min,abs,exp,atan2,clamp,lerp,smooth,bell,add,sub,mul,dot,cross,norm,mix,X,Y,Z,sides,flip,refl,rgb,tint,shade,spline,at,part,grid,ball,sections,frames,sweep,line,trace,torus,band,colors as C} from './form.mjs';

import {loft} from './form.mjs';
import {jewel,knot,circlet,tassel,chain} from './jewels.mjs';

// Station, advancing leg centre, supporting leg centre, transverse / sagittal radii.
// Two independently shaped axes: a small forward flexion and a straighter support.
const contour=loft([
 [414,30,0,35,-1,27,31],[444,32,3,37,-6,32,36],
 [470,36,10,41,-12,34.6,38.8],[500,38,16,43,-18,33.9,36],
 [528,39,24,44,-23,32.2,33.2],[550,39,36,44,-26,29.29,30],
 [583,38,56,43,-27,25,26.26],[608,36,66.4,42,-27.4,21.22,22.5],
 [628,35.4,70.7,41.5,-28.36,19.6,21.1],[642,35,72.51,41.6,-29.67,18.33,20.24],
 [653,34.9,73.2,42,-30.1,18.37,19.72],[664,34.8,72.1,42.5,-31.4,17.76,19.86],
 [680,35,68.14,43.77,-36,18.36,21.12],[704,35.62,63.32,46,-41.32,20.65,23.57],
 [724,34.35,62.3,46.51,-44.3,21.15,23.14],[744,32.83,63.64,46.28,-46,19.67,21.49],
 [768,30.33,66.2,45.12,-47.6,17.49,18.67],[804,28.42,69.6,43.78,-49.52,14.62,15.8],
 [832,26.63,70.95,41.7,-50.77,13.16,14.19],[851,25.57,71.3,40.54,-51.53,12.58,13.68],
 [867,24.5,72,39.5,-52,12.82,13.97]
]);
// Same ring runs down the shin, around the malleoli and on to the toes.
// The two meridians describe the instep and the sole independently.
const footRows=[
 [867,13.97,867,-13.97,12.82,0],[874,14.66,874,-14.16,13.06,.13],
 [881,15.17,881,-14.27,13.68,.35],[889,15.34,889,-15.16,13.75,.54],
 [897,16.78,897,-16.55,14.11,.7],[903,19.56,904,-16.5,14.36,.85],
 [909,23.53,911,-15.07,14.65,.97],[915,28.48,918,-7.86,14.86,1],
 [922,34.55,929,5.45,15.36,1],[929,41.53,950,18,15.66,1],
 [935,49,970,30,16.54,1],[941,57,980,43,18,1],
 [948,65.83,987,56,19.05,1],[957,72.05,989,67,18.94,1],
 [965,78,989.2,75,17.71,1],[973,84,989,82,14.54,1],
 [981,90,988,90,9,1],[986,97,986.55,97,.66,1]
];
const instep=loft(footRows.map((p,i)=>[i,...p]));
const mound=(a,phi,w)=>exp(2*(cos(a-phi)-1)/(w*w));
export function leg(s){
 part('15 · Legs');
 const front=s<0,turn=front?.055:.154,heelX=front?-22.82:37.84,heelZ=front?72:-52;
 const P=(l,y,d,f=1)=>[lerp(front?-24.5:39.5,heelX,f)+l*cos(turn)+d*sin(turn),
   y,heelZ+d*cos(turn)-l*sin(turn)];
 const legSurface=(a,y,r=0)=>{
   const t=y+(front?0:6.8)*smooth(523,628,y)*smooth(802,698,y);
   const [,xf,zf,xb,zb,w,d]=contour(t),x=front?-xf:xb,z=front?zf:zb;
   const h=s*a,sn=sin(a),cs=cos(a),out=(c,k,b,l)=>bell(t-c,k)*mound(h,b,l);
   // Staggered quadriceps insertions, condyles, patella, back of knee.
   const thigh=1.65*out(615,23,-.92,.57)+1.23*out(578,39,1.21,.72)
      +.88*out(580,46,.09,.72)-.79*out(625,26,1.48,.52);
   const knee=1.07*out(650,12,-1.49,.57)+.93*out(652,14,1.4,.68)
      +2.18*out(649,13,-.036,.552)+.66*out(657,6.9,-.041,.35)
      -.42*out(666,4.8,.004,.61)-.52*out(658,10,.75,.3)
      -.47*out(657,11,-.75,.34)-1.61*out(654,14,PI,.7)
      +.71*out(642,25,2.47,.41)+.79*out(650,21,-2.37,.47);
   // Medial calf is longer and lower, lateral calf tapers into the fibula.
   const calf=1.73*out(725,32,-2.45,.72)+1.41*out(706,30,2.37,.73)
     +.71*out(719,49,.87,.46)-.37*out(731,31,PI,.49);
   const shin=.87*out(742,68,-.1,.412)+.55*out(676,10,-.056,.378)
     -.228*out(735,56,-.72,.45)+.75*out(799,39,.94,.54);
   const tendon=1.2*out(824,31,PI,.39)-.75*out(835,25,-2.25,.43)-.74*out(833,26,2.26,.44);
   const f=r+(thigh+knee+calf+shin+tendon)*smooth(867,848,y);
   const twist=turn*smooth(771,867,y),l=(w+f)*sn,q=(d+f)*cs;
   return [x+l*cos(twist)+q*sin(twist),y,z+q*cos(twist)-l*sin(twist)]
 };
 const foot=(a,v)=>{
   const [,ty,td,by,bd,w,f]=instep(v*(footRows.length-1)),h=s*a;
   const k=.5-.5*cos(a),d=lerp(td,bd,k),y=lerp(ty,by,k);
   // The outer ankle sits lower and further back than the inner one.
   const mal=(1.41*bell(y-883.75,5.57)*mound(h,1.81,.47)
     +1.11*bell(y-877.85,5.13)*mound(h,-1.31,.49))*smooth(867,873,y);
   const heel=(.85*mound(h,PI,.43)-.94*mound(abs(h),2.14,.59))*bell(y-883,10)*smooth(867,874,y);
   const arch=bell(y-931,21)*bell(d-29,20);
   const toe=bell(d-62,13);
   let l=sin(a)*(w+mal+heel)+s*(.75*arch-1.34*toe)*abs(sin(a));
   let depth=d+(mal+heel)*cos(a)+.91*arch*mound(h,-.41,.63)
        +.51*bell(y-907,15)*mound(h,-.27,.35)-.46*arch*mound(h,-1.58,.75);
   return P(l,y-.86*arch*mound(h,-.85,.66)+.42*toe*mound(h,1,.8),depth,f)
 };
 grid('skin',88,372,(u,v,i,j)=>j<258?legSurface(u*TAU,414+453*j/258):foot(u*TAU,(j-258)/114),
  (u,v,p)=>{
   const h=TAU*u*s,y=p[1],t=y+(front?0:6.8);
   const knee=.221*bell(t-651,16)*mound(h,0,1.02)+.091*bell(t-665,8)+.06*bell(t-648,12)*mound(h,PI,.83);
   const ankle=.192*bell(y-881,12)*(.24+.76*sin(h)**2)+.056*bell(y-906,19);
   return tint(0xffece5,0xf09ca4,knee+ankle+.113*bell(y-535,29)+.046*bell(t-731,42)*mound(h,-1.8,.73))
  },{seam:true,caps:true});
 if(front){
  part('16 · Thigh filigree');
  const scallop=(a,v,r=0)=>legSurface(a,588+6.6*sin(a)+(v-.5)*(8+2.86*cos(a*8)),.72+r);
  grid('brocade',116,7,(u,v)=>scallop(TAU*u,v),C.lace,{seam:true});
  for(let k of [0,1])trace('silver',t=>scallop(TAU*t,k,.26),.73,C.silver,8,116,true);
  for(let i=1;i<8;i++){
    const a=i*TAU/8;jewel(scallop(a,.5,.8),2.31,4.21,[sin(a),0,cos(a)],C.pearl)
  }
  for(let i of sides)trace('silver',t=>{
    const [a,y]=spline([[-2.13,582],[-1.52,576],[-.94,569],[-.53,570],[0,588],[.49,595],[1.05,593],[1.56,592]],t);
    return legSurface(a,y+i*1.76,1.28)
  },.74,C.silver,8,68);
  for(let [a,y,w,h] of [[-.49,563,4,7],[-.29,576,4,6],[0,588,5,8],[.06,601,3,6]])jewel(legSurface(a,y,1.75),w,h,[sin(a),0,cos(a)],C.pearl)
 }
 shoes(s,P,turn,legSurface);
}
function shoes(s,P,turn,legSurface){
 part('17 · Pearl heels');
 const axis=[cos(turn),0,-sin(turn)],dir=[sin(turn),0,cos(turn)];
 const cy=850,[x,,z]=mix(legSurface(0,cy),legSurface(PI,cy),.5);
 circlet(cy,x,z,14.28,15.47,11.75,1.05*s);
 // The last has a fitted waist, a wider first metatarsal and a lifted almond toe.
 // Both shoes have the same ornament, but opposite medial and lateral arches.
 const last=loft([
 [-22,906,917,.044],[-21.8,898,920,5.36],[-19.3,893,922.36,12.48],
 [-13,891,925.3,16.68],[-5,891,929,18.21],[6,894,940,18.33],
 [16,903,955.8,17.95],[26,918,974,17.56],[38,932,985,19.32],
 [51,941,992.2,21.6],[62,946.14,995.14,22.59],[71,951.8,995.14,22.49],
 [81,958.2,995.14,20.68],[93,967.65,994.4,15.36],
 [103,976.3,993.17,9.34],[110.6,982,991.9,4.77],[114,985.2,990.01,2.6],[115,987.3,989.5,.046]
 ]);
 const shape=d=>{
   const [,t,b,r]=last(d);
   const mid=s*(.91*bell(d-26,15)-1.36*bell(d-72,16)-.68*smooth(85,112,d));
   return [t,b,r,mid]
 };
 const rim=(d,k)=>(.61+.77*smooth(-21,7,d)+.277*bell(d-38,21)-.082*s*k*bell(d-32,21))
    *(1-smooth(49+1.4*k*s,82,d))*smooth(-22,-17.72,d);
 const shell=(d,a)=>{
  const [top,bottom,r,mid]=shape(d),sn=sin(a),cs=cos(a);
  const f=(1-cs)*.5;
  const y=lerp(top,bottom,cs>=0?.57*(1-cs):.57+.43*pow(-cs,.72));
  const l=Math.sign(sn)*pow(abs(sn),cs>=0?.97:.43)*r;
  return P(mid+l*(1-.081*smooth(.67,1,f)),y,d)
 };
 const upperColor=(u,v)=>tint(C.white,0xe1daf1,.128+.45*bell(v,.316)+.084*bell(v-.756,.29));
 grid('silk',96,194,(u,v)=>{
   const d=lerp(-22,115,v);
   return shell(d,lerp(rim(d,1),TAU-rim(d,-1),u))
 },upperColor);
 for(let k of sides){
   trace('silver',v=>{const d=lerp(-22,82,v);return shell(d,k*rim(d,k))},.80,C.silver,8,131);
   trace('brocade',v=>{const d=lerp(-21.98,81.89,v);return shell(d,k*(rim(d,k)+.082))},.48,C.lace,7,112);
   // Rolled lining, with a narrow return down inside the opening.
   grid('silk',7,121,(u,v)=>{
     const d=lerp(-21.98,82,v),p=shell(d,k*rim(d,k)),f=sin(PI*v);
     return add(p,add(mul(axis,-k*1.24*f*sin(u*PI*.63)),mul(Y,f*u*1.96)))
   },0xe4dcef);
 }
 // Flattened tread with a rounded bevel and metallic welt. Sole and heel
 // share a ground datum, including the ball of the foot from both sides.
 const sole=(d,a)=>{
    const [,b,r,mid]=shape(d),sn=sin(a),cs=cos(a);
    const edge=smooth(-22,-18,d)*smooth(115,109,d);
    const radius=r*(.711-.091*bell(d-17,18)+.038*bell(d-72,22));
    return P(mid+radius*Math.sign(sn)*pow(abs(sn),.54),
       b-.52+3.38*edge*Math.sign(cs)*pow(abs(cs),.36),d)
 };
 grid('silk',48,164,(u,v)=>sole(lerp(-22,115,v),TAU*u),0xcfc3e3,{seam:true,caps:true,reverse:true});
 for(let k of sides)trace('silver',v=>sole(lerp(-21.89,114.9,v),k*PI/2),.65,C.silver,8,146);
 // Curved, load-bearing heel seat and polished end cap.
 const stem=loft([[920,-10.25,10.8,8.77],[927.5,-10.07,11.29,9.37],[933,-10.64,9.67,7.33],
   [942,-10.54,6.72,5.54],[960,-9.46,4.88,4.66],[979,-8.16,4.32,4.09],
   [991,-7.6,4.37,3.92],[995.7,-7.59,4.82,4.18]]);
 const heel=(a,y)=>{
    const [,d,w,h]=stem(y),q=h*cos(a);
    return P(w*sin(a),y+.49*q*smooth(951,929,y),d+q)
 };
 grid('silk',44,76,(u,v)=>heel(TAU*u,lerp(920,995.7,v)),(u,v)=>tint(C.white,C.lav,.089+.31*bell(v,.24)),{seam:true,caps:true});
 const cap=loft([[994.18,4.76],[994.76,4.91],[997.67,4.89],[998,4.55]]);
 grid('silver',32,16,(u,v)=>{
    const [y,r]=cap(lerp(994.18,998,v));
    return P(r*sin(TAU*u),y,-7.59+r*.875*cos(TAU*u))
 },C.lav,{seam:true,caps:true});
 line('silver',[P(0,903,-21.84),P(0,910,-22.23),P(0,917,-21.95)],.74,C.silver,10,21);
 jewel(P(0,909.18,-22.46),1.92,3.46,mul(dir,-1),C.pearl);
 for(let k of sides){
  const band=[P(17.28*k,917.52,6),P(16.17*k,916.41,18.77),P(13.06*k,916.73,27.42),P(8.17*k,919.72,34.02),P(0,923.49,38.96)];
  line('silver',band,1.32,C.pearl,10,38);
  jewel(band[2],2.91,4.86,norm(add(dir,mul(axis,.74*k))),C.pearl)
 }
 jewel(P(0,922.84,39.97),4.43,7.2,norm(add(dir,mul(Y,-.957))),C.silver);
 jewel(P(0,913.48,30.49),2.78,4.58,norm(add(dir,mul(Y,-.82))),C.pearl);
 line('silver',[P(0,909.16,25.88),P(0,914,30.35),P(0,924,39.4)],.76,C.silver,8);
 const face=norm(add(mul(dir,.775),mul(Y,-.638)));
 knot(P(-s,969.7,100.12),9.24,face,.5);
 line('silver',[P(-s,974,102),P(-s,978,107.1),P(-s,983,112.28)],.72,C.silver,8);
 jewel(P(-s,982.39,112.17),2.58,4.11,face,C.lace);
 chain([P(-15.37,853,8),P(-20,866,9),P(-24,881,14)],3.71);
 tassel(P(-24,881,14),34,4,dir,-1.54);
 chain([P(-9.8,853,15),P(-8,857,17.94),P(-8,859,19.14)],2.3,false,.58);
 tassel(P(-8,858,19.12),32.42,3.67,dir,1)
}
