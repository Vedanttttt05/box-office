import { Router } from "express";
import { bookingController } from "../controllers/bookingController";
import { requireAuth } from "../middleware/requireAuth";

/** Booking endpoints, mounted at /api/bookings. Booking itself is POST /api/events/:id/book. */
const router = Router();

router.get("/me", requireAuth, bookingController.listMine);

export default router;
