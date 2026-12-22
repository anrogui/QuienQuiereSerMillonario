# Concurso de preguntas de informática · Ejercicio 4

Juego web de preguntas y respuestas hecho para Desarrollo Web en Entorno Servidor, 2.º de DAW. El navegador y la API se sirven desde la misma aplicación de Express.

## Qué se puede hacer

- Registrarse con DNI y contraseña o entrar con Google. El primer acceso con Google crea una cuenta de concursante.
- Empezar una partida, responder preguntas de informática sin repetirlas, consultar la puntuación y finalizar la partida.
- Ganar un punto por acierto y acumular un premio de `100 × dificultad`. La dificultad sube con cada acierto y un fallo acaba la partida salvo que esté activa la segunda oportunidad.
- Usar una vez por partida el 50:50, la votación del público, la segunda oportunidad y la llamada. La llamada conecta a dos usuarios y dura hasta 30 segundos. Los mensajes se guardan en MongoDB.
- Consultar el ranking, los premios acumulados y las estadísticas personales, incluidas las preguntas falladas y el porcentaje de acierto.
- Crear preguntas con una cuenta de administrador.

## Instalación local

Necesitas **Node.js 24 LTS (o 22.18+ de la rama 22)**, npm y MySQL o MariaDB. Para usar la llamada también necesitas MongoDB.

1. Ejecuta `npm ci` en la carpeta del proyecto.
2. Crea una base de datos llamada `ej4` e importa [database/esquema.sql](database/esquema.sql).
3. Copia [`.env.example`](.env.example) a `.env` en la raíz del proyecto.

```powershell
Copy-Item .env.example .env
```

Completa `DB_USER` y `DB_PASSWORD` con tu cuenta de MySQL y genera un valor privado para `SECRETORPRIVATEKEY` con `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. La plantilla trae el ID público del ejercicio para Google y la conexión local de MongoDB. Google requiere que `http://localhost:9090` esté autorizado en el cliente web de Google Cloud.

4. Ejecuta `npm start` y abre [http://localhost:9090](http://localhost:9090).

### Administrador y banco de preguntas

El esquema crea las tablas vacías. Para cargar el banco de preguntas exportado, importa [database/preguntas.sql](database/preguntas.sql) después del esquema en una base con la tabla `preguntas` vacía.

Para añadir más preguntas, crea un administrador desde PowerShell, inicia sesión y usa el formulario del juego.

```powershell
Read-Host "Clave del administrador" -MaskInput | node database/crear-admin.js 12345678A
```

Usa alguna de las categorías del filtro: **Informática**, **Informática básica**, **Hardware**, **Redes**, **Web**, **Programación** o **Bases de datos**. Para probar una partida de tres niveles, crea al menos una pregunta válida en cada nivel del 1 al 3.

## Cache del ranking con Redis

Para activar la cache, arranca Redis con `docker compose -f compose.redis.yaml up -d`, configura
`REDIS_URL=redis://127.0.0.1:6380` en tu `.env` y reinicia Ej4. El ranking de usuarios se guarda
durante 60 segundos y se invalida al finalizar una partida. Si Redis no esta disponible, el
ranking se consulta en MySQL. La conexion y el uso de `get`, `setEx` y `del` siguen el
ejemplo `API_Cache_Redis`.

## Rutas de la API

Las rutas protegidas reciben el JWT en la cabecera `x-token`. Sustituye `:id` por el identificador de partida que devuelve el alta en `insertId`.

| Método y ruta | Acción |
| --- | --- |
| `POST /api/auth/registro` | Registrar un concursante con `dni` y `clave`. |
| `POST /api/auth/login` | Iniciar sesión con `dni` y `clave`. |
| `POST /api/auth/google` | Entrar con Google mediante `id_token`. |
| `POST /api/preguntas` | Crear una pregunta como administrador. |
| `POST /api/partidas` | Empezar una partida con `concursante`. |
| `GET /api/partidas/:id` | Consultar la partida y su puntuación. |
| `GET /api/partidas/:id/pregunta` | Obtener la pregunta pendiente o elegir una nueva. |
| `POST /api/partidas/:id/respuesta` | Enviar `id_pregunta` y `respuesta` entre A y D. |
| `POST /api/partidas/:id/comodines/:tipo` | Usar `50-50`, `publico` o `segunda-oportunidad`. |
| `POST /api/partidas/:id/finalizar` | Finalizar la partida. |
| `GET /api/ranking/usuarios` | Consultar el ranking acumulado. |
| `GET /api/premios` | Consultar el total de premios. |
| `GET /api/estadisticas` | Consultar las estadísticas de la cuenta autenticada. |

Para probar **Llamada**, abre dos sesiones con cuentas distintas. En una de ellas inicia una partida, carga una pregunta y pulsa **Llamada**. Este comodín usa Socket.IO.

## Código de clase utilizado

- **JWT_ESM** para la clase `Server`, el JWT, la cabecera `x-token` y los middlewares de rol.
- **APIconMySQLPoolConexiones** para el pool y las consultas con parámetros.
- **APIMySQLValidator_ESM** para la validación en las rutas con `express-validator`.
- **Node_JWT_Google** para verificar las credenciales de Google.
- **WebSocketsSocketsIOVariosPuertos_ESM** y **APIconMongoose_ESM** para la sala de llamada y el modelo de conversaciones.

## GraphQL y Sequelize

La API REST y GraphQL comparten el mismo servidor. Envía un POST a `/graphql` con un cuerpo JSON
que contenga `query`. Puedes consultar `rankingUsuarios`, `premios` y `misEstadisticas`.
La consulta personal requiere el JWT en `x-token`.

```graphql
{
  rankingUsuarios { concursante puntuacion premio_acumulado }
  premios { total }
}
```

El montaje de Apollo y los archivos `typeDefs` y `resolvers` siguen `GraphQLyRest`.
La conexión y el modelo `Partida` siguen `APIconSequelize_ESM`.
Sequelize lee las tablas del esquema existente para consultar partidas del ranking y sumar premios.
Las jugadas mantienen las transacciones MySQL de Ej4 y no se necesita ninguna migración nueva.
