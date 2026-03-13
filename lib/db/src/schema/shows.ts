import { pgTable, text, serial, timestamp, boolean, integer } from "drizzle-orm/pg-core";

export const showsTable = pgTable("shows", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  accessDate: text("access_date").notNull(),
  accessTime: text("access_time").notNull(),
  replayDate: text("replay_date"),
  replayLink: text("replay_link"),
  isActive: boolean("is_active").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const showLinksTable = pgTable("show_links", {
  id: serial("id").primaryKey(),
  showId: integer("show_id").notNull(),
  type: text("type").notNull(),
  url: text("url").notNull(),
  isReusable: boolean("is_reusable").notNull().default(false),
  usedAt: timestamp("used_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type Show = typeof showsTable.$inferSelect;
export type ShowLink = typeof showLinksTable.$inferSelect;
