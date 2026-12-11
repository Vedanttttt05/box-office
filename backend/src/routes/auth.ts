import { Router } from "express";
import { authController } from "../controllers/authController";
import { validateBody } from "../middleware/validateBody";
import { loginSchema, registerSchema } from "../validation/authSchemas";

/** Public auth endpoints, mounted at /api/auth. */
const router = Router();

router.post("/register", validateBody(registerSchema), authController.register);
router.post("/login", validateBody(loginSchema), authController.login);

export default router;
