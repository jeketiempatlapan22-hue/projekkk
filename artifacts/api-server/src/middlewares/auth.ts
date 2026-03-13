import { Request, Response, NextFunction } from "express";
import { getSession } from "../lib/auth";

export interface AuthenticatedRequest extends Request {
  user: { role: string; username: string; moderatorId?: number };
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
