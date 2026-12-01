import { Router } from "express";
import demoRoutes from "../../modules/demo/demo.routes";
import puntoRoutes from "../../modules/puntos/punto.routes";
import fotoRoutes from "../../modules/fotos/foto.routes";
import authRoutes from "../../modules/usuarios/auth.routes";

const router = Router();

router.use("/demo", demoRoutes);
router.use("/auth", authRoutes);
router.use("/puntos", puntoRoutes);
router.use("/fotos", fotoRoutes);

export default router;
