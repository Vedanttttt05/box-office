import { Router } from "express";
import { eventController } from "../controllers/eventController";
import { requireAuth } from "../middleware/requireAuth";
import { requireRole } from "../middleware/requireRole";

/** Event endpoints, mounted at /api/events. */
const router = Router();

router.post("/", requireAuth, requireRole("ADMIN"), eventController.create);

export default router;
