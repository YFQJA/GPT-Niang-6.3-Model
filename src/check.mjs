import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { GLTFLoader } from '../viewer/lib/GLTFLoader.js';
import { Box3, Vector3 } from '../viewer/lib/three.module.min.js';
import { verifyVisibleParts } from './visible-parts.mjs';

const file=readFileSync('model/GPT-Niang-6.3.glb');
assert.equal(file.readUInt32LE(0),0x46546c67);
assert.equal(file.readUInt32LE(4),2);
assert.equal(file.readUInt32LE(8),file.length);
const meta=JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString('utf8'));
assert.equal(meta.buffers.length,1);
assert(!meta.buffers[0].uri);
assert(!meta.images?.length);
assert.equal(meta.meshes.length,28);
const {scene,parser}=await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
verifyVisibleParts(meta, scene, parser);
// The wrist, palm, webs and fingers must form exactly two closed shells.
// Each edge has two incidents with opposite orientation.
function checkHands(idx,n){
 const edges=new Map(),parent=Int32Array.from({length:n},(_,i)=>i);
 function root(i){while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}return i}
 function edge(a,b){
   const id=Math.min(a,b)*n+Math.max(a,b),sign=a<b?1:-1;
   const prev=edges.get(id);
   if(prev===undefined)edges.set(id,sign);
   else{assert.equal(prev,-sign,'Invalid hand edge');edges.set(id,0)}
   parent[root(a)]=root(b)
 }
 for(let j=0;j<idx.length;j+=3){
   let a=idx[j],b=idx[j+1],c=idx[j+2];
   edge(a,b);edge(b,c);edge(c,a)
 }
 for(const val of edges.values())assert.equal(val,0,'Boundary on hand');
 const components=parent.reduce((cnt,p,i)=>cnt+(i===p?1:0),0);
 assert.equal(components,2);
 assert.equal(n-edges.size+idx.length/3,4,'Unexpected holes in hand skin');
 console.log('Hand skin verified: two closed, consistently oriented components.')
}
let vertices=0,triangles=0,primitives=0,handChecked=false;
scene.traverse(o=>{
  if(!o.isMesh)return;
  const {index,attributes:a}=o.geometry;
  const {position,normal,color}=a;
  assert(index&&position&&normal&&color);
  assert.equal(index.count%3,0);
  assert.equal(position.count,normal.count);
  assert.equal(position.count,color.count);
  assert(!position.array.some(x=>!Number.isFinite(x)));
  for(let i=0;i<normal.count;i++){
    const d=normal.getX(i)**2+normal.getY(i)**2+normal.getZ(i)**2;
    assert(Math.abs(d-1)<.0001,'Normal length: '+o.name)
  }
  for(let i of index.array)assert(i<position.count,'Index out of range: '+o.name);
  assert.equal(new Set(index.array).size,position.count,'Unused vertices in '+o.name);
  if(o.material.name==='hair'){
    assert(a.uv&&a.uv.count===position.count,'Missing strand coordinates');
    assert(!a.uv.array.some(x=>!Number.isFinite(x)),'Invalid strand coordinates')
  }
  if(o.parent.name.startsWith('17')&&['silk','silver'].includes(o.material.name)){
    // Both soles (silk) and both heel caps (silver) must reach the same floor.
    const contact=[0,0];
    const floor=.0018*(1008-998);
    for(let i=0;i<position.count;i++){
     const h=position.getY(i)-floor;
     assert(h>-.00001,'Below the floor');
     if(h<.000026)contact[position.getX(i)<.012?0:1]++
    }
    assert(contact.every(n=>n>4),'Missing ground contact for '+o.material.name);
  }
  if(o.parent.name.startsWith('13')&&o.material.name==='skin'){
    checkHands(index.array,position.count);handChecked=true
  }
  vertices+=position.count;triangles+=index.count/3;primitives++;
});
assert(handChecked);
const bounds=new Box3().setFromObject(scene).getSize(new Vector3());
assert(bounds.x>.89&&bounds.x<1.25&&bounds.y>1.75&&bounds.y<1.88&&bounds.z>.72&&bounds.z<1.07);
console.log({bytes:file.length,parts:meta.meshes.length,primitives,vertices,triangles,materials:meta.materials.length,size_m:bounds.toArray().map(x=>x.toFixed(4))});
