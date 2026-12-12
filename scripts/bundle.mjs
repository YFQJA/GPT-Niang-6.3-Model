import { build } from 'esbuild';
await build({
  entryPoints: ['viewer/browser.js'], outfile: 'offline/gpt-niang.js',
  bundle: true, platform: 'browser', format: 'iife', target: 'es2020',
  globalName: 'GPTNiang', minify: true, legalComments: 'inline',
  banner: {js: '/*! GPT娘6.3模型 · Three.js r180, MIT. See viewer/lib/LICENSE. */'}
});
