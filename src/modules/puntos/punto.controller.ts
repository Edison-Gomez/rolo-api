import { Request, Response } from "express";
import { aRespuesta } from "./punto.model";
import { usuarioDe } from "../../shared/middlewares/autenticar";
import { PuntoService } from "./punto.service";

// Llave secreta del celular (respaldo para los puntos de antes del login).
const llave = (req: Request): string | undefined => req.get("x-rolo-llave") || undefined;

export class PuntoController {

    private readonly puntoService = new PuntoService();

    create = async (req: Request, res: Response): Promise<void> => {
        const punto = await this.puntoService.create(req.body, usuarioDe(res), llave(req));
        res.status(201).json(aRespuesta(punto));
    };

    findAll = async (req: Request, res: Response): Promise<void> => {
        const puntos = await this.puntoService.findAll(req.query as Record<string, unknown>);
        res.status(200).json(puntos.map(aRespuesta));
    };

    findById = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
        const punto = await this.puntoService.findById(req.params.id);
        res.status(200).json(aRespuesta(punto));
    };

    update = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
        const punto = await this.puntoService.update(req.params.id, req.body, usuarioDe(res), llave(req));
        res.status(200).json(aRespuesta(punto));
    };

    confirmar = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
        const punto = await this.puntoService.confirmar(req.params.id, usuarioDe(res));
        res.status(200).json(aRespuesta(punto));
    };

    cambiarEstado = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
        const punto = await this.puntoService.cambiarEstado(req.params.id, req.body?.resuelto);
        res.status(200).json(aRespuesta(punto));
    };

    delete = async (req: Request<{ id: string }>, res: Response): Promise<void> => {
        await this.puntoService.delete(req.params.id, usuarioDe(res), llave(req));
        res.status(204).send();
    };
}
