// Datos en memoria. El desafío no pide base de datos, así que la cartelera
// vive en estos arreglos mientras el proceso esté corriendo. Al reiniciar el
// servidor, las reservas se pierden y los asientos vuelven a su valor inicial.

const peliculas = [
  {
    id: 1,
    titulo: 'El último tren a Metapán',
    genero: 'Drama',
    duracion: 118,
    clasificacion: 'B',
    sinopsis: 'Un maquinista a punto de jubilarse descubre que la ruta que manejó durante treinta años será cancelada, y decide hacer un viaje final sin autorización.',
    imagen: '/public/images/pelicula-tren.webp',
    alt: 'Un tren azul se aleja por unas vías mojadas entre montañas al anochecer.',
    precio: 4.5
  },
  {
    id: 2,
    titulo: 'Volcán',
    genero: 'Documental',
    duracion: 94,
    clasificacion: 'A',
    sinopsis: 'Cuatro comunidades a los pies del Chaparrastique cuentan cómo aprendieron a vivir con las erupciones.',
    imagen: '/public/images/pelicula-volcan.webp',
    alt: 'Un volcán se levanta sobre una comunidad entre neblina y luz de amanecer.',
    precio: 3.75
  },
  {
    id: 3,
    titulo: 'Ruta 29',
    genero: 'Acción',
    duracion: 132,
    clasificacion: 'C',
    sinopsis: 'Una conductora de bus interurbano queda en medio de una persecución que no buscó.',
    imagen: '/public/images/pelicula-ruta.webp',
    alt: 'Un bus avanza por una carretera mojada entre montañas durante la noche.',
    precio: 5.0
  },
  {
    id: 4,
    titulo: 'La casa de enfrente',
    genero: 'Suspenso',
    duracion: 101,
    clasificacion: 'B',
    sinopsis: 'Una familia se muda a una colonia tranquila y empieza a recibir cartas dirigidas a los dueños anteriores.',
    imagen: '/public/images/pelicula-casa.webp',
    alt: 'Una casa silenciosa tiene una ventana encendida y un sobre sobre el muro.',
    precio: 4.5
  }
];

const funciones = [
  { id: 101, peliculaId: 1, fecha: '2026-09-05', hora: '15:00', sala: 'Sala 1', asientosTotales: 40, asientosDisponibles: 40 },
  { id: 102, peliculaId: 1, fecha: '2026-09-05', hora: '19:30', sala: 'Sala 1', asientosTotales: 40, asientosDisponibles: 12 },
  { id: 103, peliculaId: 2, fecha: '2026-09-05', hora: '17:00', sala: 'Sala 2', asientosTotales: 25, asientosDisponibles: 3 },
  { id: 104, peliculaId: 3, fecha: '2026-09-05', hora: '20:00', sala: 'Sala 3', asientosTotales: 60, asientosDisponibles: 58 },
  { id: 105, peliculaId: 3, fecha: '2026-09-06', hora: '16:15', sala: 'Sala 3', asientosTotales: 60, asientosDisponibles: 60 },
  { id: 106, peliculaId: 4, fecha: '2026-09-06', hora: '18:45', sala: 'Sala 2', asientosTotales: 25, asientosDisponibles: 25 },
  { id: 107, peliculaId: 2, fecha: '2026-09-06', hora: '14:00', sala: 'Sala 2', asientosTotales: 25, asientosDisponibles: 25 }
];

export { peliculas, funciones };
