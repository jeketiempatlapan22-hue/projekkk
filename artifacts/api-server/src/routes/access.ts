import { Router, type IRouter } from "express";
import { db, tokensTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import {
  ValidateTokenBody,
  ValidateTokenResponse,
  ReleaseTokenBody,
  ReleaseTokenResponse,
} from "@workspace/api-zod";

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

  const sessionId = `session_${tokenCode}_${deviceId}`;

  res.json(
    ValidateTokenResponse.parse({
      valid: true,
      sessionId,
      username: `user_${tokenCode.substring(0, 6)}`,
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

  res.json(ReleaseTokenResponse.parse({ message: "Released" }));
});

export default router;
