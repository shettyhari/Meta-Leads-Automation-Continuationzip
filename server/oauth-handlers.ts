import { Request, Response } from "express";
import * as db from "./db";

const META_APP_ID = process.env.META_APP_ID || "";
const META_APP_SECRET = process.env.META_APP_SECRET || "";
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "";
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || "";
const REDIRECT_BASE_URL = process.env.REDIRECT_BASE_URL || "http://localhost:3000";

/**
 * Generate Meta OAuth authorization URL
 */
export function getMetaAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: META_APP_ID,
    redirect_uri: `${REDIRECT_BASE_URL}/api/oauth/meta/callback`,
    state,
    scope: "pages_manage_leads,pages_read_user_content,leads_retrieval",
    response_type: "code",
  });

  return `https://www.facebook.com/v19.0/dialog/oauth?${params.toString()}`;
}

/**
 * Handle Meta OAuth callback
 */
export async function handleMetaCallback(req: Request, res: Response) {
  const { code, state } = req.query;
  // In this template, user info is often stored in req.user or we need to get it from the session cookie
  // However, since this is a redirect callback, we might need a different way to identify the user
  // For now, let's assume the state contains the userId or we can get it from the cookie
  const userId = (req as any).user?.id || 1; // Fallback to 1 for testing if not found

  if (!code || !state) {
    return res.status(400).json({ error: "Missing required parameters" });
  }

  try {
    // Exchange code for access token
    const tokenResponse = await fetch("https://graph.instagram.com/v19.0/oauth/access_token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: META_APP_ID,
        client_secret: META_APP_SECRET,
        redirect_uri: `${REDIRECT_BASE_URL}/api/oauth/meta/callback`,
        code: code as string,
      }).toString(),
    });

    if (!tokenResponse.ok) {
      throw new Error("Failed to exchange code for token");
    }

    const tokenData = await tokenResponse.json();
    const { access_token, expires_in } = tokenData;

    // Get user's pages
    const pagesResponse = await fetch(
      `https://graph.facebook.com/v19.0/me/accounts?access_token=${access_token}`
    );
    const pagesData = await pagesResponse.json();
    const page = pagesData.data?.[0];

    if (!page) {
      throw new Error("No Facebook pages found");
    }

    // Save Meta OAuth token
    const expiresAt = new Date(Date.now() + (expires_in || 5184000) * 1000);
    await db.saveMetaOAuthToken(
      userId,
      access_token,
      page.id,
      page.name,
      undefined,
      expiresAt
    );

    res.redirect(`${REDIRECT_BASE_URL}/setup?meta=connected`);
  } catch (error) {
    console.error("[OAuth] Meta callback error:", error);
    res.status(500).json({ error: "OAuth callback failed" });
  }
}

/**
 * Generate Google OAuth authorization URL
 */
export function getGoogleAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: GOOGLE_CLIENT_ID,
    redirect_uri: `${REDIRECT_BASE_URL}/api/oauth/google/callback`,
    response_type: "code",
    scope: "https://www.googleapis.com/auth/spreadsheets https://www.googleapis.com/auth/drive.readonly",
    state,
    access_type: "offline",
    prompt: "consent",
  });

  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
}

/**
 * Handle Google OAuth callback
 */
export async function handleGoogleCallback(req: Request, res: Response) {
  const { code, state } = req.query;
  const userId = (req as any).user?.id || 1; // Fallback to 1 for testing if not found

  if (!code || !state) {
    return res.status(400).json({ error: "Missing required parameters" });
  }

  try {
    // Exchange code for access token
    const tokenResponse = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: GOOGLE_CLIENT_ID,
        client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: `${REDIRECT_BASE_URL}/api/oauth/google/callback`,
        code: code as string,
        grant_type: "authorization_code",
      }).toString(),
    });

    if (!tokenResponse.ok) {
      throw new Error("Failed to exchange code for token");
    }

    const tokenData = await tokenResponse.json();
    const { access_token, refresh_token, expires_in } = tokenData;

    // Save Google OAuth token
    const expiresAt = new Date(Date.now() + (expires_in || 3600) * 1000);
    await db.saveGoogleOAuthToken(
      userId,
      access_token,
      refresh_token,
      expiresAt
    );

    res.redirect(`${REDIRECT_BASE_URL}/setup?google=connected`);
  } catch (error) {
    console.error("[OAuth] Google callback error:", error);
    res.status(500).json({ error: "OAuth callback failed" });
  }
}

/**
 * Refresh Google OAuth token if expired
 */
export async function refreshGoogleToken(refreshToken: string): Promise<string> {
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      client_id: GOOGLE_CLIENT_ID,
      client_secret: GOOGLE_CLIENT_SECRET,
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }).toString(),
  });

  if (!response.ok) {
    throw new Error("Failed to refresh Google token");
  }

  const data = await response.json();
  return data.access_token;
}

/**
 * Fetch Meta Lead Forms for a page
 */
export async function fetchMetaLeadForms(pageId: string, accessToken: string) {
  const url = `https://graph.facebook.com/v19.0/${pageId}/leadgen_forms?access_token=${accessToken}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Failed to fetch lead forms");
  }

  const data = await response.json();
  return data.data || [];
}

/**
 * Fetch Meta Lead Form fields
 */
export async function fetchMetaLeadFormFields(formId: string, accessToken: string) {
  const url = `https://graph.facebook.com/v19.0/${formId}/fields?access_token=${accessToken}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error("Failed to fetch form fields");
  }

  const data = await response.json();
  return data.data || [];
}

/**
 * Fetch Google Spreadsheets
 */
export async function fetchGoogleSpreadsheets(accessToken: string) {
  const response = await fetch(
    "https://www.googleapis.com/drive/v3/files?q=mimeType='application/vnd.google-apps.spreadsheet'&spaces=drive&pageSize=100",
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch spreadsheets");
  }

  const data = await response.json();
  return data.files || [];
}

/**
 * Fetch Google Worksheets (sheets) for a spreadsheet
 */
export async function fetchGoogleWorksheets(spreadsheetId: string, accessToken: string) {
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  if (!response.ok) {
    throw new Error("Failed to fetch worksheets");
  }

  const data = await response.json();
  return data.sheets || [];
}

/**
 * Get or create headers in Google Sheet
 */
export async function ensureSheetHeaders(
  spreadsheetId: string,
  worksheetId: string,
  accessToken: string,
  headers: string[]
) {
  // Check if headers already exist
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${worksheetId}!1:1`,
    {
      headers: { Authorization: `Bearer ${accessToken}` },
    }
  );

  const data = await response.json();
  const existingHeaders = data.values?.[0] || [];

  // If headers don't exist or are incomplete, add them
  if (existingHeaders.length === 0 || existingHeaders.some((h: string) => !h)) {
    const updateResponse = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${worksheetId}!1:1?valueInputOption=USER_ENTERED`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          values: [headers],
        }),
      }
    );

    if (!updateResponse.ok) {
      throw new Error("Failed to set sheet headers");
    }
  }

  return existingHeaders;
}
