import { User } from "@prisma/client";
import { env } from "../config/env";

export const FREE_ACCOUNT_LIMIT = 2;

export interface PlanStatus {
  tier: "free" | "pro";
  isPro: boolean;
  trialStart: Date;
  trialEnd: Date;
  trialDaysRemaining: number;
  trialPercentElapsed: number;
  trialActive: boolean;
  limits: {
    maxLinkedAccounts: number | null; // null = unlimited
    liveTracking: boolean;
    aiInsights: boolean;
    exportEnabled: boolean;
  };
}

/**
 * Single source of truth for the feature gating matrix (PRD 3.4).
 * Every route that needs to know "can this user do X" should go through here
 * rather than re-deriving it from `user.planTier` inline.
 */
export function getPlanStatus(user: User): PlanStatus {
  const isPro = user.planTier === "pro";
  const now = new Date();
  const trialActive = now < user.trialEnd;
  const msRemaining = Math.max(0, user.trialEnd.getTime() - now.getTime());
  const trialDaysRemaining = Math.ceil(msRemaining / 86_400_000);
  const totalMs = user.trialEnd.getTime() - user.trialStart.getTime();
  const elapsedMs = now.getTime() - user.trialStart.getTime();
  const trialPercentElapsed = totalMs <= 0 ? 100 : Math.min(100, Math.round((elapsedMs / totalMs) * 100));

  return {
    tier: user.planTier,
    isPro,
    trialStart: user.trialStart,
    trialEnd: user.trialEnd,
    trialDaysRemaining,
    trialPercentElapsed,
    trialActive,
    limits: {
      // Trial or Pro: unlimited. Free (post-trial): capped. (PRD 3.3 — trial gives
      // "all Free-tier features", and Free's account cap is a Free-tier limit, so
      // during an active trial we don't apply it either way since tier stays 'free'
      // conceptually but the trial is meant to feel like full access — we treat
      // trialActive the same as free-tier limits per 3.1/3.3: the trial IS the free
      // tier's feature set, just with an added countdown banner.)
      maxLinkedAccounts: isPro ? null : FREE_ACCOUNT_LIMIT,
      liveTracking: isPro,
      aiInsights: isPro,
      exportEnabled: isPro,
    },
  };
}

export function computeTrialEnd(from: Date = new Date()): Date {
  const end = new Date(from);
  end.setDate(end.getDate() + env.trialDays);
  return end;
}
