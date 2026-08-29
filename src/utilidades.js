import { randomBytes } from 'node:crypto';

// Límite de boletos por reserva. Se declara como constante para no repetir
// el número dentro de la validación y del mensaje de error.
const MAX_BOLETOS = 6;

function formatearPrecio(monto) {
  return `$${monto.toFixed(2)}`;
}

function formatearDuracion(minutos) {
  const horas = Math.floor(minutos / 60);
  const resto = minutos % 60;
  return `${horas}h ${resto}min`;
}

function formatearFecha(fechaISO) {
  const dias = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  const meses = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
                 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  // Se agrega la hora para que JavaScript no interprete la fecha como UTC
  // y termine mostrando el día anterior.
  const fecha = new Date(`${fechaISO}T12:00:00`);
  return `${dias[fecha.getDay()]} ${fecha.getDate()} de ${meses[fecha.getMonth()]}`;
}

function generarCodigoReserva() {
  return `CIN-${randomBytes(3).toString('hex').toUpperCase()}`;
}

// Devuelve un arreglo de mensajes. Si viene vacío, los datos son válidos.
function validarReserva(datos) {
  const errores = [];
  const nombre = (datos.nombre || '').trim();
  const correo = (datos.correo || '').trim();
  const cantidad = Number(datos.cantidad);

  if (nombre.length < 3) {
    errores.push('El nombre debe tener al menos 3 caracteres.');
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    errores.push('El correo electrónico no tiene un formato válido.');
  }

  if (!Number.isInteger(cantidad) || cantidad < 1) {
    errores.push('La cantidad de boletos debe ser un número entero mayor que cero.');
  } else if (cantidad > MAX_BOLETOS) {
    errores.push(`No se permiten más de ${MAX_BOLETOS} boletos por reserva.`);
  }

  if (!datos.funcionId) {
    errores.push('Debe seleccionar una función.');
  }

  return errores;
}

function escaparHtml(texto) {
  return String(texto)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export {
  MAX_BOLETOS,
  formatearPrecio,
  formatearDuracion,
  formatearFecha,
  generarCodigoReserva,
  validarReserva,
  escaparHtml
};
