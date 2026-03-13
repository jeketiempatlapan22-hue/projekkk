import { Router, type IRouter } from "express";
import { db, moderatorsTable, tokensTable } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { requireAdmin } from "../middlewares/auth";
import { hashPassword } from "../lib/auth";
import {
  ListModeratorsResponse,
  CreateModeratorBody,
  DeleteModeratorParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/moderators", requireAdmin, async (_req, res): Promise<void> => {
  const mods = await db.select().from(moderatorsTable).orderBy(moderatorsTable.createdAt);

  const modsWithStats = await Promise.all(
    mods.map(async (mod) => {
      const [result] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(tokensTable)
        .where(eq(tokensTable.createdBy, mod.username));

      return {
        id: mod.id,
        username: mod.username,
        createdAt: mod.createdAt,
        tokenCount: result?.count || 0,
      };
    })
  );

  res.json(ListModeratorsResponse.parse(modsWithStats));
});

router.post("/moderators", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateModeratorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const passwordHash = await hashPassword(parsed.data.password);

  try {
    const [mod] = await db
      .insert(moderatorsTable)
      .values({
        username: parsed.data.username,
        passwordHash,
      })
      .returning();

    res.status(201).json({
      id: mod.id,
      username: mod.username,
      createdAt: mod.createdAt,
    });
  } catch (e: unknown) {
    if (e instanceof Error && "code" in e && (e as Record<string, unknown>).code === "23505") {
      res.status(400).json({ error: "Username sudah digunakan" });
      return;
    }
    throw e;
  }
});

router.delete("/moderators/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteModeratorParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(moderatorsTable).where(eq(moderatorsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
