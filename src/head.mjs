import {PI,TAU,sin,cos,pow,sqrt,max,min,abs,exp,atan2,clamp,lerp,smooth,bell,add,sub,mul,dot,cross,norm,mix,X,Y,Z,sides,flip,refl,rgb,tint,shade,spline,at,part,grid,ball,sections,frames,sweep,line,trace,torus,band,colors as C} from './form.mjs';

import {loft} from './form.mjs';
import {knot,tassel,jewel,chain} from './jewels.mjs';

// Horizontal half-width, posterior and anterior limits, frontal flattening.
// The skull, cheek and jaw have different centres and an independent chin arc.
const cranial=loft([
 [46,.015,0,.05,0],[47.5,13,-15,16,0],[55,26,-30,30,.035],
 [70,41,-47,49,.068],[93,47.7,-51,56.5,.15],[109,46.8,-50,55.7,.186],
 [119,44.7,-47,54,.225],[129,41.35,-43,51.66,.254],
 [136,40.1,-39.8,51.45,.252],[142,38.26,-35.4,52.32,.226],
 [148,34.31,-26.2,51.18,.189],[153,29.12,-17.1,50.82,.153],
 [158,23.22,-6.6,49.85,.122],[163,16.7,6.5,48.14,.071],
 [166.4,12.26,17.4,47.09,.024],[169.35,7.67,27.7,46.03,0],
 [171.19,3.41,34,43.49,0],[171.56,.06,39.74,39.86,0]
]);
const lips=x=>154.88-.22*bell(abs(x)-3.23,1.73)+.18*bell(x,1.91)+.072*(x/6)**2;
function relief(x,y){
 const ax=abs(x);
 // Brow, orbit, soft lid shelf, infraorbital cushion and cheekbone.
 const orbit=bell(ax-20.9,14.38);
 const plane=orbit*(.68*bell(y-118.6,4.54)-1.69*bell(y-130.8,6.45)+.46*bell(y-139.4,2.91));
 const cheek=1.28*bell(ax-19.9,11.9)*bell(y-143,6.25)+.53*bell(ax-29,8)*bell(y-138.6,7.5);
 const bridge=1.16*bell(x,5.66)*bell(y-127,9.21)+3.12*bell(x,3.84)*bell(y-136.9,6.31);
 const tip=2.51*bell(x,3.15)*bell(y-140.32,3.02)+.84*bell(x,1.98)*bell(y-141.66,2.32)
    +.69*bell(ax-2.83,1.65)*bell(y-142.04,1.95)-.28*bell(x,3.72)*bell(y-145.17,1.75);
 const muzzle=1.72*bell(x,9.7)*bell(y-152.08,4.29)-.18*bell(x,1.39)*bell(y-149.18,2.07);
 const q=y-lips(x),mask=bell(x,5.17);
 const mouth=mask*(.55*bell(q+1.02,1.17)+.95*bell(q-1.12,1.44)-.31*bell(q,.51))
   -.35*bell(ax-5.74,1.5)*bell(q,.97)-.49*bell(x,6.74)*bell(y-159.91,2.03);
 const chin=.8*bell(x,9.12)*bell(y-163.84,3.64);
 return plane+cheek+bridge+tip+muzzle+mouth+chin
}
function surface(x,y,row=cranial(y)){
 const [,w,r,f,k]=row,b=clamp((x/w)**2),z=sqrt(1-b);
 return .5*(f+r+(f-r)*z*(1+k*b))+(y<96?0:relief(x,y))*smooth(0,.44,z)
}
function blush(x,y,z){
 const a=abs(x);
 const cheek=.34*bell(a-25,11.46)*bell(y-141.4,5.12)+.124*bell(a-19,13)*bell(y-145.8,7);
 const nose=.19*bell(x,4.28)*bell(y-141.98,3.16)+.169*bell(x,2.1)*bell(y-143.5,1.1);
 let p=tint(0xffeee6,0xf296a4,(cheek+nose)*smooth(12,32,z));
 p=tint(p,0xe7a0a6,.44*bell(a-21,13)*bell(y-125.28,4.67)+.104*bell(a-17,12)*bell(y-136,2.5));
 p=tint(p,0xe792a0,.46*bell(x,5.3)*bell(y-155.01,1.71)+.123*bell(x,6.4)*bell(y-158.16,1.77));
 return tint(p,0xe4a3ab,.14*bell(y-109,12)+.16*bell(y-165,5.72)*(1-smooth(26,45,z)))
}
// Paint the lip fold and catchlights on the sculpted surface instead of
// suspending lines above it. They recede with the lips even from below.
function brush(x0,x1,center,radius,col,h=.045){
 grid('ink',64,6,(u,v)=>{
   const x=lerp(x0,x1,u),y=center(x)+(2*v-1)*radius(x)*pow(sin(PI*u),.6);
   return [x,y,surface(x,y)+h+.024*sin(PI*v)]
 },col);
}
export function head(){
 part('01 · Porcelain / face');
 grid('face',272,278,(u,v,i,j)=>{
  const y=j<66?lerp(46,108,j/66):lerp(108,171.75,(j-66)/212);
  const row=cranial(y),[,w,r,f]=row,a=u*TAU,x=w*sin(a);
  return [x,y,cos(a)>0?surface(x,y,row):lerp(r,f,.5+cos(a)*.5)]
 },(u,v,p)=>blush(...p),{seam:true,caps:true});
 for(const s of sides)eye(s);
 brush(-6.49,6.49,lips,x=>.26+.25*bell(abs(x)-4.5,1.23),(u,v)=>tint(0x9c556c,0xcf8892,.49*v+.17*sin(PI*u)),.064);
 brush(-2.73,2.02,x=>156.57-.064*x*x,()=>.246,0xfff7f2);
 for(const s of sides){
   brush(s*1.56-.75,s*1.56+.75,x=>143.09-.18*(abs(x)-1.5),()=>.105,0xd59091,.058);
 }
 for(let s of sides)ear(s)
}
function eye(s){
 part('02 · Amethyst / eyes');
 const f=(x,y,r=0)=>[s*x,y,surface(x,y)+r],cx=20.64,cy=130.86,rx=6.48,ry=7.57;
 const x0=8.07,x1=34.98;
 const outline=loft([[x0,132.57,132.6],[10.48,129.68,134.82],[14,127.59,136.95],[19.05,126.25,138.29],[24,125.7,137.88],[29,126.02,136.57],[32.08,126.79,133.67],[34.21,126.6,129.14],[x1,126.1,126.15]]);
 const top=x=>outline(x)[1],bot=x=>outline(x)[2];
 const arc=x=>clamp((x-x0)*(x1-x)/181.1);
 const bulge=(x,y)=>{
   const [,a,b]=outline(x),t=clamp((y-a)/(b-a));
   return .102+arc(x)*(.435+1.01*(1-(2*t-1)**2))+.124*bell(x-cx,7)
 };
 const cornea=(x,y,d=0)=>f(x,y,bulge(x,y)+d);
 grid('eyes',74,32,(u,v)=>{
  const x=lerp(x0,x1,u),y=lerp(top(x),bot(x),v);return cornea(x,y)
 },(u,v)=>tint(0xfffbff,0xc6b5d3,.78*bell(v,.27)+.284*bell(u,.23)+.25*bell(u-1,.23)),{reverse:s<0});
 // Flesh rolls back over the top and bottom margins of the eye.
 for(let k of [-1,1])grid('face',85,12,(u,v)=>{
   const x=lerp(x0,x1,u),v0=k===1?bot(x):top(x),w=pow(arc(x),.47),y=v0+v*k*(.12+w*(k===1?1.91:2.36));
   const r=(bulge(x,v0)+.079)*(1-smooth(.05,1,v))+.11*w*sin(PI*v)-.09*v;
   return f(x,y,r)
 },(u,v,p)=>tint(blush(...p),k>0?0xe08f98:0xbd7483,exp(-v*3.36)*(k>0?.6:.5)),{reverse:k*s<0});
 grid('eyes',106,86,(u,v)=>{
  const x=cx+(u*2-1)*rx,h=ry*sqrt(max(0,1-(2*u-1)**2)),y=lerp(max(top(x),cy-h),min(bot(x),cy+h),v);
  return cornea(x,y,.083+.11*bell(x-cx,4.73)*bell(y-cy,5.3))
 },(u,v,p)=>{
  const x=(s*p[0]-cx)/rx,y=(p[1]-cy)/ry,d=sqrt(x*x+y*y),a=atan2(y,x);
  let base=tint(0x574575,0xa18cd3,smooth(-.49,.34,y));
  base=tint(base,0xffdef6,smooth(.17,.94,y)*.93);
  const rays=cos(36*a+3*d)+sin(73*a-1.9*d)+.6*cos(21*a);
  base=shade(base,rays*(2.5+4*smooth(-.16,.59,y))*bell(d-.71,.192));
  base=tint(base,0xfad4d4,.32*bell(d-.72,.182)*smooth(.12,.65,y));
  base=tint(base,0x59466f,smooth(.76,.99,d)*(.86-y*.14));
  const pupil=Math.hypot(x*.97,(y+.053)*.618);
  base=tint(base,0x4a3767,1-smooth(.181,.312,pupil));
  base=tint(base,0x372740,.67*bell(p[1]-top(s*p[0]),2.36));
  base=tint(base,0xfdc4ec,.79*bell(d-.6,.044)*smooth(.04,.62,y));
  return tint(base,0xd5d4ff,.46*bell(x+.55*s,.29)*bell(y-.172,.108))
 },{reverse:s<0});
 // Tapered eyelash silhouettes are ribbons that curl out of the eyelid.
 const ink=(path,col,z,curve=.12)=>{
  grid('ink',58,6,(u,v)=>{
   const [x,y,w]=spline(path,u);
   const h=typeof z==='function'?z(x,u):z;
   return f(x,y+(2*v-1)*max(.01,w),h+curve*sin(PI*v))
  },col,{reverse:s<0})
 };
 grid('ink',92,9,(u,v)=>{
   const x=lerp(x0,x1,u),y=top(x),h=.11+pow(u,.56)*2.18+1.2*arc(x);
   return f(x,y+h*(v-.746),bulge(x,y)+.136+.29*sin(PI*v)+.15*u)
 },(u,v)=>tint(0x38283e,0x704b62,.24*bell(v-.15,.26)+.37*bell(u,.17)),{reverse:s<0});
 const dark=0x402a42;
 ink([[29.4,125.45,.9],[32,125.31,1.4],[35.17,125.18,1.49],[37.66,124.2,.88],[39.28,122.38,.025]],dark,(x,t)=>.98+t*t*4.81);
 ink([[29.92,125.72,.81],[32.74,124.06,.71],[34.6,121.81,.026]],0x452b44,(x,t)=>1.47+t*1.51);
 ink([[31.77,126.52,.88],[34.92,127.12,1.04],[37.83,126.48,.07]],0x3a2437,(x,t)=>.85+t*t*3.28);
 grid('ink',86,5,(u,v)=>{
   const x=lerp(10.84,x1,u),y=bot(x),w=pow(sin(PI*u),.58)*(.29+.54*smooth(.56,.99,u))+.76*smooth(.84,1,u);
   return f(x,y+(v-.47)*w,bulge(x,y)+.135+.12*sin(PI*v))
 },(u,v)=>tint(0xc17a82,dark,smooth(.35,.9,u)),{reverse:s<0});
 ink([[30.46,135,.18],[32.65,133.3,.58],[34.19,131.6,.82],[35.36,129.3,.02]],dark,(x,t)=>.66+t*.86);
 ink([[32.19,133.85,.41],[34.3,132.93,.5],[36.14,131.35,.03]],0x543448,(x,t)=>.8+t*1.55);
 ink([[27.73,137.16,.06],[30.07,136.02,.24],[31.96,135.05,.018]],0x773e50,.69);
 ink([[10,126.52,.016],[16.7,123.15,.29],[24,121.89,.278],[32.48,122.61,.018]],0xba8086,.119,.046);
 ink([[8,117.37,.025],[15.7,115.06,.677],[23.08,113.6,.812],[29.9,114.18,.49],[35.4,116.5,.036]],0x8a5c70,.126,.106);
 // Reflections run on the corneal surface even at grazing angles.
 for(let [dx,dy,r,h,c] of [[-3.02,-2.42,1.34,1.16,0xffffff],[-1.61,-3.46,.52,.54,0xffffff],[3.75,2.33,.696,.656,0xfff7ff],[-1.42,4.59,1,.37,0xfff5fa],[.81,3.58,.41,.34,0xffdefa],[-4.62,1.92,.31,.29,0xd8ecff],[2.15,4.31,.217,.195,0xffffff]]){
  grid('gleam',23,4,(u,v)=>{
   const x=cx+dx*s+r*v*cos(TAU*u),y=cy+dy+h*v*sin(TAU*u);
   return cornea(x,y,.263+.056*(1-v*v))
  },c,{seam:true,reverse:s>0})
 }
 for(let j=0;j<4;j++){
  const x=24.5+j*2.36,y=142.32-.394*j;
  ink([[x,y,.01],[x+.72,y-1.19,.21],[x+1.3,y-2.1,.011]],0xf5afae,.087,.035)
 }
}
function ear(s) {
 part('03 · Sylvan ears');
 const contours=[[39,125,7],[44,121.75,9.8],[53,120.78,10.1],[65,120.75,9.45],[78.9,119.95,7.2],[82.1,120.1,6.3],[78.8,122.5,7.1],[69,128.8,9],[56,136,10],[49,140,10],[43,136,8],[39,125,7]];
 const outline=t=>spline(contours,t);
 for(const side of sides)grid('skin',92,34,(u,v)=>{
  const p=mix([54,129,9],outline(u),v);
  const taper=1-.55*smooth(63,82,p[0]),plane=10-.108*(p[0]-54);
  p[2]=lerp(plane,p[2],smooth(.08,1,v))+taper*sqrt(max(0,1-v*v))*(side>0?1.46+3.43*bell(v-.813,.16)-.73*bell(v-.39,.24):-3.74+.64*bell(v-.74,.19));
  p[0]*=s;
  return p
 },(u,v)=>side>0?tint(0xe092a1,0xffe8df,smooth(.23,.85,v)):tint(0xffe3db,0xe899ab,.41*bell(v-.8,.13)),{seam:true,reverse:(side*s)>0});
 line('skin',refl([[45,126,12,1.8],[52,123.2,13,1.62],[65,122.75,12.45,1.19],[81,120.3,6.5,.13]],s),1,0xffeae3,10);
 line('skin',refl([[47,132.4,11.6,1.34],[51,131,12,1.4],[54,126,12,1.22],[64,125,12,.12]],s),1,0xffd1d0);
 const dir=norm([s*.61,0,.79]);
 part('04 · Temple pendants');
 torus('silver',[s*57.8,133.1,10.97],norm([s*.56,0,.828]),Y,3.48,6.62,.72,C.silver);
 ball('moonstone',[s*59,140.2,14],2.96,C.pearl);
 ball('crystal',[s*59.5,140.1,16.1],1.5,C.gem);
 tassel([s*59.7,142.4,14.8],28,3.45,dir,1.3*s);
 chain(refl([[58.6,138.7,13.6],[62.1,140.9,11.64],[63.7,143.64,10.29],[64,147,10]],s),2.72,false,.51);
 ball('silver',[s*64,146.82,10],.98,C.silver,14,8);
 jewel([s*64,154,10],3,7.3,dir);
}
