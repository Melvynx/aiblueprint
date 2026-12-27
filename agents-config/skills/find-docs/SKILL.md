---
name: find-docs
description: Retrieve current technical docs, API references, config options, and code examples. Use before answering or coding against libraries, frameworks, SDKs, CLIs, cloud services, or APIs.
---

Fetch current docs through Context7. Prefer `ctx7`; else `npx ctx7@latest`. Stop searching once a result answers the question; each call spends Context7 quota.

Unless the user already gave `/org/project` or `/org/project/version`:

```bash
ctx7 library <name> <query>
ctx7 docs <libraryId> <query>
```

Pass the user's full intent as `query` on both calls. Never put secrets, credentials, or proprietary code in a query. Library IDs require the leading `/`.

Pick the closest name match with relevant description, higher snippet count, High/Medium reputation, and higher benchmark. If the user named a version, use that version ID from the library listing. On no good match, say so and refine; on two equally good matches, ask once.

On quota errors, tell the user Context7 is exhausted and offer `ctx7 login` or `CONTEXT7_API_KEY`. Do not silently fall back to training data.

Return the code and info snippets. Stop.
