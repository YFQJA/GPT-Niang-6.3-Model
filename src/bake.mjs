import {writeFileSync} from 'node:fs';
import {objects,norm,cross,dot,mul,add,Y,PI,min,max,clamp,sqrt,sin,cos,TAU,exp} from './form.mjs';

function occlusion(steps){
 const total=objects.reduce((a,o)=>a+o.p.length/3,0),size=1960,depth=new Float32Array(size*size);
 const xs=new Float32Array(total),ys=xs.slice(),zs=xs.slice(),occ=xs.slice(),weight=xs.slice();
 for(let it=0;it<steps;it++){
   depth.fill(-2000);
   const a=it*2.39996322973,t=(it+.5)*2/steps-1,r=sqrt(1-t*t),z=[r*sin(a),t,r*cos(a)],x=norm(cross(Y,z)),y=cross(z,x),scale=(size-6)/1130;
   let start=0;
   for(let o of objects){
    let p=o.p,ix=o.ix;
    for(let j=0,i=start;j<p.length;j+=3,i++){
      let l=p[j],h=p[j+1]-502,b=p[j+2]+60;
      xs[i]=size/2+scale*(l*x[0]+b*x[2]);ys[i]=size/2+scale*(l*y[0]+h*y[1]+b*y[2]);zs[i]=l*z[0]+h*z[1]+b*z[2];
    }
    for(let j=0;j<ix.length;j+=3){
      const A=start+ix[j],B=start+ix[j+1],C=start+ix[j+2],x0=xs[A],y0=ys[A],x1=xs[B],y1=ys[B],x2=xs[C],y2=ys[C];
      const xMin=Math.ceil(min(x0,x1,x2)),xMax=Math.floor(max(x0,x1,x2)),yMin=Math.ceil(min(y0,y1,y2)),yMax=Math.floor(max(y0,y1,y2));
      if(xMax<xMin||yMax<yMin)continue;
      const xu=x1-x0,xv=x2-x0,yu=y1-y0,yv=y2-y0,det=xu*yv-xv*yu;
      if(Math.abs(det)<.0001)continue;
      const ua=yv/det,ub=-xv/det,va=-yu/det,vb=xu/det,z0=zs[A],zu=zs[B]-z0,zv=zs[C]-z0;
      for(let j=yMin;j<=yMax;j++){
        let u=ua*(xMin-x0)+ub*(j-y0),v=va*(xMin-x0)+vb*(j-y0),k=size*j+xMin;
        for(let i=xMin;i<=xMax;i++,u+=ua,v+=va,k++){
           if(u>=-.001&&v>=-.001&&u+v<=1.001){const val=z0+zu*u+zv*v;if(val>depth[k])depth[k]=val}
        }
      }
    }
    start+=p.length/3
   }
   let i=0;
   for(let o of objects){
    const n=o.n;
    for(let j=0;j<n.length;j+=3,i++){
     const d=n[j]*z[0]+n[j+1]*z[1]+n[j+2]*z[2];
     if(d<=.075)continue;
     const k=size*Math.round(ys[i])+Math.round(xs[i]),dz=depth[k]-zs[i];
     weight[i]+=d;
     if(dz*d>.65)occ[i]+=d*(.21+.79/(1+dz*.017))
    }
   }
 }
 let index=0;
 for(let o of objects){
  const len=o.p.length/3,ao=new Float32Array(len),w=ao.slice(),temp=ao.slice();
  for(let j=0;j<len;j++,index++)ao[j]=occ[index]/(weight[index]||1);
  for(let k=0;k<3;k++){
   temp.fill(0);w.fill(0);
   for(let j=0;j<o.ix.length;j+=3){
     const a=o.ix[j],b=o.ix[j+1],c=o.ix[j+2],v=ao[a]+ao[b]+ao[c];
     for(let i of [a,b,c]){temp[i]+=v;w[i]+=3}
   }
   for(let i=0;i<len;i++)ao[i]=.36*ao[i]+.64*temp[i]/(w[i]||1)
  }
  o.ao=ao;
 }
}

// Drop collapsed triangles at poles and at the clipped edges of scale rows.
function removeCollapsed(o){
 const p=o.p,ix=o.ix;
 let k=0;
 for(let j=0;j<ix.length;j+=3){
   const a=ix[j]*3,b=ix[j+1]*3,c=ix[j+2]*3;
   const x=p[b]-p[a],y=p[b+1]-p[a+1],z=p[b+2]-p[a+2];
   const u=p[c]-p[a],v=p[c+1]-p[a+1],w=p[c+2]-p[a+2];
   const area2=(y*w-z*v)**2+(z*u-x*w)**2+(x*v-y*u)**2;
   if(area2<1e-14)continue;
   ix[k++]=a/3;ix[k++]=b/3;ix[k++]=c/3
 }
 o.ix=ix.subarray(0,k);
 // Keep only vertices used by a surviving face (including the skirt cutout).
 const remap=new Int32Array(p.length/3).fill(-1);
 for(const i of o.ix)remap[i]=1;
 let keep=0;
 for(let i=0;i<remap.length;i++)if(remap[i]===1){
   remap[i]=keep;
   if(i!==keep)for(const key of ['p','c','n'])o[key].copyWithin(keep*3,i*3,i*3+3);
   if(i!==keep&&o.uv)o.uv.copyWithin(keep*2,i*2,i*2+2);
   keep++
 }
 if(keep!==remap.length){
   for(const key of ['p','c','n'])o[key]=o[key].subarray(0,keep*3);
   if(o.uv)o.uv=o.uv.subarray(0,2*keep);
   for(let j=0;j<k;j++)ix[j]=remap[ix[j]]
 }
}
export function save(samples=0){
 let verts=0,faces=0,groups=new Map();
 for(let o of objects){
  removeCollapsed(o);
  if(o.ix.length===0)continue;
  if(o.p.some(x=>!Number.isFinite(x))||o.n.some(x=>!Number.isFinite(x))||o.c.some(x=>!Number.isFinite(x)))throw Error(o.section+' / '+o.mat+' bad vertex');
  verts+=o.p.length/3;faces+=o.ix.length/3;
  let id=o.section+' / '+o.mat;if(!groups.has(id))groups.set(id,[]);groups.get(id).push(o);
 }
 console.log({verts,faces,groups:groups.size,samples});
 if(samples>0){console.time('bake');occlusion(samples);console.timeEnd('bake')}
 const g={asset:{version:'2.0',generator:'Lune • parametric studio / Three.js'},scene:0,scenes:[{nodes:[0]}],nodes:[{name:'Lune',children:[]}],meshes:[],materials:[],buffers:[{}],bufferViews:[],accessors:[]};
 let offset=0,pieces=[];
 function put(a,type,componentType,bounds={}){
   const b=Buffer.from(a.buffer,a.byteOffset,a.byteLength),id=g.bufferViews.push({buffer:0,byteOffset:offset,byteLength:b.length,target:type==='SCALAR'?34963:34962})-1;
   const pad=(4-b.length%4)%4;pieces.push(b,Buffer.alloc(pad));offset+=b.length+pad;
   return g.accessors.push({bufferView:id,componentType,count:type==='SCALAR'?a.length:a.length/3,type,...bounds})-1
 }
 const parts=new Map();
 for(const [id,items] of groups){
   const mat=items[0].mat,section=items[0].section;
   let material=g.materials.findIndex(m=>m.name===mat);
   if(material===-1)material=g.materials.push({name:mat,doubleSided:true,pbrMetallicRoughness:{metallicFactor:mat==='silver'?.42:0,roughnessFactor:mat==='silver'?.26:mat==='skin'?.87:.52}})-1;
   const len=items.reduce((a,o)=>a+o.p.length,0),lc=items.reduce((a,o)=>a+o.ix.length,0);
   let P=new Float32Array(len),N=new Float32Array(len),C=new Uint8Array(len/3*4),I=len/3>65535?new Uint32Array(lc):new Uint16Array(lc);
   const UV=items.some(o=>o.uv)?new Float32Array(len/3*2):null;
   let k=0,j=0,mn=[Infinity,Infinity,Infinity],mx=[-Infinity,-Infinity,-Infinity];
   const lvl=({face:.58,skin:.83,ink:0,eyes:0,gleam:0,fiber:.4,nacre:.27,crystal:.55,moonstone:.56,silver:.71,hair:.93})[mat]??1;
   for(let o of items){
     if(o.uv)UV.set(o.uv,k/3*2);
     for(let i of o.ix)I[j++]=k/3+i;
     for(let i=0;i<o.p.length;i+=3){
       const a=clamp((o.ao?.[i/3]||0)-.028)*lvl;
       const n=norm([o.n[i],o.n[i+1],o.n[i+2]]);
       if(dot(n,n)<.5)n[1]=1;
       for(let l=0;l<3;l++){
        P[k+l]=o.p[i+l]*.0018;const val=P[k+l];
        mn[l]=min(mn[l],val);mx[l]=max(mx[l],val);N[k+l]=n[l];
        let q=clamp((o.c[i+l]-a*([72,81,48][l]))/255);
        C[k/3*4+l]=Math.round(255*(q<.04045?q/12.92:Math.pow((q+.055)/1.055,2.4)))
       }
       C[k/3*4+3]=255;k+=3;
     }
   }
   let iColor=put(C,'VEC4',5121,{normalized:true,count:len/3});
   const prim={attributes:{POSITION:put(P,'VEC3',5126,{min:mn,max:mx}),NORMAL:put(N,'VEC3',5126),COLOR_0:iColor},indices:put(I,'SCALAR',I.BYTES_PER_ELEMENT===4?5125:5123),material};
   if(UV)prim.attributes.TEXCOORD_0=put(UV,'VEC2',5126,{count:len/3});
   if(!parts.has(section)){
     let mi=g.meshes.push({name:section,primitives:[]})-1;
     g.nodes[0].children.push(g.nodes.push({name:section,mesh:mi})-1);parts.set(section,mi)
   }
   g.meshes[parts.get(section)].primitives.push(prim)
 }
 g.buffers[0].byteLength=offset;
 let json=Buffer.from(JSON.stringify(g));json=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]);
 const header=new Uint32Array([0x46546c67,2,offset+28+json.length,json.length,0x4e4f534a]);
 writeFileSync('model/GPT-Niang-6.3.glb',Buffer.concat([Buffer.from(header.buffer),json,Buffer.from(new Uint32Array([offset,0x004e4942]).buffer),...pieces]));
}

