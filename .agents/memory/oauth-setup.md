---
name: OAuth callbacks
description: Meta and Google OAuth flow details and gotchas
---

## Rules

- Meta token exchange endpoint: `https://graph.facebook.com/v19.0/oauth/access_token` (NOT `graph.instagram.com`)
- OAuth redirect callbacks (`/api/oauth/meta/callback`, `/api/oauth/google/callback`) are HTTP redirects, not tRPC — they must read the session cookie manually using `parseCookies` + `sdk.verifySession`
- `REDIRECT_BASE_URL` env var must equal the public app URL (currently the `.pike.replit.dev` dev domain)
- After OAuth success, redirect to `/setup?meta=connected` or `/setup?google=connected`; SetupWizard detects these via `URLSearchParams`
- On error, redirect to `/setup?error=meta_failed` (not 500 JSON) so the user sees a friendly page

**Why:** OAuth callbacks are redirect URIs called by the provider — there's no user session in the request headers except the cookie.

**How to apply:** When adding new OAuth providers, always parse cookies manually in the callback handler.
