import { z } from "zod";
import {
  TIKTOK_GMV_RANGES,
  TIKTOK_UNITS_SOLD_RANGES,
} from "../../lib/tiktok-shop/marketplace-filters.js";

const tikTokGmvRangeSchema = z.enum(TIKTOK_GMV_RANGES);
const tikTokUnitsSoldRangeSchema = z.enum(TIKTOK_UNITS_SOLD_RANGES);

export function isYyyyMmDdCalendarDate(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return false;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(`${value}T00:00:00.000Z`);

  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
  );
}

export const discoverySearchSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().optional(),
  region: z.enum(["US", "UK"]).optional(),
  minFollowers: z.coerce.number().int().nonnegative().optional(),
  maxFollowers: z.coerce.number().int().nonnegative().optional(),
  minUnitsSold: z.coerce.number().int().nonnegative().optional(),
  /** Exact GMV floor in cents (from parsed gmvAmount). */
  minGmvCents: z.coerce.number().int().nonnegative().optional(),
  /** Official TikTok Marketplace GMV band enum. */
  gmvRange: tikTokGmvRangeSchema.optional(),
  /** Official TikTok Marketplace units-sold band enum. */
  unitsSoldRange: tikTokUnitsSoldRangeSchema.optional(),
  /** Legacy substring match on stored gmvRange labels. */
  gmvRangeContains: z.string().trim().max(40).optional(),
  /**
   * Local index filter on avg_ec_video_view_count.
   * TikTok marketplace search uses content_performance.avg_video_views (0–100000).
   */
  minAvgViews: z.coerce.number().int().min(0).max(100_000).optional(),
  /** Local index filter on stored video publish count (not an official search filter). */
  minVideoPosts: z.coerce.number().int().nonnegative().optional(),
  /**
   * Local freshness: metricsSyncedAt within N days.
   * Official Marketplace GMV/performance data is always last-30-days.
   */
  gmvWindowDays: z.coerce.number().int().refine((n) => [30, 60, 90].includes(n), {
    message: "gmvWindowDays must be 30, 60, or 90",
  }).optional(),
  hasEmail: z
    .union([z.literal("true"), z.literal("false"), z.boolean()])
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      if (typeof v === "boolean") return v;
      return v === "true";
    }),
  /** Filter by whether the handle exists in the org CRM. */
  savedToCrm: z
    .union([z.literal("true"), z.literal("false"), z.boolean()])
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      if (typeof v === "boolean") return v;
      return v === "true";
    }),
  /** Inclusive lower bound on profile updatedAt (`yyyy-MM-dd`). */
  updatedFrom: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "updatedFrom must be yyyy-MM-dd")
    .refine(isYyyyMmDdCalendarDate, "updatedFrom must be a valid calendar date")
    .optional(),
  /** Inclusive upper bound on profile updatedAt (`yyyy-MM-dd`). */
  updatedTo: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "updatedTo must be yyyy-MM-dd")
    .refine(isYyyyMmDdCalendarDate, "updatedTo must be a valid calendar date")
    .optional(),
  sortBy: z
    .enum(["followers", "units", "updated", "gmv"])
    .optional()
    .default("followers"),
});

export const createDiscoveryProfileSchema = z.object({
  handle: z.string().trim().min(1).max(100),
  displayName: z.string().trim().max(200).optional().nullable(),
  region: z.enum(["US", "UK"]).optional().nullable(),
  followerCount: z.number().int().nonnegative().optional().nullable(),
  categories: z.array(z.string().trim().min(1).max(40)).max(20).optional(),
  bio: z.string().trim().max(2000).optional().nullable(),
  source: z.string().trim().max(40).optional(),
  enabled: z.boolean().optional(),
});

export const importDiscoverySchema = z.object({
  profiles: z.array(createDiscoveryProfileSchema).min(1).max(500),
});

export const tiktokDiscoverySyncSchema = z.object({
  maxPages: z.coerce.number().int().min(1).max(50).optional(),
  keyword: z.string().trim().max(100).optional().nullable(),
  minFollowers: z.coerce.number().int().nonnegative().optional().nullable(),
  maxFollowers: z.coerce.number().int().nonnegative().optional().nullable(),
  gmvRanges: z.array(tikTokGmvRangeSchema).max(4).optional().nullable(),
  unitsSoldRanges: z
    .array(tikTokUnitsSoldRangeSchema)
    .max(4)
    .optional()
    .nullable(),
  /** Official content_performance.avg_video_views (0–100000). */
  avgVideoViews: z.coerce
    .number()
    .int()
    .min(0)
    .max(100_000)
    .optional()
    .nullable(),
  /** Official affiliate_data.post_rate. */
  postRate: z.enum(["ALL", "OK", "GOOD", "BETTER"]).optional().nullable(),
  pageSize: z.union([z.literal(12), z.literal(20)]).optional(),
  /** Niche category ids from TikTok (optional). */
  categoryIds: z
    .array(z.string().trim().min(1).max(40))
    .max(20)
    .optional()
    .nullable(),
  /** OAuth-connected shop. Required for merchant sync; optional for platform env fallback. */
  shopId: z.string().min(1).optional().nullable(),
  /** Platform ops: required when shopId is set. Ignored on merchant routes (uses auth org). */
  organizationId: z.string().min(1).optional().nullable(),
  /**
   * After discovery upsert, push followers/GMV into matching CRM Creator rows.
   * Default true.
   */
  propagateCrm: z.boolean().optional(),
  /** When true, run inline instead of BullMQ (ops/debug). Default false. */
  sync: z.boolean().optional(),
});

export const refreshCreatorMetricsSchema = z.object({
  shopId: z.string().min(1),
  /** Limit how many CRM creators to refresh (default 50, max 100). */
  limit: z.coerce.number().int().min(1).max(100).optional(),
  /** When true, run inline. Default false → queue. */
  sync: z.boolean().optional(),
});

export const discoveryCrawlPlanSchema = z.object({
  shopId: z.string().min(1),
  organizationId: z.string().min(1),
  region: z.enum(["US", "UK"]).optional(),
  skipDays: z.coerce.number().int().min(0).max(90).optional(),
  maxPages: z.coerce.number().int().min(1).max(20).optional(),
  pageSize: z.union([z.literal(12), z.literal(20)]).optional(),
  maxCells: z.coerce.number().int().min(1).max(5_000).optional(),
  followerBands: z
    .array(z.number().int().nonnegative())
    .min(1)
    .max(20)
    .optional(),
  keywords: z.array(z.string().trim().min(1).max(100)).max(500).optional(),
  /** When true, run planner inline (enqueue cells immediately). Default false → queue plan job. */
  sync: z.boolean().optional(),
});

export const discoveryMetricsRefreshSchema = z.object({
  shopId: z.string().min(1),
  organizationId: z.string().min(1),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  olderThanHours: z.coerce.number().int().min(1).max(24 * 90).optional(),
  sync: z.boolean().optional(),
});

export const crawlTermListSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(200).default(50),
  region: z.enum(["US", "UK"]).optional(),
  search: z.string().optional(),
  enabled: z
    .union([z.literal("true"), z.literal("false"), z.boolean()])
    .optional()
    .transform((v) => {
      if (v === undefined) return undefined;
      if (typeof v === "boolean") return v;
      return v === "true";
    }),
});

export const createCrawlTermSchema = z.object({
  keyword: z.string().trim().min(1).max(100),
  region: z.enum(["US", "UK"]).optional().nullable(),
  enabled: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export const patchCrawlTermSchema = z.object({
  keyword: z.string().trim().min(1).max(100).optional(),
  region: z.enum(["US", "UK"]).optional().nullable(),
  enabled: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export const createOrderSchema = z.object({
  externalOrderId: z.string().trim().min(1).max(120),
  gmvCents: z.number().int().nonnegative(),
  currency: z.string().trim().min(3).max(8).default("USD"),
  status: z.enum(["PENDING", "PAID", "REFUNDED", "CANCELED"]).optional(),
  orderedAt: z.string().datetime(),
  shopId: z.string().min(1).optional().nullable(),
  creatorId: z.string().min(1).optional().nullable(),
  commissionCents: z.number().int().nonnegative().optional(),
});

export const syncOrdersSchema = z.object({
  shopId: z.string().min(1),
  lookbackDays: z.coerce.number().int().min(1).max(90).optional(),
  maxPages: z.coerce.number().int().min(1).max(10).optional(),
});
