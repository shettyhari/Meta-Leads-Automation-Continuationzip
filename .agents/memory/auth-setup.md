---
name: Auth setup
description: How local email/password auth is wired in this project
---

## Rules

- Passwords are bcrypt-hashed and stored in `passwordHash text` column (NOT in `loginMethod varchar(64)` — that column is too short)
- JWT is signed with `JWT_SECRET` env var (read via `ENV.cookieSecret`). If empty, signing throws `Zero-length key is not supported`
- `createSessionToken` must set `appId` to a non-empty string; we use `ENV.appId || "local"` as fallback
- `verifySession` was originally rejecting tokens where `appId` or `name` was empty — relaxed to only require `openId`
- Cookie name is `COOKIE_NAME` from `@shared/const`; session cookie is HttpOnly, set via `getSessionCookieOptions`

**Why:** The original Manus platform set `VITE_APP_ID` automatically; on Replit it's empty, causing silent JWT verification failures.

**How to apply:** Any new session token must have a non-empty `openId` and `appId`. Always restart the workflow after adding/changing `JWT_SECRET`.
