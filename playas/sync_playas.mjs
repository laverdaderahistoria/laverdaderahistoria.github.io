import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const source = 'https://www.112rmurcia.es/copla/copla.xml';
const output = fileURLToPath(new URL('./playas-data.js', import.meta.url));
const response = await fetch(source, { headers: { 'User-Agent': 'MurciaPlayas/1.0 (public data sync)' } });
if (!response.ok) throw new Error(`COPLA respondió HTTP ${response.status}`);
const xml = await response.text();
const decode = (value) => value.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").trim();
const field = (block, name) => decode(block.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`, 'i'))?.[1] ?? '');
const items = [...xml.matchAll(/<banderas>([\s\S]*?)<\/banderas>/gi)].map(([, block]) => {
  const day = field(block, 'dia');
  const time = field(block, 'hora');
  const [d, m, y] = day.split('/');
  const timestamp = d && m && y && time ? `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}T${time}` : '';
  return { municipio: field(block, 'municipio'), playa: field(block, 'playa'), bandera: field(block, 'bandera'), estadoMar: field(block, 'estadoMar'), timestamp, x: Number(field(block, 'coordx')) || null, y: Number(field(block, 'coordy')) || null };
});
if (!items.length) throw new Error('El XML oficial no contiene playas; mantengo la última copia.');
const payload = { source, items };
await writeFile(output, `window.PLAYAS_DATA=${JSON.stringify(payload)};\n`, 'utf8');
console.log(`Actualizadas ${items.length} playas desde COPLA.`);
