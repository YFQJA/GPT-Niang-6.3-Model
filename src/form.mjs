import {BufferGeometry, BufferAttribute, Vector3, Color} from '../viewer/lib/three.module.min.js';

// Drafting space follows the supplied elevation. Depth is positive towards the viewer.
export const PI=Math.PI,TAU=2*PI,{sin,cos,pow,sqrt,max,min,abs,exp,atan2}=Math;
export const clamp=(x,a=0,b=1)=>max(a,min(x,b)), lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,t)=>{const u=clamp((t-a)/(b-a));return u*u*(3-2*u)};
export const bell=(x,w=1)=>exp(-x*x/(w*w));
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]];
export const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
export const mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
export const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
export const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export const norm=a=>mul(a,1/(sqrt(dot(a,a))||1));
export const mix=(a,b,t)=>[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)];
export const X=[1,0,0],Y=[0,1,0],Z=[0,0,1],sides=[-1,1];
export const flip=(a,s)=>[s*a[0],...a.slice(1)], refl=(a,s)=>a.map(p=>flip(p,s));
const palette=new Map();
export function rgb(c) {
 if(Array.isArray(c))return c;
 if(!palette.has(c))palette.set(c,new Color(c).convertLinearToSRGB().toArray().map(v=>v*255));
 return palette.get(c)
}
export const tint=(a,b,t)=>mix(rgb(a),rgb(b),clamp(t));
export const shade=(a,b)=>rgb(a).map(v=>v+b);
export function spline(list,t) {
 const z=clamp(t)*(list.length-1),i=min(list.length-2,Math.floor(z)),u=z-i;
 const b=list[i],c=list[i+1],a=list[max(0,i-1)],d=list[min(list.length-1,i+2)];
 return b.map((v,j)=>{const p=(c[j]-a[j])*.5,q=(d[j]-v)*.5;return v+u*(p+u*((c[j]-v)*3-2*p-q+u*(p+q-2*(c[j]-v))))})
}
// Shape-preserving cubic interpolation through unevenly spaced horizontal sections.
export function at(rows,x) {
 let i=0;while(i+2<rows.length && rows[i+1][0]<x)i++;
 const a=rows[i-1],b=rows[i],c=rows[i+1],d=rows[i+2],h=c[0]-b[0],u=clamp((x-b[0])/h);
 const slope=(x,y)=>x*y>0?2*x*y/(x+y):0;
 return b.map((v,j)=>{let w=c[j]-v,p=a?slope(w,(v-a[j])*h/(b[0]-a[0])):w,q=d?slope(w,(d[j]-c[j])*h/(d[0]-c[0])):w;
 return v+u*(p+u*(3*w-2*p-q+u*(p+q-2*w)))})
}

// A cubic B-spline loft through anatomical sections. Sampling in the first
// coordinate keeps all attached surfaces in the same frame on uneven spacing.
export function loft(rows){
 const knots=[rows[0],rows[0],...rows,rows.at(-1),rows.at(-1)];
 const samples=[];
 for(let i=0;i<knots.length-3;i++){
   const [a,b,c,d]=knots.slice(i,i+4);
   for(let j=0;j<24;j++){
     const t=j/24,h=1-t,w0=h*h*h/6,w1=2/3-t*t+.5*t*t*t,w2=2/3-h*h+.5*h*h*h,w3=t*t*t/6;
     samples.push(a.map((v,k)=>w0*v+w1*b[k]+w2*c[k]+w3*d[k]))
   }
 }
 samples.push(rows.at(-1));
 return y=>{
   let i=0,k=samples.length-1;
   while(i+1<k){const m=(i+k)>>1;if(samples[m][0]<=y)i=m;else k=m}
   const a=samples[i],b=samples[k],t=clamp((y-a[0])/(b[0]-a[0]));
   return a.map((x,j)=>lerp(x,b[j],t))
 }
}

export const objects=[];
let section='Form';
export function part(name){section=name}
export function grid(mat,n,m,pos,col,opts={}){
 const W=n+1,L=W*(m+1),p=new Float32Array(L*3),c=new Float32Array(L*3),ix=[];
 const colorFn=typeof col==='function'?col:()=>col;
 for(let j=0,k=0;j<=m;j++)for(let i=0;i<=n;i++,k++){
   let u=i/n,v=j/m,q=pos(u,v,i,j);
   p.set([q[0],1008-q[1],q[2]],k*3);
   c.set(rgb(colorFn(u,v,q,i,j)),k*3);
   if(i<n&&j<m&&!opts.skip?.(i,j)){const a=k,b=k+1,d=k+W,e=d+1;
     if(opts.reverse)ix.push(a,b,d,d,b,e);else ix.push(a,d,b,d,e,b)}
 }
 const geo=new BufferGeometry();
 geo.setAttribute('position',new BufferAttribute(p,3));
 geo.setIndex(ix);
 geo.computeVertexNormals();
 let normal=geo.attributes.normal.array;
 function join(ids){
   let x=0,y=0,z=0;for(let i of ids){x+=normal[3*i];y+=normal[3*i+1];z+=normal[3*i+2]}
   let avg=norm([x,y,z]);for(let i of ids)normal.set(avg,3*i);
 }
 if(opts.seam)for(let j=0;j<=m;j++)join([j*W,j*W+n]);
 if(opts.loop)for(let i=0;i<=n;i++)join([i,m*W+i]);
 if(opts.poles)for(let j of [0,m])join(Array.from({length:W},(_,i)=>j*W+i));
 // Separate rim normals keep the silhouette of a cut end round.
 if(opts.caps){
   for(let j of [0,m]){
     const capP=new Float32Array((n+1)*3),capC=new Float32Array(capP.length),capN=new Float32Array(capP.length);
     const fan=[],start=3*j*W;
     capP.set(p.subarray(start,start+3*n));capC.set(c.subarray(start,start+3*n));
     for(let i=0;i<3*n;i++){capP[3*n+i%3]+=capP[i]/n;capC[3*n+i%3]+=capC[i]/n}
     const P=i=>capP.subarray(3*i,3*i+3);
     let v=[0,0,0];
     for(let i=0;i<n;i++){
       const [a,b]=(j===0)!==!!opts.reverse?[i,(i+1)%n]:[(i+1)%n,i];
       fan.push(n,a,b);v=add(v,cross(sub(P(a),P(n)),sub(P(b),P(n))))
     }
     v=norm(v);for(let i=0;i<=n;i++)capN.set(v,3*i);
     objects.push({section,mat,p:capP,c:capC,n:capN,ix:new Uint16Array(fan)})
   }
 }
 objects.push({section,mat,p,c,n:normal,ix:geo.index.array});
}
export function ball(mat,center,r,c,n=20,m=14,axis=null){
 let [w,h,d]=typeof r==='number'?[r,r,r]:r;
 const [ex,ey,ez]=axis||[X,Y,Z];
 grid(mat,n,m,(u,v)=>{
   const a=u*TAU,b=(v-.5)*PI;
   return add(center,add(mul(ex,w*sin(a)*cos(b)),add(mul(ey,h*sin(b)),mul(ez,d*cos(a)*cos(b)))))},c,{seam:true,poles:true})
}
export function sections(mat,rows,col,n=32,m=40,detail=null){
 const start=rows[0][0],end=rows.at(-1)[0];
 grid(mat,n,m,(u,v)=>{
   const q=at(rows,lerp(start,end,v)),[y,x,z,w,d]=q,a=u*TAU;
   const p=[x+w*sin(a),y,z+d*cos(a)];
   return detail?detail(a,v,p,q):p
 },col,{seam:true,caps:true})
}
export function frames(curve,m,ref=null,spin=0){
 const points=[],basis=[];
 for(let j=0;j<=m;j++)points.push(curve(j/m));
 let b;
 for(let j=0;j<=m;j++){
  const p=points[j],t=norm(sub(points[min(m,j+1)],points[max(0,j-1)]));
  if(!b)b=ref|| (abs(t[0])<.84?X:Z);
  if(abs(dot(t,b))>.9999)b=abs(t[1])<.9?Y:Z;
  b=norm(sub(b,mul(t,dot(b,t))));
  const front=cross(b,t),a=typeof spin==='function'?spin(j/m):spin*j/m;
  basis.push([p,add(mul(b,cos(a)),mul(front,sin(a))),add(mul(front,cos(a)),mul(b,-sin(a))),t])
 }
 return basis
}
export function sweep(mat,path,col,opt={}){
 const n=opt.n||12,m=opt.m||max(8,(path.length-1)*5);
 if(Array.isArray(path)&&path.some(q=>q.length===5))path=path.map(p=>[...p.slice(0,3),p[3],p[4]??p[3]]);
 const func=typeof path==='function'?path:t=>spline(path,t);
 const basis=frames(func,m,opt.ref,opt.spin);
 // Share the same seam frame for closed jewellery, compensating for path torsion.
 if(opt.loop && dot(sub(basis[0][0],basis[m][0]),sub(basis[0][0],basis[m][0]))<.002){
   const delta=atan2(dot(basis[0][1],basis[m][2]),dot(basis[0][1],basis[m][1]));
   for(let i=1;i<m;i++){
     const a=delta*i/m,[p,x,z,d]=basis[i];
     basis[i]=[p,add(mul(x,cos(a)),mul(z,sin(a))),add(mul(z,cos(a)),mul(x,-sin(a))),d]
   }
   basis[m]=basis[0];
 }
 const surf=(a,v,j,scale=1)=>{
   const [p,x,z]=basis[j],r=max(.006,p[3]??opt.r??1),d=max(.006,p[4]??r);
   const k=opt.radius?opt.radius(a,v):1;
   return add(p,add(mul(x,sin(a)*r*k*scale),mul(z,cos(a)*d*k*scale)))
 };
 grid(mat,n,m,(u,v,i,j)=>{
   const q=surf(u*TAU,v,j);
   return opt.detail?opt.detail(q,u,v):q
 },col,{seam:true,loop:opt.loop,caps:!opt.loop});
 return {basis,surf,m}
}
export function line(mat,path,r,c,n=7,m=null,ref=null){
 return sweep(mat,path,c,{r,n,m,ref})
}
export function trace(mat,func,r,c,n=7,m=32,loop=false){
 return sweep(mat,func,c,{r,n,m,loop})
}
export function torus(mat,o,a,b,w,d,r,col,m=36,n=8){
 return trace(mat,t=>add(o,add(mul(a,w*sin(TAU*t)),mul(b,d*cos(TAU*t)))),r,col,n,m,true)
}
export function band(mat,y,x,z,w,d,h,col,tilt=0,n=40){
 grid(mat,n,6,(u,v)=>{
  const a=TAU*u,k=.6*sin(PI*v);
  return [x+(w+k)*sin(a),y+(v-.5)*h+tilt*sin(a),z+(d+k)*cos(a)]
 },col,{seam:true})
}
export const colors={skin:0xffe8e2,light:0xfff1e9,pink:0xe9a9b4,lace:0xe2daed,plum:0x5d516e,silver:0xcec5dd,white:0xfffcff,pearl:0xfbf8ff,lining:0xc9bfdf,lav:0xb4a6d1,edge:0x9b90b0,gem:0xa78cc6};
