import { Router } from "express";
import { asyncHandler } from "../../shared/middlewares/asyncHandler";
import { FotoController } from "./foto.controller";

const router = Router();
const fotoController = new FotoController();

// Ver una foto (pública, para usarla en <img>)
router.get("/:id", asyncHandler(fotoController.ver));

export default router;
