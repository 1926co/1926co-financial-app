export type PlanTier = "free" | "pro";
export type EmailProviderType = "gmail" | "outlook" | "yahoo" | "imap" | "mock";
export type TxnType = "income" | "expense";

export interface PlanStatus {
  tier: PlanTier;
  isPro: boolean;
  trialStart: string;
  trialEnd: string;
  trialDaysRemaining: number;
  trialPercentElapsed: number;
  trialActive: boolean;
  limits: {
    maxLinkedAccounts: number | null;
    liveTracking: boolean;
    aiInsights: boolean;
    exportEnabled: boolean;
  };
}

export interface LinkedAccount {
  id: string;
  provider: EmailProviderType;
  address: string;
  label: string;
  color: string;
  status: "connected" | "error" | "disconnected";
  lastSyncedAt: string | null;
  createdAt: string;
}

export interface Theme {
  id: string;
  label: string;
  color: string;
  bgColor: string;
  textColor: string;
  keywords: string[];
  isSystem: boolean;
  sortOrder: number;
}

export interface Transaction {
  id: string;
  date: string;
  description: string;
  amount: string; // Prisma Decimal serializes as string
  currency: string; // ISO 4217, e.g. GBP/USD/NGN
  type: TxnType;
  bank: string;
  themeId: string;
  themeLocked: boolean;
  theme: Theme;
  source: "email" | "manual" | "paste";
  createdAt: string;
}

export type PeriodKey = "week" | "month" | "3month" | "all";

export interface DashboardSummary {
  homeCurrency: string;
  metrics: {
    totalIncome: number;
    totalExpenses: number;
    netBalance: number;
    savedOrInvested: number;
  };
  monthlySeries: { month: string; income: number; expense: number }[];
  themeBreakdown: { label: string; color: string; total: number }[];
  bankBreakdown: { bank: string; color: string; total: number }[];
}
