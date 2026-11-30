// Detalles de apariencia comunes a los sistemas Eco: botón de claro/oscuro y franja del ingreso. No lee ni toca
// datos de la cuenta. La elección de tema se guarda donde la lee el propio front (global_theming_selection) y no toca ningún otro dato.
(() => {
  const CLAVE = 'global_theming_selection';
  const raiz = document.documentElement;
  const SOL =
    '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.07-17.07 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>';
  const LUNA = '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>';
  // Dónde se ubica: junto al menú de la cuenta, o en el encabezado de la pantalla de ingreso.
  const LUGARES = [
    ['app-header app-account-menu', 'beforebegin'],
    ['app-header product-switcher', 'beforebegin'],
    ['bit-landing-header header', 'beforeend'],
  ];

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.id = 'eco-tema';
  const oscuro = () => raiz.classList.contains('theme_dark');

  function dibujar() {
    const texto = oscuro() ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro';
    boton.setAttribute('aria-label', texto);
    boton.title = texto;
    boton.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${oscuro() ? SOL : LUNA}</svg>`;
  }

  boton.addEventListener('click', () => {
    const tema = oscuro() ? 'light' : 'dark';
    try {
      localStorage.setItem(CLAVE, JSON.stringify(tema));
    } catch {
      /* modo privado: vale hasta recargar */
    }
    raiz.classList.remove('theme_light', 'theme_dark');
    raiz.classList.add(`theme_${tema}`);
  });

  function ubicar() {
    for (const [selector, posicion] of LUGARES) {
      const ancla = document.querySelector(selector);
      if (!ancla) continue;
      const vecino = posicion === 'beforebegin' ? ancla.previousElementSibling : ancla.lastElementChild;
      if (vecino !== boton) ancla.insertAdjacentElement(posicion, boton);
      boton.classList.remove('eco-tema-suelto');
      return;
    }
    if (boton.parentElement !== document.body) document.body.append(boton);
    boton.classList.add('eco-tema-suelto');
  }

  // Franja institucional de la pantalla de ingreso, igual a la de los otros sistemas.
  const panel = document.createElement('aside');
  panel.id = 'eco-panel';
  panel.setAttribute('aria-hidden', 'true');
  panel.innerHTML =
    '<img src="images/ministerio/flor-lapacho.svg" alt="">' +
    '<div><p>Ecología Misiones · ECOclaves</p>' +
    '<strong>Las claves del <em>Ministerio</em>, en un lugar seguro.</strong>' +
    '<small>Contraseñas compartidas de los equipos de trabajo.</small></div>';

  function ubicarPanel() {
    const enIngreso = Boolean(document.querySelector('bit-landing-layout'));
    if (enIngreso && !panel.isConnected) document.body.append(panel);
    if (!enIngreso && panel.isConnected) panel.remove();
  }

  new MutationObserver(dibujar).observe(raiz, { attributes: true, attributeFilter: ['class'] });
  // Pie común de los sistemas Eco, al final del contenido (en el ingreso no va).
  const pie = document.createElement('footer');
  pie.id = 'eco-pie';
  pie.innerHTML =
    '<p><strong>ECOclaves</strong> · Ministerio de Ecología y Recursos Naturales Renovables de Misiones</p>' +
    '<img src="images/ministerio/misiones.svg" alt="Misiones, Gobierno de la Provincia">';

  function ubicarPie() {
    const contenido = document.querySelector('bit-layout main');
    if (contenido && contenido.lastElementChild !== pie) contenido.append(pie);
  }

  // Si se llega con el correo en la dirección (tarjeta de ECOportal), se pasa directo a la contraseña maestra.
  // Una sola vez: así se puede volver atrás para usar otra cuenta. Aquí nunca se completa ninguna contraseña.
  const correoPedido = () => new URLSearchParams(location.hash.split('?')[1] || '').get('email');
  let reloj;

  function avanzar() {
    clearInterval(reloj);
    const correo = correoPedido();
    if (!correo || !location.hash.startsWith('#/login?')) return;
    let intentos = 0;
    // La pantalla completa el campo después de dibujarlo: se espera unos segundos a que esté.
    reloj = setInterval(() => {
      const campo = document.querySelector('[data-testid="login-email-input"]');
      // El primer botón visible del formulario es "Continuar".
      const boton = [...(campo?.closest('form')?.querySelectorAll('button') ?? [])].find((b) => b.offsetParent);
      const listo = boton && campo.value === correo;
      if (listo) boton.click();
      if (listo || ++intentos > 40) clearInterval(reloj);
    }, 250);
  }
  window.addEventListener('hashchange', avanzar);

  new MutationObserver(() => {
    ubicarPie();
    ubicar();
    ubicarPanel();
  }).observe(document.body, { childList: true, subtree: true });
  dibujar();
  ubicar();
  ubicarPanel();
  ubicarPie();
  avanzar();
})();
