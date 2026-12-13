import express from "express";
import cors from "cors";
import authRouter from "./routes/auth";
import bookingsRouter from "./routes/bookings";
import eventsRouter from "./routes/events";
import { RouteNotFoundError } from "./errors/requestErrors";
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

// Reached only when no route above matched, so the 404 has the API's error shape too.
app.use((_req, _res, next) => next(new RouteNotFoundError()));

// Must stay last so it catches errors from every route above.
app.use(errorHandler);

export default app;