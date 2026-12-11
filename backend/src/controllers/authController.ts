import type { Request, Response } from "express";
import { authService } from "../services/authService";
import type { LoginInput, RegisterInput } from "../validation/authSchemas";

/**
 * Translates HTTP requests into auth service calls and results into responses.
 * Errors propagate to the central error middleware (Express 5 forwards async rejections).
 */
export const authController = {
  async register(req: Request, res: Response): Promise<void> {
    // Already checked by validateBody(registerSchema) in the route.
    const { name, email, password } = req.body as RegisterInput;
    const result = await authService.register(name, email, password);
    res.status(201).json(result);
  },

  async login(req: Request, res: Response): Promise<void> {
    // Already checked by validateBody(loginSchema) in the route.
    const { email, password } = req.body as LoginInput;
    const result = await authService.login(email, password);
    res.status(200).json(result);
  },
};
