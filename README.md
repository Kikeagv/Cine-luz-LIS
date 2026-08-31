# Cine Luz - cartelera y reserva de boletos

Aplicación de ejemplo para el Desafío 1 de Lenguajes Interpretados en el Servidor (LIS941), Universidad Don Bosco.

Está construida únicamente con el módulo `http` de Node.js. No usa Express ni ningún otro paquete de npm, así que la carpeta `node_modules` ni siquiera se genera. Tampoco usa base de datos: los datos viven en memoria mientras el proceso esté corriendo.

## Requisitos

- Node.js 20 o superior (probada con la versión 24 LTS)
- Un navegador

Verificar la instalación:

```bash
node -v
```

## Ejecución

```bash
git clone <url-del-repositorio>
cd cartelera-cine
npm start
```

Y abrir http://localhost:3000

Durante el desarrollo conviene usar el modo que reinicia el servidor al guardar un archivo:

```bash
npm run dev
```

Si el puerto 3000 está ocupado y aparece un error `EADDRINUSE`, se puede cambiar sin tocar el código:

```bash
PORT=3001 npm start
```

En Windows con PowerShell el comando equivalente es `$env:PORT=3001; npm start`.

## Rutas

| Método | Ruta | Qué hace |
|---|---|---|
| GET | `/` | Cartelera con las cuatro películas |
| GET | `/pelicula/:id` | Detalle de una película, sus funciones y el formulario de reserva |
| GET | `/funciones` | Todas las funciones programadas |
| GET | `/funciones?fecha=2026-09-05` | Funciones filtradas por fecha |
| GET | `/reservas` | Boletos reservados en la sesión actual |
| POST | `/reservar` | Registra una reserva y devuelve el boleto con su código |
| GET | `/public/estilos.css` | Archivos estáticos |

Cualquier otra ruta responde con una página 404.

## Estructura

```
cartelera-cine/
├── public/
│   ├── estilos.css
│   └── images/          # arte optimizado de la cartelera
├── src/
│   ├── cartelera.js     # clase Cartelera (extiende EventEmitter)
│   ├── datos.js         # películas y funciones en memoria
│   ├── utilidades.js    # validación, formato, generación de códigos
│   └── vistas.js        # plantillas HTML como funciones
├── package.json
├── README.md
└── server.js            # punto de entrada: ruteo y manejo de peticiones
```

## Los cuatro requisitos del anexo

**Ruteo.** La tabla de rutas está en `server.js`. La función `emparejar()` compara el patrón contra la ruta solicitada y extrae los parámetros dinámicos, por eso `/pelicula/:id` responde igual a `/pelicula/1` que a `/pelicula/4`. La cadena de consulta se separa con la clase `URL` antes de comparar.

**Variables.** `PUERTO` y `HOST` se leen de `process.env` con valores por defecto. Las constantes de configuración (`MAX_BOLETOS`) están en `utilidades.js`. Los arreglos de películas y funciones se declaran con `const` y aun así se modifican, porque la constante es la referencia y no el contenido.

**Funciones.** Las vistas son funciones que reciben datos y devuelven cadenas de HTML. `validarReserva()` devuelve un arreglo de mensajes en lugar de lanzar excepciones. Los métodos de arreglo `map`, `filter`, `find` y `reduce` aparecen en `cartelera.js` y en `vistas.js`.

**Eventos.** La clase `Cartelera` extiende `EventEmitter` y emite tres eventos: `reservaCreada` cuando se aparta un boleto, `funcionAgotada` cuando una reserva deja la sala en cero asientos, y `error` cuando los datos no pasan la validación. Los tres oyentes están registrados al inicio de `server.js`.

## Para la defensa

Con el servidor corriendo y la terminal visible, esta secuencia dispara los tres eventos en orden:

1. Reservar 2 boletos para la función de las 17:00 de *Volcán* (quedan 3 asientos). En la terminal aparece `[reserva]`.
2. Reservar 1 boleto más para la misma función. Aparecen `[reserva]` y enseguida `[agotada]`, porque la sala llegó a cero.
3. Intentar reservar otro boleto en esa misma función. Aparece `[rechazada]` y el navegador muestra un 400 explicando cuántos asientos quedaban.
4. Volver al detalle de *Volcán*: la función ahora aparece marcada como agotada y ya no está en el formulario.

Para demostrar por qué el evento `error` necesita un oyente, comentar la línea `cartelera.on('error', ...)` en `server.js` y repetir el paso 3. El proceso se cae con una excepción no capturada, que es el comportamiento por defecto de `EventEmitter`.

## Nota sobre seguridad

Las rutas de `/public/` pasan por una comprobación que impide salir de esa carpeta. En la práctica la clase `URL` ya normaliza los `..` antes de que la petición llegue al servidor, así que una solicitud a `/public/../server.js` termina como `/server.js` y cae en el 404. La comprobación explícita se mantiene como segunda barrera.

Las contraseñas y los pagos quedan fuera del alcance de este ejemplo: el enunciado del Desafío 1 no los pide.
