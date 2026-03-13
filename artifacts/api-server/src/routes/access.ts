import { Router, type IRouter } from "express";
import crypto from "crypto";
import { db, tokensTable, userSessionsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import {
  ValidateTokenBody,
  ValidateTokenResponse,
  ReleaseTokenBody,
  ReleaseTokenResponse,
  SetDisplayNameBody,
  SetDisplayNameResponse,
} from "@workspace/api-zod";
import { requireViewer, type ViewerRequest } from "../middlewares/auth";

const router: IRouter = Router();

router.post("/access/validate", async (req, res): Promise<void> => {
  const parsed = ValidateTokenBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { tokenCode, deviceId } = parsed.data;

  const [token] = await db
    .select()
    .from(tokensTable)
    .where(eq(tokensTable.tokenCode, tokenCode));

  if (!token) {
    res.status(403).json({ error: "Token tidak valid" });
    return;
  }

  if (token.isBlocked) {
    res.status(403).json({ error: "Token ini telah diblokir" });
    return;
  }

  if (token.expiresAt && new Date(token.expiresAt) < new Date()) {
    res.status(403).json({ error: "Token sudah kadaluarsa" });
    return;
  }

  if (!token.isPublic) {
    if (token.deviceId && token.deviceId !== deviceId) {
      res.status(403).json({ error: "Token ini sedang digunakan oleh device lain" });
      return;
    }

    if (!token.deviceId) {
      await db
        .update(tokensTable)
        .set({ deviceId })
        .where(eq(tokensTable.id, token.id));
    }
  }

  const username = `user_${tokenCode.substring(0, 6)}`;
  const sessionToken = crypto.randomBytes(32).toString("hex");

  await db.insert(userSessionsTable).values({
    token: sessionToken,
    username,
    tokenCode,
    deviceId,
  });

  res.json(
    ValidateTokenResponse.parse({
      valid: true,
      sessionId: sessionToken,
      username,
    })
  );
});

router.put("/access/display-name", requireViewer, async (req, res): Promise<void> => {
  const parsed = SetDisplayNameBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const viewer = (req as ViewerRequest).viewer;

  if (viewer.displayName) {
    res.status(400).json({ error: "Nama sudah diatur dan tidak dapat diubah" });
    return;
  }

  const displayName = parsed.data.displayName.trim();

  if (!/^[a-zA-Z0-9\s_]+$/.test(displayName)) {
    res.status(400).json({ error: "Nama hanya boleh huruf, angka, spasi, dan underscore" });
    return;
  }

  const sessionId = req.headers["x-session-id"] as string;
  await db
    .update(userSessionsTable)
    .set({ displayName })
    .where(eq(userSessionsTable.token, sessionId));

  res.json(
    SetDisplayNameResponse.parse({
      displayName,
      message: "Display name updated",
    })
  );
});

router.post("/access/release", async (req, res): Promise<void> => {
  const parsed = ReleaseTokenBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { tokenCode, deviceId } = parsed.data;

  const [token] = await db
    .select()
    .from(tokensTable)
    .where(eq(tokensTable.tokenCode, tokenCode));

  if (token && !token.isPublic && token.deviceId === deviceId) {
    await db
      .update(tokensTable)
      .set({ deviceId: null })
      .where(eq(tokensTable.id, token.id));
  }

  await db.delete(userSessionsTable).where(
    and(
      eq(userSessionsTable.tokenCode, tokenCode),
      eq(userSessionsTable.deviceId, deviceId ?? "")
    )
  );

  res.json(ReleaseTokenResponse.parse({ message: "Released" }));
});

export default router;
