import { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../errors/AppError";
import { UsuarioSesion, leerToken } from "../auth/token";

/**
 * Middleware de autenticación. Lee el encabezado
 *   Authorization: Bearer <token>
 * y, si el token es válido, deja al usuario en res.locals.usuario
 * para que el controlador sepa quién hace la petición.
 * Si no hay token o no es válido responde 401.
 */
export const autenticar = (req: Request, res: Response, next: NextFunction): void => {
    const encabezado = req.get("authorization") ?? "";
    const [tipo, token] = encabezado.split(" ");
    const usuario = tipo === "Bearer" && token ? leerToken(token) : null;
    if (!usuario) {
        next(new UnauthorizedError(token ? "Tu sesión venció. Inicia sesión de nuevo" : "Inicia sesión para hacer esto"));
        return;
    }
    res.locals.usuario = usuario;
    next();
};

// Usuario que hace la petición (solo en rutas protegidas con `autenticar`).
export const usuarioDe = (res: Response): UsuarioSesion => res.locals.usuario as UsuarioSesion;
