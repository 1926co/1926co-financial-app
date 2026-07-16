import express from "express";
import cors from "cors";
import { env } from "./config/env";
import { authRouter } from "./routes/auth.routes";
import { accountsRouter } from "./routes/accounts.routes";
import { themesRouter } from "./routes/themes.routes";
import { transactionsRouter } from "./routes/transactions.routes";
import { parseRouter } from "./routes/parse.routes";
import { dashboardRouter } from "./routes/dashboard.routes";
import { billingRouter } from "./routes/billing.routes";
import { syncRouter } from "./routes/sync.routes";
import { banksRouter } from "./routes/banks.routes";
import { errorHandler } from "./middleware/errorHandler";

export function createApp() {
  const app = express();

  app.use(cors({ origin: env.corsOrigin }));
  app.use(express.json());

  app.get("/health", (_req, res) => res.json({ ok: true }));

  app.use("/api/auth", authRouter);
  app.use("/api/accounts", accountsRouter);
  app.use("/api/themes", themesRouter);
  app.use("/api/transactions", transactionsRouter);
  app.use("/api/parse", parseRouter);
  app.use("/api/dashboard", dashboardRouter);
  app.use("/api/billing", billingRouter);
  app.use("/api/sync", syncRouter);
  app.use("/api/banks", banksRouter);

  app.use(errorHandler);

  return app;
}
