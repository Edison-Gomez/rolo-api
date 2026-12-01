import { Router } from "express";
import { asyncHandler } from "../../shared/middlewares/asyncHandler";
import { autenticar } from "../../shared/middlewares/autenticar";
import { AuthController } from "./auth.controller";

const router = Router();
const authController = new AuthController();

router.post("/registro", asyncHandler(authController.registro));
router.post("/login", asyncHandler(authController.login));
router.get("/yo", autenticar, asyncHandler(authController.yo));

export default router;
