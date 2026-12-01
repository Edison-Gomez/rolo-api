import express from "express";
import cors from "cors";
import compression from "compression";
import helmet from "helmet";
import morgan from "morgan";
import swaggerUi from "swagger-ui-express";
import { openapi } from "./docs/openapi";
import v1Routes from "./api/v1/index";
import { notFound, errorHandler } from "./shared/middlewares/errorHandler";

export const app = express();

// Las fotos llegan en base64 dentro del JSON: se permite hasta 2 MB por petición.
app.use(express.json({ limit: "2mb" }));
app.use(cors());
app.use(compression());
// cross-origin: para que la app (otro origen) pueda mostrar las fotos con <img>.
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(morgan("dev"));

// Health check
app.get("/health", (_req, res) => {
    res.status(200).json({ status: "ok", uptime: process.uptime() });
});

// Documentación interactiva de la API (Swagger UI)
app.get("/docs.json", (_req, res) => {
    res.json(openapi);
});
app.use(
    "/docs",
    swaggerUi.serve,
    swaggerUi.setup(openapi, {
        customSiteTitle: "Rolo API · Documentación",
        customCss: ".swagger-ui .topbar { display: none; } .swagger-ui .info .title { color: #C8102E; }",
    })
);

// La raíz lleva a la documentación
app.get("/", (_req, res) => {
    res.redirect("/docs");
});

app.use("/api/v1", v1Routes);

// Manejo de rutas no encontradas y errores (siempre al final)
app.use(notFound);
app.use(errorHandler);
