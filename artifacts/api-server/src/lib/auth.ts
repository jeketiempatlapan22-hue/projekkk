import crypto from "crypto";
import { db, adminSessionsTable, moderatorSessionsTable, settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const ADMIN_USERNAME = process.env.ADMIN_USERNAME || "ADMIN";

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

export function getAdminUsername(): string {
  return ADMIN_USERNAME;
}

async function getAdminPasswordHash(): Promise<string | null> {
  const [row] = await db.select().from(settingsTable).where(eq(settingsTable.key, "admin_password_hash")).limit(1);
  return row?.value ?? null;
}

async function initAdminPassword(): Promise<void> {
  const envPassword = process.env.ADMIN_PASSWORD;
  if (!envPassword) {
    console.warn("[Auth] ADMIN_PASSWORD environment variable not set. Admin login will be unavailable until password is configured.");
    return;
  }
  const hash = await hashPassword(envPassword);
  await db.insert(settingsTable).values({ key: "admin_password_hash", value: hash })
    .onConflictDoNothing();
}

let initPromise: Promise<void> | null = null;
function ensureInit(): Promise<void> {
  if (!initPromise) {
    initPromise = initAdminPassword();
  }
  return initPromise;
}

export async function verifyAdmin(username: string, password: string): Promise<boolean> {
  await ensureInit();
  if (username !== ADMIN_USERNAME) return false;

  const hash = await getAdminPasswordHash();
  if (!hash) return false;

  return verifyPassword(password, hash);
}

export async function changeAdminPassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; error?: string }> {
  await ensureInit();
  const hash = await getAdminPasswordHash();
  if (!hash) return { success: false, error: "Admin password not initialized" };

  const valid = await verifyPassword(currentPassword, hash);
  if (!valid) return { success: false, error: "Current password is incorrect" };

  const newHash = await hashPassword(newPassword);
  await db.update(settingsTable).set({ value: newHash }).where(eq(settingsTable.key, "admin_password_hash"));
  return { success: true };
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
