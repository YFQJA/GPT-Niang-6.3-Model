import {objects} from './form.mjs';
import {PI,TAU,sin,cos,pow,sqrt,max,min,abs,exp,atan2,clamp,lerp,smooth,bell,add,sub,mul,dot,cross,norm,mix,X,Y,Z,sides,flip,refl,rgb,tint,shade,spline,at,part,grid,ball,sections,frames,sweep,line,trace,torus,band,colors as C} from './form.mjs';

export function jewel(o,w,h,facing=Z,col=0xc7a4e2,up=Y){
 facing=norm(facing);
 const x=norm(cross(up,facing)),y=cross(facing,x);
 const spot=(a,b,k)=>add(o,add(mul(x,a*w),add(mul(y,b*h),mul(facing,k))));
 const diamond=[[0,-1],[.72,-.12],[1,.1],[0,1],[-1,.1],[-.72,-.12],[0,-1]];
 trace('silver',t=>{let j=min(5,Math.floor(t*6)),d=mix(diamond[j],diamond[j+1],t*6-j);return spot(d[0],d[1],0)},clamp(w*.16,.32,1.08),C.silver,7,18,true);
 for(let i=0;i<6;i++){
   let p=diamond[i],q=diamond[i+1];
   // A closed setting behind each facet also joins the rim to its mounting.
   grid('silver',1,2,(u,v)=>spot(lerp(p[0],q[0],u)*(1-v*.98)*.95,lerp(p[1],q[1],u)*(1-v*.98)*.95,w*(.055-v*.65)),C.silver,{reverse:true});
   let color=tint(col,i===0||i===3||i===5?0xffffff:0x674993,[.4,.34,.05,.66,.22,.22][i]);
   grid('crystal',1,2,(u,v)=>spot((p[0]*(1-u)+q[0]*u)*(1-v)*.94,(p[1]*(1-u)+q[1]*u)*(1-v)*.94,w*(.03+v*.69)),color)
 }
}
export function knot(pos,r,dir=Z,roll=0,enameled=false){
 const x=norm(cross(Y,dir)),y=cross(dir,x);
 const lift=(a,b,h)=>add(pos,add(mul(x,r*a),add(mul(y,r*b),mul(dir,r*h))));
 const rope=enameled?'brocade':'moonstone';
 const clr=enameled?0xf6f0fb:0xfffbff;
 for(let i=0;i<6;i++){
   const a=i*TAU/6+roll;
   const curve=t=>{
    const b=t*TAU,h=.46+.365*cos(b)+.26*sin(b),k=.34*sin(b)-.22*cos(b),d=.135*cos(b*2+.95);
    return lift(h*cos(a)-k*sin(a),h*sin(a)+k*cos(a),d)
   };
   trace(rope,curve,r*.137,clr,16,42,true);
   const ring=objects.at(-1),n=ring.n;
   for(let j=0;j<n.length;j+=3){
    const facing=n[j]*dir[0]-n[j+1]*dir[1]+n[j+2]*dir[2];
    ring.c.set(tint(enameled?0xa596b9:0x786a86,clr,smooth(-.05,.57,facing)),j)
   }
 }
 ball('moonstone',add(pos,mul(dir,r*.16)),r*.155,clr,14,10)
}
export function tassel(o,h,w,dir=Z,tilt=0){
 const x=norm(cross(Y,dir));
 const loc=(v,a=0,b=0)=>add(o,add(mul(Y,h*v),add(mul(x,a+v*tilt),mul(dir,b))));
 torus('silver',loc(.045),x,Y,w*.53,w*.83,.66,C.silver,18);
 ball('silver',loc(.15),w*.78,C.silver,12,8);
 sweep('silk',t=>[...loc(.18+t*.82),w*(.57+.46*pow(t,.64))],(u,v)=>shade(0xf7f0ff,-6*cos(12*TAU*u)-v*5),{m:12,n:36,radius:(a,t)=>1+.035*cos(12*a)});
 for(let t of [.18,.23,.96,1]){
   let r=t>.5?w:w*.67;
   torus('silver',loc(t),x,dir,r,r,.49,C.silver,24,6)
 }
 ball('silk',loc(.999),[w,.48,w],C.lace,16,6)
}
export function chain(path,spacing=5,pearl=false,r=.72){
 const steps=path.length*14,arc=[0];
 for(let i=1;i<=steps;i++)arc.push(arc.at(-1)+Math.hypot(...sub(spline(path,i/steps),spline(path,(i-1)/steps))));
 const l=arc.at(-1);
 let k=1;
 line('silver',path,r,C.silver,7);
 const m=max(2,Math.round(l/spacing));
 for(let i=0;i<=m;i++){
   const dist=i*l/m;
   while(k<steps&&arc[k]<dist)k++;
   const v=(k-1+clamp((dist-arc[k-1])/max(.0001,arc[k]-arc[k-1])))/steps,p=spline(path,v);
   if(pearl)ball('moonstone',p,r*1.85,C.pearl,8,6);
   else{
    const a=norm(sub(spline(path,v+.01),spline(path,v-.01))),b=norm(cross(a,i%2?Z:Y));
    torus('silver',p,a,b,1.9*r,1.21*r,r*.43,C.white,10,5)
   }
 }
}
export function circlet(y,x,z,w,d,h,tilt=0){
 band('brocade',y,x,z,w,d,h,C.lace,tilt);
 for(let s of sides){
   trace('silver',t=>[x+(w+.25)*sin(TAU*t),y+tilt*sin(TAU*t)+s*(h*.49+cos(t*TAU*8)*1.65),z+(d+.25)*cos(TAU*t)],.76,C.silver,7,96,true)
 }
 for(let k=0;k<8;k++){
  let a=k*PI/4;jewel([x+(w+1.35)*sin(a),y+sin(a)*tilt,z+(d+1.35)*cos(a)],2.4,h*.5,[sin(a),0,cos(a)],C.pearl)
 }
}
