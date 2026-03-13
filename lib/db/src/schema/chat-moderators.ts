import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const chatModeratorsTable = pgTable("chat_moderators", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertChatModeratorSchema = createInsertSchema(chatModeratorsTable).omit({ id: true, createdAt: true });
export type InsertChatModerator = z.infer<typeof insertChatModeratorSchema>;
export type ChatModerator = typeof chatModeratorsTable.$inferSelect;
