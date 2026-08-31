import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { Cartelera } from './src/cartelera.js';
import {
  vistaInicio,
  vistaDetalle,
  vistaFunciones,
  vistaReservas,
  vistaConfirmacion,
  vistaError
} from './src/vistas.js';

// ---------------------------------------------------------------------------
// Variables de configuración
// ---------------------------------------------------------------------------
// process.env entrega cadenas, por eso el puerto pasa por Number().
const PUERTO = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || 'localhost';
const RAIZ = path.dirname(new URL(import.meta.url).pathname);

const cartelera = new Cartelera();

// Guarda el último error emitido para poder mostrarlo en la respuesta HTTP.
// El oyente de 'error' se registra más abajo.
let ultimoError = null;

// ---------------------------------------------------------------------------
// Oyentes de eventos
// ---------------------------------------------------------------------------
// La Cartelera no sabe que existe un servidor HTTP: solo emite avisos.
// Estas tres funciones son las que reaccionan a esos avisos.

cartelera.on('reservaCreada', (reserva, funcion, pelicula) => {
  console.log(
    `[reserva] ${reserva.codigo}, ${pelicula.titulo}, ${funcion.fecha} ${funcion.hora}, ` +
    `${reserva.cantidad} boleto(s) a nombre de ${reserva.nombre}`
  );
});

cartelera.on('funcionAgotada', (funcion, pelicula) => {
  console.warn(`[agotada] ${pelicula.titulo} - ${funcion.sala}, ${funcion.fecha} ${funcion.hora} se quedó sin asientos.`);
});

// Sin este oyente, cualquier emisión de 'error' terminaría el proceso.
// Es el comportamiento por defecto de EventEmitter y conviene demostrarlo
// en la defensa comentando esta línea.
cartelera.on('error', (err) => {
  ultimoError = err.message;
  console.error(`[rechazada] ${err.message}`);
});

// ---------------------------------------------------------------------------
// Funciones auxiliares del servidor
// ---------------------------------------------------------------------------

function responderHtml(res, codigo, html) {
  res.writeHead(codigo, { 'Content-Type': 'text/html; charset=utf-8' });
  res.end(html);
}

// Lee el cuerpo de una petición POST por fragmentos y lo convierte en objeto.
// El cuerpo llega como flujo, así que se acumula en el evento 'data' y se
// procesa en 'end'.
function leerCuerpo(req) {
  return new Promise((resolve, reject) => {
    let cuerpo = '';
    req.on('data', (fragmento) => {
      cuerpo += fragmento;
      // Corta cuerpos exageradamente grandes en lugar de agotar la memoria.
      if (cuerpo.length > 1e6) {
        req.destroy();
        reject(new Error('El cuerpo de la petición es demasiado grande.'));
      }
    });
    req.on('end', () => resolve(Object.fromEntries(new URLSearchParams(cuerpo))));
    req.on('error', reject);
  });
}

// Compara un patrón de ruta con la ruta solicitada. Devuelve los parámetros
// dinámicos si coinciden, o null si no. Por ejemplo, '/pelicula/:id' contra
// '/pelicula/3' devuelve { id: '3' }.
function emparejar(patron, ruta) {
  const partesPatron = patron.split('/').filter(Boolean);
  const partesRuta = ruta.split('/').filter(Boolean);

  if (partesPatron.length !== partesRuta.length) return null;

  const parametros = {};
  for (let i = 0; i < partesPatron.length; i++) {
    if (partesPatron[i].startsWith(':')) {
      parametros[partesPatron[i].slice(1)] = decodeURIComponent(partesRuta[i]);
    } else if (partesPatron[i] !== partesRuta[i]) {
      return null;
    }
  }
  return parametros;
}

const TIPOS_MIME = {
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml'
};

// Sirve archivos de la carpeta /public. path.normalize evita que alguien
// pida algo como /public/../server.js y se lleve el código fuente.
async function servirEstatico(res, ruta) {
  const relativa = path.normalize(ruta).replace(/^(\.\.[/\\])+/, '');
  const archivo = path.join(RAIZ, relativa);

  if (!archivo.startsWith(path.join(RAIZ, 'public'))) {
    responderHtml(res, 403, vistaError(403, 'Acceso denegado', 'Esa ruta no está permitida.'));
    return;
  }

  try {
    const contenido = await fs.readFile(archivo);
    res.writeHead(200, { 'Content-Type': TIPOS_MIME[path.extname(archivo)] || 'application/octet-stream' });
    res.end(contenido);
  } catch {
    responderHtml(res, 404, vistaError(404, 'Archivo no encontrado', 'El recurso solicitado no existe.'));
  }
}

// ---------------------------------------------------------------------------
// Manejadores de ruta
// ---------------------------------------------------------------------------

function inicio(req, res) {
  responderHtml(res, 200, vistaInicio(
    cartelera.listarPeliculas(),
    (id) => cartelera.funcionesDePelicula(id)
  ));
}

function detallePelicula(req, res, { parametros }) {
  const pelicula = cartelera.buscarPelicula(parametros.id);

  if (!pelicula) {
    responderHtml(res, 404, vistaError(404, 'Película no encontrada', `No existe una película con el identificador ${parametros.id}.`));
    return;
  }

  responderHtml(res, 200, vistaDetalle(pelicula, cartelera.funcionesDePelicula(pelicula.id)));
}

function listaFunciones(req, res, { consulta }) {
  const fecha = consulta.get('fecha');
  responderHtml(res, 200, vistaFunciones(
    cartelera.listarFunciones(fecha),
    cartelera.fechasDisponibles(),
    fecha
  ));
}

function listaReservas(req, res) {
  responderHtml(res, 200, vistaReservas(cartelera.listarReservas()));
}

async function crearReserva(req, res) {
  const datos = await leerCuerpo(req);

  ultimoError = null;
  const reserva = cartelera.reservar(datos);

  // Si reservar() devolvió null, la Cartelera emitió 'error' y el oyente
  // ya dejó el mensaje en ultimoError.
  if (!reserva) {
    responderHtml(res, 400, vistaError(400, 'No se pudo completar la reserva', ultimoError || 'Datos inválidos.'));
    return;
  }

  const funcion = cartelera.buscarFuncion(reserva.funcionId);
  const pelicula = cartelera.buscarPelicula(funcion.peliculaId);
  responderHtml(res, 201, vistaConfirmacion(reserva, funcion, pelicula));
}

// ---------------------------------------------------------------------------
// Tabla de rutas
// ---------------------------------------------------------------------------

const rutas = [
  { metodo: 'GET',  patron: '/',              manejador: inicio },
  { metodo: 'GET',  patron: '/pelicula/:id',  manejador: detallePelicula },
  { metodo: 'GET',  patron: '/funciones',     manejador: listaFunciones },
  { metodo: 'GET',  patron: '/reservas',      manejador: listaReservas },
  { metodo: 'POST', patron: '/reservar',      manejador: crearReserva }
];

// ---------------------------------------------------------------------------
// Manipulador de peticiones
// ---------------------------------------------------------------------------

const servidor = http.createServer(async (req, res) => {
  // La clase URL separa la ruta de la cadena de consulta. Sin esto, una
  // petición a /funciones?fecha=2026-09-05 no coincidiría con el patrón
  // '/funciones' y devolvería un 404 sin razón aparente.
  const url = new URL(req.url, `http://${req.headers.host}`);
  const ruta = url.pathname;

  console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);

  if (ruta.startsWith('/public/')) {
    await servirEstatico(res, ruta);
    return;
  }

  for (const definicion of rutas) {
    if (definicion.metodo !== req.method) continue;

    const parametros = emparejar(definicion.patron, ruta);
    if (parametros === null) continue;

    try {
      await definicion.manejador(req, res, { parametros, consulta: url.searchParams });
    } catch (err) {
      console.error('[servidor]', err);
      responderHtml(res, 500, vistaError(500, 'Error del servidor', 'Ocurrió un problema al procesar la petición.'));
    }
    return;
  }

  responderHtml(res, 404, vistaError(404, 'Página no encontrada', `La ruta ${ruta} no existe en este sitio.`));
});

servidor.listen(PUERTO, () => {
  console.log(`Cine Luz escuchando en http://${HOST}:${PUERTO}`);
});

// El servidor también es un EventEmitter: aquí se atiende el error más común
// al levantarlo, que es encontrar el puerto ocupado.
servidor.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`El puerto ${PUERTO} ya está en uso. Cierre el otro proceso o ejecute: PORT=3001 npm start`);
    process.exit(1);
  }
  throw err;
});
