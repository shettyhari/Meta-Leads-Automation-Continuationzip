import { eq, and, desc, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { 
  InsertUser, 
  users,
  metaOAuthTokens,
  googleOAuthTokens,
  automations,
  fieldMappings,
  syncedLeads,
  errorLogs,
  type Automation,
  type FieldMapping,
  type SyncedLead,
  type ErrorLog,
  type MetaOAuthToken,
  type GoogleOAuthToken,
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onConflictDoUpdate({
      target: users.openId,
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// Meta OAuth Token operations
export async function saveMetaOAuthToken(userId: number, accessToken: string, pageId: string, pageName?: string, refreshToken?: string, expiresAt?: Date) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(metaOAuthTokens).values({
    userId,
    accessToken,
    refreshToken,
    expiresAt,
    pageId,
    pageName,
  });
  
  return result;
}

export async function getMetaOAuthTokenByUserId(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(metaOAuthTokens).where(eq(metaOAuthTokens.userId, userId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

// Google OAuth Token operations
export async function saveGoogleOAuthToken(userId: number, accessToken: string, refreshToken?: string, expiresAt?: Date) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(googleOAuthTokens).values({
    userId,
    accessToken,
    refreshToken,
    expiresAt,
  });
  
  return result;
}

export async function getGoogleOAuthTokenByUserId(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(googleOAuthTokens).where(eq(googleOAuthTokens.userId, userId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

// Automation operations
export async function createAutomation(automation: typeof automations.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.insert(automations).values(automation);
  return result;
}

export async function getAutomationsByUserId(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(automations).where(eq(automations.userId, userId));
}

export async function getAutomationById(automationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(automations).where(eq(automations.id, automationId)).limit(1);
  return result.length > 0 ? result[0] : null;
}

export async function updateAutomation(automationId: number, updates: Partial<typeof automations.$inferInsert>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.update(automations).set(updates).where(eq(automations.id, automationId));
}

export async function deleteAutomation(automationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.delete(automations).where(eq(automations.id, automationId));
}

// Field Mapping operations
export async function saveFieldMappings(automationId: number, mappings: Array<Omit<typeof fieldMappings.$inferInsert, 'createdAt'>>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Delete existing mappings for this automation
  await db.delete(fieldMappings).where(eq(fieldMappings.automationId, automationId));
  
  // Insert new mappings
  if (mappings.length > 0) {
    return await db.insert(fieldMappings).values(
      mappings.map(m => ({ ...m, automationId }))
    );
  }
}

export async function getFieldMappingsByAutomationId(automationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(fieldMappings).where(eq(fieldMappings.automationId, automationId));
}

// Synced Leads operations
export async function saveSyncedLead(lead: typeof syncedLeads.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.insert(syncedLeads).values(lead);
}

export async function checkLeadExists(automationId: number, leadId: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select().from(syncedLeads).where(
    and(
      eq(syncedLeads.automationId, automationId),
      eq(syncedLeads.leadId, leadId)
    )
  ).limit(1);
  
  return result.length > 0;
}

export async function getSyncedLeadsByAutomationId(automationId: number, limit = 50, offset = 0) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(syncedLeads)
    .where(eq(syncedLeads.automationId, automationId))
    .orderBy(desc(syncedLeads.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function countSyncedLeadsByAutomationId(automationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select({ count: syncedLeads.id }).from(syncedLeads).where(eq(syncedLeads.automationId, automationId));
  return result[0]?.count || 0;
}

export async function countTotalSyncedLeads(userId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const userAutomations = await getAutomationsByUserId(userId);
  const automationIds = userAutomations.map(a => a.id);
  
  if (automationIds.length === 0) return 0;
  
  let total = 0;
  for (const id of automationIds) {
    total += await countSyncedLeadsByAutomationId(id);
  }
  return total;
}

// Error Log operations
export async function saveErrorLog(error: typeof errorLogs.$inferInsert) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.insert(errorLogs).values(error);
}

export async function getErrorLogsByAutomationId(automationId: number, limit = 50, offset = 0) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  return await db.select().from(errorLogs)
    .where(eq(errorLogs.automationId, automationId))
    .orderBy(desc(errorLogs.createdAt))
    .limit(limit)
    .offset(offset);
}

export async function countErrorLogsByAutomationId(automationId: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const result = await db.select({ count: errorLogs.id }).from(errorLogs).where(eq(errorLogs.automationId, automationId));
  return result[0]?.count || 0;
}

export async function getRecentActivityByUserId(userId: number, limit = 10) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const userAutomations = await getAutomationsByUserId(userId);
  const automationIds = userAutomations.map(a => a.id);
  
  if (automationIds.length === 0) return [];
  
  // Get recent leads across all automations
  return await db.select().from(syncedLeads)
    .where(inArray(syncedLeads.automationId, automationIds))
    .orderBy(desc(syncedLeads.createdAt))
    .limit(limit);
}
