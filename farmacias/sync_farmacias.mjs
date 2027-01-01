import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const source = 'https://guardias.cofrm.com/api/pharmacies';
const response = await fetch(source, { headers: { Accept: 'application/json', 'User-Agent': 'Achoapp/1.0 (consulta de datos públicos COFRM)' } });
if (!response.ok) throw new Error(`La API pública del COFRM respondió HTTP ${response.status}.`);
const sourceItems = await response.json();
if (!Array.isArray(sourceItems) || !sourceItems.length) throw new Error('La API pública del COFRM no devolvió farmacias.');

const items = sourceItems.map(item => ({
  id: item.id,
  numero: String(item.pharmacyNumber || ''),
  nombre: String(item.name || '').trim(),
  direccion: String(item.address || '').trim(),
  municipio: String(item.municipality || '').replace(/^\d+\s*-\s*/, '').trim(),
  pedania: String(item.town || '').trim(),
  telefono: String(item.phone || '').trim(),
  horarioHoy: String(item.currentDaySchedule || '').trim(),
  guardiaHoy: Boolean(item.isOnCallRotation),
  guardiaAyer: Boolean(item.isYesterdayOnCallRotation)
})).filter(item => item.nombre && item.municipio);

const payload = { source, updatedAt: new Date().toISOString(), items };
await writeFile(fileURLToPath(new URL('./farmacias.json', import.meta.url)), `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
console.log(`Actualizadas ${items.length} farmacias desde la API pública del COFRM.`);
