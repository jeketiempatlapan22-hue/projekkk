import { Router, type IRouter } from "express";
import { db, tokensTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAdmin, requireModerator, type AuthenticatedRequest } from "../middlewares/auth";
import { generateTokenCode } from "../lib/auth";
import {
  ListTokensResponse,
  CreateTokenBody,
  DeleteTokenParams,
  BlockTokenParams,
  BlockTokenBody,
  BlockTokenResponse,
  ResetTokenParams,
  ResetTokenResponse,
  CreateModTokenBody,
  DeleteModTokenParams,
  ListModTokensResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

function getBaseUrl(): string {
  const domains = process.env.REPLIT_DOMAINS || process.env.REPLIT_DEV_DOMAIN || "localhost";
  const domain = domains.split(",")[0];
  return `https://${domain}`;
}

function buildAccessUrl(tokenCode: string): string {
  return `${getBaseUrl()}/?token=${tokenCode}`;
}

function computeExpiry(durationType: string): Date | null {
  const now = new Date();
  switch (durationType) {
    case "daily":
      return new Date(now.getTime() + 24 * 60 * 60 * 1000);
    case "weekly":
      return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
    case "monthly":
      return new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
    case "single":
    default:
      return null;
  }
}

function tokenToResponse(token: Record<string, unknown>) {
  return {
    ...token,
    accessUrl: buildAccessUrl(token.tokenCode as string),
  };
}

router.get("/tokens", requireAdmin, async (_req, res): Promise<void> => {
  const tokens = await db.select().from(tokensTable).orderBy(tokensTable.createdAt);
  res.json(ListTokensResponse.parse(tokens.map(tokenToResponse)));
});

router.post("/tokens", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateTokenBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const count = parsed.data.count || 1;
  const tokens = [];

  for (let i = 0; i < count; i++) {
    const tokenCode = generateTokenCode();
    const expiresAt = computeExpiry(parsed.data.durationType);

    const [token] = await db.insert(tokensTable).values({
      tokenCode,
      durationType: parsed.data.durationType,
      isPublic: parsed.data.isPublic,
      expiresAt,
      createdBy: "admin",
    }).returning();

    tokens.push(tokenToResponse(token));
  }

  res.status(201).json(ListTokensResponse.parse(tokens));
});

router.delete("/tokens/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteTokenParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(tokensTable).where(eq(tokensTable.id, params.data.id));
  res.sendStatus(204);
});

router.patch("/tokens/:id/block", requireAdmin, async (req, res): Promise<void> => {
  const params = BlockTokenParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = BlockTokenBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [token] = await db
    .update(tokensTable)
    .set({ isBlocked: parsed.data.isBlocked })
    .where(eq(tokensTable.id, params.data.id))
    .returning();

  if (!token) {
    res.status(404).json({ error: "Token not found" });
    return;
  }

  res.json(BlockTokenResponse.parse(tokenToResponse(token)));
});

router.patch("/tokens/:id/reset", requireAdmin, async (req, res): Promise<void> => {
  const params = ResetTokenParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [token] = await db
    .update(tokensTable)
    .set({ deviceId: null })
    .where(eq(tokensTable.id, params.data.id))
    .returning();

  if (!token) {
    res.status(404).json({ error: "Token not found" });
    return;
  }

  res.json(ResetTokenResponse.parse(tokenToResponse(token)));
});

router.get("/mod/tokens", requireModerator, async (req, res): Promise<void> => {
  const user = (req as AuthenticatedRequest).user;
  const tokens = await db
    .select()
    .from(tokensTable)
    .where(eq(tokensTable.createdBy, user.username))
    .orderBy(tokensTable.createdAt);

  res.json(ListModTokensResponse.parse(tokens.map(tokenToResponse)));
});

router.post("/mod/tokens", requireModerator, async (req, res): Promise<void> => {
  const parsed = CreateModTokenBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const user = (req as AuthenticatedRequest).user;
  const count = parsed.data.count || 1;
  const tokens = [];

  for (let i = 0; i < count; i++) {
    const tokenCode = generateTokenCode();
    const expiresAt = computeExpiry(parsed.data.durationType);

    const [token] = await db.insert(tokensTable).values({
      tokenCode,
      durationType: parsed.data.durationType,
      isPublic: false,
      expiresAt,
      createdBy: user.username,
    }).returning();

    tokens.push(tokenToResponse(token));
  }

  res.status(201).json(ListModTokensResponse.parse(tokens));
});

router.delete("/mod/tokens/:id", requireModerator, async (req, res): Promise<void> => {
  const params = DeleteModTokenParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const user = (req as AuthenticatedRequest).user;
  await db
    .delete(tokensTable)
    .where(and(eq(tokensTable.id, params.data.id), eq(tokensTable.createdBy, user.username)));

  res.sendStatus(204);
});

export default router;
