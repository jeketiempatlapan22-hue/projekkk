import { pgTable, text, serial, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const blockedChatUsersTable = pgTable("blocked_chat_users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  blockedBy: text("blocked_by").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertBlockedChatUserSchema = createInsertSchema(blockedChatUsersTable).omit({ id: true, createdAt: true });
export type InsertBlockedChatUser = z.infer<typeof insertBlockedChatUserSchema>;
export type BlockedChatUser = typeof blockedChatUsersTable.$inferSelect;
