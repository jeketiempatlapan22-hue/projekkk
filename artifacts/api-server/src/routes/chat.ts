import { Router, type IRouter } from "express";
import { db, chatMessagesTable, blockedChatUsersTable, chatModeratorsTable, chatPinsTable } from "@workspace/db";
import { eq, desc, inArray } from "drizzle-orm";
import { requireAdmin, requireAdminOrMod, requireViewer, type AuthenticatedRequest, type ViewerRequest } from "../middlewares/auth";
import { broadcastMessage } from "../lib/websocket";
import {
  GetChatMessagesResponse,
  SendChatMessageBody,
  DeleteChatMessageParams,
  PinChatMessageParams,
  PinChatMessageBody,
  PinChatMessageResponse,
  BlockChatUserBody,
  UnblockChatUserBody,
  UnblockChatUserResponse,
  GetBlockedChatUsersResponse,
  GetChatModeratorsResponse,
  AssignChatModeratorBody,
  RemoveChatModeratorParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/chat/messages", async (_req, res): Promise<void> => {
  const messages = await db
    .select()
    .from(chatMessagesTable)
    .orderBy(chatMessagesTable.createdAt)
    .limit(200);

  const pins = await db.select().from(chatPinsTable);
  const pinnedIds = new Set(pins.map(p => p.messageId));

  const enrichedMessages = messages.map(m => ({
    ...m,
    isPinned: pinnedIds.has(m.id),
  }));

  const pinnedMessages = enrichedMessages.filter(m => m.isPinned);

  res.json(
    GetChatMessagesResponse.parse({
      messages: enrichedMessages,
      pinnedMessages,
    })
  );
});

router.post("/chat/messages", requireViewer, async (req, res): Promise<void> => {
  const parsed = SendChatMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const viewer = (req as ViewerRequest).viewer;
  const chatName = viewer.displayName || viewer.username;

  const [blockedByName] = await db
    .select()
    .from(blockedChatUsersTable)
    .where(eq(blockedChatUsersTable.username, chatName));

  const [blockedBySession] = await db
    .select()
    .from(blockedChatUsersTable)
    .where(eq(blockedChatUsersTable.username, viewer.username));

  if (blockedByName || blockedBySession) {
    res.status(403).json({ error: "Anda telah diblokir dari chat" });
    return;
  }

  const [message] = await db
    .insert(chatMessagesTable)
    .values({
      username: chatName,
      message: parsed.data.message,
    })
    .returning();

  const parsed2 = PinChatMessageResponse.parse(message);
  broadcastMessage({ type: "new_message", message: parsed2 });
  res.status(201).json(parsed2);
});

router.delete("/chat/messages/:id", requireAdminOrMod, async (req, res): Promise<void> => {
  const params = DeleteChatMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(chatMessagesTable).where(eq(chatMessagesTable.id, params.data.id));
  broadcastMessage({ type: "delete_message", messageId: params.data.id });
  res.sendStatus(204);
});

router.patch("/chat/pin/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = PinChatMessageParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = PinChatMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [message] = await db.select().from(chatMessagesTable).where(eq(chatMessagesTable.id, params.data.id)).limit(1);
  if (!message) {
    res.status(404).json({ error: "Message not found" });
    return;
  }

  if (parsed.data.isPinned) {
    try {
      await db.insert(chatPinsTable).values({ messageId: params.data.id });
    } catch (e: unknown) {
      if (!(e instanceof Error && "code" in e && (e as Record<string, unknown>).code === "23505")) {
        throw e;
      }
    }
  } else {
    await db.delete(chatPinsTable).where(eq(chatPinsTable.messageId, params.data.id));
  }

  res.json(PinChatMessageResponse.parse({ ...message, isPinned: parsed.data.isPinned }));
});

router.post("/chat/block", requireAdminOrMod, async (req, res): Promise<void> => {
  const parsed = BlockChatUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const user = (req as AuthenticatedRequest).user;

  try {
    await db.insert(blockedChatUsersTable).values({
      username: parsed.data.username,
      blockedBy: user.username,
    });
  } catch (e: unknown) {
    if (e instanceof Error && "code" in e && (e as Record<string, unknown>).code === "23505") {
      res.status(200).json({ message: "User already blocked" });
      return;
    }
    throw e;
  }

  res.status(201).json({ message: "User blocked" });
});

router.post("/chat/unblock", requireAdminOrMod, async (req, res): Promise<void> => {
  const parsed = UnblockChatUserBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  await db
    .delete(blockedChatUsersTable)
    .where(eq(blockedChatUsersTable.username, parsed.data.username));

  res.json(UnblockChatUserResponse.parse({ message: "User unblocked" }));
});

router.get("/chat/blocked-users", requireAdminOrMod, async (_req, res): Promise<void> => {
  const users = await db.select().from(blockedChatUsersTable).orderBy(blockedChatUsersTable.createdAt);
  res.json(GetBlockedChatUsersResponse.parse(users));
});

router.get("/chat/check-moderator/:username", async (req, res): Promise<void> => {
  const username = req.params.username;
  if (!username) {
    res.status(400).json({ error: "Username required" });
    return;
  }
  const [mod] = await db.select().from(chatModeratorsTable).where(eq(chatModeratorsTable.username, username)).limit(1);
  res.json({ isModerator: !!mod });
});

router.get("/chat/moderators", async (_req, res): Promise<void> => {
  const mods = await db.select().from(chatModeratorsTable).orderBy(chatModeratorsTable.createdAt);
  res.json(GetChatModeratorsResponse.parse(mods));
});

router.post("/chat/moderators", requireAdmin, async (req, res): Promise<void> => {
  const parsed = AssignChatModeratorBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  try {
    const [mod] = await db
      .insert(chatModeratorsTable)
      .values({ username: parsed.data.username })
      .returning();
    res.status(201).json(GetChatModeratorsResponse.parse([mod])[0]);
  } catch (e: unknown) {
    if (e instanceof Error && "code" in e && (e as Record<string, unknown>).code === "23505") {
      res.status(200).json({ message: "Already a chat moderator" });
      return;
    }
    throw e;
  }
});

router.delete("/chat/moderators/:id", requireAdmin, async (req, res): Promise<void> => {
  const params = RemoveChatModeratorParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  await db.delete(chatModeratorsTable).where(eq(chatModeratorsTable.id, params.data.id));
  res.sendStatus(204);
});

export default router;
