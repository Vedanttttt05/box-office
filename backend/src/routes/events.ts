import { Router } from "express";
import { eventController } from "../controllers/eventController";

/** Event endpoints, mounted at /api/events. */
const router = Router();

router.post("/", eventController.create);

export default router;
