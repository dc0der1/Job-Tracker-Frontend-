/**
 * Client-safe plan details for the comparison on the Plan page. The backend
 * (Plan.java) is the authority: it enforces the limits, and /api/account
 * reports the ones that apply to the signed-in user.
 */

export type PlanId = "FREE" | "PREMIUM";

export type PlanLimits = {
  maxBoards: number;
  maxFolders: number;
  maxFiles: number;
  /** Bytes. */
  maxStorage: number;
};

export const PLANS: Record<PlanId, { name: string; limits: PlanLimits }> = {
  FREE: {
    name: "Free",
    limits: { maxBoards: 3, maxFolders: 10, maxFiles: 20, maxStorage: 50 * 1024 * 1024 },
  },
  PREMIUM: {
    name: "Premium",
    limits: { maxBoards: 25, maxFolders: 100, maxFiles: 500, maxStorage: 1024 * 1024 * 1024 },
  },
};

/**
 * Premium's prices in kronor, VAT included. They must match the prices set up
 * in Stripe, which is what's actually charged.
 */
export const PREMIUM_PRICES = { MONTH: 49, YEAR: 490 } as const;

/** Where users write about their plan, billing or refunds. */
export const SUPPORT_EMAIL = "support@jobtrackstar.com";

/** A plan's storage allowance: "50 MB", "1 GB". */
export function formatStorageLimit(bytes: number): string {
  const mb = bytes / (1024 * 1024);
  return mb >= 1024 && mb % 1024 === 0 ? `${mb / 1024} GB` : `${Math.round(mb)} MB`;
}
