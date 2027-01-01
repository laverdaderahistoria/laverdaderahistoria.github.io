import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const lines = [1, 6, 7, 11, 13, 14, 21, 22, 26, 28, 29, 30, 31, 32, 36, 37, 39, 44, 50, 62, 70, 72, 78, 79, 91];
const output = fileURLToPath(new URL('./stops.js', import.meta.url));
const entities = { nbsp: ' ', amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', ntilde: 'ñ', Aacute: 'Á', Eacute: 'É', Iacute: 'Í', Oacute: 'Ó', Uacute: 'Ú', Ntilde: 'Ñ', uuml: 'ü', Uuml: 'Ü', mdash: '—', rsquo: '’' };
const decode = (value) => value.replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&([a-zA-Z]+);/g, (entity, name) => entities[name] ?? entity).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
const rows = new Map();
for (const pageLine of lines) {
  const response = await fetch(`https://tmpmurcia.es/linea.asp?requiredlin=${pageLine}`, { headers: { 'User-Agent': 'MurciaBus/1.0 (public TMP timetable index)' } });
  if (!response.ok) throw new Error(`TMP línea ${pageLine}: HTTP ${response.status}`);
  const html = new TextDecoder('windows-1252').decode(await response.arrayBuffer());
  for (const match of html.matchAll(/<a\b[^>]*href=["']([^"']*horario\.asp\?[^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const url = new URL(match[1].replace(/&amp;/g, '&'), 'https://tmpmurcia.es/');
    const line = url.searchParams.get('lin');
    const stop = decode(match[2]);
    if (!line || !stop) continue;
    rows.set(url.href, { line: Number(line), stop, url: url.href });
  }
}
const items = [...rows.values()].sort((a, b) => a.line - b.line || a.stop.localeCompare(b.stop, 'es'));
if (items.length < 500) throw new Error(`Solo se encontraron ${items.length} paradas; mantengo el snapshot anterior.`);
await writeFile(output, `window.TMP_STOPS=${JSON.stringify(items)};\n`, 'utf8');
console.log(`Actualizadas ${items.length} paradas de ${new Set(items.map((x) => x.line)).size} líneas TMP.`);
