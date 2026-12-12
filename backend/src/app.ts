import express from "express";
import cors from "cors";
import authRouter from "./routes/auth";
import bookingsRouter from "./routes/bookings";
import eventsRouter from "./routes/events";
import { errorHandler } from "./middleware/errorHandler";

const app = express();
app.use(cors());
app.use(express.json());

/** Liveness probe used by tests and deployment health checks. */
app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/events", eventsRouter);
app.use("/api/bookings", bookingsRouter);

// Must stay last so it catches errors from every route above.
app.use(errorHandler);

export default app;