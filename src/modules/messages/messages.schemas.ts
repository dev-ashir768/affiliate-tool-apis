import { z } from "zod";

export const messagesShopQuerySchema = z.object({
  shopId: z.string().min(1),
  pageToken: z.string().optional().nullable(),
  pageSize: z.coerce.number().int().min(1).max(50).optional(),
  /** When true, refresh from TikTok OpenAPI. Default true. */
  sync: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => v !== "false"),
});

export const createConversationSchema = z.object({
  shopId: z.string().min(1),
  creatorId: z.string().min(1),
});

export const sendImMessageSchema = z
  .object({
    text: z.string().trim().min(1).max(2000).optional(),
    /** TikTok product id for PRODUCT_CARD messages. */
    productId: z.string().trim().min(1).max(64).optional(),
    /** Base64 (optionally data-URL) image for IMAGE messages. */
    imageBase64: z.string().min(1).max(14_000_000).optional(),
    imageMimeType: z
      .enum([
        "image/jpeg",
        "image/jpg",
        "image/png",
        "image/gif",
        "image/webp",
      ])
      .optional(),
    imageFilename: z.string().trim().min(1).max(120).optional(),
  })
  .refine(
    (v) => Boolean(v.text) || Boolean(v.productId) || Boolean(v.imageBase64),
    {
      message: "Provide text, productId, or imageBase64",
      path: ["text"],
    },
  );

export const markReadSchema = z.object({
  shopId: z.string().min(1),
  conversationIds: z.array(z.string().min(1)).min(1).max(20),
});
