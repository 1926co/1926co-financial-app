import { Router } from "express";
import { z } from "zod";
import { prisma } from "../db/prisma";
import { asyncHandler } from "../utils/asyncHandler";
import { requireAuth } from "../middleware/auth";
import { HttpError } from "../middleware/errorHandler";
import { reassignAllForUser } from "../services/themeEngine";

export const themesRouter = Router();
themesRouter.use(requireAuth);

const PALETTE = [
  { color: "#7F77DD", bgColor: "#EEEDFE", textColor: "#3C3489" },
  { color: "#378ADD", bgColor: "#E6F1FB", textColor: "#0C447C" },
  { color: "#D4537E", bgColor: "#FBEAF0", textColor: "#72243E" },
  { color: "#BA7517", bgColor: "#FAEEDA", textColor: "#633806" },
];

themesRouter.get(
  "/",
  asyncHandler(async (req, res) => {
    const themes = await prisma.theme.findMany({
      where: { userId: req.user!.id },
      orderBy: { sortOrder: "asc" },
    });
    res.json({ themes });
  })
);

themesRouter.post(
  "/",
  asyncHandler(async (req, res) => {
    const { label } = z.object({ label: z.string().min(1) }).parse(req.body);
    const userId = req.user!.id;

    const [count, other] = await Promise.all([
      prisma.theme.count({ where: { userId } }),
      prisma.theme.findFirst({ where: { userId, isSystem: true, label: "Other" } }),
    ]);
    if (!other) throw new HttpError(500, "Missing 'Other' fallback theme for this account");

    const palette = PALETTE[count % PALETTE.length];
    // New themes insert before "Other" (PRD 5.3.2): shift Other's sortOrder up by one.
    const theme = await prisma.$transaction(async (tx) => {
      await tx.theme.update({ where: { id: other.id }, data: { sortOrder: other.sortOrder + 1 } });
      return tx.theme.create({
        data: {
          userId,
          label,
          keywords: [],
          isSystem: false,
          sortOrder: other.sortOrder,
          ...palette,
        },
      });
    });

    res.status(201).json({ theme });
  })
);

const updateThemeSchema = z.object({
  label: z.string().min(1).optional(),
  keywords: z.array(z.string().min(1)).optional(),
});

themesRouter.patch(
  "/:id",
  asyncHandler(async (req, res) => {
    const body = updateThemeSchema.parse(req.body);
    const theme = await prisma.theme.findFirst({ where: { id: req.params.id, userId: req.user!.id } });
    if (!theme) throw new HttpError(404, "Theme not found");

    const updated = await prisma.theme.update({ where: { id: theme.id }, data: body });

    // "Adding/removing a keyword re-runs auto-assignment across all transactions
    // immediately" (PRD 5.3.2).
    if (body.keywords) {
      await reassignAllForUser(req.user!.id);
    }

    res.json({ theme: updated });
  })
);

themesRouter.delete(
  "/:id",
  asyncHandler(async (req, res) => {
    const userId = req.user!.id;
    const theme = await prisma.theme.findFirst({ where: { id: req.params.id, userId } });
    if (!theme) throw new HttpError(404, "Theme not found");
    if (theme.isSystem && theme.label === "Other") {
      throw new HttpError(400, "The 'Other' theme cannot be deleted");
    }

    const other = await prisma.theme.findFirst({ where: { userId, isSystem: true, label: "Other" } });
    if (!other) throw new HttpError(500, "Missing 'Other' fallback theme for this account");

    await prisma.$transaction(async (tx) => {
      // Move every transaction off the theme being deleted before removing the row
      // (FK constraint), then let auto-assignment re-sort the unlocked ones.
      await tx.transaction.updateMany({
        where: { userId, themeId: theme.id },
        data: { themeId: other.id },
      });
      await tx.theme.delete({ where: { id: theme.id } });
    });

    await reassignAllForUser(userId);
    res.status(204).send();
  })
);

themesRouter.post(
  "/reassign-all",
  asyncHandler(async (req, res) => {
    const updated = await reassignAllForUser(req.user!.id);
    res.json({ updated });
  })
);
