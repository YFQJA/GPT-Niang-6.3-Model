import {PI,TAU,sin,cos,pow,sqrt,max,min,abs,exp,atan2,clamp,lerp,smooth,bell,add,sub,mul,dot,cross,norm,mix,X,Y,Z,sides,flip,refl,rgb,tint,shade,spline,at,part,grid,ball,sections,frames,sweep,line,trace,torus,band,colors as C} from './form.mjs';

import {chain,knot,jewel,tassel,circlet} from './jewels.mjs';

const skirtSections=[
// elevation, centre, centre depth, half width, half depth, forward lip, trailing lip, pleat, slant
 [359,0,-1,51,39,-34,-34,.35,0],[379,0,-1,62,46,-44,-44,.57,0],
 [405,0,-1,71,51,-53,-53,.93,0],[438,0,-2,76,57,-58,-58,1.44,.03],
 [470,1,-3,81,63,-62,-63,2.72,.12],[493,1,-3,84,66,-64,-70,3.15,.17],
 [516,1,-3,87,70,-47,-74,3.8,.21],[554,3,-3,94,74,-22,-79,4.34,.27],
 [591,6,-2,99,78,-12,-86,5.2,.32],[641,8,-5,108,85,-8,-91,6,.41],
 [694,8,-8,122,92,-8,-95,6.81,.48],[750,8,-13,135,99,-5,-107,7.61,.52],
 [800,11,-21,145,110,3,-119,8.84,.53],[855,12,-32,160,124,18,-125,9,.58],
 [905,17,-42,179,141,22,-133,10.76,.6],[949,20,-49,204,151,36,-140,12.76,.65],
 [979,22,-61,225,163,62,-148,15,.68],[1006,18,-66,237,168,95,-155,16,.68]];
export function skirt(u,v,r=0){
 u=clamp(u);
 const a0=TAU*u;
 const top=370+13.6*cos(a0-.68)-12.4*bell(u-.22,.115)-17.8*bell(u-.96,.06);
 const hem=987+9.4*sin(17*a0)+2.3*cos(26*a0+.41)+4.25*sin(9*a0)+1.7*cos(a0)-3*bell(u-.02,.049);
 let y=lerp(top,hem,v);
 const [,x,z,w,d,lip,end,amp,tw]=at(skirtSections,y);
 let startAngle=Math.asin(clamp((lip-x)/w,-.985,.99)),endAngle=TAU+Math.asin(clamp((end-x)/w,-.985,.99));
 let a=TAU*u+startAngle*pow(1-u,4.1)+(endAngle-TAU)*pow(u,3.66);
 const b=TAU*u+tw*.14+.043*sin(TAU*u*3+y*.004);
 const h=bell(y-986,24);
 const folds=.76*sin(12*b)+.4*cos(21*b+.37)+.285*sin(31*b+1.5)+.38*cos(7*b+tw);
 const wave=pow(v,3)*sin(16*a0+.81);
 let pleat=3.6*bell(y-372,30)+3.9*bell(y-417,47)*bell(a-3.92,.81)+amp*folds+11*wave+8.5*h*sin(26*a0)+r;
 if(y>480){
   let off=sin((y-480)/16.4)*min(4.7,(y-480)*.069);
   pleat+=off*bell(u,.045);
   a+=off/w*bell(u,.036)+off/w*bell(1-u,.04);
 }
 let drape=3.61*sin(.169*y+cos(a+.2)*9.2+3.3*sin(a-.17))*bell(y-430,48)*max(0,cos(a));
 drape+=2.64*cos(32*b+2.7*sin(y*.011))*bell(y-565,175)*max(cos(a),0);
 drape+=3.1*cos(10*a+sin(5*a)*2.62)*bell(y-499,104)*max(0,cos(a));
 let trail=1+smooth(916,997,y)*.13*max(-cos(a),0);
 pleat+=7*bell(y-475,44)*bell(a+.63,.41);
 const curl=smooth(.913,.998,v);
 pleat+=curl*(12.2+8.6*sin(17*a0+1.21))+3.44*sin(a0*23.0+v*5.21)*smooth(.33,.99,v);
 const xx=x+(w+pleat)*sin(a);
 const reach=bell(y-666,146)*pow(max(cos(a),0),2);
 const zz=6.1*bell(y-565,38)*bell(u,.045)+z+(d+pleat)*cos(a)*trail+drape+bell(y-532,65)*bell(u,.063)*10-14*reach-12*bell(y-510,78)*bell(a-2.47,.42);
 const turn=sin(17*a0+1.61)*5.6*bell(v-.971,.031);
 const yy=y+turn;
 return [xx,yy>990?990+7.16*Math.tanh((yy-990)/7.16):yy,zz]
}
function embroidery(pos,width,height,col=0xd1c7e0){
 const P=(x,y)=>add(pos,[x*width,y*height,0]);
 for(let k of sides){
  line('brocade',[P(0,-1),P(k*.44,-.3),P(k,.11),P(k*.4,.42),P(0,1)],.72,col,6);
  line('brocade',[P(0,-.48),P(k*.34,.06),P(0,.47)],.48,col,6)
 }
}
const eyelet=(a,r=1)=>[.502-.061*r*sin(a),.07+r*(.0415*cos(a)-.005*sin(a))];
export function opening(a,r=1,depth=0){
 const p=skirt(...eyelet(a,r));p[2]-=depth;return p
}
function train(){
 const dye=(u,v)=>{
   const k=.14*pow(.5+.5*cos(TAU*u*15+v*4),3)+.28*bell(v,.111);
   return tint(tint(C.white,0xd8cfe7,k),0xd7cbe5,.49*bell(v-.973,.007)+.36*bell(v-.952,.004))
 };
 // A radial patch replaces the back of the skirt. Its outer ring follows the
 // rectangular grid exactly, and its inside remains open around the tail.
 const n=410,m=214,i0=152,i1=258,j0=39;
 grid('train',n,m,(u,v)=>skirt(u,v),dye,{skip:(i,j)=>i>=i0&&i<i1&&j<j0});
 const edge=[];
 for(let i=i0;i<i1;i++)edge.push([i/n,0]);
 for(let j=0;j<j0;j++)edge.push([i1/n,j/m]);
 for(let i=i1;i>i0;i--)edge.push([i/n,j0/m]);
 for(let j=j0;j>=0;j--)edge.push([i0/n,j/m]);
 const inner=edge.map(([u,v])=>{const x=(.502-u)/.061;return eyelet(atan2(x,(v-.07+.005*x)/.0415))});
 const uv=(i,t)=>[lerp(inner[i][0],edge[i][0],t),lerp(inner[i][1],edge[i][1],t)];
 grid('train',edge.length-1,19,(u,v,i)=>skirt(...uv(i,v)),(u,v,q,i)=>dye(...uv(i,v)),{reverse:true,seam:true});
 grid('brocade',160,9,(u,v)=>opening(u*TAU,.97+.224*v+.024*v*cos(TAU*12*u),1.34+.66*sin(PI*v)),(u,v)=>tint(0xc6b7d6,0xfffaff,.4+.47*sin(PI*v)),{reverse:true,seam:true});
 for(let j of [0,1])trace('silver',u=>opening(u*TAU,.98+j*(.214+.024*cos(TAU*12*u)),1.44),j?.67:1.25,C.silver,9,156,true);
 for(let j=0;j<12;j++){
   const a=TAU*j/12,p=opening(a,1.1,2.43);
   ball('moonstone',p,1.42,0xfffaff,12,8)
 }
 trace('silver',t=>skirt(lerp(.234,.778,t),0,.21),.95,C.silver,9,216);
}
export function dress(){
 part('20 · Asymmetric train');
 train();
 for(let u of [0,1]){
   for(let ds of [0,.006,.011]){
    trace('brocade',t=>skirt(abs(u-ds),t,.53),ds?.46:.98,ds?0xd5c8dc:0xf1eaf9,7,155)
   }
 }
 part('21 · Train embroidery');
 for(let v of [.946,.955,.969,.977,.9995]){
  trace(v===.9995?'silver':'brocade',t=>skirt(t,v,.65),v===.9995?.97:.66,v===.9995?C.silver:0xd2c9db,7,312)
 }
 for(let j=0;j<64;j++){
   const u=(j+.5)/64;
   for(let sign of sides){
    trace('brocade',t=>skirt(u+sign*(.0027*sin(PI*t)+.0047*t),.94-.012*sin(PI*.94*t)+.002*t,1.29),.74,0xd5c8e0,5,10);
    trace('brocade',t=>skirt(u+sign*.00254*sin(PI*t),.941-.02*t,1.33),.59,0xc7b9d1,5,9);
   }
   for(let s of sides)trace('brocade',t=>skirt(u+s*.0078*sin(t*PI*.5),.931+.022*t,.95),.68,C.lace,5,9);
   ball('moonstone',skirt(u,.932,1),1.61,0xf0e9f8,8,6)
 }
 for(let [u,v,r] of [[.012,.73,14],[.017,.81,16],[.049,.89,18],[.28,.88,16],[.373,.886,18],[.474,.88,19],[.584,.87,17],[.698,.89,18],[.855,.863,18]]){
  const p=skirt(u,v,5.12),q=skirt(u,v,6.12);
  const along=sub(skirt(u+.002,v),skirt(u-.002,v)),down=sub(skirt(u,v+.007),skirt(u,v-.007));
  const dir=norm(mix(norm(sub(q,p)),norm(cross(along,down)),.85));
  knot(p,r,dir,.03,true);
  if(dir[2]>.62)embroidery(skirt(u,v-.041,2.5),5.5,9.5)
  else jewel(skirt(u,v-.046,2),5.1,10.3,dir,C.lace)
 }
 hipScarf();for(let s of sides)sleeve(s);
}
function hipScarf(){
 part('22 · Waist sash');
 const surface=(u,v,off=0)=>{
   let a=lerp(-1.79,1.83,u),f=cos(a);
   let y=lerp(373+3*sin(a)+8*cos(a*2+.17),416+30*sin(a)+6*cos(a*2),v);
   const [,cx,cz,rx,rz]=at(skirtSections,y),end=smooth(1.38,1.81,abs(a));
   const width=rx+6.2-13*end,depth=rz+10.83;
   const fold=2.39*cos(v*TAU*2-1.5*f-1.9*sin(3*a))*max(0,f);
   return [cx+(width+off)*sin(a),y,cz+(depth+off)*f+fold+1.89-1.8*end]
 };
 grid('silk',98,43,(u,v)=>surface(u,v),0xf8f4ff);
 for(const u of [0,1])trace('silver',t=>surface(u,t),.88,C.silver,8,32);
 trace('brocade',t=>surface(t,0),.86,C.pearl,8,106);
 for(let v of [.955,.998])trace('silver',u=>surface(u,v,1.2),.7,C.lace,7,57);
 for(let [s,x,y,z] of [[-1,54,385,42.5],[1,65,405,36.45]]){
  let dir=norm([s*.56,.01,.83]);
  sweep('silver',[[s*(x-8),y,z-6,3.5],[s*(x-3.2),y,z+1,4.67],[s*x,y,z+5.3,3.62]],C.lace,{n:18,m:18});
  knot([s*x,y,z+6],21.8,dir,s*.37);
  const hip=s===-1?[[-55,384,48],[-55,370,35],[-50,357,19],[-41,340,6],[-37.4,332,-11]]:
  [[65,394,43],[61,378,32],[52,360,17],[45,349,8],[39,338,-6],[37.4,332,-11]];
  hip.push([s*33.8,330,-18.6],[s*27.4,329,-23.8],[s*22.6,328.5,-26.1]);
  jewel([s*37.8,332,-10.6],3.8,6.7,norm([s*.93,0,-.36]),C.pearl);
  line('brocade',hip,1.43,C.lace);
  chain(hip.map(([x,y,z])=>[x,y,z+1.65]),3.3,true,.72)
 }
 const path=[[-63,385,36],[-48,395,52],[-31,406,61],[-10,416,67],[10,426,67],[27,433,65],[44,441,60],[59,445,49],[71.8,447,32],[79,448,17],[83,448,-1],[81.3,447,-15],[75,446,-31],[67,446,-41],[54,449,-56],[42,454,-68.4],[31,455,-68],[9,448,-67],[-13,433,-64],[-29,418,-59],[-42,410,-54.2],[-59,397,-40],[-69,395,-28],[-75,392,-10],[-74,389,4],[-72,387,21],[-63,385,36]];
 chain(path,4.3,true,1.11);
 line('silver',path.map(([x,y,z])=>[x,y-2.55,z]),.67,C.silver);
 chain([[27,433,66],[25,410,65],[29,393,60],[33,378,55],[38,366,33],[44,354,22],[43,348,15],[40,341,8],[39,335,-6],[37.4,332,-11]],4.2,true,1.12);
 chain([[-63,390,47],[-70,393,43],[-73,397,41],[-73,401,38]],3.1,true,.92);
 chain([[79,448,17],[82,449,20],[85,451,23]],3.1,true,.84);
 for(let [x,y,z,r] of [[28,394,63.58,4.42],[27,433,68.6,6.2],[55,444,55,4],[72,449,31,7.5],[-55,397,40,4],[-71,388,18,5],[-59,397,-40,4],[-41,411,-53,5.8],[-15,431,-64,5.1]]){
  const dir=norm([x/76,0,z/56]);jewel([x,y,z],r,r+3,dir,C.pearl);
 }
 for(const path of [[[-41,411,-53],[-41,419,-64],[-41,425,-70]],[[-59,397,-40],[-64,405,-44],[-66,414,-49]],[[-63,385,36],[-58,387,43],[-54,385,47]],[[56,444,52],[56,451,56]],[[26,432,64],[26,441,69]]])chain(path,3.2,true,.92);
 for(let [x,y,z,h,w] of [[-73,399,38,38,4.76],[26,440,69,36,4.16],[56,451,54,36,4.38],[85,451,23,34,4.2],[75,512,61,52,6],[-41,425,-70,49,5],[-66,414,-49,34,4]]){
  tassel([x,y,z],h,w,z>0?Z:[0,0,-1],.6)
 }
 const drops=[[73,450,32],[75,466,40],[75,485,50],[75,505,58],[75,514,61]];
 line('silver',drops,.82,C.silver,8,36);
 for(const [x,y,z] of [[75,475,44.8],[75,496,54.7],[75,514,61.4]])ball('moonstone',[x,y,z],1.78,C.pearl,15,10);
 for(let k=0;k<3;k++)jewel([75.86,463+21*k,41.1+9.4*k],6,9.5,norm([.56,0,.83]),0xf6edfb)
}
function sleeve(s){
 part('23 · Upper arm bands');
 let x=s*68;
 circlet(269,x,0,20.9,20.8,14,-s*10);
 for(let k of sides){
   trace('brocade',t=>{
    const a=TAU*t,r=21.84+.85*cos(10*a);
    return [x+r*sin(a),269-s*10*sin(a)+k*(8+2.7*cos(a*8)),r*cos(a)]
   },1.23,C.pearl,8,92,true)
 }
 jewel([s*85,257,14],6.54,9.45,norm([.67*s,0,.74]),0xeee4f5);
 jewel([s*85.7,257,15.44],3.81,5.45,norm([.67*s,0,.74]),C.gem);
 part('24 · Flowing sleeves');
 const curves=[
  [250,67,1,18,18,1],[270,70,1,21,22,3],[305,82,2,22,26,8],
  [337,93,5,23,33,12],[373,108,12,20,44,11],[403,115,22,21,54,11.7],
  [447,118,33,23,66,13.2],[500,118,45,24,77,13],[580,118,52,24,95,14],
  [670,121,57,28,122,15],[755,123,62,27,144,14.1],[834,119,69,28,153,14],
  [912,121,73,30,167,12.4],[982,122,87,29,178,11.1]];
 const fabric=(u,v,r=0)=>{
   // A cutaway sleeve wraps around the arm and opens on its inside.
   // Follow angled sections around the elbow before relaxing into fabric.
   const shoulder=1.93-4.69*u;
   const top=267-10*sin(shoulder);
   const end=975-(s>0?132:0)-181*pow(u,2.8)+7*sin(PI*u*4);
   const y=lerp(top,end,v);
   const [,x,z,w,d,A]=at(curves,y);
   const a=(y-288)*.054+.46*sin(y*.043)+s*.84;
   const ruffle=sin(u*PI*4.63+a),frill=cos(u*PI*4.63+a);
   const tail=smooth(394,825,y)*(s<0?109:36);
   const fade=smooth(338,442,y);
   let dx=w*(2*u-1)+tail*pow(u,1.7);
   let dz=-d*pow(u,1.41)+12*sin(PI*u);
   dx+=A*(ruffle*(1-u)*.78+.19*sin(TAU*u*3+y*.014));
   dz+=A*(frill*(1-u)*1.48+.23*cos(TAU*u*3+y*.01));
   let px=x+dx,pz=z+dz;
   if(fade<1){
     const [,cx,cz,radius,outer,inner]=at([
       [251,67.8,0,19.95,1.93,-2.76],[272,69,0,20.83,1.93,-2.76],
       [295,76,-5,22.75,1.72,-2.58],[319,86.7,-6.4,25.2,1.49,-2.55],
       [339,97,-6,26.5,1.06,-2.52],[358,109,-3,27.5,.46,-2.55],
       [380,123,0,30.5,-.27,-2.76],[411,146,3,37,-.87,-3.13],[442,165,4,45,-.97,-3.21]
     ],y);
     const angle=lerp(outer,inner,u);
     const radius2=radius+smooth(269,336,y)*(2.3*cos(5*angle+.73*a)+1.14*sin(8*angle+1.17*a));
     px=lerp(cx+radius2*sin(angle),px,fade);
     pz=lerp(cz+radius2*cos(angle),pz,fade);
   }
   // Slide the hanging portion over the widening skirt in radial sections.
   // A soft distance constraint leaves room for the pleats and embroidery.
   if(y>466){
     const [,cx,cz,rx,rz,,,amp]=at(skirtSections,y);
     const ax=px-cx*s,az=pz-cz,ang=atan2(ax,az);
     const margin=5+amp*1.58+5*smooth(665,830,y)+16*smooth(924,983,y);
     const radius=Math.hypot(ax,az);
     const target=1/Math.hypot(sin(ang)/(rx+margin),cos(ang)/(rz+margin));
     const push=smooth(466,560,y)*8*Math.log1p(exp((target-radius)/8));
     px+=push*sin(ang);
     pz+=push*cos(ang);
   }
   return [s*(px+r),y,pz+r];
 };
 grid('silk',98,246,(u,v)=>fabric(u,v),(u,v)=>tint(C.white,0xd8cdee,.09+.24*pow(sin(PI*3*u+v*2),6)),{reverse:s>0});
 for(let k of [0,1]){
   trace('silver',t=>fabric(k,t,0),.81,C.silver,8,256);
   trace('brocade',t=>fabric(abs(k-.015),t,0),.49,0xe7dfef,7,256)
 }
 // A gathered flounce sewn along its inner seam. The outer edge curls independently.
 for(let j=0;j<2;j++){
  const drape=(u,v,r=0)=>{
    const q=fabric(.042+j*.25,v);
    const t=q[1],a=(t-298)*.058+j*2.91+sin(t*.019)*.51+s*.52;
    const d=smooth(265,311,t)*smooth(.994,.951,v),size=lerp(.21,12.42,d);
    const dx=size*u*(.85*cos(a+u*.51)+(j?.72:-.78));
    const dz=size*u*(.83*sin(a+u*.51)+1.46);
    const reach=smooth(283,391,t)*(1-smooth(393,488,t));
    return [q[0]+s*dx,t+u*d*5.47*sin(a),q[2]+dz+reach*u*6.72+r]
  };
  grid('silk',23,244,(u,v)=>drape(u,v),j?0xfaf6ff:0xfffcff,{reverse:j===0?s>0:s<0});
  trace('silver',t=>drape(1,t),.72,0xd2c9de,8,244)
 }
 for(let k of [.924,.944,.965,.978,.999])trace('brocade',u=>fabric(u,k,0),.76,C.lace,8,129);
 const t0=s>0?.74:.788;
 knot(fabric(t0,.91,5.2),17,norm([s*.58,0,.82]),.2,true);
 for(let v of [.834,.868])jewel(fabric(t0,v,2.7),5.7,9,[s*.58,0,.82],C.lace)
}
