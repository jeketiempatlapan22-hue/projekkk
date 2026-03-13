import crypto from "crypto";
import { db, sessionsTable } from "@workspace/db";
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

export async function createSession(role: string, username: string, moderatorId?: number): Promise<string> {
  const token = generateSessionToken();
  await db.insert(sessionsTable).values({
    token,
    role,
    username,
    moderatorId: moderatorId ?? null,
  });
  return token;
}

export async function getSession(token: string): Promise<{ role: string; username: string; moderatorId?: number } | null> {
  const rows = await db.select().from(sessionsTable).where(eq(sessionsTable.token, token)).limit(1);
  if (rows.length === 0) return null;
  const row = rows[0];
  return { role: row.role, username: row.username, moderatorId: row.moderatorId ?? undefined };
}

export async function removeSession(token: string): Promise<void> {
  await db.delete(sessionsTable).where(eq(sessionsTable.token, token));
}
