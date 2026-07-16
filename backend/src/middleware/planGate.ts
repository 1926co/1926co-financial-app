import { NextFunction, Request, Response } from "express";
import { getPlanStatus } from "../services/planService";
import { HttpError } from "./errorHandler";

/** Use after requireAuth. Blocks the route unless the user's plan is Pro. */
export function requirePro(req: Request, res: Response, next: NextFunction) {
  if (!req.user) throw new HttpError(401, "Unauthenticated");
  const plan = getPlanStatus(req.user);
  if (!plan.isPro) {
    throw new HttpError(403, "This feature requires the Pro plan");
  }
  next();
}
