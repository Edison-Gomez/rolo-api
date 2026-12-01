import { Request, Response } from "express";
import { usuarioDe } from "../../shared/middlewares/autenticar";
import { AuthService } from "./auth.service";

export class AuthController {

    private readonly authService = new AuthService();

    registro = async (req: Request, res: Response): Promise<void> => {
        res.status(201).json(await this.authService.registro(req.body));
    };

    login = async (req: Request, res: Response): Promise<void> => {
        res.status(200).json(await this.authService.login(req.body));
    };

    yo = async (_req: Request, res: Response): Promise<void> => {
        res.status(200).json(await this.authService.yo(usuarioDe(res).id));
    };
}
