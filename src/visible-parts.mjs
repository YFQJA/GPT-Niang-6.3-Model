import assert from 'node:assert/strict';
import {Vector3} from '../viewer/lib/three.module.min.js';

// Keep requirements independent of the GLB being checked. An exporter may
// split a material group across several primitives, all of which must mount.
const required = new Map([
  ['01 · Porcelain / face', 'face'],
  ['02 · Amethyst / eyes', 'eyes face ink gleam'],
  ['03 · Sylvan ears', 'skin'],
  ['04 · Temple pendants', 'silver moonstone crystal silk'],
  ['05 · Crown', 'hair fiber'],
  ['06 · Fringe', 'hair fiber'],
  ['07 · Temple locks', 'hair fiber'],
  ['08 · Cascade', 'hair fiber'],
  ['09 · Interlaced waves', 'hair fiber'],
  ['10 · Fluted horns', 'horn moonstone'],
  ['11 · Neck and shoulders', 'skin'],
  ['12 · Arms', 'skin'],
  ['13 · Hands and nails', 'skin nacre'],
  ['14 · Cuffs', 'brocade silver moonstone crystal'],
  ['15 · Legs', 'skin'],
  ['16 · Thigh filigree', 'brocade silver crystal'],
  ['17 · Pearl heels', 'brocade silver crystal silk moonstone'],
  ['18 · Silk bodice', 'silk silver crystal brocade moonstone'],
  ['19 · Standing collar', 'brocade silver crystal'],
  ['20 · Asymmetric train', 'train brocade silver moonstone'],
  ['21 · Train embroidery', 'brocade silver moonstone crystal'],
  ['22 · Waist sash', 'silk silver brocade moonstone crystal'],
  ['23 · Upper arm bands', 'brocade silver crystal'],
  ['24 · Flowing sleeves', 'silk silver brocade moonstone crystal'],
  ['25 · Wing spars', 'horn'],
  ['26 · Lavender membranes', 'membrane brocade silk'],
  ['27 · Pearlescent scales', 'scale'],
  ['28 · Dorsal spines', 'horn'],
]);

// A mounted primitive can still collapse to a point or a line. Check its
// indexed triangles in scene space at single precision, without a size cutoff.
function hasTriangle(object, opacity, cutoff) {
  const {index, attributes: {color}} = object.geometry;
  const {vertexColors, transparent} = object.material;
  const checkAlpha = vertexColors && color?.itemSize === 4 && (transparent || cutoff > 0);
  const a = new Vector3(), b = new Vector3(), c = new Vector3();
  function finitePosition(v) {
    v.set(Math.fround(v.x), Math.fround(v.y), Math.fround(v.z));
    return Number.isFinite(v.x) && Number.isFinite(v.y) && Number.isFinite(v.z);
  }
  function read(i, v) {
    object.getVertexPosition(index.getX(i), v);
    // A finite inverse can still overflow the skinned vertex before the
    // model matrix cancels the scale. Both positions must be representable.
    return finitePosition(v) && finitePosition(v.applyMatrix4(object.matrixWorld));
  }
  for (let i = 0; i + 2 < index.count; i += 3) {
    // Only this triangle's vertices can contribute alpha to its fragments.
    // Opaque surfaces without a cutoff ignore the vertex alpha channel.
    if (checkAlpha) {
      const vertexAlpha = Math.max(color.getW(index.getX(i)),
                                   color.getW(index.getX(i + 1)),
                                   color.getW(index.getX(i + 2)));
      const maxAlpha = Math.fround(opacity * Math.fround(vertexAlpha));
      if (!Number.isFinite(maxAlpha) || maxAlpha < cutoff || maxAlpha <= 0) continue;
    }
    if (!read(i, a) || !read(i + 1, b) || !read(i + 2, c)) continue;
    b.sub(a).cross(c.sub(a));
    const area = Math.fround(Math.max(Math.abs(b.x), Math.abs(b.y), Math.abs(b.z)));
    if (Number.isFinite(area) && area > 0) return true;
  }
  return false;
}

export function verifyVisibleParts(meta, scene, parser) {
  const found = new Map();
  const pending = new Set();
  for (const [index, mesh] of meta.meshes.entries()) {
    assert(required.has(mesh.name) && !found.has(mesh.name), 'Unknown or duplicate section: ' + mesh.name);
    found.set(mesh.name, new Set());
    mesh.primitives.forEach((_, i) => pending.add(index + '/' + i));
  }
  scene.updateMatrixWorld(true);
  scene.traverseVisible(object => {
    if (!object.isMesh) return;
    const {meshes, primitives} = parser.associations.get(object) ?? {};
    const key = meshes + '/' + primitives;
    assert(pending.delete(key), 'Unmapped or duplicate visible primitive: ' + key);
    const mesh = meta.meshes[meshes];
    const primitive = mesh.primitives[primitives];
    const material = object.material;
    const expected = meta.materials[primitive.material].name;
    assert.equal(material.name, expected, mesh.name + ' material mismatch');
    const scale = object.matrixWorld.determinant();
    assert(Number.isFinite(scale) && scale !== 0, mesh.name + ' collapsed transform');
    // Attached skinning can cancel a scale on the CPU even when the inverse
    // would overflow the Float32 uniform uploaded for drawing.
    const matrices = object.isSkinnedMesh
      ? [object.matrixWorld, object.bindMatrix, object.bindMatrixInverse]
      : [object.matrixWorld];
    for (const matrix of matrices) {
      assert(matrix.elements.every(x => Number.isFinite(Math.fround(x))),
             mesh.name + ' non-finite draw transform');
    }
    const opacity = Math.fround(material.opacity);
    const cutoff = Math.fround(material.alphaTest ?? 0);
    assert(material.visible && material.colorWrite && Number.isFinite(opacity) &&
           opacity > 0 && opacity >= cutoff && object.layers.isEnabled(0),
           mesh.name + ' hidden material or layer');
    const geometry = object.geometry;
    assert(geometry.attributes.position?.count > 0 && geometry.index?.count > 0 &&
           geometry.drawRange.start === 0 && geometry.drawRange.count >= geometry.index.count,
           mesh.name + ' incomplete draw range');
    assert(hasTriangle(object, opacity, cutoff), mesh.name + ' has no drawable triangle in ' + key);
    found.get(mesh.name).add(material.name);
  });
  assert.equal(pending.size, 0, 'Missing visible primitives: ' + [...pending].join(', '));
  for (const [section, names] of required) {
    for (const name of names.split(' ')) {
      assert(found.get(section)?.has(name), 'Missing visible ' + section + ' / ' + name);
    }
  }
}
