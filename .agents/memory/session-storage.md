---
name: Production session storage
description: connect-pg-simple must be used in production; MemoryStore loses all sessions on restart
---
Use connect-pg-simple with createTableIfMissing:true. It auto-creates the session table.
Pass the same pool from server/db.ts. MemoryStore causes every server restart to log out all users.

**Why:** Production servers restart frequently. MemoryStore is only for local dev.
**How to apply:** Always configure in registerRoutes before any auth route.
