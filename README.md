# ECOclaves

Gestor de contraseñas del Ministerio de Ecología y Recursos Naturales Renovables de Misiones. Es [Vaultwarden](https://github.com/dani-garcia/vaultwarden) (compatible con Bitwarden) con la identidad visual del Ministerio: verdes institucionales, Oak Sans, flor del Lapacho, botones en píldora y modo claro y oscuro.

Producción: <https://ecoclaves.ecologia.misiones.gob.ar>

Cada persona arma su **clave maestra**; nadie más la conoce y no se puede recuperar. Se usa desde el navegador, la extensión y las aplicaciones de Bitwarden.

## Qué incluye este repositorio

No se modifica Vaultwarden: se parte de la imagen oficial y se le monta el tema.

| Ruta | Qué es |
| --- | --- |
| `docker-compose.yml` | Vaultwarden con el tema montado, más un Caddy interno |
| `Dockerfile` | Imagen oficial con el nombre ECOclaves, `tema.js` y el viewport para celular |
| `Caddyfile.interno` | Proxy HTTP interno; `/admin` solo desde las redes internas |
| `branding/` | Tema: CSS, JavaScript, fuentes, imágenes, favicon y traducciones al español |
| `scripts/` | Entorno de desarrollo local sin Docker y generador de íconos |
| `deploy/entorno-produccion.example` | Ejemplo del `.env` de producción |

Más detalle del tema en [`branding/README.md`](branding/README.md).

## Desarrollo local

Requisitos: Node 22. Linux x86_64.

```bash
npm install
npm run dev        # https://localhost:5180 (aceptar el certificado de desarrollo)
npm run dev:reset  # borra los datos de prueba
npm run iconos     # regenera el favicon desde la flor
```

Baja el Vaultwarden oficial desde su imagen y lo ejecuta con datos propios en `.dev/`. Los cambios en `branding/` se ven al recargar con Ctrl+Shift+R.

## Despliegue

```bash
cp deploy/entorno-produccion.example .env && chmod 600 .env   # completar valores
docker compose -f docker-compose.yml up -d --build
```

| Variable | Valor |
| --- | --- |
| `DOMAIN` | Dirección pública (https) |
| `SIGNUPS_ALLOWED`, `INVITATIONS_ALLOWED` | `false`: el alta de cuentas se habilita solo cuando hay que sumar a alguien |
| `ADMIN_REDES` | Redes desde las que se abre `/admin` |
| `ADMIN_TOKEN` | Hash Argon2, nunca en texto plano: `docker compose exec -it vaultwarden /vaultwarden hash` |

Actualizar el tema o la configuración:

```bash
git pull
docker compose -f docker-compose.yml up -d --build --force-recreate vaultwarden
```

`--force-recreate` es necesario: Vaultwarden guarda el CSS al arrancar y los favicon son montajes de archivo. Para actualizar Vaultwarden en sí, `docker compose -f docker-compose.yml build --pull` antes del `up`.

## Copias de seguridad

Todo el estado está en `./vw-data`. Las bóvedas están cifradas con la clave maestra de cada persona: sin ella, ni la copia ni el administrador pueden leerlas.

## Seguridad

- HTTPS lo termina el proxy del Ministerio; el Caddy interno solo sirve HTTP.
- `/admin` responde 404 fuera de `ADMIN_REDES`. Depende de que el proxy informe la IP real del cliente (`option forwardfor`).
- Los archivos de idioma se sirven sin caché para que los cambios de textos se vean.

## Documentación

La documentación operativa está en la ECOwiki, en *Desarrollo y Sistemas → ECOclaves*.

## Licencias

Vaultwarden es AGPL-3.0. Las fuentes Oak Sans se distribuyen bajo licencia OFL (`branding/fonts`).
