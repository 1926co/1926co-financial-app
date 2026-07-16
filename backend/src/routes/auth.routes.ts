import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../db/prisma";
import { asyncHandler } from "../utils/asyncHandler";
import { signToken } from "../utils/jwt";
import { computeTrialEnd, getPlanStatus } from "../services/planService";
import { currencyForCountry } from "../services/currency";
import { DEFAULT_THEMES } from "../seed/defaultThemes";
import { requireAuth } from "../middleware/auth";
import { HttpError } from "../middleware/errorHandler";
import { User } from "@prisma/client";

export const authRouter = Router();

const credentialsSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, "Password must be at least 8 characters"),
  // ISO 3166-1 alpha-2, e.g. "GB" — defaults to GB if the client can't detect one.
  country: z.string().length(2).optional().default("GB"),
});

const loginSchema = credentialsSchema.pick({ email: true, password: true });

function toPublicUser(user: User) {
  return { id: user.id, email: user.email, country: user.country, homeCurrency: user.homeCurrency };
}

authRouter.post(
  "/signup",
  asyncHandler(async (req, res) => {
    const { email, password, country } = credentialsSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) throw new HttpError(409, "An account with this email already exists");

    const passwordHash = await bcrypt.hash(password, 10);
    const trialStart = new Date();
    const countryCode = country.toUpperCase();

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        trialStart,
        trialEnd: computeTrialEnd(trialStart),
        country: countryCode,
        homeCurrency: currencyForCountry(countryCode),
        themes: {
          create: DEFAULT_THEMES.map((t) => ({
            label: t.label,
            color: t.color,
            bgColor: t.bgColor,
            textColor: t.textColor,
            keywords: t.keywords,
            isSystem: t.isSystem,
            sortOrder: t.sortOrder,
          })),
        },
      },
    });

    const token = signToken({ userId: user.id });
    res.status(201).json({ token, user: toPublicUser(user), plan: getPlanStatus(user) });
  })
);

authRouter.post(
  "/login",
  asyncHandler(async (req, res) => {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw new HttpError(401, "Invalid email or password");

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw new HttpError(401, "Invalid email or password");

    const token = signToken({ userId: user.id });
    res.json({ token, user: toPublicUser(user), plan: getPlanStatus(user) });
  })
);

authRouter.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = req.user!;
    res.json({ user: toPublicUser(user), plan: getPlanStatus(user) });
  })
);

const profileSchema = z.object({
  country: z.string().length(2),
});

// Lets a user change their home country/currency later (PRD-adjacent: not in
// the original spec, added so the currency isn't fixed forever at signup).
authRouter.patch(
  "/profile",
  requireAuth,
  asyncHandler(async (req, res) => {
    const { country } = profileSchema.parse(req.body);
    const countryCode = country.toUpperCase();
    const user = await prisma.user.update({
      where: { id: req.user!.id },
      data: { country: countryCode, homeCurrency: currencyForCountry(countryCode) },
    });
    res.json({ user: toPublicUser(user) });
  })
);
