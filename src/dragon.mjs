import {PI,TAU,sin,cos,pow,sqrt,max,min,abs,exp,atan2,clamp,lerp,smooth,bell,add,sub,mul,dot,cross,norm,mix,X,Y,Z,sides,flip,refl,rgb,tint,shade,spline,at,part,grid,ball,sections,frames,sweep,line,trace,torus,band,colors as C} from './form.mjs';

import {backDepth} from './body.mjs';
import {opening} from './silk.mjs';

export function wings(){
 part('25 · Wing spars');
 for(let s of sides){
  // One continuous leading edge and a membrane that shares the inner spar.
  const joint=[126,245,-78];
  sweep('horn',refl([[127,250,-78,5.8,5.2],[124,242,-77,5.2,4.7],[118.3,234.6,-75,3.05,2.9],[109,229,-71,.04,.03]],s),C.pearl,{n:22,m:27});
  ball('horn',flip(joint,s),[6.1,5.8,6.04],0xf4efff,28,20);
  const ribs=[
   [[...joint,5.63],[108,260,-72,6.5],[85,285,-68,7.72],[60,293,-57,8.44],[39,281,-40,9.05],[30,270,-30,11.34],[24,259,-19,13.8]],
   [[...joint,4.1],[117,270,-86,3.85],[110,295,-95,3.06],[110,321,-102,2.13],[115,344,-105,.24]],
   [[...joint,4.23],[145,271,-101,3.78],[159,307,-130,3.1],[168,344,-154,1.95],[171,380,-169,.17]],
   [[...joint,5.47],[171,275,-117,5.38],[207,312,-157,4.9],[236,362,-193,3.76],[249,416,-211,2.15],[248,457,-219,.12]]
  ];
  const web=(k,u,v)=>{
   let p=mix(spline(ribs[k],k===0?.506*v:v),spline(ribs[k+1],v),u),c=pow(max(0,sin(PI*u)),.73);
   let h=[17,28,48][k],b=pow(v,3.8);
   p[1]-=h*c*b;
   p[0]+=[-3,-2,7][k]*c*b;
   p[2]-=c*[2.2,8.7,10.1][k]*sin(PI*v*.79)+1.68*c*b;
   return flip(p,s)
  };
  part('26 · Lavender membranes');
  for(let k=0;k<3;k++){
    grid('membrane',48,58,(u,v)=>web(k,u,v),(u,v)=>{
      let crease=pow(abs(2*u-1),4.15);
      let col=tint(0xf3edfb,0xb4a1ce,.41*crease+.38*pow(1-v,1.56));
      col=tint(col,0xfffaff,.56*smooth(.61,.98,v));
      return shade(col,(4.5*cos(PI*5*u)+3*cos(PI*9*u))*sin(PI*v))
    },{reverse:s<0});
    trace('brocade',t=>[...web(k,t,1),.66*(k===0?smooth(.18,.37,t):1)],.68,0xada0c0,9,70);
    trace('silk',t=>[...web(k,t,.983),.42*(k===0?smooth(.23,.39,t):1)],.42,0xf1ecfb,7,64);
  }
  part('25 · Wing spars');
  for(let k=0;k<4;k++){
    sweep('horn',refl(ribs[k],s),(u,v,p)=>{
      const c=tint(0xfffdff,0xc7bbda,.22*bell(v,.15)+.15*cos(u*PI*4));
      if(k!==0)return c;
      const root=smooth(.61,.91,v),flute=pow(.5+.5*cos(TAU*u*6+3*v),3);
      const h=backDepth(p[0],p[1])-p[2];
      return tint(tint(c,0xd1c4e3,.53*root*flute),C.skin,.91*smooth(10,0,h)*smooth(.63,.74,v))
    },{n:42,m:134,detail:(p,u,v)=>{
      // Flatten the emerging spar against the curved shoulder blade.
      if(k||v<.52)return p;
      const h=backDepth(p[0],p[1])-p[2];
      return h>0&&h<8?add(p,mul(Z,h*(1-h/8)**2)):p
    },radius:(a,v)=>k===0?1+.052*smooth(.58,.855,v)*cos(6*a+v*3):1});
  }
 }
}
// Sweep the first bend on a cubic with a tangent normal to the waist opening.
// The back skirt and the first rows of scales use the same boundary curve.
export function tail(){
 part('27 · Pearlescent scales');
 const path=[
 [42,445,-121,46],[91,500,-139,52],[143,564,-158,50.5],
 [192,628,-182,46],[224,693,-210,41],[231,756,-219,34],[211,819,-204,28],
 [168,866,-214,23],[102,912,-241,18.8],[23,918,-263,15],[-76,894,-247,13.5],
 [-164,875,-174,12.2],[-213,886,-88,11.7],[-234,917,-39,11],[-227,943,-17,8.41],
 [-203,955,-1,5.13],[-181,946,9,.06]];
 const P=[7,403,-34,23.2],Q=[7,403,-99,28],R=[51,455,-124,46.5],S=path[1];
 function spine(v){
   let t=v*(path.length+1);
   if(t>=3)return spline(path,(t-2)/(path.length-1));
   t/=3;let r=1-t;
   return P.map((x,i)=>x*r*r*r+3*Q[i]*t*r*r+3*R[i]*r*t*t+S[i]*t*t*t)
 }
 const steps=1200,basis=frames(spine,steps,X),arc=[0],length=[0];
 for(let i=1;i<=steps;i++){
   const d=Math.hypot(...sub(basis[i][0],basis[i-1][0]));
   length.push(length.at(-1)+d);
   arc.push(arc.at(-1)+d/(14.6*pow(basis[i][0][3]/50,.74)+1.6))
 }
 const count=22,end=arc.at(-1);
 function sample(b){
   let lo=0,hi=steps;
   while(hi-lo>1){let j=(lo+hi)>>1;if(arc[j]>b)hi=j;else lo=j}
   const f=clamp((b-arc[lo])/(arc[hi]-arc[lo])),A=basis[lo],B=basis[hi];
   const [p,x,z,t]=A.map((a,i)=>mix(a,B[i],f));
   return {p,x,z,t,r:lerp(A[0][3],B[0][3],f),d:lerp(length[lo],length[hi],f)}
 }
 function onCurve(a,b,h=0){
   const {p,x,z,r,d}=sample(b),ang=a*TAU/count;
   const width=r+h*min(1,r/37)*smooth(end,end-4,b);
   const q=add(p,add(mul(x,width*sin(ang)),mul(z,width*cos(ang))));
   if(d>=50)return q;
   const collar=opening(ang,1+(h+.32+.17*(d-17))/25,d-17);
   return mix(collar,q,smooth(18,50,d))
 }
 grid('scale',88,434,(u,v)=>onCurve(u*count,v*end,-.16),(u,v)=>tint(0xbab0cb,C.pearl,smooth(end-6,end,v*end)),{seam:true,caps:true});
 // Adjacent diamonds share the same periodic displacement. Rim height drops to
 // zero on every edge, including the seam around the circumference.
 for(let k=0;k<=end+1;k++)for(let l=k%2;l<count;l+=2){
   grid('scale',12,12,(u,v)=>{
     const x=u-v,y=u+v-1,b=k+y-.18*sin(PI*x)**2;
     const bevel=1-pow(max(abs(2*u-1),abs(2*v-1)),7);
     const dome=sin(PI*u)*sin(PI*v);
     return onCurve(l+x,b,.1+bevel*(.37+.32*y)+.48*dome)
   },(u,v)=>{
     const f=max(abs(u*2-1),abs(v*2-1));
     return tint(0xfffdff,0xb3a3cb,.49*pow(f,12)+.18*pow(1-(u+v)*.5,2))
   })
 }
 part('28 · Dorsal spines');
 for(let b=6.1;b<end*.53;b+=2){
   const {p,x,z,t,r}=sample(b);
   const goal=norm([1,-.53,-.44]),a=atan2(dot(goal,x),dot(goal,z));
   const ray=norm(add(mul(x,sin(a)),mul(z,cos(a))));
   const size=(.56+.44*smooth(6,12,b))*(1-.86*smooth(end*.34,end*.54,b));
   const Q=(q,h,d,w)=>[...add(p,add(mul(ray,r*(1+q*size)),mul(t,h*r*size))),d*r*size,w*r*size];
   sweep('horn',[Q(-.26,-.096,.27,.18),Q(-.015,.028,.264,.166),Q(.127,.29,.155,.106),Q(.219,.61,.07,.044),Q(.243,.843,.002,.001)],
    (u,v)=>tint(0xd6cbe6,C.white,.1+.9*smooth(.11,.84,v)),{ref:t,n:21,m:24})
 }
}
