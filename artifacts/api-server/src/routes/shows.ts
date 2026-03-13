import { Router, type IRouter, type Request, type Response } from "express";
import { db, showsTable, showLinksTable } from "@workspace/db";
import { eq, and, desc, isNull } from "drizzle-orm";
import { requireAdmin, requireAdminOrMod, type AuthenticatedRequest } from "../middlewares/auth";
import {
  CreateShowBody,
  UpdateShowParams,
  UpdateShowBody,
  ListShowLinksParams,
  CreateShowLinkParams,
  CreateShowLinkBody,
  DeleteShowLinkParams,
  ConsumeShowLinksParams,
  ConsumeShowLinksBody,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function getShowWithLinks(showId: number) {
  const [show] = await db.select().from(showsTable).where(eq(showsTable.id, showId));
  if (!show) return null;
  const links = await db
    .select()
    .from(showLinksTable)
    .where(eq(showLinksTable.showId, showId))
    .orderBy(showLinksTable.createdAt);
  return { ...show, links };
}

router.get("/shows", requireAdmin, async (_req, res): Promise<void> => {
  const shows = await db.select().from(showsTable).orderBy(desc(showsTable.createdAt));
  const result = [];
  for (const show of shows) {
    const links = await db
      .select()
      .from(showLinksTable)
      .where(eq(showLinksTable.showId, show.id))
      .orderBy(showLinksTable.createdAt);
    result.push({ ...show, links });
  }
  res.json(result);
});

router.post("/shows", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreateShowBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [show] = await db
    .insert(showsTable)
    .values({
      name: parsed.data.name,
      accessDate: parsed.data.accessDate,
      accessTime: parsed.data.accessTime,
      replayDate: parsed.data.replayDate,
      replayLink: parsed.data.replayLink,
      isActive: parsed.data.isActive ?? false,
    })
    .returning();

  const result = await getShowWithLinks(show.id);
  res.status(201).json(result);
});

router.put("/shows/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdateShowParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateShowBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Record<string, unknown> = {};
  if (parsed.data.name !== undefined) updateData.name = parsed.data.name;
  if (parsed.data.accessDate !== undefined) updateData.accessDate = parsed.data.accessDate;
  if (parsed.data.accessTime !== undefined) updateData.accessTime = parsed.data.accessTime;
  if (parsed.data.replayDate !== undefined) updateData.replayDate = parsed.data.replayDate;
  if (parsed.data.replayLink !== undefined) updateData.replayLink = parsed.data.replayLink;
  if (parsed.data.isActive !== undefined) updateData.isActive = parsed.data.isActive;

  const [updated] = await db
    .update(showsTable)
    .set(updateData)
    .where(eq(showsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Show not found" });
    return;
  }

  const result = await getShowWithLinks(updated.id);
  res.json(result);
});

router.delete("/shows/:id", requireAdmin, async (req, res): Promise<void> => {
  const id = parseInt(req.params.id as string);
  if (isNaN(id)) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  await db.delete(showLinksTable).where(eq(showLinksTable.showId, id));
  await db.delete(showsTable).where(eq(showsTable.id, id));
  res.sendStatus(204);
});

router.get("/shows/active", requireAdminOrMod, async (_req, res): Promise<void> => {
  const [show] = await db
    .select()
    .from(showsTable)
    .where(eq(showsTable.isActive, true))
    .orderBy(desc(showsTable.createdAt))
    .limit(1);

  if (!show) {
    res.status(404).json({ error: "No active show" });
    return;
  }

  const links = await db
    .select()
    .from(showLinksTable)
    .where(and(eq(showLinksTable.showId, show.id), isNull(showLinksTable.usedAt)))
    .orderBy(showLinksTable.createdAt);

  res.json({ ...show, links });
});

router.get("/shows/:id/links", requireAdmin, async (req, res): Promise<void> => {
  const params = ListShowLinksParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const links = await db
    .select()
    .from(showLinksTable)
    .where(eq(showLinksTable.showId, params.data.id))
    .orderBy(showLinksTable.createdAt);

  res.json(links);
});

router.post("/shows/:id/links", requireAdmin, async (req, res): Promise<void> => {
  const params = CreateShowLinkParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = CreateShowLinkBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [link] = await db
    .insert(showLinksTable)
    .values({
      showId: params.data.id,
      type: parsed.data.type,
      url: parsed.data.url,
      isReusable: parsed.data.isReusable ?? false,
    })
    .returning();

  res.status(201).json(link);
});

router.delete("/show-links/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteShowLinkParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(showLinksTable).where(eq(showLinksTable.id, params.data.id));
  res.sendStatus(204);
});

async function handleConsumeLinks(req: Request, res: Response): Promise<void> {
  const params = ConsumeShowLinksParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = ConsumeShowLinksBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const user = (req as AuthenticatedRequest).user;
  if (user.role === "moderator") {
    const [activeShow] = await db
      .select()
      .from(showsTable)
      .where(eq(showsTable.isActive, true))
      .orderBy(desc(showsTable.createdAt))
      .limit(1);
    if (!activeShow || activeShow.id !== params.data.id) {
      res.status(403).json({ error: "Moderators can only consume links from the active show" });
      return;
    }
  }

  const linkIds = [parsed.data.linkUtamaId, parsed.data.linkCadangan2Id];

  try {
    await db.transaction(async (tx) => {
      const links = [];
      for (const linkId of linkIds) {
        const [link] = await tx
          .select()
          .from(showLinksTable)
          .where(and(
            eq(showLinksTable.id, linkId),
            eq(showLinksTable.showId, params.data.id),
            isNull(showLinksTable.usedAt)
          ));
        if (!link) {
          throw new Error("LINK_UNAVAILABLE");
        }
        links.push(link);
      }

      for (const link of links) {
        if (!link.isReusable) {
          await tx.delete(showLinksTable).where(eq(showLinksTable.id, link.id));
        }
      }
    });
  } catch (err: unknown) {
    if (err instanceof Error && err.message === "LINK_UNAVAILABLE") {
      res.status(409).json({ error: "One or more links are no longer available" });
      return;
    }
    throw err;
  }

  res.json({ message: "Links consumed successfully" });
}

router.post("/shows/:id/consume-links", requireAdminOrMod, handleConsumeLinks);
router.post("/shows/:id/copy-message", requireAdminOrMod, handleConsumeLinks);

export default router;
