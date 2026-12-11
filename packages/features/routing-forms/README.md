# Routing Forms (Cal.diy restoration)

Restored community implementation of Cal.com Routing Forms for personal self-hosting.

## Status

**Phase 1 (this commit)**
- Types matching original contracts
- Secure route evaluation engine
- Prisma model definitions (to be merged into schema)

**Next**
- Form builder UI (visual, design-system matched)
- Public form page + headless `/router` endpoint
- tRPC routers + ownership guards
- Response storage + basic reporting

## Security

- External redirects restricted to `http:`, `https:`, `mailto:`
- Protocol-relative, `javascript:`, `data:`, `file:` blocked
- Response sanitization with hard length limits
- Route field references validated on save
- First-match-wins evaluation order

## Usage (evaluator)

```ts
import { evaluateRoutes, sanitizeResponse } from "@calcom/features/routing-forms";

const clean = sanitizeResponse(rawAnswers, form.fields);
const result = evaluateRoutes(form.routes, clean, {
  baseUrl: "https://your-domain.com",
  eventTypePaths: { "123": "/john/30min" },
});

if (result.matched && result.redirectUrl) {
  // redirect
}
```
