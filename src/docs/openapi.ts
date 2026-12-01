import { CATEGORIAS } from "../modules/puntos/punto.model";

/**
 * Documentación OpenAPI 3 de la API de Rolo.
 * Se muestra con Swagger UI en /docs y en JSON en /docs.json.
 */
const idParam = {
    name: "id",
    in: "path",
    required: true,
    description: "Id del punto (ObjectId de MongoDB, 24 caracteres)",
    schema: { type: "string", example: "6af36550d02bddaa75366b8f" },
};

const error = (descripcion: string, mensaje: string) => ({
    description: descripcion,
    content: {
        "application/json": {
            schema: { $ref: "#/components/schemas/Error" },
            example: { status: "error", message: mensaje },
        },
    },
});

const conSesion = [{ bearerAuth: [] }];
const sinSesion = error("Sin sesión o sesión vencida", "Inicia sesión para hacer esto");

const punto = (descripcion: string) => ({
    description: descripcion,
    content: { "application/json": { schema: { $ref: "#/components/schemas/Punto" } } },
});

export const openapi = {
    openapi: "3.0.3",
    info: {
        title: "Rolo API",
        version: "1.0.0",
        description:
            "API REST de **Rolo · Tu mapa de Bogotá**. Guarda los lugares y los reportes de daños " +
            "(huecos, alumbrado, basuras) que publica la comunidad.\n\n" +
            "Hecha con **Node.js + Express + TypeScript** y **MongoDB Atlas** (índice geoespacial 2dsphere). " +
            "Publicada en **Render**.\n\n" +
            "Arquitectura por capas: `routes → controller → service → repository → MongoDB`.\n\n" +
            "**Autenticación:** crea una cuenta en `POST /auth/registro` o entra con `POST /auth/login`, " +
            "copia el `token` y pégalo en el botón **Authorize** (arriba a la derecha). " +
            "Ver puntos y fotos es libre; crear, editar, borrar, confirmar y subir fotos requieren sesión.",
        contact: { name: "Edison Gómez", url: "https://github.com/Edison-Gomez/rolo-api" },
    },
    servers: [
        { url: "/api/v1", description: "Este servidor" },
        { url: "https://rolo-api-osh2.onrender.com/api/v1", description: "Render (producción)" },
        { url: "http://localhost:3000/api/v1", description: "Local (npm run dev)" },
    ],
    tags: [
        { name: "Autenticación", description: "Cuentas de usuario con JWT" },
        { name: "Puntos", description: "CRUD de lugares y reportes" },
        { name: "Fotos", description: "Fotos guardadas en MongoDB (colección fotos)" },
        { name: "Comunidad", description: "Acciones que puede hacer cualquier persona" },
    ],
    paths: {
        "/auth/registro": {
            post: {
                tags: ["Autenticación"],
                summary: "Crear una cuenta",
                description: "La contraseña se guarda cifrada con bcrypt. Devuelve el token de sesión.",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/RegistroDTO" },
                            example: { nombre: "Edison", email: "edison@ejemplo.com", password: "miClave123" },
                        },
                    },
                },
                responses: {
                    201: { description: "Cuenta creada", content: { "application/json": { schema: { $ref: "#/components/schemas/Sesion" } } } },
                    400: error("Datos inválidos", "La contraseña debe tener entre 8 y 72 caracteres"),
                    409: error("Correo repetido", "Ya existe una cuenta con ese correo"),
                },
            },
        },
        "/auth/login": {
            post: {
                tags: ["Autenticación"],
                summary: "Iniciar sesión",
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/LoginDTO" },
                            example: { email: "edison@ejemplo.com", password: "miClave123" },
                        },
                    },
                },
                responses: {
                    200: { description: "Sesión iniciada", content: { "application/json": { schema: { $ref: "#/components/schemas/Sesion" } } } },
                    401: error("Datos incorrectos", "Correo o contraseña incorrectos"),
                },
            },
        },
        "/auth/yo": {
            get: {
                tags: ["Autenticación"],
                summary: "Quién soy (usuario del token)",
                security: conSesion,
                responses: {
                    200: { description: "El usuario", content: { "application/json": { schema: { $ref: "#/components/schemas/Usuario" } } } },
                    401: sinSesion,
                },
            },
        },
        "/puntos": {
            get: {
                tags: ["Puntos"],
                summary: "Listar puntos",
                description:
                    "Devuelve los puntos, del más nuevo al más viejo. Con `lat`, `lng` y `radio` " +
                    "devuelve solo los cercanos, ordenados por distancia ($nearSphere).",
                parameters: [
                    { name: "categoria", in: "query", schema: { type: "string", enum: CATEGORIAS } },
                    { name: "resuelto", in: "query", description: "Solo reportes arreglados (true) o sin arreglar (false)", schema: { type: "boolean" } },
                    { name: "lat", in: "query", schema: { type: "number", example: 4.6584 } },
                    { name: "lng", in: "query", schema: { type: "number", example: -74.0547 } },
                    { name: "radio", in: "query", description: "Metros alrededor de lat/lng (por defecto 1000, máximo 50000)", schema: { type: "integer", example: 1000 } },
                    { name: "limite", in: "query", description: "Máximo de resultados (por defecto 200, máximo 500)", schema: { type: "integer", example: 50 } },
                ],
                responses: {
                    200: {
                        description: "Lista de puntos",
                        content: { "application/json": { schema: { type: "array", items: { $ref: "#/components/schemas/Punto" } } } },
                    },
                    400: error("Filtro inválido", "El 'radio' debe ser un número de metros entre 1 y 50000"),
                },
            },
            post: {
                tags: ["Puntos"],
                summary: "Crear un punto",
                description: "El servidor pone `id`, fechas, `confirmaciones = 0`, `resuelto = false`, el dueño y el autor.",
                security: conSesion,
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/PuntoDTO" },
                            example: {
                                nombre: "Hueco en la Séptima",
                                nota: "Hueco grande frente al parque",
                                categoria: "reporte",
                                direccion: "Cra 7 # 72-10, Bogotá",
                                lat: 4.6584,
                                lng: -74.0547,
                            },
                        },
                    },
                },
                responses: {
                    201: punto("Punto creado"),
                    400: error("Datos inválidos", "El campo 'categoria' debe ser uno de: reporte, casa, mirador, …"),
                    401: sinSesion,
                },
            },
        },
        "/puntos/{id}": {
            get: {
                tags: ["Puntos"],
                summary: "Obtener un punto",
                parameters: [idParam],
                responses: {
                    200: punto("El punto"),
                    400: error("Id inválido", "Identificador inválido: abc"),
                    404: error("No existe", "Punto no encontrado"),
                },
            },
            put: {
                tags: ["Puntos"],
                summary: "Editar un punto (solo el dueño)",
                security: conSesion,
                parameters: [idParam],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: { $ref: "#/components/schemas/PuntoDTO" },
                            example: { nota: "Ya está más grande" },
                        },
                    },
                },
                responses: {
                    200: punto("Punto actualizado"),
                    401: sinSesion,
                    400: error("Datos inválidos", "El campo 'nota' admite máximo 500 caracteres"),
                    403: error("No es el dueño", "Solo quien publicó este punto puede editarlo o borrarlo"),
                    404: error("No existe", "Punto no encontrado"),
                },
            },
            delete: {
                tags: ["Puntos"],
                summary: "Borrar un punto (solo el dueño)",
                description: "También borra sus fotos.",
                security: conSesion,
                parameters: [idParam],
                responses: {
                    204: { description: "Borrado (sin contenido)" },
                    401: sinSesion,
                    403: error("No es el dueño", "Solo quien publicó este punto puede editarlo o borrarlo"),
                    404: error("No existe", "Punto no encontrado"),
                },
            },
        },
        "/puntos/{id}/confirmar": {
            post: {
                tags: ["Comunidad"],
                summary: "\"Yo también lo vi\"",
                description: "Suma 1 a las confirmaciones. Cada usuario cuenta una sola vez y no puede confirmar lo suyo.",
                security: conSesion,
                parameters: [idParam],
                responses: {
                    200: punto("Reporte con la confirmación sumada"),
                    400: error("Es tuyo", "No puedes confirmar tu propio reporte"),
                    401: sinSesion,
                    404: error("No existe", "Punto no encontrado"),
                },
            },
        },
        "/puntos/{id}/estado": {
            patch: {
                tags: ["Comunidad"],
                summary: "Marcar un reporte como arreglado o sin arreglar",
                security: conSesion,
                parameters: [idParam],
                requestBody: {
                    required: true,
                    content: {
                        "application/json": {
                            schema: {
                                type: "object",
                                required: ["resuelto"],
                                properties: { resuelto: { type: "boolean" } },
                            },
                            example: { resuelto: true },
                        },
                    },
                },
                responses: {
                    200: punto("Reporte con el estado nuevo"),
                    401: sinSesion,
                    400: error("No es un reporte", "Solo los reportes (huecos, daños) se pueden marcar como arreglados"),
                    404: error("No existe", "Punto no encontrado"),
                },
            },
        },
        "/puntos/{id}/fotos": {
            post: {
                tags: ["Fotos"],
                summary: "Subir una foto al punto",
                description:
                    "`tipo: foto` (por defecto): solo el dueño, máximo 4. " +
                    "`tipo: despues`: foto del daño arreglado; la puede subir cualquier usuario y reemplaza la anterior.",
                security: conSesion,
                parameters: [idParam],
                requestBody: {
                    required: true,
                    content: { "application/json": { schema: { $ref: "#/components/schemas/FotoDTO" } } },
                },
                responses: {
                    201: punto("Punto con la foto agregada"),
                    400: error("Foto inválida", "La foto es muy pesada (máximo 900 KB)"),
                    401: sinSesion,
                    403: error("No es el dueño", "Solo quien publicó este punto puede editarlo o borrarlo"),
                    413: error("Muy grande", "El contenido es demasiado grande (máximo 2 MB)"),
                },
            },
        },
        "/puntos/{id}/fotos/{fotoId}": {
            delete: {
                tags: ["Fotos"],
                summary: "Quitar una foto del punto",
                security: conSesion,
                parameters: [idParam, { name: "fotoId", in: "path", required: true, schema: { type: "string" } }],
                responses: {
                    200: punto("Punto sin esa foto"),
                    401: sinSesion,
                    403: error("No es el dueño", "Solo quien publicó este punto puede editarlo o borrarlo"),
                    404: error("No existe", "Foto no encontrada"),
                },
            },
        },
        "/fotos/{id}": {
            get: {
                tags: ["Fotos"],
                summary: "Ver una foto",
                description: "Devuelve la imagen tal cual: sirve directo en `<img src=\".../api/v1/fotos/{id}\">`.",
                parameters: [{ name: "id", in: "path", required: true, schema: { type: "string" } }],
                responses: {
                    200: { description: "La imagen", content: { "image/jpeg": { schema: { type: "string", format: "binary" } } } },
                    404: error("No existe", "Foto no encontrada"),
                },
            },
        },
    },
    components: {
        securitySchemes: {
            bearerAuth: { type: "http", scheme: "bearer", bearerFormat: "JWT" },
        },
        schemas: {
            RegistroDTO: {
                type: "object",
                required: ["nombre", "email", "password"],
                properties: {
                    nombre: { type: "string", minLength: 2, maxLength: 40 },
                    email: { type: "string", format: "email" },
                    password: { type: "string", minLength: 8, maxLength: 72 },
                },
            },
            LoginDTO: {
                type: "object",
                required: ["email", "password"],
                properties: { email: { type: "string", format: "email" }, password: { type: "string" } },
            },
            Usuario: {
                type: "object",
                properties: {
                    id: { type: "string" },
                    nombre: { type: "string", example: "Edison" },
                    email: { type: "string", example: "edison@ejemplo.com" },
                    createdAt: { type: "string", format: "date-time" },
                },
            },
            Sesion: {
                type: "object",
                properties: {
                    token: { type: "string", description: "JWT para el encabezado Authorization: Bearer <token>" },
                    usuario: { $ref: "#/components/schemas/Usuario" },
                },
            },
            FotoDTO: {
                type: "object",
                required: ["imagen"],
                properties: {
                    imagen: { type: "string", description: "data URL: data:image/jpeg;base64,... (máx. 900 KB)" },
                    tipo: { type: "string", enum: ["foto", "despues"], default: "foto" },
                },
            },
            PuntoDTO: {
                type: "object",
                description: "Lo que envía la app. No lleva id, fechas, confirmaciones ni dueño.",
                required: ["categoria", "lat", "lng"],
                properties: {
                    nombre: { type: "string", maxLength: 80 },
                    nota: { type: "string", maxLength: 500 },
                    categoria: { type: "string", enum: CATEGORIAS },
                    direccion: { type: "string", maxLength: 200 },
                    lat: { type: "number", minimum: -90, maximum: 90 },
                    lng: { type: "number", minimum: -180, maximum: 180 },
                },
            },
            Punto: {
                type: "object",
                description: "Lo que devuelve la API. La huella del dueño nunca se devuelve.",
                properties: {
                    id: { type: "string", example: "6af36550d02bddaa75366b8f" },
                    nombre: { type: "string", example: "Hueco en la Séptima" },
                    nota: { type: "string", example: "Hueco grande frente al parque" },
                    categoria: { type: "string", enum: CATEGORIAS, example: "reporte" },
                    direccion: { type: "string", example: "Cra 7 # 72-10, Bogotá" },
                    lat: { type: "number", example: 4.6584 },
                    lng: { type: "number", example: -74.0547 },
                    resuelto: { type: "boolean", example: false },
                    fechaArreglo: { type: "string", format: "date-time", nullable: true, example: null },
                    confirmaciones: { type: "integer", example: 3 },
                    autor: { type: "string", example: "Edison" },
                    fotos: { type: "array", items: { type: "string" }, description: "Ids: la imagen está en GET /fotos/{id}" },
                    fotoDespues: { type: "string", nullable: true, description: "Foto de cuando se arregló" },
                    createdAt: { type: "string", format: "date-time" },
                    updatedAt: { type: "string", format: "date-time" },
                },
            },
            Error: {
                type: "object",
                properties: {
                    status: { type: "string", example: "error" },
                    message: { type: "string" },
                },
            },
        },
    },
};
