import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { playlistsTable } from "./playlists";

export const streamLinksTable = pgTable("stream_links", {
  id: serial("id").primaryKey(),
  playlistId: integer("playlist_id").notNull().references(() => playlistsTable.id, { onDelete: "cascade" }),
  linkType: text("link_type").notNull(),
  url: text("url").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertStreamLinkSchema = createInsertSchema(streamLinksTable).omit({ id: true, createdAt: true });
export type InsertStreamLink = z.infer<typeof insertStreamLinkSchema>;
export type StreamLink = typeof streamLinksTable.$inferSelect;
