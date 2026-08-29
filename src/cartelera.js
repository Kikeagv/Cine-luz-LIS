import { EventEmitter } from 'node:events';
import { peliculas, funciones } from './datos.js';
import { generarCodigoReserva, validarReserva } from './utilidades.js';

// Cartelera hereda de EventEmitter. Eso le permite avisar cuando algo pasa
// (una reserva nueva, una función agotada, un dato inválido) sin saber quién
// está escuchando ni qué van a hacer con el aviso. El servidor se suscribe
// en server.js.
class Cartelera extends EventEmitter {
  constructor() {
    super();
    this.peliculas = peliculas;
    this.funciones = funciones;
    this.reservas = [];
  }

  listarPeliculas() {
    return this.peliculas;
  }

  buscarPelicula(id) {
    return this.peliculas.find(p => p.id === Number(id));
  }

  buscarFuncion(id) {
    return this.funciones.find(f => f.id === Number(id));
  }

  funcionesDePelicula(peliculaId) {
    return this.funciones.filter(f => f.peliculaId === Number(peliculaId));
  }

  // Si se recibe una fecha, filtra por ella. Si no, devuelve todas.
  listarFunciones(fecha) {
    const lista = fecha
      ? this.funciones.filter(f => f.fecha === fecha)
      : this.funciones;

    // Se adjunta la película para que la vista no tenga que buscarla.
    return lista.map(f => ({ ...f, pelicula: this.buscarPelicula(f.peliculaId) }));
  }

  fechasDisponibles() {
    return [...new Set(this.funciones.map(f => f.fecha))].sort();
  }

  listarReservas() {
    return this.reservas.map(r => ({
      ...r,
      funcion: this.buscarFuncion(r.funcionId),
      pelicula: this.buscarPelicula(this.buscarFuncion(r.funcionId).peliculaId)
    }));
  }

  reservar(datos) {
    const errores = validarReserva(datos);
    if (errores.length > 0) {
      this.emit('error', new Error(errores.join(' ')));
      return null;
    }

    const funcion = this.buscarFuncion(datos.funcionId);
    if (!funcion) {
      this.emit('error', new Error(`La función ${datos.funcionId} no existe.`));
      return null;
    }

    const cantidad = Number(datos.cantidad);
    if (funcion.asientosDisponibles < cantidad) {
      this.emit('error', new Error(
        `Solo quedan ${funcion.asientosDisponibles} asientos en esa función y se pidieron ${cantidad}.`
      ));
      return null;
    }

    funcion.asientosDisponibles -= cantidad;

    const pelicula = this.buscarPelicula(funcion.peliculaId);
    const reserva = {
      codigo: generarCodigoReserva(),
      funcionId: funcion.id,
      nombre: datos.nombre.trim(),
      correo: datos.correo.trim(),
      cantidad,
      total: cantidad * pelicula.precio,
      creada: new Date()
    };

    this.reservas.push(reserva);
    this.emit('reservaCreada', reserva, funcion, pelicula);

    // El segundo evento solo se dispara si esta reserva dejó la sala en cero.
    if (funcion.asientosDisponibles === 0) {
      this.emit('funcionAgotada', funcion, pelicula);
    }

    return reserva;
  }
}

export { Cartelera };
