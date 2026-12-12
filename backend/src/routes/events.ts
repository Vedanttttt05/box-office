import { Router } from "express";
import { bookingController } from "../controllers/bookingController";
import { eventController } from "../controllers/eventController";
import { requireAuth } from "../middleware/requireAuth";
import { requireRole } from "../middleware/requireRole";
import { validateBody } from "../middleware/validateBody";
import { validateQuery } from "../middleware/validateQuery";
import { bookTicketsSchema } from "../validation/bookingSchemas";
import {
  addSeatsSchema,
  createEventSchema,
  searchEventsSchema,
  updateEventSchema,
} from "../validation/eventSchemas";

/** Event endpoints, mounted at /api/events. */
const router = Router();

router.get("/", requireAuth, eventController.list);
router.get("/search", requireAuth, validateQuery(searchEventsSchema), eventController.search);
router.post("/", requireAuth, requireRole("ADMIN"), validateBody(createEventSchema), eventController.create);
router.put("/:id", requireAuth, requireRole("ADMIN"), validateBody(updateEventSchema), eventController.update);
router.delete("/:id", requireAuth, requireRole("ADMIN"), eventController.delete);
router.post("/:id/add-seats", requireAuth, requireRole("ADMIN"), validateBody(addSeatsSchema), eventController.addSeats);
router.post("/:id/book", requireAuth, validateBody(bookTicketsSchema), bookingController.book);

export default router;
