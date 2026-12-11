import { Router } from "express";
import { authController } from "../controllers/authController";

/** Public auth endpoints, mounted at /api/auth. */
const router = Router();

router.post("/register", authController.register);
router.post("/login", authController.login);

export default router;
