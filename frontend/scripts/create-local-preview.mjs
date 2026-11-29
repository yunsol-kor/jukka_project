// Inline the production bundle so this local preview also opens over file://.
import { readFile, writeFile } from 'node:fs/promises';
const dist = new URL('../dist/', import.meta.url);
let html = await readFile(new URL('index.html', dist), 'utf8');
const scriptTag = html.match(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/);
const styleTag = html.match(/<link\b[^>]*href="([^"]+\.css)"[^>]*>/);
if (!scriptTag || !styleTag) throw new Error('Expected one Vite entry script and stylesheet');
const asset = path => new URL(path.replace(/^\//, ''), dist);
const js = await readFile(asset(scriptTag[1]), 'utf8');
const css = await readFile(asset(styleTag[1]), 'utf8');
html = html.replace(scriptTag[0], '');
html = html.replace(styleTag[0], () => `<style>${css}</style>`);
html = html.replace(/<link\b[^>]*rel="icon"[^>]*>/, '');
html = html.replace('</body>', () => `<script type="module">${js.replace(/<\/script/gi, '<\\/script')}</script></body>`);
await writeFile(new URL('preview.html', dist), html);
console.log(new URL('preview.html', dist).pathname);
