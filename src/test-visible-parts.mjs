import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {BufferGeometry, Float32BufferAttribute, Uint8BufferAttribute} from '../viewer/lib/three.module.min.js';
import {GLTFLoader} from '../viewer/lib/GLTFLoader.js';
import {verifyVisibleParts} from './visible-parts.mjs';

const file = readFileSync('model/GPT-Niang-6.3.glb');
const meta = JSON.parse(file.subarray(20,20+file.readUInt32LE(12)).toString('utf8'));
const {scene,parser} = await new GLTFLoader().parseAsync(
  file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'');
const verify = () => verifyVisibleParts(meta,scene,parser);
const nodes = [];
const hair = [];
scene.traverse(node => {
  const mapping = parser.associations.get(node);
  if (mapping?.nodes !== undefined && mapping.meshes !== undefined) nodes.push(node);
  if (node.isMesh && node.material.name === 'hair') hair.push(node);
});

test('every authored section must reach the active scene',()=>{
  verify();
  assert.equal(nodes.length,28);
  assert.equal(new Set(nodes.map(n => parser.associations.get(n).meshes)).size, 28);
  for (const node of nodes) {
    const parent = node.parent;
    parent.remove(node);
    try { assert.throws(verify,/Missing visible/); }
    finally { parent.add(node); }
  }
  verify();
});

test('every primitive under a mounted section must be present and visible',()=>{
  const primitives=[];
  scene.traverse(o=>{if(o.isMesh)primitives.push(o)});
  assert.equal(primitives.length,meta.meshes.reduce((n,m)=>n+m.primitives.length,0));
  for (const obj of primitives) {
    obj.visible=false;
    try { assert.throws(verify,/Missing visible/); }
    finally { obj.visible=true; }
  }
  verify();
});

test('removing a required group from both metadata and the scene still fails',()=>{
  const material=hair[0].material.name;
  const {meshes,primitives}=parser.associations.get(hair[0]);
  const group=meta.meshes[meshes].primitives;
  const other=group.find(p=>meta.materials[p.material].name!==material);
  assert(other);
  const original=group[primitives].material;
  const objectMaterial=hair[0].material;
  group[primitives].material=other.material;
  hair[0].material=objectMaterial.clone();
  hair[0].material.name=meta.materials[other.material].name;
  try { assert.throws(verify,/Missing visible .* \/ hair/); }
  finally { group[primitives].material=original; hair[0].material=objectMaterial; }
  verify();
});

test('hidden hair, hidden parent and zero scale cannot pass',()=>{
  assert(hair.length >= 5);
  for (const obj of hair) obj.visible = false;
  try { assert.throws(verify,/Missing visible/); }
  finally { for (const obj of hair) obj.visible = true; }
  const obj = hair[0];
  for (const [target,key,value,reason] of [
    [obj.parent,'visible',false,/Missing visible/], [obj.scale,'x',0,/collapsed/],
    [obj.material,'opacity',0,/hidden/], [obj.material,'visible',false,/hidden/],
    [obj.geometry.drawRange,'count',0,/draw range/], [obj.layers,'mask',0,/hidden/]
  ]) {
    const saved=target[key];
    target[key]=value;
    try { assert.throws(verify,reason); }
    finally { target[key]=saved; }
  }
  verify();
});

test('an alpha cutoff above all fragment opacities cannot pass',()=>{
  const originals=new Map(hair.map(o=>[o.material,[o.material.opacity,o.material.alphaTest]]));
  try {
    for (const m of originals.keys()) { m.opacity=.25; m.alphaTest=.75; }
    assert.throws(verify,/hidden/);
    for (const m of originals.keys()) m.alphaTest=.25;
    verify();
  } finally {
    for (const [m,[opacity,alphaTest]] of originals) { m.opacity=opacity; m.alphaTest=alphaTest; }
  }
});

test('vertex alpha and material opacity must pass on the same drawable triangle',()=>{
  const obj = hair[0];
  const {geometry,material} = obj;
  const trial = new BufferGeometry();
  trial.setAttribute('position', new Float32BufferAttribute([
    0,0,0, 1,0,0, 0,1,0,
    0,0,0, 1,0,0, 2,0,0
  ], 3));
  const colors = new Uint8BufferAttribute(new Uint8Array(24).fill(255), 4, true);
  trial.setAttribute('color', colors);
  trial.setIndex([0,1,2,3,4,5]);
  function alpha(byte) {
    for (let i=0; i<3; i++) colors.array[4*i+3] = byte;
  }
  try {
    obj.geometry = trial;
    const m = obj.material = material.clone();
    m.vertexColors = true;
    m.transparent = false;
    m.alphaTest = .5;
    m.opacity = 1;
    alpha(127);
    assert.throws(verify, /no drawable triangle/);
    alpha(128);
    verify();
    m.opacity = .75;
    assert.throws(verify, /no drawable triangle/);
    m.opacity = .5;
    alpha(255);
    verify();
    m.opacity = .3;
    m.alphaTest = .1;
    alpha(85);
    verify();
    alpha(84);
    assert.throws(verify, /no drawable triangle/);
    m.alphaTest = 0;
    alpha(0);
    verify();
    m.transparent = true;
    assert.throws(verify, /no drawable triangle/);
    alpha(1);
    verify();
  } finally {
    obj.geometry = geometry;
    obj.material = material;
  }
});

test('a mounted part needs at least one drawable triangle in each primitive',()=>{
  const obj = hair[0];
  const original = obj.geometry;
  const scale = obj.scale.clone();
  try {
    obj.geometry = original.clone();
    const positions = obj.geometry.getAttribute('position');
    for (let i = 0; i < positions.count; i++) positions.setXYZ(i, 1, 1, 1);
    assert.throws(verify, /no drawable triangle/);
    for (let i = 0; i < positions.count; i++) positions.setXYZ(i, i, 0, 0);
    assert.throws(verify, /no drawable triangle/);
    obj.geometry = original;
    obj.scale.setScalar(1e-42);
    const attached = obj.isSkinnedMesh && obj.bindMode === 'attached';
    assert.throws(verify, attached ? /non-finite draw transform/ : /no drawable triangle/);
    if (attached) {
      // The inverse fits in a float, but the crown vertices do not.
      obj.scale.setScalar(4.1e-39);
      assert.throws(verify, /no drawable triangle/);
      obj.scale.setScalar(1e-36);
      verify();
    }
    obj.scale.setScalar(0.01);
    verify();
  } finally {
    obj.geometry = original;
    obj.scale.copy(scale);
  }
  verify();
});

test('scene transforms must remain drawable at GPU precision',()=>{
  const scale = scene.scale.clone();
  try {
    scene.scale.setScalar(1e42);
    assert.throws(verify, /non-finite draw transform/);
    scene.scale.setScalar(1e-42);
    assert.throws(verify, /no drawable triangle|non-finite draw transform/);
    scene.scale.setScalar(0.01);
    verify();
  } finally {
    scene.scale.copy(scale);
  }
  verify();
});

test('a duplicate cannot stand in for another part',()=>{
  const name=meta.meshes[0].name;
  meta.meshes[0].name=meta.meshes[1].name;
  try { assert.throws(verify,/duplicate/); }
  finally { meta.meshes[0].name=name; }
  verify();
});
