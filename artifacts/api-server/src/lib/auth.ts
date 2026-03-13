import crypto from "crypto";
import { db, adminSessionsTable, moderatorSessionsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const ADMIN_USERNAME = process.env.ADMIN_USERNAME;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

if (!ADMIN_USERNAME || !ADMIN_PASSWORD) {
  console.warn("[Auth] ADMIN_USERNAME and ADMIN_PASSWORD environment variables must be set for admin login.");
}

export async function hashPassword(password: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const salt = crypto.randomBytes(16).toString("hex");
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) reject(err);
      resolve(salt + ":" + derivedKey.toString("hex"));
    });
  });
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const [salt, key] = hash.split(":");
    crypto.scrypt(password, salt, 64, (err, derivedKey) => {
      if (err) reject(err);
      resolve(key === derivedKey.toString("hex"));
    });
  });
}

export function verifyAdmin(username: string, password: string): boolean {
  if (!ADMIN_USERNAME || !ADMIN_PASSWORD) return false;
  return username === ADMIN_USERNAME && password === ADMIN_PASSWORD;
}

export function generateSessionToken(): string {
  return crypto.randomBytes(32).toString("hex");
}

export function generateTokenCode(): string {
  return crypto.randomBytes(8).toString("base64url");
}

export async function createAdminSession(username: string): Promise<string> {
  const token = generateSessionToken();
  await db.insert(adminSessionsTable).values({ token, username });
  return token;
}

export async function createModeratorSession(username: string, moderatorId: number): Promise<string> {
  const token = generateSessionToken();
  await db.insert(moderatorSessionsTable).values({ token, username, moderatorId });
  return token;
}

export async function getSession(token: string): Promise<{ role: string; username: string; moderatorId?: number } | null> {
  const [adminRow] = await db.select().from(adminSessionsTable).where(eq(adminSessionsTable.token, token)).limit(1);
  if (adminRow) {
    return { role: "admin", username: adminRow.username };
  }

  const [modRow] = await db.select().from(moderatorSessionsTable).where(eq(moderatorSessionsTable.token, token)).limit(1);
  if (modRow) {
    return { role: "moderator", username: modRow.username, moderatorId: modRow.moderatorId };
  }

  return null;
}

export async function removeSession(token: string): Promise<void> {
  await db.delete(adminSessionsTable).where(eq(adminSessionsTable.token, token));
  await db.delete(moderatorSessionsTable).where(eq(moderatorSessionsTable.token, token));
}
