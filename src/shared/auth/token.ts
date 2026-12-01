import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../../config/env";

// Lo que va dentro del token: quién es (id) y su nombre para mostrar.
export interface UsuarioSesion {
    id: string;
    nombre: string;
}

export const firmarToken = (usuario: UsuarioSesion): string =>
    jwt.sign({ nombre: usuario.nombre }, env.jwtSecret, {
        subject: usuario.id,
        expiresIn: env.jwtExpira as SignOptions["expiresIn"],
    });

// Devuelve el usuario si el token es válido y no ha vencido; si no, null.
export const leerToken = (token: string): UsuarioSesion | null => {
    try {
        const datos = jwt.verify(token, env.jwtSecret) as jwt.JwtPayload;
        if (!datos.sub) return null;
        return { id: datos.sub, nombre: String(datos.nombre ?? "") };
    } catch {
        return null;
    }
};
