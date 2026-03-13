import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { integer } from "drizzle-orm/pg-core";

export const sessionsTable = pgTable("sessions", {
  id: serial("id").primaryKey(),
  token: text("token").notNull().unique(),
  role: text("role").notNull(),
  username: text("username").notNull(),
  moderatorId: integer("moderator_id"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
});

export type Session = typeof sessionsTable.$inferSelect;
