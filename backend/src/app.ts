import express from "express";
import cors from "cors";

const app = express();
app.use(cors());
app.use(express.json());

/** Liveness probe used by tests and deployment health checks. */
app.get("/api/health", (_req, res) => {
  res.status(200).json({ status: "ok" });
});

export default app;