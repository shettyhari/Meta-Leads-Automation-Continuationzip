import { Request, Response } from "express";
import * as db from "./db";
import { sdk } from "./_core/sdk";
import { COOKIE_NAME } from "@shared/const";
import { parse as parseCookies } from "cookie";

const META_APP_ID = process.env.META_APP_ID || "";
const META_APP_SECRET = process.env.META_APP_SECRET || "";
const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID || "";
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET || "";

function getBaseUrl(): string {
  if (process.env.REDIRECT_BASE_URL) return process.env.REDIRECT_BASE_URL;
  const replitDomains = process.env.REPLIT_DOMAINS;
  if (replitDomains) return `https://${replitDomains.split(",")[0].trim()}`;
  return "http://localhost:5000";
}
const REDIRECT_BASE_URL = getBaseUrl();

async function getUserIdFromRequest(req: Request): Promise<number | null> {
  try {
    const cookies = parseCookies(req.headers.cookie || "");
    const sessionCookie = cookies[COOKIE_NAME];
    const session = await sdk.verifySession(sessionCookie);
    if (!session) return null;
    const user = await db.getUserByOpenId(session.openId);
    return user?.id ?? null;
  } catch {
    return null;
  }
}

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

export async function handleMetaCallback(req: Request, res: Response) {
  const { code, state } = req.query;

  if (!code || !state) {
    return res.status(400).json({ error: "Missing required parameters" });
  }

  const userId = await getUserIdFromRequest(req);
  if (!userId) {
    return res.redirect(`${REDIRECT_BASE_URL}/login?error=session_expired`);
  }

  try {
    const tokenResponse = await fetch("https://graph.facebook.com/v19.0/oauth/access_token", {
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
      const errText = await tokenResponse.text();
      console.error("[OAuth] Meta token exchange failed:", errText);
      throw new Error("Failed to exchange code for token");
    }

    const tokenData = await tokenResponse.json();
    const { access_token, expires_in } = tokenData;

    // Get user's Facebook pages
    const pagesResponse = await fetch(
      `https://graph.facebook.com/v19.0/me/accounts?access_token=${access_token}`
    );
    const pagesData = await pagesResponse.json();
    const page = pagesData.data?.[0];

    if (!page) {
      throw new Error("No Facebook pages found for this account");
    }

    const expiresAt = new Date(Date.now() + (expires_in || 5184000) * 1000);
    await db.saveMetaOAuthToken(userId, access_token, page.id, page.name, undefined, expiresAt);

    res.redirect(`${REDIRECT_BASE_URL}/setup?meta=connected`);
  } catch (error) {
    console.error("[OAuth] Meta callback error:", error);
    res.redirect(`${REDIRECT_BASE_URL}/setup?error=meta_failed`);
  }
}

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

export async function handleGoogleCallback(req: Request, res: Response) {
  const { code, state } = req.query;

  if (!code || !state) {
    return res.status(400).json({ error: "Missing required parameters" });
  }

  const userId = await getUserIdFromRequest(req);
  if (!userId) {
    return res.redirect(`${REDIRECT_BASE_URL}/login?error=session_expired`);
  }

  try {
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
      const errText = await tokenResponse.text();
      console.error("[OAuth] Google token exchange failed:", errText);
      throw new Error("Failed to exchange code for token");
    }

    const tokenData = await tokenResponse.json();
    const { access_token, refresh_token, expires_in } = tokenData;

    const expiresAt = new Date(Date.now() + (expires_in || 3600) * 1000);
    await db.saveGoogleOAuthToken(userId, access_token, refresh_token, expiresAt);

    res.redirect(`${REDIRECT_BASE_URL}/setup?google=connected`);
  } catch (error) {
    console.error("[OAuth] Google callback error:", error);
    res.redirect(`${REDIRECT_BASE_URL}/setup?error=google_failed`);
  }
}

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

export async function fetchMetaLeadForms(pageId: string, accessToken: string) {
  const url = `https://graph.facebook.com/v19.0/${pageId}/leadgen_forms?access_token=${accessToken}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to fetch lead forms");
  const data = await response.json();
  return data.data || [];
}

export async function fetchMetaLeadFormFields(formId: string, accessToken: string) {
  const url = `https://graph.facebook.com/v19.0/${formId}/fields?access_token=${accessToken}`;
  const response = await fetch(url);
  if (!response.ok) throw new Error("Failed to fetch form fields");
  const data = await response.json();
  return data.data || [];
}

export async function fetchGoogleSpreadsheets(accessToken: string) {
  const response = await fetch(
    "https://www.googleapis.com/drive/v3/files?q=mimeType='application/vnd.google-apps.spreadsheet'&spaces=drive&pageSize=100",
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!response.ok) throw new Error("Failed to fetch spreadsheets");
  const data = await response.json();
  return data.files || [];
}

export async function fetchGoogleWorksheets(spreadsheetId: string, accessToken: string) {
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );
  if (!response.ok) throw new Error("Failed to fetch worksheets");
  const data = await response.json();
  return data.sheets || [];
}

export async function ensureSheetHeaders(
  spreadsheetId: string,
  worksheetId: string,
  accessToken: string,
  headers: string[]
) {
  const response = await fetch(
    `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${worksheetId}!1:1`,
    { headers: { Authorization: `Bearer ${accessToken}` } }
  );

  const data = await response.json();
  const existingHeaders = data.values?.[0] || [];

  if (existingHeaders.length === 0 || existingHeaders.some((h: string) => !h)) {
    const updateResponse = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${worksheetId}!1:1?valueInputOption=USER_ENTERED`,
      {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${accessToken}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ values: [headers] }),
      }
    );
    if (!updateResponse.ok) throw new Error("Failed to set sheet headers");
  }

  return existingHeaders;
}
