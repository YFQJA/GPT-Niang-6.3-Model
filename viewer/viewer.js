(() => {
'use strict';
const {studio, THREE: {Vector3}, load} = window.GPTNiang;
const $=id=>document.getElementById(id),canvas=$('model'),stage=$('stage');
const views=['front','side','back','face','jewels','tail','hand','root','legs','feet','profile','hair'];
const buttons=[...document.querySelectorAll('[data-view]')];
const modes=[...document.querySelectorAll('[data-mode]')];
const presets={
 front:[0,0,505,0,1073,606],side:[90,0,505,-40,1073,566],back:[180,0,505,0,1073,606],
 face:[12,0,892,12,247,235],jewels:[-17,0,656,4,373,362],tail:[128,134,403,-151,583,423],
 hand:[29,165,565,5,148,122],root:[139,43,583,-88,250,224],
 profile:[78,0,887,26,174,184,-.024],hair:[164,0,771,-64,514,402,.103],
 legs:[59,0,270,30,552,357,.022],feet:[51,10,88,57,179,284,.125]
};
const pi=Math.PI,clamp=(n,l,h)=>Math.max(l,Math.min(h,n)),rad=pi/180;
let active='front',current,transition,playing=false,split=false,width,height,mode=0,frame=0,dirty=true,lastFrame=0,fullRes=true;
let drag=new Map(),lastTouch=0,toastTimer,loaded=false,view3d;
let cascade=true,lowerView=false,isolated=false;
function refreshLayers(){
 view3d.setLayers(cascade,isolated);
 const hidden=lowerView?isolated:!cascade;
 $('hair').setAttribute('aria-pressed',String(hidden));
 $('hair').querySelector('use').setAttribute('href',hidden?'#i-hide':'#i-see');
 const label=lowerView?(isolated?'显示完整角色':'单独查看腿脚'):(cascade?'隐藏后发':'显示后发');
 $('hair').title=label+' (H)';
 $('hair').setAttribute('aria-label',label);
 schedule()
}
function toggleLayer(){
 if(lowerView)isolated=!isolated;
 else cascade=!cascade;
 refreshLayers()
}
const motionOK=!matchMedia('(prefers-reduced-motion: reduce)').matches;
const compact=()=>matchMedia('(max-width:760px),(max-aspect-ratio:87/100)').matches&&innerHeight>500;
function clearNotice(){clearTimeout(toastTimer);$('notice').classList.remove('show')}
const notify=m=>{clearTimeout(toastTimer);$('notice').textContent=m;$('notice').classList.add('show');toastTimer=setTimeout(()=>$('notice').classList.remove('show'),2250)};
function preset(id){
 const [yaw,x,y,z,span,w,pitch=0]=presets[id],mobile=compact();
 const allowance=mobile?182:0;
 const H=Math.min(height-allowance,width*span/w);
 const sc=span*height/Math.max(60,H);
 return {x,y:y-(mobile?22*sc/height:0),z,span:sc,yaw:yaw*rad,pitch}
}
function state(name){
 active=name;
 for(const b of buttons)b.setAttribute('aria-pressed',b.dataset.view===name);
}
function setSpin(value){
 playing=value;
 $('spin').setAttribute('aria-pressed',String(value));
 $('spin').querySelector('use').setAttribute('href',value?'#i-pause':'#i-play');
 $('spin').querySelector('span').textContent=value?'暂停旋转':'自动旋转';
 $('spin').setAttribute('aria-label',value?'暂停旋转':'自动旋转');
 if(value){state(null);transition=null;lastFrame=performance.now()}
 schedule()
}
function stop(){
 if(playing)setSpin(false);
 state(null);transition=null
}
function schedule(){
 dirty=true;if(!frame&&loaded)frame=requestAnimationFrame(update)
}
function switchTo(name,instant=false){
 if(split&&views.indexOf(name)>2)toggleCompare(false);
 setSpin(false);state(name);
 const wasLower=lowerView;
 lowerView=name==='legs'||name==='feet';
 isolated=lowerView;
 if(name==='hair')cascade=true;
 if(loaded){
   refreshLayers();
   if(lowerView)notify(compact()?'点眼睛切换遮挡，点正面返回全身':'腿脚近景 · 按 H 切换遮挡，R 返回全身');
   else if(wasLower)clearNotice()
 }
 if(wasLower!==lowerView)instant=true;
 let dest=preset(name);
 if(current && !instant && motionOK){
   dest.yaw+=2*pi*Math.round((current.yaw-dest.yaw)/(2*pi));
   transition={from:{...current},to:dest,time:performance.now(),len:635}
 }else{current=dest;transition=null}
 if(split)syncSheet(name);
 schedule()
}
function render(shadow=true){
 document.body.classList.toggle('detail',current.span<920 && !split);
 view3d.draw(current);
 if(shadow){
  const p=new Vector3(0,7,-32).project(view3d.cam);
  const contact=$('contact'),scale=height/current.span;
  contact.style.left=((p.x*.5+.5)*width)+'px';
  contact.style.top=((.5-.5*p.y)*height-2)+'px';
  contact.style.width=608*scale+'px';
  contact.style.height=(40+410*Math.sin(Math.max(0,current.pitch)))*scale+'px';
  contact.style.opacity=clamp((current.pitch+.16)*9,0,1)
 }
}
function update(now){
 frame=0;
 if(playing){current.yaw+=.00035*clamp(now-lastFrame,0,110);lastFrame=now}
 if(transition){
  dirty=true;
  const {from,to,time,len}=transition;
  const t=clamp((now-time)/len,0,1),u=t*t*(3-2*t);
  for(const k in to)current[k]=from[k]+(to[k]-from[k])*u;
  if(t===1)transition=null
 }
 let quick=!!transition||drag.size>0||playing;
 if(quick===fullRes){dirty=true;fullRes=!quick;view3d.resize(width,height,quick?Math.min(1.25,devicePixelRatio):undefined)}
 if(dirty||quick){render();dirty=false}
 if(transition||playing)frame=requestAnimationFrame(update)
}
function resize(){
 width=stage.clientWidth;height=stage.clientHeight;
 view3d.resize(width,height);fullRes=true;
 if(active)current=preset(active);
 transition=null;
 document.body.style.setProperty('--refh',1024*height/preset('front').span+'px');
 if(compact())$('sheet').firstElementChild.style.bottom='44px';
 else $('sheet').firstElementChild.style.bottom='0px';
 schedule()
}
function syncSheet(name){
 const offs={front:'-.94%',side:'-37.02%',back:'-65%'};
 const asp={front:'.535',side:'.43',back:'.516'};
 if(asp[name])$('sheet').style.setProperty('--ref-aspect',asp[name])
 if(offs[name])$('sheet').style.setProperty('--offset',offs[name])
}
function toggleCompare(want=!split){
 if(want===split)return;
 split=want;$('sheet').hidden=!split;
 document.body.classList.toggle('split',split);
 $('compare').setAttribute('aria-pressed',String(split));
 $('compare').querySelector('use').setAttribute('href',split?'#i-close':'#i-compare');
 $('compare').querySelector('span').textContent=split?'关闭对照':'原图对照';
 $('compare').setAttribute('aria-label',split?'关闭对照':'原图对照');
 resize();
 switchTo(['front','side','back'].includes(active)?active:'front',true)
}
function pan(dx,dy){
 const {pitch:p,yaw:a,span}=current,dist=span/height;
 current.x+=dist*(-dx*Math.cos(a)-dy*Math.sin(a)*Math.sin(p));
 current.z+=dist*(dx*Math.sin(a)-dy*Math.cos(a)*Math.sin(p));
 current.y+=dist*dy*Math.cos(p)
}
function zoom(f,x=width/2,y=height/2){
 stop();const prev=current.span;current.span=clamp(prev*f,53,Math.max(preset('front').span*1.85,1900));
 const k=1-prev/current.span;
 pan((x-width/2)*k,(y-height/2)*k);schedule()
}
function spin(dx,dy){
 current.yaw-=dx*.0078;current.pitch=clamp(current.pitch+dy*.0058,-1.38,1.38)
}
function pointerDown(e){
 if(!loaded)return;
 canvas.setPointerCapture(e.pointerId);
 stop();
 drag.set(e.pointerId,{x:e.clientX,y:e.clientY,pan:e.button!==0||e.shiftKey,startX:e.clientX,startY:e.clientY});
}
function pointerMove(e){
 let d=drag.get(e.pointerId);if(!d)return;
 const dx=e.clientX-d.x,dy=e.clientY-d.y;
 if(drag.size===2){
   const other=[...drag.values()].find(a=>a!==d);
   const a=Math.hypot(d.x-other.x,d.y-other.y),b=Math.hypot(e.clientX-other.x,e.clientY-other.y);
   if(a>1&&b>1)zoom(a/b,(other.x+d.x)*.5,(other.y+d.y)*.5);
   pan(dx*.5,dy*.5);
 }else if(d.pan||e.shiftKey)pan(dx,dy);else spin(dx,dy);
 d.x=e.clientX;d.y=e.clientY;schedule()
}
function pointerEnd(e){
 const d=drag.get(e.pointerId);if(!d)return;
 if(e.type==='pointerup'&&e.pointerType==='touch'&&drag.size===1&&Math.hypot(d.startX-e.clientX,d.startY-e.clientY)<5){
   let t=performance.now();
   if(t-lastTouch<280){zoom(.55,e.clientX,e.clientY);lastTouch=0}else lastTouch=t
 }
 drag.delete(e.pointerId);schedule()
}
function selectMode(j){
 mode=j;view3d.setMode(j);modes.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.mode===j));schedule()
}
function savePng(){
 if(!loaded)return;
 setSpin(false);transition=null;
 try{
  view3d.resize(width,height,Math.max(2.5,3200/Math.max(width,height)));render(false);
  canvas.toBlob(blob=>{
    if(!blob){notify('图像保存失败');return}
    const a=document.createElement('a'),url=URL.createObjectURL(blob);
    a.href=url;a.download='GPT娘6.3模型-'+(active||'view')+'.png';a.click();
    setTimeout(()=>URL.revokeObjectURL(url),5000)
  },'image/png')
 }finally{view3d.resize(width,height);fullRes=true;schedule()}
}
function bind(){
 for(let b of buttons)b.onclick=()=>switchTo(b.dataset.view);
 for(let b of modes)b.onclick=()=>selectMode(+b.dataset.mode);
 $('in').onclick=()=>zoom(.77);$('out').onclick=()=>zoom(1/.77);$('reset').onclick=()=>switchTo('front');
 $('compare').onclick=()=>toggleCompare();
 $('shot').onclick=savePng;
 $('hair').onclick=toggleLayer;
 $('spin').onclick=()=>{if(split)toggleCompare(false);setSpin(!playing)};
 $('bg').onclick=()=>{const dark=document.body.classList.toggle('night');$('bg').querySelector('use').setAttribute('href',dark?'#i-sun':'#i-moon')};
 $('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{notify('当前窗口不支持全屏')}};
 canvas.onpointerdown=pointerDown;canvas.onpointermove=pointerMove;
 for(let event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,pointerEnd);
 canvas.oncontextmenu=e=>e.preventDefault();
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?16:1),-220,220)*.00126),e.clientX,e.clientY)},{passive:false});
 canvas.ondblclick=e=>zoom(.55,e.clientX,e.clientY);
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  let k=e.key.toLowerCase();
  if(/^[0-9]$/.test(k))switchTo(views[(+k+9)%10]);
  else if(k==='j')switchTo('hair');
  else if(k==='p')switchTo('profile');
  else if(['arrowleft','arrowright','arrowup','arrowdown'].includes(k)){
   e.preventDefault();stop();spin(k==='arrowleft'?11:k==='arrowright'?-11:0,k==='arrowdown'?-12:k==='arrowup'?12:0);schedule()
  }else if(k==='escape'&&split)toggleCompare(false);
  else if(k===' '&&e.target.tagName!=='BUTTON'){e.preventDefault();$('spin').click()}
  else{
   const id={r:'reset',f:'full',h:'hair',c:'compare',b:'bg','+':'in','=':'in','-':'out'}[k];
   if(id)$(id).click()
  }
 });
 addEventListener('resize',resize);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();notify('正在恢复图形上下文…')});
 canvas.addEventListener('webglcontextrestored',()=>{resize();schedule()})
}
async function init(){
 try{
  const status=$('splash').querySelector('span');
  let last=0;
  view3d=studio(canvas,()=>load(f=>{
    const v=Math.floor(f*100);
    if(v<last+3)return;
    last=v;status.textContent=v>97?'正在绘制角色':'正在解压模型  '+v+'%';
  }));resize();
  const startView=new URLSearchParams(location.search).get('view');
  switchTo(views.includes(startView)?startView:'front',true);
  await view3d.ready;loaded=true;bind();
  if(new URLSearchParams(location.search).get('hair')==='off')cascade=false;
  refreshLayers();
  if(lowerView)notify(compact()?'点眼睛切换遮挡，点正面返回全身':'腿脚近景 · 按 H 切换遮挡，R 返回全身');
  render();document.body.classList.add('ready')
 }catch(err){
  console.error(err);$('splash').querySelector('span').textContent='请完整解压文件，并用支持 WebGL 2 的新版浏览器打开'
 }
}
init();
})();


