import * as T from './lib/three.module.min.js';

const vShader=`
 varying vec3 N;
 varying vec3 dye;
 varying vec3 w;
 varying vec2 locks;
 void main(){
  N=normalize(normalMatrix*normal);
  dye=color.rgb;
  locks=uv;
  w=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }
`;
const fShader=`
 varying vec3 N;
 varying vec3 dye;
 varying vec3 w;
 varying vec2 locks;
 uniform float kind;
 uniform float mode;
 
 float sat(float a){return clamp(a,0.,1.);}
 float ramp(float x,float a,float b){return smoothstep(a,b,x);}
 void main(){
  vec3 n=normalize(N);
  if(n.z<0.)n=-n;
  vec3 base=mix(12.92*dye,1.055*pow(max(dye,vec3(0.)),vec3(1./2.4))-.055,step(.00313,dye));
  vec3 k=normalize(vec3(-.48,.72,.55));
  float lum=dot(n,k);
  float lam=ramp(lum,-.62,.91);
  float edge=1.-sat(n.z);
  float shade=.36*(1.-ramp(lum,.04,.25))+.64*(1.-lam);
  float clay=.87*(1.-lam)+.13*(1.-ramp(lum,-.36,.67));
  float ss=pow(sat(dot(n,normalize(k+vec3(0.,0.,1.)))),24.);
  float rim=pow(1.-sat(n.z),3.)*ramp(dot(n,normalize(vec3(.85,.46,0.))),.18,.9);
  vec3 sh=vec3(.152,.158,.091);
  vec3 light=vec3(.017,.014,.009);
  float spec=.034;
  if(kind==1. || kind==2.){
    sh=vec3(.057,.167,.175);
    light=vec3(.019,.017,.012);
    spec=.025;
    shade=mix(shade,clay,.7)*(kind==1.?.49:.96);
  }else if(kind==3.){
    sh=vec3(.171,.177,.115);
    // Local tangent from the strand's surface coordinates. A strand with
    // no UVs (e.g. its tiny sealed end) falls back to a soft satin lobe.
    vec2 fd=vec2(dFdx(locks.x),dFdy(locks.x));
    vec3 t=dFdy(w)*fd.x-dFdx(w)*fd.y;
    float valid=step(1e-18,dot(t,t));
    vec3 axis=mat3(viewMatrix)*(t*inversesqrt(max(dot(t,t),1e-18)));
    vec3 halfway=normalize(k+vec3(0.,0.,1.));
    float tilt=dot(halfway,axis);
    float lobe=exp(-24.*tilt*tilt)*ramp(lum,-.22,.82);
    float u=locks.x*6.2831853;
    float drift=.21*sin(5.3*locks.y+3.*u)+.36*cos(u*2.-locks.y*2.4);
    float phase=u*39.+drift*3.;
    float comb=cos(phase+2.*sin(u*6.+drift))*.49+sin(u*24.+drift)*.51;
    float fine=sin(phase*1.847+1.7*cos(11.*u-3.*locks.y));
    float vis=valid*(1.-ramp(fwidth(phase),.8,3.15));
    float line=vis*(comb*.017+fine*.009*(1.-ramp(fwidth(phase),.32,1.63)));
    float gloss=mix(.015*ss,.061*lobe*(.85+.24*comb*vis),valid);
    light+=vec3(.92,.96,1.)*gloss;
    base+=vec3(1.,1.,.68)*line-vec3(.026,.025,.013);
    spec=.023;
  }else if(kind==4.){
    sh=vec3(.255,.255,.196);
    float refl=sin(5.*n.y+1.9*n.x+2.*n.z);
    float h=ramp(refl,.04,.39);
    shade=shade*.57+(1.-h)*.68;
    light+=vec3(.13)*pow(h,5.);
    spec=.45;
  }else if(kind==5.){
    sh=vec3(.20,.20,.10);
    spec=.31;
  }else if(kind==6.){
    shade=0.;spec=0.;light=vec3(0.);rim=0.;
  }else if(kind==7.){
    sh=vec3(.24,.24,.134);
    spec=.086;
  }else if(kind==8. || kind==9.){
    spec=.085;
    if(kind==9. && !gl_FrontFacing){base*=vec3(.79,.76,.89);spec=.015;}
    light+=.018*pow(1.-abs(n.y),4.);
  }
  vec3 col=base-light*.08-sh*shade+light*lam+ss*spec+rim*vec3(.16,.184,.21);
  if(mode==1.)col=vec3(.924,.911,.941)-clay*vec3(.39,.40,.345)+.056*ss+.076*rim-.045*(1.-dot(base,vec3(.333)));
  if(mode==2.)col=mix(vec3(.55,.45,.72),vec3(.14,.11,.22),shade);
  gl_FragColor=vec4(sat(col.r),sat(col.g),sat(col.b),1.);
 }
`;
const post=`
 varying vec2 uvp;
 uniform sampler2D art;
 uniform sampler2D depths;
 uniform float scale;
 uniform float contour;
 uniform vec2 stepUV;
 float d(vec2 u){return texture2D(depths,u).x*4000.;}
 void main(){
   vec4 c=texture2D(art,uvp);
   float z=d(uvp);
   float delta=0.;
   float silhouette=0.;
   for(int i=0;i<4;i++){
     float a=float(i)*.78539816;
     vec2 s=vec2(cos(a),sin(a))*stepUV;
     float l=d(uvp-s),r=d(uvp+s);
     delta=max(delta,abs(2.*z-l-r));
     silhouette=max(silhouette,max(l,r)-z);
   }
   float a=smoothstep(1.7+scale,8.+scale*3.,delta);
   float b=smoothstep(10.+scale,39.+scale*3.,delta);
   float h=smoothstep(600.,850.,silhouette);
   vec3 line=vec3(.159,.128,.205);
   c.rgb=mix(c.rgb,min(line,c.rgb*.82),(.235*a+.26*b+.39*h)*contour);
   gl_FragColor=c;
 }
`;
export function studio(canvas, loadScene){
 const r=new T.WebGLRenderer({canvas,alpha:true,antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true});
 const cam=new T.OrthographicCamera(-400,400,500,-500,1,4001),scene=new T.Scene(),ortho=new T.OrthographicCamera(-1,1,1,-1,0,1),quad=new T.Scene();
 const buffer=new T.WebGLRenderTarget(2,2,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:true});
 buffer.depthTexture=new T.DepthTexture(2,2,T.UnsignedIntType);
 const uniforms={art:{value:buffer.texture},depths:{value:buffer.depthTexture},stepUV:{value:new T.Vector2()},scale:{value:1},contour:{value:1}};
 quad.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,vertexShader:`varying vec2 uvp;void main(){uvp=uv;gl_Position=vec4(position.xy,0.,1.);}`,fragmentShader:post,depthWrite:false,depthTest:false})));
 const kinds={face:1,skin:2,hair:3,fiber:3,silver:4,moonstone:5,eyes:6,ink:6,gleam:6,crystal:7,nacre:5,horn:8,scale:8,silk:8,train:9};
 let materials=[],model,ratio=1,w=0,h=0,mode=0;
 const ready=loadScene().then(sceneRoot=>{
  model=sceneRoot;model.scale.setScalar(1/.0018);
  model.traverse(o=>{
   if(!o.isMesh)return;
   const old=o.material;
   const mat=new T.ShaderMaterial({vertexShader:vShader,fragmentShader:fShader,side:T.DoubleSide,vertexColors:true,uniforms:{kind:{value:kinds[old.name]||0},mode:{value:0}}});
   materials.push(mat);o.material=mat;old.dispose()
  });
  scene.add(model);return model
 });
 function resize(width,height,pixel=Math.min(2.85,Math.max(2.27,devicePixelRatio*1.42))){
    ratio=Math.min(pixel,4096/width,4096/height,Math.sqrt(9240000/width/height));
    w=Math.round(width*ratio);h=Math.round(height*ratio);
    r.setSize(w,h,false);buffer.setSize(w,h)
 }
 function draw(view){
    const {yaw,pitch,x,y,z,span}=view,aspect=w/h;
    cam.left=-span*aspect/2;cam.right=-cam.left;cam.top=span/2;cam.bottom=-cam.top;
    cam.position.set(x+1950*Math.sin(yaw)*Math.cos(pitch),y+1950*Math.sin(pitch),z+1950*Math.cos(yaw)*Math.cos(pitch));
    cam.lookAt(x,y,z);cam.updateProjectionMatrix();cam.updateMatrixWorld();
    const sz=Math.max(.92,Math.min(2.65,ratio*(.84+.11*Math.min(5,1000/span))));
    uniforms.stepUV.value.set(sz/w,sz/h);uniforms.scale.value=span/h*sz;
    uniforms.contour.value=mode===2?0:(mode===1?.42:1.);
    r.setRenderTarget(buffer);r.setClearColor(0,0);r.render(scene,cam);r.setRenderTarget(null);r.render(quad,ortho)
 }
 return {ready,resize,draw,cam,renderer:r,setLayers(cascade,isolated){
    for(const part of model.children[0].children){
     const id=Number(part.name.slice(0,2));
     part.visible=isolated?id>=15&&id<=17:(id!==8&&id!==9)||cascade
    }
 },setMode(v){
    mode=v;for(const mat of materials){mat.uniforms.mode.value=v;mat.wireframe=v===2}
 }}
}
