import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/AppError";
import { env } from "../../config/env";

/**
 * Middleware 404: se ejecuta cuando ninguna ruta coincidió.
 */
export const notFound = (req: Request, res: Response): void => {
    res.status(404).json({
        status: "error",
        message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`,
    });
};

/**
 * Middleware centralizado de errores. Debe registrarse al final,
 * después de las rutas.
 */
export const errorHandler = (
    err: Error,
    _req: Request,
    res: Response,
    _next: NextFunction
): void => {
    // Errores de Express al leer el cuerpo (JSON mal formado, foto muy pesada…) traen su propio status.
    const deExpress = (err as { status?: number; type?: string }).status;
    const statusCode = err instanceof AppError ? err.statusCode : deExpress && deExpress < 500 ? deExpress : 500;
    let message =
        err instanceof AppError || statusCode < 500 || env.nodeEnv !== "production"
            ? err.message
            : "Error interno del servidor";
    if (statusCode === 413) message = "El contenido es demasiado grande (máximo 2 MB)";
    if ((err as { type?: string }).type === "entity.parse.failed") message = "El cuerpo de la petición no es un JSON válido";

    if (statusCode >= 500) {
        console.error(err);
    }

    res.status(statusCode).json({
        status: "error",
        message,
        ...(env.nodeEnv !== "production" && statusCode >= 500 ? { stack: err.stack } : {}),
    });
};
