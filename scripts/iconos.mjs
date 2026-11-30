/** Genera branding/favicon/ desde la flor oficial. Uso: npm run iconos */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Resvg } from '@resvg/resvg-js';

const flor = readFileSync(new URL('../branding/images/flor-lapacho.svg', import.meta.url), 'utf8');
const salida = new URL('../branding/favicon/', import.meta.url);
mkdirSync(salida, { recursive: true });

/** PNG cuadrado de `lado` px. Con fondo blanco y margen para los íconos de celular. */
function png(lado, conFondo) {
  const margen = conFondo ? Math.round(lado * 0.12) : 0;
  const interior = lado - 2 * margen;
  const imagen = new Resvg(flor, { fitTo: { mode: 'width', value: interior } }).render().asPng();
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${lado}" height="${lado}">` +
    (conFondo ? '<rect width="100%" height="100%" fill="#fff"/>' : '') +
    `<image x="${margen}" y="${margen}" width="${interior}" height="${interior}" href="data:image/png;base64,${imagen.toString('base64')}"/></svg>`;
  return new Resvg(svg).render().asPng();
}

/** Contenedor .ico con imágenes PNG. */
function ico(lados) {
  const imagenes = lados.map((l) => png(l, false));
  const cabecera = Buffer.alloc(6 + 16 * lados.length);
  cabecera.writeUInt16LE(1, 2);
  cabecera.writeUInt16LE(lados.length, 4);
  let desde = cabecera.length;
  lados.forEach((lado, i) => {
    const p = 6 + 16 * i;
    cabecera.writeUInt8(lado, p);
    cabecera.writeUInt8(lado, p + 1);
    cabecera.writeUInt16LE(1, p + 4);
    cabecera.writeUInt16LE(32, p + 6);
    cabecera.writeUInt32LE(imagenes[i].length, p + 8);
    cabecera.writeUInt32LE(desde, p + 12);
    desde += imagenes[i].length;
  });
  return Buffer.concat([cabecera, ...imagenes]);
}

const archivos = {
  'favicon-16x16.png': png(16, false),
  'favicon-32x32.png': png(32, false),
  'apple-touch-icon.png': png(180, true),
  'android-chrome-192x192.png': png(192, true),
  'android-chrome-512x512.png': png(512, true),
  'favicon.ico': ico([16, 32, 48]),
};
for (const [nombre, datos] of Object.entries(archivos)) writeFileSync(new URL(nombre, salida), datos);
console.log('Íconos generados:', Object.keys(archivos).join(', '));
