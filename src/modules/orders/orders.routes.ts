import { Router } from "express";
import { AppError } from "../../lib/errors.js";
import { validateBody } from "../../middleware/validate.js";
import { authenticate } from "../../middleware/authenticate.js";
import { requirePaidAccess } from "../../middleware/require-paid-access.js";
import { requireOrg } from "../../middleware/require-org.js";
import { requireRole } from "../../middleware/require-role.js";
import { createOrderSchema, syncOrdersSchema } from "../discovery/discovery.schemas.js";
import {
  analyticsOverview,
  createOrder,
  listOrders,
  syncOrgAffiliateOrders,
} from "./orders.service.js";

export const ordersRoutes = Router();

ordersRoutes.use(authenticate, requireOrg, requirePaidAccess);

ordersRoutes.get("/", async (req, res, next) => {
  try {
    if (!req.auth?.orgId) throw new AppError("UNAUTHORIZED", "Missing org", 401);
    res.json(await listOrders(req.auth.orgId));
  } catch (err) {
    next(err);
  }
});

ordersRoutes.post(
  "/",
  requireRole("OWNER", "ADMIN"),
  validateBody(createOrderSchema),
  async (req, res, next) => {
    try {
      if (!req.auth?.orgId) {
        throw new AppError("UNAUTHORIZED", "Missing org", 401);
      }
      res.status(201).json(await createOrder(req.auth.orgId, req.body));
    } catch (err) {
      next(err);
    }
  }
);

ordersRoutes.post(
  "/sync",
  requireRole("OWNER", "ADMIN"),
  validateBody(syncOrdersSchema),
  async (req, res, next) => {
    try {
      if (!req.auth?.orgId) {
        throw new AppError("UNAUTHORIZED", "Missing org", 401);
      }
      res.json(
        await syncOrgAffiliateOrders({
          organizationId: req.auth.orgId,
          shopId: req.body.shopId,
          lookbackDays: req.body.lookbackDays,
          maxPages: req.body.maxPages,
        }),
      );
    } catch (err) {
      next(err);
    }
  },
);

export const analyticsRoutes = Router();

analyticsRoutes.use(authenticate, requireOrg, requirePaidAccess);

analyticsRoutes.get(
  "/overview",
  authenticate,
  requireOrg,
  async (req, res, next) => {
    try {
      if (!req.auth?.orgId) {
        throw new AppError("UNAUTHORIZED", "Missing org", 401);
      }
      res.json(
        await analyticsOverview(req.auth.orgId, {
          from:
            typeof req.query.from === "string" ? req.query.from : undefined,
          to: typeof req.query.to === "string" ? req.query.to : undefined,
          shopId:
            typeof req.query.shopId === "string" ? req.query.shopId : undefined,
          campaignId:
            typeof req.query.campaignId === "string"
              ? req.query.campaignId
              : undefined,
          productId:
            typeof req.query.productId === "string"
              ? req.query.productId
              : undefined,
        }),
      );
    } catch (err) {
      next(err);
    }
  }
);
