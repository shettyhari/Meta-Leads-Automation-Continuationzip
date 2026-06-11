import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, json, boolean, longtext } from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

// Meta OAuth tokens
export const metaOAuthTokens = mysqlTable("meta_oauth_tokens", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  accessToken: longtext("accessToken").notNull(),
  refreshToken: text("refreshToken"),
  expiresAt: timestamp("expiresAt"),
  pageId: varchar("pageId", { length: 255 }).notNull(),
  pageName: varchar("pageName", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type MetaOAuthToken = typeof metaOAuthTokens.$inferSelect;
export type InsertMetaOAuthToken = typeof metaOAuthTokens.$inferInsert;

// Google OAuth tokens
export const googleOAuthTokens = mysqlTable("google_oauth_tokens", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  accessToken: longtext("accessToken").notNull(),
  refreshToken: longtext("refreshToken"),
  expiresAt: timestamp("expiresAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type GoogleOAuthToken = typeof googleOAuthTokens.$inferSelect;
export type InsertGoogleOAuthToken = typeof googleOAuthTokens.$inferInsert;

// Automations
export const automations = mysqlTable("automations", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull(),
  metaTokenId: int("metaTokenId").notNull(),
  googleTokenId: int("googleTokenId").notNull(),
  leadFormId: varchar("leadFormId", { length: 255 }).notNull(),
  leadFormName: varchar("leadFormName", { length: 255 }),
  spreadsheetId: varchar("spreadsheetId", { length: 255 }).notNull(),
  spreadsheetName: varchar("spreadsheetName", { length: 255 }),
  worksheetId: varchar("worksheetId", { length: 255 }).notNull(),
  worksheetName: varchar("worksheetName", { length: 255 }).notNull(),
  webhookUrl: varchar("webhookUrl", { length: 500 }),
  webhookVerified: boolean("webhookVerified").default(false),
  isActive: boolean("isActive").default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Automation = typeof automations.$inferSelect;
export type InsertAutomation = typeof automations.$inferInsert;

// Field mappings
export const fieldMappings = mysqlTable("field_mappings", {
  id: int("id").autoincrement().primaryKey(),
  automationId: int("automationId").notNull(),
  metaFieldName: varchar("metaFieldName", { length: 255 }).notNull(),
  metaFieldLabel: varchar("metaFieldLabel", { length: 255 }),
  sheetColumnName: varchar("sheetColumnName", { length: 255 }).notNull(),
  isCustom: boolean("isCustom").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type FieldMapping = typeof fieldMappings.$inferSelect;
export type InsertFieldMapping = typeof fieldMappings.$inferInsert;

// Synced leads
export const syncedLeads = mysqlTable("synced_leads", {
  id: int("id").autoincrement().primaryKey(),
  automationId: int("automationId").notNull(),
  leadId: varchar("leadId", { length: 255 }).notNull(),
  leadData: json("leadData"),
  sheetRowIndex: int("sheetRowIndex"),
  status: varchar("status", { length: 50 }).default("New"),
  temperature: varchar("temperature", { length: 50 }).default("Cold"),
  submissionDate: timestamp("submissionDate"),
  syncedAt: timestamp("syncedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SyncedLead = typeof syncedLeads.$inferSelect;
export type InsertSyncedLead = typeof syncedLeads.$inferInsert;

// Error logs
export const errorLogs = mysqlTable("error_logs", {
  id: int("id").autoincrement().primaryKey(),
  automationId: int("automationId").notNull(),
  errorMessage: text("errorMessage").notNull(),
  errorStack: longtext("errorStack"),
  rawPayload: longtext("rawPayload"),
  leadId: varchar("leadId", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ErrorLog = typeof errorLogs.$inferSelect;
export type InsertErrorLog = typeof errorLogs.$inferInsert;

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  automations: many(automations),
  metaTokens: many(metaOAuthTokens),
  googleTokens: many(googleOAuthTokens),
}));

export const automationsRelations = relations(automations, ({ one, many }) => ({
  user: one(users, { fields: [automations.userId], references: [users.id] }),
  metaToken: one(metaOAuthTokens, { fields: [automations.metaTokenId], references: [metaOAuthTokens.id] }),
  googleToken: one(googleOAuthTokens, { fields: [automations.googleTokenId], references: [googleOAuthTokens.id] }),
  fieldMappings: many(fieldMappings),
  syncedLeads: many(syncedLeads),
  errorLogs: many(errorLogs),
}));

export const fieldMappingsRelations = relations(fieldMappings, ({ one }) => ({
  automation: one(automations, { fields: [fieldMappings.automationId], references: [automations.id] }),
}));

export const syncedLeadsRelations = relations(syncedLeads, ({ one }) => ({
  automation: one(automations, { fields: [syncedLeads.automationId], references: [automations.id] }),
}));

export const errorLogsRelations = relations(errorLogs, ({ one }) => ({
  automation: one(automations, { fields: [errorLogs.automationId], references: [automations.id] }),
}));

export const metaOAuthTokensRelations = relations(metaOAuthTokens, ({ one }) => ({
  user: one(users, { fields: [metaOAuthTokens.userId], references: [users.id] }),
}));

export const googleOAuthTokensRelations = relations(googleOAuthTokens, ({ one }) => ({
  user: one(users, { fields: [googleOAuthTokens.userId], references: [users.id] }),
}));
