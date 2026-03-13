import { Request, Response, NextFunction } from "express";
import { getSession } from "../lib/auth";
import { db, userSessionsTable, tokensTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

export interface AuthenticatedRequest extends Request {
  user: { role: string; username: string; moderatorId?: number };
}

export interface ViewerRequest extends Request {
  viewer: { username: string; displayName: string | null; tokenCode: string; deviceId: string | null };
}

export function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const token = authHeader.substring(7);
  getSession(token).then(session => {
    if (!session || session.role !== "admin") {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    (req as AuthenticatedRequest).user = session;
    next();
  }).catch(() => {
    res.status(500).json({ error: "Internal server error" });
  });
}

export function requireModerator(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const token = authHeader.substring(7);
  getSession(token).then(session => {
    if (!session || session.role !== "moderator") {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    (req as AuthenticatedRequest).user = session;
    next();
  }).catch(() => {
    res.status(500).json({ error: "Internal server error" });
  });
}

export function requireAdminOrMod(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const token = authHeader.substring(7);
  getSession(token).then(session => {
    if (!session || (session.role !== "admin" && session.role !== "moderator")) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    (req as AuthenticatedRequest).user = session;
    next();
  }).catch(() => {
    res.status(500).json({ error: "Internal server error" });
  });
}

export function requireViewer(req: Request, res: Response, next: NextFunction): void {
  const sessionId = req.headers["x-session-id"] as string | undefined;
  if (!sessionId) {
    res.status(401).json({ error: "Valid session required. Please enter your access token." });
    return;
  }

  db.select().from(userSessionsTable).where(eq(userSessionsTable.token, sessionId)).limit(1).then(async ([session]) => {
    if (!session) {
      res.status(401).json({ error: "Invalid or expired session" });
      return;
    }

    const [token] = await db.select().from(tokensTable).where(eq(tokensTable.tokenCode, session.tokenCode)).limit(1);
    if (!token) {
      res.status(403).json({ error: "Token no longer valid" });
      return;
    }
    if (token.isBlocked) {
      res.status(403).json({ error: "Token has been blocked" });
      return;
    }
    if (token.expiresAt && new Date(token.expiresAt) < new Date()) {
      res.status(403).json({ error: "Token has expired" });
      return;
    }

    (req as ViewerRequest).viewer = {
      username: session.username,
      displayName: session.displayName,
      tokenCode: session.tokenCode,
      deviceId: session.deviceId,
    };
    next();
  }).catch(() => {
    res.status(500).json({ error: "Internal server error" });
  });
}
