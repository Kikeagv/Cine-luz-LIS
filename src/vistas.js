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

function plantilla(titulo, contenido) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escaparHtml(titulo)} · Cine Luz</title>
  <link rel="stylesheet" href="/public/estilos.css">
</head>
<body>
  <header class="marquesina">
    <div class="focos" aria-hidden="true"></div>
    <div class="marquesina__interior">
      <a class="logo" href="/">Cine<span>Luz</span></a>
      <nav>
        <a href="/">Cartelera</a>
        <a href="/funciones">Funciones</a>
        <a href="/reservas">Mis reservas</a>
      </nav>
    </div>
    <div class="focos" aria-hidden="true"></div>
  </header>
  <main>
    ${contenido}
  </main>
  <footer>
    <p>Proyecto académico · Lenguajes Interpretados en el Servidor (LIS941) · Universidad Don Bosco</p>
  </footer>
</body>
</html>`;
}

function vistaInicio(peliculas, funcionesPorPelicula) {
  const tarjetas = peliculas.map(p => {
    const funciones = funcionesPorPelicula(p.id);
    const asientos = funciones.reduce((suma, f) => suma + f.asientosDisponibles, 0);
    return `
      <article class="pelicula">
        <div class="pelicula__meta">
          <span class="clasificacion">${p.clasificacion}</span>
          <span>${p.genero}</span>
          <span>${formatearDuracion(p.duracion)}</span>
        </div>
        <h2><a href="/pelicula/${p.id}">${escaparHtml(p.titulo)}</a></h2>
        <p class="sinopsis">${escaparHtml(p.sinopsis)}</p>
        <p class="pelicula__pie">
          <strong>${formatearPrecio(p.precio)}</strong>
          <span class="asientos">${asientos} asientos libres en ${funciones.length} funciones</span>
        </p>
      </article>`;
  }).join('');

  return plantilla('Cartelera', `
    <section class="portada">
      <p class="eyebrow">En cartelera</p>
      <h1>Cuatro películas esta semana</h1>
      <p class="bajada">Reserve sus boletos en línea y preséntese quince minutos antes de la función con el código que aparece en pantalla.</p>
    </section>
    <section class="rejilla">${tarjetas}</section>
  `);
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
        <td>${agotada ? '<span class="etiqueta">Agotada</span>' : `<a href="#reservar" data-funcion="${f.id}">Reservar</a>`}</td>
      </tr>`;
  }).join('');

  const opciones = funciones
    .filter(f => f.asientosDisponibles > 0)
    .map(f => `<option value="${f.id}">${formatearFecha(f.fecha)} · ${f.hora} · ${f.sala}</option>`)
    .join('');

  const formulario = opciones
    ? `
      <form id="reservar" class="formulario" method="POST" action="/reservar">
        <h3>Reservar boletos</h3>
        <label>Función
          <select name="funcionId" required>${opciones}</select>
        </label>
        <label>Nombre completo
          <input type="text" name="nombre" required minlength="3" placeholder="Ana Beatriz Portillo">
        </label>
        <label>Correo electrónico
          <input type="email" name="correo" required placeholder="ana@ejemplo.com">
        </label>
        <label>Boletos
          <input type="number" name="cantidad" value="1" min="1" max="${MAX_BOLETOS}" required>
        </label>
        <button type="submit">Confirmar reserva</button>
      </form>
      <script>
        // Único código que corre en el navegador: al pulsar "Reservar" en una
        // fila de la tabla, deja seleccionada esa función en el formulario.
        document.querySelectorAll('a[data-funcion]').forEach((enlace) => {
          enlace.addEventListener('click', () => {
            document.querySelector('select[name="funcionId"]').value = enlace.dataset.funcion;
          });
        });
      </script>`
    : '<p class="aviso">Todas las funciones de esta película están agotadas.</p>';

  return plantilla(pelicula.titulo, `
    <a class="volver" href="/">Volver a la cartelera</a>
    <section class="detalle">
      <div>
        <div class="pelicula__meta">
          <span class="clasificacion">${pelicula.clasificacion}</span>
          <span>${pelicula.genero}</span>
          <span>${formatearDuracion(pelicula.duracion)}</span>
        </div>
        <h1>${escaparHtml(pelicula.titulo)}</h1>
        <p class="sinopsis">${escaparHtml(pelicula.sinopsis)}</p>
        <p class="precio">${formatearPrecio(pelicula.precio)} por boleto</p>
        <table>
          <thead>
            <tr><th>Fecha</th><th>Hora</th><th>Sala</th><th>Asientos</th><th></th></tr>
          </thead>
          <tbody>${filas}</tbody>
        </table>
      </div>
      ${formulario}
    </section>
  `);
}

function vistaFunciones(funciones, fechas, fechaActiva) {
  const filtros = fechas.map(f => `
    <a class="chip ${f === fechaActiva ? 'chip--activo' : ''}" href="/funciones?fecha=${f}">${formatearFecha(f)}</a>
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
    : '<tr><td colspan="5">No hay funciones programadas para esa fecha.</td></tr>';

  return plantilla('Funciones', `
    <section class="portada">
      <p class="eyebrow">Programación</p>
      <h1>Funciones${fechaActiva ? ` del ${formatearFecha(fechaActiva)}` : ''}</h1>
    </section>
    <div class="chips">
      <a class="chip ${!fechaActiva ? 'chip--activo' : ''}" href="/funciones">Todas</a>
      ${filtros}
    </div>
    <table>
      <thead>
        <tr><th>Película</th><th>Fecha</th><th>Hora</th><th>Sala</th><th>Libres</th></tr>
      </thead>
      <tbody>${filas}</tbody>
    </table>
  `);
}

function vistaReservas(reservas) {
  if (reservas.length === 0) {
    return plantilla('Mis reservas', `
      <section class="portada">
        <p class="eyebrow">Reservas</p>
        <h1>Todavía no hay reservas</h1>
        <p class="bajada">Elija una película en la cartelera para apartar sus boletos.</p>
        <a class="boton" href="/">Ver cartelera</a>
      </section>
    `);
  }

  const boletos = reservas.map(r => `
    <article class="boleto">
      <div class="boleto__cuerpo">
        <p class="eyebrow">${escaparHtml(r.pelicula.titulo)}</p>
        <p class="boleto__dato">${formatearFecha(r.funcion.fecha)} · ${r.funcion.hora} · ${r.funcion.sala}</p>
        <p class="boleto__nombre">${escaparHtml(r.nombre)}</p>
        <p class="boleto__dato">${escaparHtml(r.correo)}</p>
      </div>
      <div class="boleto__talon">
        <p class="codigo">${r.codigo}</p>
        <p class="boleto__dato">${r.cantidad} ${r.cantidad === 1 ? 'boleto' : 'boletos'}</p>
        <p class="total">${formatearPrecio(r.total)}</p>
      </div>
    </article>`).join('');

  const total = reservas.reduce((suma, r) => suma + r.total, 0);

  return plantilla('Mis reservas', `
    <section class="portada">
      <p class="eyebrow">Reservas</p>
      <h1>${reservas.length} ${reservas.length === 1 ? 'reserva registrada' : 'reservas registradas'}</h1>
      <p class="bajada">Total acumulado: <strong>${formatearPrecio(total)}</strong></p>
    </section>
    <section class="boletos">${boletos}</section>
  `);
}

function vistaConfirmacion(reserva, funcion, pelicula) {
  return plantilla('Reserva confirmada', `
    <section class="portada">
      <p class="eyebrow">Reserva confirmada</p>
      <h1>${escaparHtml(pelicula.titulo)}</h1>
      <p class="bajada">${formatearFecha(funcion.fecha)} · ${funcion.hora} · ${funcion.sala}</p>
    </section>
    <article class="boleto boleto--grande">
      <div class="boleto__cuerpo">
        <p class="boleto__nombre">${escaparHtml(reserva.nombre)}</p>
        <p class="boleto__dato">${escaparHtml(reserva.correo)}</p>
        <p class="boleto__dato">${reserva.cantidad} ${reserva.cantidad === 1 ? 'boleto' : 'boletos'} · ${formatearPrecio(reserva.total)}</p>
      </div>
      <div class="boleto__talon">
        <p class="eyebrow">Código</p>
        <p class="codigo">${reserva.codigo}</p>
      </div>
    </article>
    <p class="aviso">Presente este código en taquilla. Quedan ${funcion.asientosDisponibles} asientos en esta función.</p>
    <a class="boton" href="/reservas">Ver todas mis reservas</a>
  `);
}

function vistaError(codigo, titulo, mensaje) {
  return plantilla(titulo, `
    <section class="portada portada--error">
      <p class="eyebrow">Error ${codigo}</p>
      <h1>${escaparHtml(titulo)}</h1>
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
