# Tema del Ministerio para Vaultwarden

Mismo lenguaje visual que la Wiki (Brandbook 2024): verdes institucionales, beige, rosa del lapacho, Oak Sans,
botones en píldora. Funciona en tema claro y oscuro.

| Carpeta | Qué es | Dónde se monta en el contenedor |
|---|---|---|
| `scss/user.vaultwarden.scss.hbs` | El CSS. Vaultwarden lo mezcla en su `/css/vaultwarden.css` (mecanismo oficial, no toca la imagen). | `/data/templates/scss` |
| `js/tema.js` | Botón de claro/oscuro y franja de la pantalla de ingreso. Lo carga el `Dockerfile` en `index.html`. | `/web-vault/ministerio` |
| `fonts/` | Oak Sans (licencia OFL, ver `OFL.txt`). | `/web-vault/fonts/ministerio` |
| `images/flor-lapacho.svg` | Logo (flor oficial, la misma de EcoSoporte). | `/web-vault/images/ministerio` |
| `favicon/` | Favicon, apple-touch, íconos android. Reemplazan los de Vaultwarden. | archivo por archivo, ver `docker-compose.yml` |
| `locales/es/messages.json` | Español del front con "caja fuerte" cambiado por "gestor de claves". También traduce los textos que Bitwarden dejó en inglés (`tools/traducciones-es.json`). Se genera con `tools/generar-locale-es.py` (el comando está en el encabezado del script) y hay que regenerarlo al actualizar Vaultwarden. | `/web-vault/locales/es/messages.json` |
| `../scripts/iconos.mjs` | Regenera `favicon/` desde la flor (`npm run iconos`). | — |

## Probar en local

```bash
npm install
npm run dev      # https://localhost:5180 (aceptar el certificado de desarrollo)
```

La primera vez baja el Vaultwarden oficial (binario y pantalla web) desde su imagen y lo ejecuta sin Docker, con
datos propios en `.dev/` (Linux x86_64). Permite registrar una cuenta de prueba. Los cambios en `branding/` se
aplican al recargar el navegador con Ctrl+Shift+R. `npm run dev:reset` borra los datos de prueba; para actualizar
la versión, borrar `.dev/imagen`.

## Aplicar cambios en el servidor

```bash
cd ~/EcoClaves
git pull
docker compose -f docker-compose.yml up -d --build --force-recreate vaultwarden
```

`--force-recreate` hace falta: Vaultwarden cachea el CSS al arrancar y los favicon son montajes de archivo.
Para actualizar Vaultwarden: `docker compose -f docker-compose.yml build --pull` antes del `up`.
Después, en el navegador, Ctrl+Shift+R.

## Cómo se diseña

El front de Bitwarden pinta todo con variables CSS: tríos RGB (`--color-primary-600: 62 108 81`) y paletas hex
(`--color-gray-*`, `--color-brand-*`). Casi todo el rediseño es reasignar esas variables en `:root` / `.theme_light`
y `.theme_dark`. Los retoques de forma (píldoras, esquinas) y el logo están al final del archivo.

Reglas del archivo: es SCSS compilado por Vaultwarden (`grass`), así que un error de sintaxis hace que Vaultwarden
ignore el archivo y muestre el tema original (avisa en `docker logs ecoclaves-app`). No usar `{{` (Handlebars).

## Limitaciones

- El título de la pestaña ("ECOclaves") lo reemplaza el `Dockerfile` al construir la imagen; si una versión nueva
  cambia ese texto, la construcción falla para avisar. El color `theme-color` del `index.html` sigue siendo el original.
- Si se actualiza Vaultwarden y cambia el front, algún selector fino (logo, ilustración) podría necesitar ajuste.

## Panel de administración (/admin)

`admin/base.hbs` es una copia de la plantilla de Vaultwarden 1.37.5 con la marca (cabecera, colores y pie). La versión
está fijada en `Dockerfile` y en `scripts/dev.mjs`. Al cambiarla, abrir `/admin` y comprobar que cargue; si falla, comparar con la plantilla de
esa versión o quitar el montaje `./branding/admin` de `docker-compose.yml`.
