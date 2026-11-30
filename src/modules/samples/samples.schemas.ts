import { z } from "zod";

export const syncSamplesSchema = z.object({
  shopId: z.string().min(1),
  maxPages: z.coerce.number().int().min(1).max(10).optional(),
});

/** TikTok Affiliate Seller reject_reason enum (required when REJECT). */
export const sampleRejectReasonSchema = z.enum([
  "NOT_MATCH",
  "OFFLINE",
  "OUT_OF_STOCK",
  "OTHER",
]);

export const reviewSampleSchema = z
  .object({
    action: z.enum(["APPROVE", "REJECT"]),
    /** TikTok reject_reason — required when action is REJECT. */
    rejectReason: sampleRejectReasonSchema.optional(),
    /** Optional CRM-only note (not sent as TikTok reject_reason). */
    note: z.string().trim().max(500).optional().nullable(),
  })
  .superRefine((val, ctx) => {
    if (val.action === "REJECT" && !val.rejectReason) {
      ctx.addIssue({
        code: "custom",
        message: "rejectReason is required when rejecting a sample",
        path: ["rejectReason"],
      });
    }
  });

export const createSampleSchema = z.object({
  shopId: z.string().min(1),
  creatorId: z.string().min(1).optional().nullable(),
  productTitle: z.string().trim().max(200).optional().nullable(),
  externalProductId: z.string().trim().max(64).optional().nullable(),
  creatorUsername: z.string().trim().max(100).optional().nullable(),
  note: z.string().trim().max(500).optional().nullable(),
});

export const listSamplesQuerySchema = z.object({
  status: z
    .enum([
      "PENDING",
      "APPROVED",
      "REJECTED",
      "FULFILLING",
      "FULFILLED",
      "FAILED",
      "CANCELED",
    ])
    .optional(),
  shopId: z.string().min(1).optional(),
});
