import { Binary, ObjectId } from "mongodb";
import { BadRequestError, NotFoundError } from "../../shared/errors/AppError";
import { UsuarioSesion } from "../../shared/auth/token";
import { Punto } from "../puntos/punto.model";
import { PuntoRepository } from "../puntos/punto.repository";
import { PuntoService } from "../puntos/punto.service";
import { Foto, FotoDTO, TIPOS_FOTO, TipoFoto } from "./foto.model";
import { FotoRepository } from "./foto.repository";

const MAX_FOTOS = 4;
const MAX_BYTES = 900 * 1024; // 900 KB por foto (la app las manda de ~100-200 KB)
const DATA_URL = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

export class FotoService {

    private readonly fotoRepository = new FotoRepository();
    private readonly puntoRepository = new PuntoRepository();
    private readonly puntoService = new PuntoService();

    /**
     * Agrega una foto a un punto.
     *  - tipo "foto": solo quien publicó el punto, máximo 4.
     *  - tipo "despues": la foto del daño ya arreglado; la puede subir cualquier usuario
     *    y reemplaza la anterior.
     */
    async agregar(puntoId: string, data: FotoDTO, usuario: UsuarioSesion, llave?: string): Promise<Punto> {
        const id = this.puntoService.toObjectId(puntoId);
        const tipo = this.tipo(data?.tipo);
        const { mime, bytes } = this.imagen(data?.imagen);

        let punto: Punto;
        if (tipo === "foto") {
            punto = await this.puntoService.exigirPropietario(id, usuario, llave);
            if ((punto.fotos ?? []).length >= MAX_FOTOS) {
                throw new BadRequestError(`Un punto puede tener máximo ${MAX_FOTOS} fotos`);
            }
        } else {
            punto = await this.puntoService.findById(puntoId);
            if (punto.categoria !== "reporte") {
                throw new BadRequestError("La foto del 'después' solo aplica a reportes (huecos, daños)");
            }
        }

        const foto = await this.fotoRepository.create({
            puntoId: id,
            tipo,
            mime,
            datos: new Binary(bytes),
            tamano: bytes.length,
            usuarioId: new ObjectId(usuario.id),
            createdAt: new Date(),
        });

        if (tipo === "foto") {
            return this.encontrado(await this.puntoRepository.agregarFoto(id, foto._id!));
        }
        if (punto.fotoDespues) {
            await this.fotoRepository.delete(punto.fotoDespues);
        }
        return this.encontrado(await this.puntoRepository.update(id, { fotoDespues: foto._id!, updatedAt: new Date() }));
    }

    // Quita una foto. La del punto solo la quita su dueño; la del "después", su dueño o quien la subió.
    async eliminar(puntoId: string, fotoId: string, usuario: UsuarioSesion, llave?: string): Promise<Punto> {
        const id = this.puntoService.toObjectId(puntoId);
        const foto = await this.fotoRepository.findById(this.puntoService.toObjectId(fotoId));
        if (!foto || !foto.puntoId.equals(id)) {
            throw new NotFoundError("Foto no encontrada");
        }
        const subioDespues = foto.tipo === "despues" && foto.usuarioId.toHexString() === usuario.id;
        if (!subioDespues) {
            await this.puntoService.exigirPropietario(id, usuario, llave);
        }
        await this.fotoRepository.delete(foto._id!);
        if (foto.tipo === "despues") {
            return this.encontrado(await this.puntoRepository.update(id, { fotoDespues: null, updatedAt: new Date() }));
        }
        return this.encontrado(await this.puntoRepository.quitarFoto(id, foto._id!));
    }

    async obtener(fotoId: string): Promise<Foto> {
        const foto = await this.fotoRepository.findById(this.puntoService.toObjectId(fotoId));
        if (!foto) {
            throw new NotFoundError("Foto no encontrada");
        }
        return foto;
    }

    private tipo(valor: unknown): TipoFoto {
        if (valor === undefined) return "foto";
        if (typeof valor !== "string" || !TIPOS_FOTO.includes(valor as TipoFoto)) {
            throw new BadRequestError("El campo 'tipo' debe ser 'foto' o 'despues'");
        }
        return valor as TipoFoto;
    }

    private imagen(valor: unknown): { mime: string; bytes: Buffer } {
        const coincide = typeof valor === "string" ? DATA_URL.exec(valor) : null;
        if (!coincide) {
            throw new BadRequestError("El campo 'imagen' debe ser una imagen JPG, PNG o WEBP en formato data URL (base64)");
        }
        const bytes = Buffer.from(coincide[2], "base64");
        if (bytes.length > MAX_BYTES) {
            throw new BadRequestError("La foto es muy pesada (máximo 900 KB)");
        }
        return { mime: coincide[1], bytes };
    }

    private encontrado(punto: Punto | null): Punto {
        if (!punto) {
            throw new NotFoundError("Punto no encontrado");
        }
        return punto;
    }
}
