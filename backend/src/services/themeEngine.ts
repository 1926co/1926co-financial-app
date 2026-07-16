import { Theme } from "@prisma/client";
import { prisma } from "../db/prisma";

/**
 * First theme (in sortOrder) whose keyword appears as a case-insensitive
 * substring of the description wins. Falls back to the catch-all "Other"
 * theme if nothing matches (PRD 5.3: "A transaction is auto-assigned to the
 * first theme whose keyword appears... If no keyword matches, it falls to
 * the catch-all Other theme.").
 */
export function autoAssignTheme(description: string, themes: Theme[]): Theme {
  const desc = description.toLowerCase();
  const ordered = [...themes].sort((a, b) => a.sortOrder - b.sortOrder);
  for (const theme of ordered) {
    if (theme.isSystem && theme.label === "Other") continue; // Other is the fallback, checked last
    for (const kw of theme.keywords) {
      if (kw && desc.includes(kw.toLowerCase())) return theme;
    }
  }
  const other = ordered.find((t) => t.isSystem && t.label === "Other");
  if (!other) {
    throw new Error("No 'Other' fallback theme found for user — seed data is missing");
  }
  return other;
}

/**
 * Re-runs auto-assignment across every transaction for a user that hasn't
 * been manually locked (themeLocked = false). Used by "Re-assign all
 * transactions" and whenever a theme's keyword list changes.
 */
export async function reassignAllForUser(userId: string): Promise<number> {
  const [themes, transactions] = await Promise.all([
    prisma.theme.findMany({ where: { userId } }),
    prisma.transaction.findMany({ where: { userId, themeLocked: false } }),
  ]);

  let updated = 0;
  for (const txn of transactions) {
    const theme = autoAssignTheme(txn.description, themes);
    if (theme.id !== txn.themeId) {
      await prisma.transaction.update({ where: { id: txn.id }, data: { themeId: theme.id } });
      updated++;
    }
  }
  return updated;
}
