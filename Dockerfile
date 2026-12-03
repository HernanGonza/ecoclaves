# Vaultwarden oficial con el nombre del sistema. El resto del tema se monta desde branding/ (docker-compose.yml).
# Versión fija: branding/admin/base.hbs y el tema dependen de ella (ver branding/README.md).
FROM vaultwarden/server:1.37.5
# El título lo fija el código de la pantalla web: se reemplaza acá, y se carga el botón de claro/oscuro
# (branding/js/tema.js). Se agregan título y descripción para la vista previa al compartir el enlace
# (WhatsApp y similares leen el HTML sin ejecutar nada). Si el texto deja de existir, la construcción falla.
ENV DESCRIPCION="Gestor de claves del Ministerio de Ecología y Recursos Naturales Renovables de Misiones."
RUN set -e; cd /web-vault; \
    sed -i 's/Vaultwarden Web/ECOclaves/g' index.html *.json app/main.*.js; \
    sed -i 's#<meta name="viewport" content="width=1010"/>#<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"/>#' index.html; \
    sed -i 's#</head>#<script defer src="ministerio/tema.js"></script></head>#' index.html; \
    sed -i "s#<title page-title>ECOclaves</title>#&<meta name=\"description\" content=\"$DESCRIPCION\"/><meta property=\"og:title\" content=\"ECOclaves\"/><meta property=\"og:description\" content=\"$DESCRIPCION\"/><meta property=\"og:type\" content=\"website\"/>#" index.html; \
    grep -q ECOclaves index.html; grep -q ECOclaves app/main.*.js; grep -q ministerio/tema.js index.html; grep -q 'width=device-width' index.html; grep -q 'og:description' index.html
