import { Router, type IRouter } from "express";
import { db, moderatorsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { verifyAdmin, verifyPassword, createAdminSession, createModeratorSession, removeSession } from "../lib/auth";
import {
  AdminLoginBody,
  AdminLoginResponse,
  ModLoginBody,
  ModLoginResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/admin/login", async (req, res): Promise<void> => {
  const parsed = AdminLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { username, password } = parsed.data;
  if (!verifyAdmin(username, password)) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const token = await createAdminSession(username);
  res.json(AdminLoginResponse.parse({ token, role: "admin" }));
});

router.post("/mod/login", async (req, res): Promise<void> => {
  const parsed = ModLoginBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const { username, password } = parsed.data;
  const [moderator] = await db
    .select()
    .from(moderatorsTable)
    .where(eq(moderatorsTable.username, username));

  if (!moderator) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const valid = await verifyPassword(password, moderator.passwordHash);
  if (!valid) {
    res.status(401).json({ error: "Invalid credentials" });
    return;
  }

  const token = await createModeratorSession(username, moderator.id);
  res.json(
    ModLoginResponse.parse({
      token,
      role: "moderator",
      username: moderator.username,
      moderatorId: moderator.id,
    })
  );
});

router.post("/admin/logout", async (req, res): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    await removeSession(authHeader.substring(7));
  }
  res.json({ message: "Logged out" });
});

router.post("/mod/logout", async (req, res): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    await removeSession(authHeader.substring(7));
  }
  res.json({ message: "Logged out" });
});

export default router;
