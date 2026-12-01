import { Binary, ObjectId } from "mongodb";

export const TIPOS_FOTO = ["foto", "despues"] as const;
export type TipoFoto = (typeof TIPOS_FOTO)[number];

/**
 * Documento de la colección "fotos". La imagen se guarda en binario dentro de
 * MongoDB (ya viene comprimida desde la app: ~100-200 KB por foto).
 * Va en una colección aparte para que listar los puntos siga siendo liviano.
 */
export interface Foto {
    _id?: ObjectId;
    puntoId: ObjectId;
    // "foto": foto del lugar o del daño. "despues": foto de cuando ya se arregló.
    tipo: TipoFoto;
    mime: string;
    datos: Binary;
    tamano: number;
    usuarioId: ObjectId;
    createdAt: Date;
}

// Lo que envía la app: la imagen como data URL ("data:image/jpeg;base64,...").
export interface FotoDTO {
    imagen?: string;
    tipo?: string;
}
