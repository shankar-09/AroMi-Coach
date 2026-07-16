---
name: Replit proxy and session cookies
description: Trust proxy and secure cookie settings required for HTTPS sessions in Replit production
---
Must set app.set("trust proxy", 1) in server/index.ts BEFORE session middleware.
Cookie must have secure:isProduction, sameSite:isProduction?"none":"lax", httpOnly:true.

**Why:** Replit production runs behind a reverse proxy. Without trust proxy, Express does not detect HTTPS and rejects secure cookies.
**How to apply:** Set in server/index.ts at app creation time, before registerRoutes is called.
