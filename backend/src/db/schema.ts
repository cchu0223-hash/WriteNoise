import {
  pgTable,
  serial,
  text,
  jsonb,
  timestamp,
} from 'drizzle-orm/pg-core';

export const notes = pgTable('notes', {
  id: serial('id').primaryKey(),
  content: text('content').notNull().default(''),
  backgroundUrl: text('background_url'),
  weatherConfig: jsonb('weather_config'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull(),
});

export type Note = typeof notes.$inferSelect;
export type NewNote = typeof notes.$inferInsert;
