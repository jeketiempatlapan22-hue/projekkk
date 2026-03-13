import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const moderatorsTable = pgTable("moderators", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertModeratorSchema = createInsertSchema(moderatorsTable).omit({ id: true, createdAt: true });
export type InsertModerator = z.infer<typeof insertModeratorSchema>;
export type Moderator = typeof moderatorsTable.$inferSelect;
