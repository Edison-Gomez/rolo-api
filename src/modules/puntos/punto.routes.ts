import { Router } from "express";
import { PuntoController } from "./punto.controller";
import { FotoController } from "../fotos/foto.controller";
import { asyncHandler } from "../../shared/middlewares/asyncHandler";
import { autenticar } from "../../shared/middlewares/autenticar";

const router = Router();
const puntoController = new PuntoController();
const fotoController = new FotoController();

// Ver es libre; crear, editar, borrar, confirmar y subir fotos requieren iniciar sesión.
router.get("/", asyncHandler(puntoController.findAll));
router.get("/:id", asyncHandler(puntoController.findById));
router.post("/", autenticar, asyncHandler(puntoController.create));
router.put("/:id", autenticar, asyncHandler(puntoController.update));
router.delete("/:id", autenticar, asyncHandler(puntoController.delete));

// Acciones propias de Rolo
router.post("/:id/confirmar", autenticar, asyncHandler(puntoController.confirmar));
router.patch("/:id/estado", autenticar, asyncHandler(puntoController.cambiarEstado));

// Fotos del punto (se guardan en MongoDB, colección "fotos")
router.post("/:id/fotos", autenticar, asyncHandler(fotoController.agregar));
router.delete("/:id/fotos/:fotoId", autenticar, asyncHandler(fotoController.eliminar));

export default router;
