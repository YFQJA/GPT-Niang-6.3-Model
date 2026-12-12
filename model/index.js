import { GLTFLoader } from '../viewer/lib/GLTFLoader.js';

export const modelURL = new URL('./GPT-Niang-6.3.glb', import.meta.url);

export async function parseGPTNiang(buffer) {
  const file = await new GLTFLoader().parseAsync(buffer, '');
  return file.scene;
}

export async function loadGPTNiang(url = modelURL, onProgress) {
  const file = await new GLTFLoader().loadAsync(String(url), onProgress);
  return file.scene;
}
