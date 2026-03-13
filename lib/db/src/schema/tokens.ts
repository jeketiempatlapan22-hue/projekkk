import { pgTable, text, serial, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const tokensTable = pgTable("tokens", {
  id: serial("id").primaryKey(),
  tokenCode: text("token_code").notNull().unique(),
  durationType: text("duration_type").notNull(),
  isPublic: boolean("is_public").notNull().default(false),
  isBlocked: boolean("is_blocked").notNull().default(false),
  deviceId: text("device_id"),
  createdBy: text("created_by").notNull().default("admin"),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertTokenSchema = createInsertSchema(tokensTable).omit({ id: true, createdAt: true });
export type InsertToken = z.infer<typeof insertTokenSchema>;
export type Token = typeof tokensTable.$inferSelect;
