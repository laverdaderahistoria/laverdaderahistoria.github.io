import { writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const apiKey = process.env.AEMET_API_KEY;
if (!apiKey) throw new Error('Falta el secreto AEMET_API_KEY en GitHub Actions.');

const endpoint = `https://opendata.aemet.es/opendata/api/prediccion/especifica/municipio/diaria/30030?api_key=${encodeURIComponent(apiKey)}`;
const metadataResponse = await fetch(endpoint, { headers: { Accept: 'application/json' } });
if (!metadataResponse.ok) throw new Error(`AEMET respondió HTTP ${metadataResponse.status} al solicitar la predicción.`);
const metadata = await metadataResponse.json();
if (!metadata.datos) throw new Error(`AEMET no devolvió el enlace de datos: ${metadata.descripcion || 'respuesta incompleta'}`);

const dataResponse = await fetch(metadata.datos, { headers: { Accept: 'application/json' } });
if (!dataResponse.ok) throw new Error(`No se pudo descargar la predicción de AEMET: HTTP ${dataResponse.status}.`);
const predictions = await dataResponse.json();
const day = predictions?.[0]?.prediccion?.dia?.[0];
if (!day) throw new Error('AEMET devolvió un formato de predicción no reconocido.');

const numeric = value => {
  if (value === undefined || value === null || value === '') return null;
  const parsed = Number(String(value).replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
};
const cielo = (day.estadoCielo || []).find(item => item.descripcion) || {};
const rainValues = (day.probPrecipitacion || []).map(item => numeric(item.value)).filter(value => value !== null);
const dateLabel = day.fecha ? new Date(`${day.fecha}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
const payload = {
  source: 'AEMET OpenData',
  municipality: 'Murcia (30030)',
  updatedAt: new Date().toISOString(),
  forecast: {
    date: day.fecha || '',
    dateLabel: dateLabel ? `${dateLabel[0].toLocaleUpperCase('es-ES')}${dateLabel.slice(1)}` : 'Predicción diaria',
    description: cielo.descripcion || 'Predicción diaria de AEMET',
    symbol: cielo.value || '',
    min: numeric(day.temperatura?.minima),
    max: numeric(day.temperatura?.maxima),
    rain: rainValues.length ? Math.max(...rainValues) : null
  }
};

const output = fileURLToPath(new URL('./aemet-weather.json', import.meta.url));
await writeFile(output, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
console.log(`Predicción AEMET actualizada para Murcia (${payload.forecast.dateLabel}).`);
