import {PI,TAU,sin,cos,pow,sqrt,max,min,abs,exp,atan2,clamp,lerp,smooth,bell,add,sub,mul,dot,cross,norm,mix,X,Y,Z,sides,flip,refl,rgb,tint,shade,spline,at,part,grid,ball,sections,frames,sweep,line,trace,torus,band,colors as C} from './form.mjs';

import {objects} from './form.mjs';
import {jewel} from './jewels.mjs';

// The resting wrist frame is shared by the forearm, carpus and jewellery.
// Local u runs from thumb to little finger. v follows the metacarpals.
// Dorsal relief is measured along W, towards the nails.
const O=[144.3,408.8,3.36],V=norm([.570,.818,.076]);
const R=norm(cross(V,Z)),D=cross(R,V);
const U=add(mul(R,cos(.459)),mul(D,-sin(.459))),W=cross(U,V);

const vector=(u,v,w)=>[U[0]*u+V[0]*v+W[0]*w,U[1]*u+V[1]*v+W[1]*w,U[2]*u+V[2]*v+W[2]*w];
const point=(p,s)=>flip(add(O,vector(...p)),s);
const transform=(v,s)=>flip(vector(...v),s);
export function forearm(a,v,p){
 const y=p[1];
 if(y<383)return p;
 const blend=smooth(383,414,y);
 // End the arm on a plane perpendicular to the wrist, tucked inside the cuff.
 const q=add(O,add(mul(V,1.22*(y-413.6)),add(mul(R,(8.6-.65*smooth(407,414,y))*sin(a)),mul(D,(9.52-.94*smooth(407,414,y))*cos(a)))));
 return mix(p,q,blend)
}
const dot3=(x,y,z,a)=>x*a[0]+y*a[1]+z*a[2];
const bodyTint=0xffe8e2;
const soft=(a,b,k)=>min(a,b)-.25/k*max(0,k-abs(a-b))**2;

// Stations specify axial distance, lateral bend, curl, half-width and cushion depth.
// The last station is the centre of the fingertip dome, not its extremity.
const digits=[
 {roll:-1.03,tip:3.23,joints:[32.1,42.1],nail:5.93,
 p:[[12,-6.1,-2,4.64,4.8],[21,-12.6,-4.14,5.39,5.28],[27,-18.05,-5.3,4.77,4.66],
    [32,-23.6,-6.42,4.34,4.18],[36,-26.6,-6.62,3.94,3.82],[41.9,-29,-6.59,3.66,3.53],
    [45,-29.99,-6.36,3.25,3.18],[49.5,-31.36,-5.77,3.13,2.93]]},
 {roll:-.145,tip:3.13,joints:[59.2,70.7],nail:5.87,
 p:[[29,-8,-.15,4.6,4.61],[37,-10.48,.42,4.29,4.53],[43,-12.1,.83,4.08,4.12],
    [50,-12.85,.9,3.53,3.67],[55,-13.18,.57,3.25,3.4],[59.26,-13.5,.08,3.4,3.52],
    [64,-14.04,-1.17,3.02,3.17],[68,-14.42,-2.63,2.9,3.06],[70.7,-14.68,-3.82,2.99,3.06],
    [74,-14.97,-5.69,2.73,2.83],[77.2,-15.19,-7.62,2.64,2.63]]},
 {roll:-.024,tip:3.25,joints:[62.8,75.6],nail:6.04,
 p:[[28,-2.86,.33,4.58,4.63],[38,-3.6,.78,4.57,4.72],[45,-3.98,1.16,4.2,4.27],
    [53,-4.09,1.23,3.67,3.79],[58,-4.18,.61,3.38,3.51],[62.8,-4.33,-.32,3.52,3.64],
    [68,-4.57,-2.08,3.12,3.24],[72.6,-4.91,-3.95,2.97,3.13],[75.6,-5.31,-5.61,3.04,3.11],
    [79,-5.85,-7.85,2.88,2.93],[83.3,-6.66,-11.61,2.71,2.68]]},
 {roll:.054,tip:3.09,joints:[60.72,72.55],nail:5.64,
 p:[[28,3.3,.25,4.7,4.6],[37,4.4,.3,4.41,4.67],[44,4.82,.34,4.05,4.19],
    [51,4.99,.01,3.54,3.57],[56,5.08,-.54,3.22,3.36],[60.72,5.1,-1.72,3.38,3.46],
    [65.5,5.16,-3.76,3,3.13],[69.5,5.01,-6.07,2.81,2.98],[72.55,4.8,-8.24,2.96,3.01],
    [76,4.49,-10.97,2.73,2.73],[79.29,4.12,-14.02,2.53,2.52]]},
 {roll:.19,tip:2.68,joints:[55.44,65.12],nail:4.79,
 p:[[27,8.15,-1.01,4.13,4.7],[35,11.4,-1.24,4,4.36],[41.67,13.33,-1.31,3.75,3.89],
    [47,14.6,-1.54,3.15,3.25],[51,15.52,-1.97,2.94,3.06],[55.44,16.56,-2.89,3.03,3.19],
    [60,17.31,-4.39,2.67,2.78],[62.6,17.52,-5.67,2.55,2.64],[65.12,17.57,-7.07,2.63,2.69],
    [68,17.52,-8.95,2.44,2.52],[71.7,17.19,-11.91,2.32,2.28]]}
];

const palm=[
 [-9,0,0,8.78,9.72,9.51],[-1,0,0,8.48,9.16,9.08],[5,-.25,.08,8.81,8.33,8.52],
 [10,-.57,.04,9.9,7.63,8.23],[16,-1.13,-.24,11.98,7.09,8.19],
 [22,-1.07,-.67,14.44,6.83,7.33],[29,-.27,-.53,15.93,6.28,6.33],
 [35,.31,-.27,16.57,5.92,5.8],[39.76,.1,-.12,16.38,5.52,5.24],
 [42.18,-.85,.06,15.1,4.78,4.75],[44.73,-2.17,.05,12.67,3.52,3.62],
 [46.28,-3.55,.1,8.84,2.46,2.53],[47.26,-4,.07,2.24,.64,.72]
];
function palmGrooves(u,v){
 const thenar=bell(v-27,9)*bell(u+3.23+.044*(v-23)**2,.57);
 const head=bell(v-(32.67-.22*u+.005*u*u),.47)*bell(u+1.2,9.14);
 const heart=bell(v-(36.35+.125*u-.014*u*u),.42)*bell(u-6.14,6.9);
 return thenar+.8*head+.65*heart
}
function palmValue(u,v,w,row){
 const [,l,c,r,top,bottom]=row;
 const x=(u-l)/r;
 const side=w>c;
 const powN=2.24+.46*smooth(4,27,v);
 let z=w-c;
 if(side){
  z-=.61*bell(u+4,7)*bell(v-28,11);
  for(let j=1;j<5;j++){
   let t=digits[j].p[2][1]*(.51+.0122*v);
   z-=(.22*bell(v-28,13)+.65*bell(v-digits[j].p[2][0]+1,3.76))*bell(u-t,1.58+.8*bell(v-41,4));
  }
  z+=.83*x*x*bell(v-31,14)
 }else{
  const pads=2.39*bell(u+8.68,5.82)*bell(v-23,10.44)+1.48*bell(u-9,4.83)*bell(v-26,13);
  z+=pads-1.26*bell(u-.95,5.45)*bell(v-27,8)-.23*palmGrooves(u,v);
 }
 const val=pow(pow(abs(x),powN)+pow(abs(z/(side?top:bottom)),powN),1/powN);
 return (val-1)*(.42*r+.58*(side?top:bottom))
}

function digitFrame(d,v){
 const [l,u,z,r,h]=at(d.p,v);
 const a=at(d.p,v-.14),b=at(d.p,v+.14);
 const T=norm([b[1]-a[1],b[0]-a[0],b[2]-a[2]]);
 const R=norm(cross(T,[sin(d.roll),0,cos(d.roll)])),N=cross(R,T);
 return {p:[u,v,z],r,h,T,R,N}
}
for(let d of digits){
 d.start=d.p[0][0];d.end=d.p.at(-1)[0];
 d.lookup=Array.from({length:Math.ceil(20*(d.end-d.start))+1},(_,i)=>digitFrame(d,min(d.end,d.start+i*.05)));
}
function digitValue(d,u,v,w){
 const arr=d.lookup,stop=arr.length-1;
 let k=clamp(Math.round((v-d.start)*20),0,stop),x,y,z,t,F;
 for(let j=0;j<=3;j++){
  F=arr[k];x=u-F.p[0];y=v-F.p[1];z=w-F.p[2];
  t=dot3(x,y,z,F.T);
  let next=clamp(Math.round(k+t*20*F.T[1]),0,stop);
  if(k===next)break;
  k=next
 }
 let a=dot3(x,y,z,F.R),b=dot3(x,y,z,F.N);
 const grooved=(b<0?1:.44);
 let crease=0;
 for(let joint of d.joints){
  const q=F.p[1]+t*F.T[1]-joint+.052*a*a;
  crease+=bell(q,.31)+.44*bell(q+.82,.24)
 }
 b+=Math.sign(b)*grooved*.158*crease*bell(a,2.46);
 const delta=t*F.T[1]*20,dir=delta>=0?1:-1,adj=arr[clamp(k+dir,0,stop)];
 const h=lerp(F.h,adj.h,min(abs(delta),1))*(b<0?1.028:1),radius=lerp(F.r,adj.r,min(abs(delta),1));
 let e= k===0&&t<0?t/F.r:k===stop&&t>0?t/d.tip:0;
 const round=2.18;
 const oval=pow(pow(abs(a/radius),round)+pow(abs(b/h),round),2/round);
 return (sqrt(oval+e*e)-1)*F.r
}

// Extract one continuous surface for wrist, palm, thumb web and four fingers.
// Corner intersections are placed in a shared cell then relaxed tangentially.
function carve(){
 const h=.389,nx=178,ny=254,nz=94,xy=nx*ny,size=xy*nz,x0=-38.02,y0=-7.38,z0=-20.38;
 const field=new Float32Array(size).fill(30),cell=new Int32Array(size);
 for(let y=0;y<ny;y++){
  const v=y0+y*h;if(v>47.3)break;
  const row=at(palm,v);
  for(let z=0;z<nz;z++){
   const w=z0+z*h;
   if(abs(w)>13)continue;
   for(let x=0;x<nx;x++){
    const u=x0+x*h;
    if(abs(u)>21.5)continue;
    field[x+y*nx+z*xy]=max(-5.35-v,palmValue(u,v,w,row))
   }
  }
 }
 for(let [i,d] of digits.entries()){
  for(let y=0;y<ny;y++){
   const v=y0+y*h;
   if(v<d.start-7||v>d.end+5)continue;
   const mid=at(d.p,v),width=(i===0?17:11);
   const k= i===0?lerp(5.82,.74,smooth(21,39,v)):lerp(4.7,.63,smooth(36,50,v));
   for(let z=max(0,Math.floor((mid[2]-13-z0)/h));z<nz&&z0+z*h<mid[2]+13;z++){
    const w=z0+z*h;
    for(let x=max(0,Math.floor((mid[1]-width-x0)/h));x<nx&&x0+x*h<mid[1]+width;x++){
      const u=x0+x*h,id=x+y*nx+z*xy;
      field[id]=soft(field[id],digitValue(d,u,v,w),k)
    }
   }
  }
 }
 const P=[],I=[],steps=[1,nx,xy],corners=[0,1,nx,nx+1,xy,xy+1,xy+nx,xy+nx+1],edges=[];
 for(let i=0;i<8;i++)for(let k=0;k<3;k++)if(!(i&(1<<k)))edges.push([i,i|(1<<k),k]);
 for(let z=0;z<nz-1;z++)for(let y=0;y<ny-1;y++)for(let x=0;x<nx-1;x++){
   const id=x+y*nx+z*xy,d=field[id];
   let mask=0;
   for(let i=0;i<8;i++)if(field[id+corners[i]]<0)mask|=1<<i;
   if(mask===0||mask===255)continue;
   let v=[0,0,0],num=0;
   for(let [a,b,k] of edges){
    const A=field[id+corners[a]],B=field[id+corners[b]];
    if((A<0)===(B<0))continue;
    v[0]+=a&1;v[1]+=(a>>1)&1;v[2]+=(a>>2)&1;v[k]+=A/(A-B);num++
   }
   const a=cell[id]=P.length/3;
   P.push(x0+(x+v[0]/num)*h,y0+(y+v[1]/num)*h,z0+(z+v[2]/num)*h);
   for(let i=0;i<3;i++){
     if((d<0)===(field[id+steps[i]]<0))continue;
     let p=steps[(i+1)%3],q=steps[(i+2)%3],b=cell[id-p],c=cell[id-p-q],e=cell[id-q];
     if(d<0)I.push(a,b,c,a,c,e);else I.push(a,e,c,a,c,b)
   }
 }
 const p=new Float64Array(P),adj=p.slice(),count=new Float32Array(P.length/3);
 for(let i of I)count[i]+=2;
 for(let weight of [.48,.48,.42,.38,.31,.28]){
  adj.fill(0);
  for(let j=0;j<I.length;j+=3){
    let a=3*I[j],b=3*I[j+1],c=3*I[j+2];
    for(let l=0;l<3;l++){adj[a+l]+=p[b+l]+p[c+l];adj[b+l]+=p[c+l]+p[a+l];adj[c+l]+=p[a+l]+p[b+l]}
  }
  for(let i=0;i<p.length;i++){
    p[i]=lerp(p[i],adj[i]/count[Math.floor(i/3)],weight)
  }
 }
 const normals=new Float64Array(p.length);
 for(let j=0;j<I.length;j+=3){
  const a=I[j]*3,b=I[j+1]*3,c=I[j+2]*3;
  const u=[p[b]-p[a],p[b+1]-p[a+1],p[b+2]-p[a+2]],v=[p[c]-p[a],p[c+1]-p[a+1],p[c+2]-p[a+2]];
  const n=cross(u,v);for(let i of [a,b,c])for(let k=0;k<3;k++)normals[i+k]+=n[k]
 }
 for(let round=0;round<3;round++){
  adj.fill(0);
  for(let j=0;j<I.length;j+=3){
    let a=3*I[j],b=3*I[j+1],c=3*I[j+2];
    for(let l=0;l<3;l++){
     adj[a+l]+=normals[b+l]+normals[c+l];adj[b+l]+=normals[c+l]+normals[a+l];adj[c+l]+=normals[a+l]+normals[b+l]
    }
  }
  for(let i=0;i<normals.length;i++)normals[i]=lerp(normals[i],adj[i]/count[Math.floor(i/3)],.58)
 }
 return {p,I,normals}
}

let surface=null;
export function hand(s){
 part('13 · Hands and nails');
 if(!surface)surface=carve();
 const {p,I,normals}=surface;
 const pos=new Float32Array(p.length),n=pos.slice(),color=pos.slice(),ix=new Uint32Array(I);
 for(let j=0;j<p.length;j+=3){
  const u=p[j],v=p[j+1],w=p[j+2],q=point([u,v,w],s);
  const g=norm([normals[j],normals[j+1],normals[j+2]]),d=transform(g,s);
  pos.set([q[0],1008-q[1],q[2]],j);
  n.set([d[0],-d[1],d[2]],j);
  const pink=.072*bell(v-4,4)+.116*bell(v-41,4.2)+.07*bell(v-60,3.6);
  let tone=tint(bodyTint,0xe69ca6,pink+.23*smooth(61,82,v)+.22*smooth(35,51,v)*smooth(-16,-27,u)+.094*max(0,-g[2]));
  if(g[2]<-.36 && v<44)tone=tint(tone,0xd48188,.225*palmGrooves(u,v));
  if(v>31){
   let nearest=1e8,which=null;
   for(const digit of digits){
    let sample=digit.lookup[clamp(Math.round(20*(v-digit.start)),0,digit.lookup.length-1)];
    const l=(sample.p[0]-u)**2+(sample.p[2]-w)**2+(sample.p[1]-v)**2;
    if(l<nearest){nearest=l;which=[digit,sample]}
   }
   const [digit,sample]=which,axis=sub([u,v,w],sample.p),a=dot(axis,sample.R),b=dot(axis,sample.N);
   for(const center of digit.joints){
    const offset=v+dot(axis,sample.T)*sample.T[1]+.052*a*a-center;
    const crescent=(bell(offset,.34)+.58*bell(offset+.92,.32))*bell(a,2.14);
    tone=tint(tone,0xd18a96,(b<0?.285:.118)*crescent);
   }
  }
  color.set(tone,j)
 }
 if(s>0)for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];
 objects.push({p:pos,n,c:color,ix,section:'13 · Hands and nails',mat:'skin'});
 for(const digit of digits)nail(s,digit);
 bracelet(s)
}

function nail(s,d){
 // Map the nail bed to the actual oval of the distal phalanx, including its roll.
 const end=d.lookup.at(-1);
 function surface(u,v,depth=0){
  const t=lerp(-d.nail*.843,d.tip*.841,.5-.5*cos(v*PI));
  const F=t<=0?digitFrame(d,d.end+t*end.T[1]):end;
  const center=t<=0?F.p:add(F.p,mul(F.T,t));
  const u0=u*2-1,roundness=pow(max(.000001,1-pow(abs(cos(PI*v)),2.78)),.477);
  const width=(.64+.046*sin(v*PI)-.068*v)*roundness;
  const x=width*u0,y=max(t/d.tip,0);
  const base=pow(max(0,pow(1-y*y,1.09)-pow(abs(x),2.18)),1/2.18);
  const edge=pow(abs(u0),5)+pow(abs(2*v-1),5);
  const lift=.185-.087*edge+.082*bell(v-.68,.27);
  return point(add(center,add(mul(F.R,F.r*x),mul(F.N,F.h*base+lift-depth))),s)
 }
 grid('nacre',16,26,(u,v)=>surface(u,v),(u,v)=>{
   const pink=tint(0xf0aeb9,0xf8cbd1,smooth(0,.82,v));
   return tint(pink,0xfff6ee,.17+.66*smooth(.697,.82,v)+.23*bell(v-.17,.084)+.57*bell(u-.28,.11)*bell(v-.52,.265))
 },{reverse:s<0});
 for(let k of [0,1])grid('nacre',26,3,(v,t)=>surface(k,v,t*.24),0xf8c9d1,{reverse:(s>0)===(k===1)});
 trace('nacre',t=>[...surface(.309+.075*sin(PI*t),.288+.33*t,-.017),.012+.046*sin(PI*t)],.035,0xfff9ff,5,12);
}

function bracelet(s){
 part('14 · Cuffs');
 const E=flip(V,s),A=flip(R,s),B=flip(D,s),o=flip(O,s); 
 const rad=a=>add(mul(A,sin(a)),mul(B,cos(a)));
 const F=(a,v,extra=0)=>{
   const h=6.34+1.71*cos(8*a),r=10.27+.62*cos(a)**2-.25*v+.28*(1-v*v)+extra;
   return add(o,add(mul(E,h*v),mul(rad(a),r)))
 };
 grid('brocade',128,10,(u,v)=>F(u*TAU,v*2-1),(u,v)=>tint(C.lace,0xb9adce,.32*bell(v-.5,.28)+.12*cos(16*PI*u)),{seam:true,reverse:s<0});
 grid('silver',128,6,(u,v)=>F(u*TAU,v*2-1,-1.21),0xbeb4cf,{seam:true,reverse:s>0});
 for(let k of sides){
  grid('brocade',128,3,(u,v)=>F(TAU*u,k,-1.22*v),C.lace,{seam:true,reverse:s*k<0});
  trace('silver',t=>F(t*TAU,k,-.33),.86,C.silver,8,128,true);
  trace('moonstone',t=>F(t*TAU,k*.78,.14),.278,C.pearl,6,128,true)
 }
 for(let j=0;j<8;j++){
  const a=j*PI/4,n=rad(a),xx=norm(cross(E,n));
  jewel(F(a,0,.42),2.74,5.61,n,j?0xf4edfc:0xcab5df,E);
  const pearl=F(a+PI/8,0,.38);
  ball('silver',pearl,1.32,C.silver,10,7);
  ball('moonstone',add(pearl,mul(rad(a+PI/8),.61)),1.04,C.pearl,12,8)
 }
 // Articulated drop seated on a bail at the dorsal scallop.
 const seat=F(0,1,.31),q=add(seat,[s*.45,1.21,.2]);
 torus('silver',q,X,Y,1.12,1.52,.397,C.silver,22,7);
 const pendant=add(q,[s*.65,6.55,.68]),dir=norm([.04*s,-.12,1]);
 jewel(pendant,3.07,5.38,dir,0xe3d1ec);
 const bead=add(pendant,[s*.46,6.13,.41]);
 ball('silver',bead,1.17,C.silver,14,9);
 jewel(add(bead,[s*.21,3.25,.15]),1.51,2.94,dir,0xcab1e1)
}
