import type { Request, Response } from "express";
import { authService, InvalidCredentialsError } from "../services/authService";

/** Translates HTTP requests into auth service calls and results into responses. */
export const authController = {
  async register(req: Request, res: Response): Promise<void> {
    const { name, email, password } = req.body;
    const result = await authService.register(name, email, password);
    res.status(201).json(result);
  },

  async login(req: Request, res: Response): Promise<void> {
    const { email, password } = req.body;
    try {
      const result = await authService.login(email, password);
      res.status(200).json(result);
    } catch (err) {
      if (err instanceof InvalidCredentialsError) {
        res.status(401).json({ error: err.message });
        return;
      }
      throw err;
    }
  },
};
