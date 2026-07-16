import { Router } from "express";
import { asyncHandler } from "../utils/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { listBanks } from "../services/bankRegistry";

export const banksRouter = Router();
banksRouter.use(requireAuth);

// Reference data for the frontend (bank name + brand colour) so bank-colour
// lookups aren't duplicated as a hardcoded map in the client (PRD 9.3 —
// banks are DB-backed and editable by a future admin layer).
banksRouter.get(
  "/",
  asyncHandler(async (_req, res) => {
    const banks = listBanks().map((b) => ({ name: b.name, color: b.color }));
    res.json({ banks });
  })
);
