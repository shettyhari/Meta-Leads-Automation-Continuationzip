import { integer, pgEnum, pgTable, text, timestamp, varchar, json, boolean } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";

export const roleEnum = pgEnum("role", ["user", "admin"]);

export const users = pgTable("users", {
  id: integer("id").generatedAlwaysAsIdentity().primaryKey(),
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  passwordHash: text("passwordHash"),
  role: roleEnum("role").default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

export const metaOAuthTokens = pgTable("meta_oauth_tokens", {
  id: integer("id").generatedAlwaysAsIdentity().primaryKey(),
  userId: integer("userId").notNull(),
  accessToken: text("accessToken").notNull(),
  refreshToken: text("refreshToken"),
  expiresAt: timestamp("expiresAt"),
  pageId: varchar("pageId", { length: 255 }).notNull(),
  pageName: varchar("pageName", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type MetaOAuthToken = typeof metaOAuthTokens.$inferSelect;
export type InsertMetaOAuthToken = typeof metaOAuthTokens.$inferInsert;

export const googleOAuthTokens = pgTable("google_oauth_tokens", {
  id: integer("id").generatedAlwaysAsIdentity().primaryKey(),
  userId: integer("userId").notNull(),
  accessToken: text("accessToken").notNull(),
  refreshToken: text("refreshToken"),
  expiresAt: timestamp("expiresAt"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type GoogleOAuthToken = typeof googleOAuthTokens.$inferSelect;
export type InsertGoogleOAuthToken = typeof googleOAuthTokens.$inferInsert;

export const automations = pgTable("automations", {
  id: integer("id").generatedAlwaysAsIdentity().primaryKey(),
  userId: integer("userId").notNull(),
  metaTokenId: integer("metaTokenId").notNull(),
  googleTokenId: integer("googleTokenId").notNull(),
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
  updatedAt: timestamp("updatedAt").defaultNow().notNull(),
});

export type Automation = typeof automations.$inferSelect;
export type InsertAutomation = typeof automations.$inferInsert;

export const fieldMappings = pgTable("field_mappings", {
  id: integer("id").generatedAlwaysAsIdentity().primaryKey(),
  automationId: integer("automationId").notNull(),
  metaFieldName: varchar("metaFieldName", { length: 255 }).notNull(),
  metaFieldLabel: varchar("metaFieldLabel", { length: 255 }),
  sheetColumnName: varchar("sheetColumnName", { length: 255 }).notNull(),
  isCustom: boolean("isCustom").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type FieldMapping = typeof fieldMappings.$inferSelect;
export type InsertFieldMapping = typeof fieldMappings.$inferInsert;

export const syncedLeads = pgTable("synced_leads", {
  id: integer("id").generatedAlwaysAsIdentity().primaryKey(),
  automationId: integer("automationId").notNull(),
  leadId: varchar("leadId", { length: 255 }).notNull(),
  leadData: json("leadData"),
  sheetRowIndex: integer("sheetRowIndex"),
  status: varchar("status", { length: 50 }).default("New"),
  temperature: varchar("temperature", { length: 50 }).default("Cold"),
  submissionDate: timestamp("submissionDate"),
  syncedAt: timestamp("syncedAt").defaultNow().notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type SyncedLead = typeof syncedLeads.$inferSelect;
export type InsertSyncedLead = typeof syncedLeads.$inferInsert;

export const errorLogs = pgTable("error_logs", {
  id: integer("id").generatedAlwaysAsIdentity().primaryKey(),
  automationId: integer("automationId").notNull(),
  errorMessage: text("errorMessage").notNull(),
  errorStack: text("errorStack"),
  rawPayload: text("rawPayload"),
  leadId: varchar("leadId", { length: 255 }),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type ErrorLog = typeof errorLogs.$inferSelect;
export type InsertErrorLog = typeof errorLogs.$inferInsert;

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
