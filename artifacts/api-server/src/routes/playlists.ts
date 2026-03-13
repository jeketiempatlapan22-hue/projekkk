import { Router, type IRouter } from "express";
import { db, playlistsTable, streamLinksTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAdmin } from "../middlewares/auth";
import {
  ListPlaylistsResponse,
  CreatePlaylistBody,
  UpdatePlaylistParams,
  UpdatePlaylistBody,
  UpdatePlaylistResponse,
  DeletePlaylistParams,
  ListPlaylistLinksParams,
  ListPlaylistLinksResponse,
  CreateStreamLinkParams,
  CreateStreamLinkBody,
  DeleteStreamLinkParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/playlists", async (_req, res): Promise<void> => {
  const playlists = await db.select().from(playlistsTable).orderBy(playlistsTable.position);
  res.json(ListPlaylistsResponse.parse(playlists));
});

router.post("/playlists", requireAdmin, async (req, res): Promise<void> => {
  const parsed = CreatePlaylistBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [playlist] = await db.insert(playlistsTable).values({
    title: parsed.data.title,
  }).returning();

  res.status(201).json(UpdatePlaylistResponse.parse(playlist));
});

router.patch("/playlists/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = UpdatePlaylistParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdatePlaylistBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const updateData: Partial<{ title: string; isLive: boolean; position: number }> = {};
  if (parsed.data.title !== undefined) updateData.title = parsed.data.title;
  if (parsed.data.isLive !== undefined) updateData.isLive = parsed.data.isLive;
  if (parsed.data.position !== undefined) updateData.position = parsed.data.position;

  const [playlist] = await db
    .update(playlistsTable)
    .set(updateData)
    .where(eq(playlistsTable.id, params.data.id))
    .returning();

  if (!playlist) {
    res.status(404).json({ error: "Playlist not found" });
    return;
  }

  res.json(UpdatePlaylistResponse.parse(playlist));
});

router.delete("/playlists/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeletePlaylistParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(playlistsTable)
    .where(eq(playlistsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Playlist not found" });
    return;
  }

  res.sendStatus(204);
});

router.get("/playlists/:id/links", async (req, res): Promise<void> => {
  const params = ListPlaylistLinksParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const links = await db
    .select()
    .from(streamLinksTable)
    .where(eq(streamLinksTable.playlistId, params.data.id));

  res.json(ListPlaylistLinksResponse.parse(links));
});

router.post("/playlists/:id/links", requireAdmin, async (req, res): Promise<void> => {
  const params = CreateStreamLinkParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = CreateStreamLinkBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [link] = await db.insert(streamLinksTable).values({
    playlistId: params.data.id,
    linkType: parsed.data.linkType,
    url: parsed.data.url,
  }).returning();

  res.status(201).json(ListPlaylistLinksResponse.parse([link])[0]);
});

router.delete("/stream-links/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = DeleteStreamLinkParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(streamLinksTable).where(eq(streamLinksTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
