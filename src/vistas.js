import {
  formatearPrecio,
  formatearDuracion,
  formatearFecha,
  escaparHtml,
  MAX_BOLETOS
} from './utilidades.js';

// Cada vista es una función pura: recibe datos y devuelve una cadena de HTML.
// No hay motor de plantillas porque el desafío pide trabajar con el módulo
// http nativo, así que las plantillas de cadena hacen el trabajo.

function enlaceNav(seccionActiva, clave, href, texto) {
  const actual = seccionActiva === clave ? ' aria-current="page"' : '';
  return `<a href="${href}"${actual}>${texto}</a>`;
}

function plantilla(titulo, contenido, seccionActiva = '') {
  const lucesMarquesina = '<span class="marquesina__luz"></span>'.repeat(24);

  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escaparHtml(titulo)} - Cine Luz</title>
  <link rel="stylesheet" href="/public/estilos.css">
</head>
<body class="pagina pagina--${seccionActiva || 'general'}">
  <header class="marquesina">
    <div class="marquesina__luces" aria-hidden="true">${lucesMarquesina}</div>
    <div class="marquesina__interior">
      <a class="logo" href="/" aria-label="Cine Luz, inicio">
        <span class="logo__texto">Cine<span>Luz</span></span>
      </a>
      <nav class="navegacion" aria-label="Navegación principal">
        ${enlaceNav(seccionActiva, 'cartelera', '/', 'Cartelera')}
        ${enlaceNav(seccionActiva, 'funciones', '/funciones', 'Funciones')}
        ${enlaceNav(seccionActiva, 'reservas', '/reservas', 'Mis reservas')}
      </nav>
    </div>
  </header>
  <main>
    ${contenido}
  </main>
</body>
</html>`;
}

function vistaInicio(peliculas, funcionesPorPelicula) {
  const tarjetas = peliculas.map(p => {
    const funciones = funcionesPorPelicula(p.id);
    const asientos = funciones.reduce((suma, f) => suma + f.asientosDisponibles, 0);
    const nombreFunciones = funciones.length === 1 ? 'función' : 'funciones';

    return `
      <article class="pelicula">
        <a class="pelicula__imagen" href="/pelicula/${p.id}">
          <img src="${p.imagen}" alt="${escaparHtml(p.alt)}" loading="eager" decoding="async">
        </a>
        <div class="pelicula__contenido">
          <div class="pelicula__meta">
            <span class="clasificacion">${p.clasificacion}</span>
            <span>${p.genero}</span>
            <span>${formatearDuracion(p.duracion)}</span>
          </div>
          <h3><a href="/pelicula/${p.id}">${escaparHtml(p.titulo)}</a></h3>
          <p class="sinopsis">${escaparHtml(p.sinopsis)}</p>
          <p class="pelicula__pie">
            <strong>${formatearPrecio(p.precio)}</strong>
            <span class="asientos">${asientos} asientos disponibles en ${funciones.length} ${nombreFunciones}</span>
          </p>
        </div>
      </article>`;
  }).join('');

  return plantilla('Cartelera', `
    <section class="cartelera cartelera--inicio" aria-labelledby="cartelera-title">
      <header class="seccion__cabecera">
        <h1 id="cartelera-title">Películas en cartelera</h1>
      </header>
      <div class="rejilla">${tarjetas}</div>
    </section>
  `, 'cartelera');
}

function vistaDetalle(pelicula, funciones) {
  const filas = funciones.map(f => {
    const agotada = f.asientosDisponibles === 0;
    return `
      <tr class="${agotada ? 'agotada' : ''}">
        <td>${formatearFecha(f.fecha)}</td>
        <td class="dato">${f.hora}</td>
        <td>${f.sala}</td>
        <td class="dato">${f.asientosDisponibles} / ${f.asientosTotales}</td>
        <td>${agotada ? '<span class="etiqueta">Agotada</span>' : `<a class="tabla__accion" href="#reservar" data-funcion="${f.id}">Elegir</a>`}</td>
      </tr>`;
  }).join('');

  const opciones = funciones
    .filter(f => f.asientosDisponibles > 0)
    .map(f => `<option value="${f.id}">${formatearFecha(f.fecha)}, ${f.hora}, ${f.sala}</option>`)
    .join('');

  const formulario = opciones
    ? `
      <form id="reservar" class="formulario" method="POST" action="/reservar" aria-labelledby="formulario-titulo">
        <div class="formulario__cabecera">
          <h2 id="formulario-titulo">Reserve su función</h2>
          <p>Recibirá un código para presentar en taquilla.</p>
        </div>
        <div class="campo">
          <label for="funcionId">Función</label>
          <select id="funcionId" name="funcionId" required>${opciones}</select>
        </div>
        <div class="campo">
          <label for="nombre">Nombre completo</label>
          <input id="nombre" type="text" name="nombre" required minlength="3" placeholder="Ana Beatriz Portillo" autocomplete="name">
        </div>
        <div class="campo">
          <label for="correo">Correo electrónico</label>
          <input id="correo" type="email" name="correo" required placeholder="ana@ejemplo.com" autocomplete="email">
        </div>
        <div class="campo">
          <label for="cantidad">Boletos</label>
          <input id="cantidad" type="number" name="cantidad" value="1" min="1" max="${MAX_BOLETOS}" required>
          <small>Máximo ${MAX_BOLETOS} boletos por reserva.</small>
        </div>
        <button type="submit">Confirmar reserva</button>
      </form>
      <script>
        // Único código que corre en el navegador: al elegir una función en la
        // tabla, deja seleccionada esa función en el formulario.
        document.querySelectorAll('a[data-funcion]').forEach((enlace) => {
          enlace.addEventListener('click', () => {
            document.querySelector('select[name="funcionId"]').value = enlace.dataset.funcion;
          });
        });
        document.querySelector('#reservar').addEventListener('submit', (evento) => {
          const boton = evento.currentTarget.querySelector('button[type="submit"]');
          boton.disabled = true;
          boton.textContent = 'Procesando...';
          evento.currentTarget.setAttribute('aria-busy', 'true');
        });
      </script>`
    : '<p class="aviso">Todas las funciones de esta película están agotadas.</p>';

  return plantilla(pelicula.titulo, `
    <a class="volver" href="/">&larr; Volver a cartelera</a>
    <section class="detalle" aria-labelledby="detalle-titulo">
      <div class="detalle__contenido">
        <div class="detalle__presentacion">
          <figure class="detalle__poster">
            <img src="${pelicula.imagen}" alt="${escaparHtml(pelicula.alt)}" decoding="async">
          </figure>
          <div>
            <div class="pelicula__meta">
              <span class="clasificacion">${pelicula.clasificacion}</span>
              <span>${pelicula.genero}</span>
              <span>${formatearDuracion(pelicula.duracion)}</span>
            </div>
            <h1 id="detalle-titulo">${escaparHtml(pelicula.titulo)}</h1>
            <p class="sinopsis">${escaparHtml(pelicula.sinopsis)}</p>
            <p class="precio">${formatearPrecio(pelicula.precio)} por boleto</p>
          </div>
        </div>
        <section class="funciones-pelicula" aria-labelledby="funciones-titulo">
          <h2 id="funciones-titulo">Horarios disponibles</h2>
          <div class="tabla-scroll">
            <table class="tabla">
              <caption class="visualmente-oculto">Horarios disponibles para ${escaparHtml(pelicula.titulo)}</caption>
              <thead>
                <tr><th scope="col">Fecha</th><th scope="col">Hora</th><th scope="col">Sala</th><th scope="col">Asientos</th><th scope="col">Acción</th></tr>
              </thead>
              <tbody>${filas}</tbody>
            </table>
          </div>
        </section>
      </div>
      ${formulario}
    </section>
  `, 'cartelera');
}

function vistaFunciones(funciones, fechas, fechaActiva) {
  const filtros = fechas.map(f => `
    <a class="chip ${f === fechaActiva ? 'chip--activo' : ''}" href="/funciones?fecha=${f}"${f === fechaActiva ? ' aria-current="page"' : ''}>${formatearFecha(f)}</a>
  `).join('');

  const filas = funciones.length
    ? funciones.map(f => `
      <tr class="${f.asientosDisponibles === 0 ? 'agotada' : ''}">
        <td><a href="/pelicula/${f.pelicula.id}">${escaparHtml(f.pelicula.titulo)}</a></td>
        <td>${formatearFecha(f.fecha)}</td>
        <td class="dato">${f.hora}</td>
        <td>${f.sala}</td>
        <td class="dato">${f.asientosDisponibles}</td>
      </tr>`).join('')
    : '<tr><td colspan="5" class="tabla__vacio">No hay funciones programadas para esa fecha.</td></tr>';

  return plantilla('Funciones', `
    <section class="pagina-cabecera" aria-labelledby="funciones-pagina-titulo">
      <h1 id="funciones-pagina-titulo">Funciones</h1>
    </section>
    <nav class="filtros" aria-label="Filtrar funciones por fecha">
      <a class="chip ${!fechaActiva ? 'chip--activo' : ''}" href="/funciones"${!fechaActiva ? ' aria-current="page"' : ''}>Todas</a>
      ${filtros}
    </nav>
    <div class="tabla-panel">
      <div class="tabla-scroll">
        <table class="tabla">
          <caption class="visualmente-oculto">Todas las funciones programadas</caption>
          <thead>
            <tr><th scope="col">Película</th><th scope="col">Fecha</th><th scope="col">Hora</th><th scope="col">Sala</th><th scope="col">Libres</th></tr>
          </thead>
          <tbody>${filas}</tbody>
        </table>
      </div>
    </div>
  `, 'funciones');
}

function vistaReservas(reservas) {
  if (reservas.length === 0) {
    return plantilla('Mis reservas', `
      <section class="estado-vacio" aria-labelledby="reservas-vacias-titulo">
        <div class="pagina-cabecera">
          <h1 id="reservas-vacias-titulo">Todavía no hay reservas</h1>
        </div>
        <a class="boton" href="/">Ver cartelera</a>
      </section>
    `, 'reservas');
  }

  const boletos = reservas.map(r => `
    <article class="boleto">
      <div class="boleto__poster">
        <img src="${r.pelicula.imagen}" alt="${escaparHtml(r.pelicula.alt)}" loading="lazy" decoding="async">
      </div>
      <div class="boleto__cuerpo">
        <p class="boleto__pelicula">${escaparHtml(r.pelicula.titulo)}</p>
        <p class="boleto__dato">${formatearFecha(r.funcion.fecha)}, ${r.funcion.hora}, ${r.funcion.sala}</p>
        <p class="boleto__nombre">${escaparHtml(r.nombre)}</p>
        <p class="boleto__dato">${escaparHtml(r.correo)}</p>
      </div>
      <div class="boleto__talon">
        <p class="boleto__clave">Código</p>
        <p class="codigo">${r.codigo}</p>
        <p class="boleto__dato">${r.cantidad} ${r.cantidad === 1 ? 'boleto' : 'boletos'}</p>
        <p class="total">${formatearPrecio(r.total)}</p>
      </div>
    </article>`).join('');

  return plantilla('Mis reservas', `
    <section class="pagina-cabecera" aria-labelledby="reservas-titulo">
      <h1 id="reservas-titulo">Reservas</h1>
    </section>
    <section class="boletos" aria-label="Boletos reservados">${boletos}</section>
  `, 'reservas');
}

function vistaConfirmacion(reserva, funcion, pelicula) {
  return plantilla('Reserva confirmada', `
    <section class="pagina-cabecera" aria-labelledby="confirmacion-titulo">
      <h1 id="confirmacion-titulo">Su boleto está listo.</h1>
      <p class="bajada">${formatearFecha(funcion.fecha)}, ${funcion.hora}, ${funcion.sala}</p>
    </section>
    <article class="boleto boleto--grande">
      <div class="boleto__poster">
        <img src="${pelicula.imagen}" alt="${escaparHtml(pelicula.alt)}" decoding="async">
      </div>
      <div class="boleto__cuerpo">
        <p class="boleto__pelicula">${escaparHtml(pelicula.titulo)}</p>
        <p class="boleto__nombre">${escaparHtml(reserva.nombre)}</p>
        <p class="boleto__dato">${escaparHtml(reserva.correo)}</p>
        <p class="boleto__dato">${reserva.cantidad} ${reserva.cantidad === 1 ? 'boleto' : 'boletos'}, ${formatearPrecio(reserva.total)}</p>
      </div>
      <div class="boleto__talon">
        <p class="boleto__clave">Código</p>
        <p class="codigo">${reserva.codigo}</p>
      </div>
    </article>
    <a class="boton" href="/reservas">Mis reservas</a>
  `, 'reservas');
}

function vistaError(codigo, titulo, mensaje) {
  return plantilla(titulo, `
    <section class="pagina-cabecera portada--error" aria-labelledby="error-titulo" role="alert">
      <p class="eyebrow">Error ${codigo}</p>
      <h1 id="error-titulo">${escaparHtml(titulo)}</h1>
      <p class="bajada">${escaparHtml(mensaje)}</p>
      <a class="boton" href="/">Volver a la cartelera</a>
    </section>
  `);
}

export {
  vistaInicio,
  vistaDetalle,
  vistaFunciones,
  vistaReservas,
  vistaConfirmacion,
  vistaError
};
