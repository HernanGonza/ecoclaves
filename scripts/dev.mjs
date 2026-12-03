/**
 * Vaultwarden local sin Docker: baja el binario y la pantalla web de la imagen oficial (variante alpine, binario
 * estático), les aplica el tema igual que docker-compose.yml y el Dockerfile, y lo ejecuta con datos en .dev/.
 */
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const DEV = join(RAIZ, '.dev');
const IMAGEN = join(DEV, 'imagen');
const WEB = join(DEV, 'web-vault');
const DATOS = join(DEV, 'data');
const PUERTO = process.env.PUERTO ?? '5180';
const REPO = 'vaultwarden/server';
const ETIQUETA = process.env.ECOCLAVES_ETIQUETA ?? '1.37.5-alpine'; // la misma versión que el Dockerfile

if (process.platform !== 'linux' || process.arch !== 'x64') {
  console.error('npm run dev de ECOclaves necesita Linux x86_64.');
  process.exit(1);
}
if (process.argv.includes('--reset')) rmSync(DATOS, { recursive: true, force: true });

async function pedir(url, encabezados) {
  const r = await fetch(url, { headers: encabezados });
  if (!r.ok) throw new Error(`${r.status} al pedir ${url}`);
  return r;
}

async function bajarImagen() {
  console.log(`Descargando ${REPO}:${ETIQUETA} (solo la primera vez)…`);
  const { token } = await (
    await pedir(`https://auth.docker.io/token?service=registry.docker.io&scope=repository:${REPO}:pull`)
  ).json();
  const tipos = [
    'application/vnd.oci.image.index.v1+json',
    'application/vnd.docker.distribution.manifest.list.v2+json',
    'application/vnd.oci.image.manifest.v1+json',
    'application/vnd.docker.distribution.manifest.v2+json',
  ].join(', ');
  const auth = { authorization: `Bearer ${token}` };
  const base = `https://registry-1.docker.io/v2/${REPO}`;
  const manifiesto = async (ref) => (await pedir(`${base}/manifests/${ref}`, { ...auth, accept: tipos })).json();
  let m = await manifiesto(ETIQUETA);
  if (m.manifests) {
    m = await manifiesto(m.manifests.find((x) => x.platform.os === 'linux' && x.platform.architecture === 'amd64').digest);
  }
  const temporal = join(DEV, 'descarga');
  const raiz = join(temporal, 'raiz');
  rmSync(temporal, { recursive: true, force: true });
  mkdirSync(raiz, { recursive: true });
  for (const [i, capa] of m.layers.entries()) {
    const datos = Buffer.from(await (await pedir(`${base}/blobs/${capa.digest}`, auth)).arrayBuffer());
    if (`sha256:${createHash('sha256').update(datos).digest('hex')}` !== capa.digest) {
      throw new Error('La descarga no coincide con su suma de verificación.');
    }
    const archivo = join(temporal, `capa${i}`);
    writeFileSync(archivo, datos);
    // Solo interesan el binario y la pantalla web; tar falla en las capas que no los tienen.
    spawnSync('tar', ['-xf', archivo, '-C', raiz, '--wildcards', 'vaultwarden', 'web-vault'], { stdio: 'ignore' });
  }
  if (!existsSync(join(raiz, 'vaultwarden')) || !existsSync(join(raiz, 'web-vault', 'index.html'))) {
    throw new Error('La imagen no tiene el binario o la pantalla web donde se esperaban.');
  }
  rmSync(IMAGEN, { recursive: true, force: true });
  cpSync(raiz, IMAGEN, { recursive: true });
  rmSync(temporal, { recursive: true, force: true });
}

/** Copia sobre la pantalla web los mismos montajes de branding/ que declara docker-compose.yml. */
function aplicarTema() {
  const compose = readFileSync(join(RAIZ, 'docker-compose.yml'), 'utf8');
  for (const [, origen, destino] of compose.matchAll(/^\s*- \.\/(branding\/[^:]+):([^:\s]+):ro$/gm)) {
    const final = destino.replace(/^\/web-vault/, WEB).replace(/^\/data/, DATOS);
    mkdirSync(dirname(final), { recursive: true });
    cpSync(join(RAIZ, origen), final, { recursive: true });
  }
}

/** Lo mismo que hace el Dockerfile. */
function ponerNombre() {
  const archivos = [
    'index.html',
    ...readdirSync(WEB).filter((f) => f.endsWith('.json')),
    ...readdirSync(join(WEB, 'app')).filter((f) => /^main\..*\.js$/.test(f)).map((f) => join('app', f)),
  ];
  for (const f of archivos) {
    const ruta = join(WEB, f);
    const texto = readFileSync(ruta, 'utf8')
      .replaceAll('Vaultwarden Web', 'ECOclaves')
      .replace('<meta name="viewport" content="width=1010"/>', '<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/>')
      .replace('</head>', f === 'index.html' ? '<script defer src="ministerio/tema.js"></script></head>' : '</head>');
    writeFileSync(ruta, texto);
  }
}

if (!existsSync(join(IMAGEN, 'vaultwarden'))) await bajarImagen();
rmSync(WEB, { recursive: true, force: true });
cpSync(join(IMAGEN, 'web-vault'), WEB, { recursive: true });
mkdirSync(DATOS, { recursive: true });
ponerNombre();
aplicarTema();

// Se revisan las fechas de los archivos: el aviso de cambios del sistema (fs.watch) pierde ediciones en Linux.
const huella = () =>
  readdirSync(join(RAIZ, 'branding'), { recursive: true })
    .map((f) => `${f}:${statSync(join(RAIZ, 'branding', f)).mtimeMs}`)
    .join('|');
let anterior = huella();
setInterval(() => {
  try {
    const actual = huella();
    if (actual === anterior) return;
    aplicarTema();
    anterior = actual;
    console.log('Tema actualizado: recargue con Ctrl+Shift+R.');
  } catch {
    /* un editor está reemplazando el archivo: se reintenta en la próxima vuelta */
  }
}, 800).unref();

// La pantalla web rechaza HTTP: certificado propio, solo para desarrollo.
const CERT = join(DEV, 'cert.pem');
const CLAVE = join(DEV, 'cert.key');
if (!existsSync(CERT) || !existsSync(CLAVE)) {
  const r = spawnSync(
    'openssl',
    ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '825', '-subj', '/CN=localhost',
      '-addext', 'subjectAltName=DNS:localhost,IP:127.0.0.1', '-keyout', CLAVE, '-out', CERT],
    { stdio: 'ignore' },
  );
  if (r.status !== 0) throw new Error('No se pudo crear el certificado de desarrollo (¿está instalado openssl?).');
}

console.log(`ECOclaves de desarrollo: https://localhost:${PUERTO}  (cuentas de prueba, datos en .dev/data)`);
console.log('El navegador avisa que el certificado no es de confianza: es el de desarrollo, aceptarlo una vez.');
const servidor = spawn(join(IMAGEN, 'vaultwarden'), {
  cwd: DEV,
  stdio: 'inherit',
  // Entorno mínimo: nunca hereda el .env de producción ni sus secretos.
  env: {
    PATH: process.env.PATH,
    DATA_FOLDER: DATOS,
    WEB_VAULT_FOLDER: WEB,
    TEMPLATES_FOLDER: join(DATOS, 'templates'),
    RELOAD_TEMPLATES: 'true',
    ROCKET_ADDRESS: '127.0.0.1',
    ROCKET_PORT: PUERTO,
    ROCKET_TLS: `{certs="${CERT}",key="${CLAVE}"}`,
    DOMAIN: `https://localhost:${PUERTO}`,
    SIGNUPS_ALLOWED: 'true',
    // Clave del panel /admin solo para probar en esta computadora.
    ADMIN_TOKEN: 'admin-local-de-prueba',
    LOG_LEVEL: 'warn',
  },
});
servidor.on('exit', (codigo) => process.exit(codigo ?? 0));
for (const senal of ['SIGINT', 'SIGTERM']) process.on(senal, () => servidor.kill(senal));
