import { Request, Response } from "express";
import * as db from "./db";
import { getDb } from "./db";
import { metaOAuthTokens, googleOAuthTokens, automations } from "../drizzle/schema";
import { eq, and } from "drizzle-orm";

/**
 * Webhook verification handler for Meta Lead Ads
 * Responds to the initial webhook verification challenge
 */
export function handleWebhookVerification(req: Request, res: Response) {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  const verifyToken = process.env.META_WEBHOOK_VERIFY_TOKEN;

  if (mode && token) {
    if (mode === "subscribe" && token === verifyToken) {
      console.log("[Webhook] Verified successfully");
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  } else {
    res.sendStatus(400);
  }
}

/**
 * Webhook event handler for incoming Meta Lead Ads notifications
 * Processes new leads and syncs them to Google Sheets
 */
export async function handleWebhookEvent(req: Request, res: Response) {
  const body = req.body;

  // Acknowledge receipt immediately
  res.status(200).send("EVENT_RECEIVED");

  if (!body || !body.entry) {
    console.log("[Webhook] Invalid payload structure");
    return;
  }

  try {
    for (const entry of body.entry) {
      for (const change of entry.changes) {
        if (change.field === "leadgen") {
          const leadgenId = change.value?.leadgen_id;
          const pageId = change.value?.page_id;
          const formId = change.value?.form_id;

          if (!leadgenId || !pageId || !formId) {
            console.log("[Webhook] Missing required fields in payload");
            continue;
          }

          console.log(`[Webhook] New lead received: leadgen_id=${leadgenId}, page_id=${pageId}, form_id=${formId}`);

          // Find automation matching this page and form
          const database = await getDb();
          if (!database) {
            console.log("[Webhook] Database not available");
            continue;
          }

          const matchingAutomations = await database.select().from(automations).where(
            and(
              eq(automations.leadFormId, formId),
              eq(automations.webhookVerified, true),
              eq(automations.isActive, true)
            )
          );

          for (const automation of matchingAutomations) {
            await processLead(automation, leadgenId, pageId, formId, body);
          }
        }
      }
    }
  } catch (error) {
    console.error("[Webhook] Error processing event:", error);
  }
}

/**
 * Process a single lead: fetch details, check for duplicates, and sync to Google Sheets
 */
async function processLead(automation: any, leadgenId: string, pageId: string, formId: string, rawPayload: any) {
  try {
    // Check if lead already exists
    const leadExists = await db.checkLeadExists(automation.id, leadgenId);
    if (leadExists) {
      console.log(`[Lead] Duplicate lead detected: ${leadgenId}`);
      return;
    }

    // Get Meta OAuth token
    const metaTokenResult = await getDb().then(database => {
      if (!database) return null;
      return database.select().from(metaOAuthTokens).where(
        eq(metaOAuthTokens.id, automation.metaTokenId)
      ).limit(1).then(results => results[0] || null);
    });
    const metaToken = metaTokenResult;

    if (!metaToken) {
      throw new Error("Meta OAuth token not found");
    }

    // Fetch lead details from Meta Graph API
    const leadDetails = await fetchLeadDetails(leadgenId, metaToken.accessToken);

    // Get field mappings
    const mappings = await db.getFieldMappingsByAutomationId(automation.id);

    // Get Google OAuth token
    const googleTokenResult = await getDb().then(database => {
      if (!database) return null;
      return database.select().from(googleOAuthTokens).where(
        eq(googleOAuthTokens.id, automation.googleTokenId)
      ).limit(1).then(results => results[0] || null);
    });
    const googleToken = googleTokenResult;

    if (!googleToken) {
      throw new Error("Google OAuth token not found");
    }

    // Prepare lead data for Google Sheets
    const sheetRow = prepareSheetRow(leadDetails, mappings);

    // Insert into Google Sheets
    await insertIntoGoogleSheets(
      automation.spreadsheetId,
      automation.worksheetId,
      sheetRow,
      googleToken.accessToken
    );

    // Save to database
    await db.saveSyncedLead({
      automationId: automation.id,
      leadId: leadgenId,
      leadData: leadDetails,
      status: "New",
      temperature: "Cold",
      submissionDate: new Date(leadDetails.created_time * 1000),
    });

    console.log(`[Lead] Successfully synced lead: ${leadgenId}`);
  } catch (error) {
    console.error(`[Lead] Error processing lead ${leadgenId}:`, error);

    // Log error
    await db.saveErrorLog({
      automationId: automation.id,
      errorMessage: error instanceof Error ? error.message : String(error),
      errorStack: error instanceof Error ? error.stack : undefined,
      rawPayload: JSON.stringify(rawPayload),
      leadId: leadgenId,
    });
  }
}

/**
 * Fetch lead details from Meta Graph API
 */
async function fetchLeadDetails(leadgenId: string, accessToken: string) {
  const fields = [
    "id",
    "created_time",
    "field_data",
    "ad_id",
    "ad_name",
    "adset_id",
    "adset_name",
    "campaign_id",
    "campaign_name",
    "form_id",
    "form_name",
    "is_organic",
    "page_id",
    "page_name",
    "platform",
  ];

  const url = `https://graph.facebook.com/v19.0/${leadgenId}?fields=${fields.join(",")}&access_token=${accessToken}`;

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch lead details: ${response.statusText}`);
  }

  return await response.json();
}

/**
 * Prepare a row for Google Sheets from lead details
 */
function prepareSheetRow(leadDetails: any, mappings: any[]) {
  const row: Record<string, any> = {
    "Lead ID": leadDetails.id,
    "Submission Date & Time": new Date(leadDetails.created_time * 1000).toISOString(),
    "Lead Status": "New",
    "Lead Temperature": "Cold",
    "Ad Name": leadDetails.ad_name || "",
    "Ad Set Name": leadDetails.adset_name || "",
    "Campaign Name": leadDetails.campaign_name || "",
    "Page Name": leadDetails.page_name || "",
  };

  // Extract field data from Meta lead form
  const fieldData: Record<string, any> = {};
  if (leadDetails.field_data && Array.isArray(leadDetails.field_data)) {
    for (const field of leadDetails.field_data) {
      fieldData[field.name] = field.values?.[0] || "";
    }
  }

  // Map Meta fields to Google Sheet columns
  for (const mapping of mappings) {
    const value = fieldData[mapping.metaFieldName] || "";
    row[mapping.sheetColumnName] = value;
  }

  return row;
}

/**
 * Insert a row into Google Sheets
 */
async function insertIntoGoogleSheets(
  spreadsheetId: string,
  worksheetId: string,
  row: Record<string, any>,
  accessToken: string
) {
  const url = `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${worksheetId}!A1:Z1000:append?valueInputOption=USER_ENTERED`;

  // Get headers first to determine column order
  const headersResponse = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${worksheetId}!1:1`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!headersResponse.ok) {
    throw new Error(`Failed to fetch sheet headers: ${headersResponse.statusText}`);
  }

  const headersData = await headersResponse.json();
  const headers = headersData.values?.[0] || [];

  // Prepare row values in the correct column order
  const values = headers.map((header: string) => row[header] || "");

  const response = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      values: [values],
    }),
  });

  if (!response.ok) {
    throw new Error(`Failed to insert row into Google Sheets: ${response.statusText}`);
  }

  return await response.json();
}
