# Vaultwarden oficial con el nombre del sistema. El resto del tema se monta desde branding/ (docker-compose.yml).
# Versión fija: branding/admin/base.hbs y el tema dependen de ella (ver branding/README.md).
FROM vaultwarden/server:1.37.5
# El título lo fija el código de la pantalla web: se reemplaza acá, y se carga el botón de claro/oscuro
# (branding/js/tema.js). Si el texto deja de existir, la construcción falla.
RUN set -e; cd /web-vault; \
    sed -i 's/Vaultwarden Web/ECOclaves/g' index.html *.json app/main.*.js; \
    sed -i 's#</head>#<script defer src="ministerio/tema.js"></script></head>#' index.html; \
    grep -q ECOclaves index.html; grep -q ECOclaves app/main.*.js; grep -q ministerio/tema.js index.html
