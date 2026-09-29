import type { PageTrackingConfig } from "./types";

/**
 * Page tracking for aspirantmitraa-frontend-ts.
 *
 * Track all public pages (marketing, legal, product, predictors, etc.).
 * Exclude only authenticated internal surfaces:
 * - `/dashboard/**` — logged-in learner dashboard
 * - `/admin/**` — internal admin dashboard
 */
export const aspirantMitraaPageTracking: PageTrackingConfig = {
  enabled: true,
  include: ["/**"],
  exclude: [
    "/dashboard",
    "/dashboard/**",
    "/admin",
    "/admin/**",
  ],
};
