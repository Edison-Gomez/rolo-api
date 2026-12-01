import { ObjectId } from "mongodb";

/**
 * Documento que se guarda en la colección "usuarios".
 * La contraseña NUNCA se guarda: solo su hash (bcrypt).
 */
export interface Usuario {
    _id?: ObjectId;
    nombre: string;
    email: string;
    passwordHash: string;
    createdAt: Date;
    updatedAt: Date;
}

// DTO para crear una cuenta.
export interface RegistroDTO {
    nombre?: string;
    email?: string;
    password?: string;
}

// DTO para iniciar sesión.
export interface LoginDTO {
    email?: string;
    password?: string;
}

// Lo que se devuelve de un usuario (sin el hash de la contraseña).
export interface UsuarioRespuesta {
    id: string;
    nombre: string;
    email: string;
    createdAt: Date;
}

// Respuesta de registro y login: el token de sesión y quién es.
export interface SesionRespuesta {
    token: string;
    usuario: UsuarioRespuesta;
}

export const aRespuestaUsuario = (u: Usuario): UsuarioRespuesta => ({
    id: u._id!.toHexString(),
    nombre: u.nombre,
    email: u.email,
    createdAt: u.createdAt,
});
