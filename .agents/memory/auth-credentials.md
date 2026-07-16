---
name: Auth fetch credentials
description: All auth-related fetch calls must include credentials include
---
Login, register, logout, and /api/auth/me fetches must all have credentials:"include".
Without it, the session cookie is not sent/received reliably in cross-origin or HTTPS contexts.

**Why:** fetch() defaults to same-origin credentials mode. Explicitly setting include ensures the session cookie is always attached.
**How to apply:** Add to every fetch in use-auth.ts and any other auth-related API calls.
