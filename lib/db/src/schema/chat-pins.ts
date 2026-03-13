import { pgTable, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { chatMessagesTable } from "./chat-messages";

export const chatPinsTable = pgTable("chat_pins", {
  id: serial("id").primaryKey(),
  messageId: integer("message_id").notNull().references(() => chatMessagesTable.id, { onDelete: "cascade" }).unique(),
  pinnedAt: timestamp("pinned_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ChatPin = typeof chatPinsTable.$inferSelect;
