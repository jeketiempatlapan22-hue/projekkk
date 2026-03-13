import { Router, type IRouter } from "express";
import { db, playlistsTable, streamLinksTable, settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { requireAdmin, requireViewer } from "../middlewares/auth";
import {
  GetPlayerPlaylistsResponse,
  GetLiveStatusResponse,
  ToggleLiveBody,
  ToggleLiveResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/player/playlists", requireViewer, async (_req, res): Promise<void> => {
  const playlists = await db.select().from(playlistsTable).orderBy(playlistsTable.position);

  const playlistsWithLinks = await Promise.all(
    playlists.map(async (pl) => {
      const links = await db
        .select()
        .from(streamLinksTable)
        .where(eq(streamLinksTable.playlistId, pl.id));
      return {
        id: pl.id,
        title: pl.title,
        isLive: pl.isLive,
        links,
      };
    })
  );

  res.json(GetPlayerPlaylistsResponse.parse(playlistsWithLinks));
});

router.get("/settings/live", async (_req, res): Promise<void> => {
  const [setting] = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.key, "is_live"));

  res.json(GetLiveStatusResponse.parse({ isLive: setting?.value === "true" }));
});

router.patch("/settings/live", requireAdmin, async (req, res): Promise<void> => {
  const parsed = ToggleLiveBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [existing] = await db
    .select()
    .from(settingsTable)
    .where(eq(settingsTable.key, "is_live"));

  if (existing) {
    await db
      .update(settingsTable)
      .set({ value: parsed.data.isLive.toString() })
      .where(eq(settingsTable.key, "is_live"));
  } else {
    await db.insert(settingsTable).values({
      key: "is_live",
      value: parsed.data.isLive.toString(),
    });
  }

  res.json(ToggleLiveResponse.parse({ isLive: parsed.data.isLive }));
});

export default router;
