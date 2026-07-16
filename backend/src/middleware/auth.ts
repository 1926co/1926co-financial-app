import { NextFunction, Request, Response } from "express";
import { prisma } from "../db/prisma";
import { verifyToken } from "../utils/jwt";

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  // EventSource (used for the Pro live-tracking stream) can't set custom
  // headers, so that one route passes the token as ?token= instead. Every
  // other route uses the standard Authorization header.
  const queryToken = typeof req.query.token === "string" ? req.query.token : undefined;
  const rawToken = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : queryToken;
  if (!rawToken) {
    return res.status(401).json({ error: "Missing bearer token" });
  }
  try {
    const { userId } = verifyToken(rawToken);
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(401).json({ error: "Invalid token" });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: "Invalid or expired token" });
  }
}
