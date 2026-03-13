import crypto from "crypto";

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

const activeSessions = new Map<string, { role: string; username: string; moderatorId?: number }>();

export function createSession(role: string, username: string, moderatorId?: number): string {
  const token = generateSessionToken();
  activeSessions.set(token, { role, username, moderatorId });
  return token;
}

export function getSession(token: string): { role: string; username: string; moderatorId?: number } | null {
  return activeSessions.get(token) || null;
}

export function removeSession(token: string): void {
  activeSessions.delete(token);
}
