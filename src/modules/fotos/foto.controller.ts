import { Request, Response } from "express";
import { usuarioDe } from "../../shared/middlewares/autenticar";
import { aRespuesta } from "../puntos/punto.model";
import { FotoService } from "./foto.service";

const llave = (req: Request): string | undefined => req.get("x-rolo-llave") || undefined;

export class FotoController {

    private readonly fotoService = new FotoService();

    // POST /puntos/:id/fotos   { imagen: "data:image/jpeg;base64,...", tipo?: "foto" | "despues" }
    agregar = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
        const punto = await this.fotoService.agregar(req.params.id, req.body, usuarioDe(res), llave(req));
        res.status(201).json(aRespuesta(punto));
    };

    // DELETE /puntos/:id/fotos/:fotoId
    eliminar = async (req: Request<{ id: string; fotoId: string }>, res: Response): Promise<void> => {
        const punto = await this.fotoService.eliminar(req.params.id, req.params.fotoId, usuarioDe(res), llave(req));
        res.status(200).json(aRespuesta(punto));
    };

    // GET /fotos/:id  -> la imagen tal cual (se puede usar directo en <img src="...">)
    ver = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
        const foto = await this.fotoService.obtener(req.params.id);
        res.set({
            "Content-Type": foto.mime,
            "Content-Length": String(foto.tamano),
            // Una foto nunca cambia (si se reemplaza, cambia el id): se puede guardar en caché para siempre.
            "Cache-Control": "public, max-age=31536000, immutable",
        });
        res.status(200).send(Buffer.from(foto.datos.buffer));
    };
}
