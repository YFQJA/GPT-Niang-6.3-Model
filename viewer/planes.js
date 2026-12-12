// Reorder adjacent GLB channel bytes before gzip. No floats are rounded.
// Only the GLB BIN payload changes. JSON, offsets and padding are preserved.
export function reorder(bytes, decode = false) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (view.getUint32(0, true) !== 0x46546c67 ||
      view.getUint32(4, true) !== 2 ||
      view.getUint32(8, true) !== bytes.length) throw new Error('Invalid GLB');
  const end = 20 + view.getUint32(12, true);
  const meta = JSON.parse(new TextDecoder().decode(bytes.subarray(20, end)));
  const seen = new Set();
  let scratch = new Uint8Array(0);
  for (const {bufferView: id, count} of meta.accessors || []) {
    const v = meta.bufferViews?.[id];
    if (!v || seen.has(id) || v.buffer !== 0 || count <= 0) continue;
    const width = v.byteLength / count, start = end + 8 + (v.byteOffset || 0);
    if (!Number.isInteger(width) || width > 16 || width < 1) continue;
    if (start + v.byteLength > bytes.length) throw new Error('Truncated GLB');
    seen.add(id);
    const data = bytes.subarray(start, start + v.byteLength);
    if (scratch.length < data.length) scratch = new Uint8Array(data.length);
    scratch.set(data);
    for (let c = 0; c < width; c++) {
      let prev = 0;
      for (let i = c, j = c * count; i < data.length; i += width, j++) {
        if (decode) {
          prev = (prev + scratch[j]) & 255;
          data[i] = prev;
        } else {
          data[j] = scratch[i] - prev;
          prev = scratch[i];
        }
      }
    }
  }
  return bytes;
}
