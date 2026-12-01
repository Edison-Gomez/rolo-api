# rolo-api

API REST construida con Node.js, Express 5, TypeScript y MongoDB.
Arquitectura por capas (rutas → controlador → servicio → repositorio).

## Documentación interactiva (Swagger)

- En línea: https://rolo-api-osh2.onrender.com/docs
- Local: http://localhost:3000/docs (también `/docs.json` con la especificación OpenAPI)

Desde ahí se ven todos los endpoints y se pueden probar con **Try it out**.

## Instalación

```bash
npm install
cp .env.example .env   # ajusta MONGO_URI
```

## Ejecución

```bash
npm run dev            # desarrollo con recarga
npm run build && npm start   # producción
```

## Endpoints del módulo demo

Base URL: `http://localhost:3000/api/v1/demo`

| Método | Ruta   | Descripción                  |
| ------ | ------ | ---------------------------- |
| POST   | /      | Crea un registro             |
| GET    | /      | Lista todos los registros    |
| GET    | /:id   | Obtiene un registro por id   |
| PUT    | /:id   | Actualiza un registro        |
| DELETE | /:id   | Elimina un registro          |

Health check: `GET /health`

## Cuentas de usuario (login con JWT)

Base URL local: `http://localhost:3000/api/v1/auth`

| Método | Ruta | Qué hace |
| ------ | ---- | -------- |
| POST   | `/registro` | Crea una cuenta `{ nombre, email, password }` y devuelve `{ token, usuario }` |
| POST   | `/login` | Inicia sesión `{ email, password }` y devuelve `{ token, usuario }` |
| GET    | `/yo` | Datos del usuario del token |

- La contraseña se guarda cifrada con **bcrypt** (colección `usuarios`, correo único).
- El token (JWT, dura 30 días) se envía en el encabezado `Authorization: Bearer <token>`.
- Ver puntos y fotos es libre; **crear, editar, borrar, confirmar y subir fotos requieren sesión** (si no: 401).

## Módulo `puntos` (la API de Rolo)

Base URL local: `http://localhost:3000/api/v1/puntos`

| Método | Ruta | Qué hace |
| ------ | ---- | -------- |
| POST   | `/` | Crea un punto (lugar o reporte) |
| GET    | `/` | Lista los puntos (acepta filtros, ver abajo) |
| GET    | `/:id` | Trae un punto |
| PUT    | `/:id` | Actualiza un punto |
| DELETE | `/:id` | Elimina un punto |
| POST   | `/:id/confirmar` | "Yo también lo vi": suma una confirmación |
| PATCH  | `/:id/estado` | Marca un reporte como arreglado (`{ "resuelto": true }`) o lo reabre (`false`) |
| POST   | `/:id/fotos` | Sube una foto `{ imagen: "data:image/jpeg;base64,...", tipo?: "foto" \| "despues" }` |
| DELETE | `/:id/fotos/:fotoId` | Quita una foto |

Y `GET /api/v1/fotos/:id` devuelve la imagen (sirve directo en `<img src>`).

### Cuerpo para crear (POST)

```json
{
  "nombre": "Hueco carrera 7",
  "nota": "Grande, en el carril derecho",
  "categoria": "reporte",
  "direccion": "Carrera 7 # 12-34, La Candelaria",
  "lat": 4.6012,
  "lng": -74.0701
}
```

### Quién puede hacer qué

- **Editar, borrar y subir fotos del punto:** solo el usuario que lo publicó (si no: **403**).
  Los puntos de antes del login se reconocen por la llave del celular (`X-Rolo-Llave`, se guarda solo su huella SHA-256).
- **"Yo también lo vi":** cualquier usuario, **una sola vez** por reporte y no en los propios.
- **Marcar arreglado y subir la foto del "después":** cualquier usuario.

### Fotos en MongoDB

Las fotos llegan comprimidas desde la app (~100-200 KB) y se guardan en binario en la colección `fotos`
(máximo 900 KB cada una y 4 por punto). El punto solo guarda los ids, así listar sigue siendo liviano.
Al borrar un punto se borran sus fotos. El plan gratis de Atlas (512 MB) alcanza para unas 3.000 fotos.

Obligatorios: `categoria`, `lat` y `lng`. Categorías válidas: `reporte`, `casa`, `mirador`,
`parque`, `biblioteca`, `museo`, `monumento`, `restaurante`, `centro_comercial`, `aeropuerto`, `otro`.

### Filtros para listar (GET)

- `?categoria=reporte` — solo una categoría.
- `?resuelto=false` — solo reportes sin arreglar.
- `?lat=4.6&lng=-74.07&radio=500` — solo los que están a menos de 500 m, del más cercano al más lejano.
- `?limite=50` — cuántos traer (máximo 500).

Se pueden combinar: `/api/v1/puntos?categoria=reporte&resuelto=false&lat=4.6&lng=-74.07&radio=300`

## Publicarla en Render

1. Sube el proyecto a un repositorio de GitHub (sin `.env`, ya está en `.gitignore`).
2. En MongoDB Atlas, en **Network Access**, permite `0.0.0.0/0` para que Render se pueda conectar.
3. En Render: **New → Web Service** y elige el repositorio.
   - Root Directory: vacío (no `src`).
   - Build Command: `npm install --include=dev && npm run build`
   - Start Command: `npm start`
   - Instance type: Free.
4. Variables de entorno: `MONGO_URI` (la de Atlas), `MONGO_DB_NAME` (por ejemplo `rolo`)
   y `JWT_SECRET` (un texto largo y aleatorio para firmar las sesiones).
   No pongas `NODE_ENV=production` en el build, o npm no instala TypeScript y falla `tsc`.
5. Prueba: `https://<tu-servicio>.onrender.com/health` y luego `/api/v1/puntos`.

En el plan gratis el servidor se duerme tras unos minutos sin uso; la primera petición
después de eso tarda cerca de un minuto en responder.
