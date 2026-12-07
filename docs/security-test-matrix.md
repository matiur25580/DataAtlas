# DataAtlas security test matrix

This matrix distinguishes automated checks currently present in the repository from security properties that still need dedicated integration coverage. A passing unauthenticated-request test is not evidence of tenant isolation or role authorization with valid credentials.

## Current automated evidence

| Area | Existing evidence | Remaining gap |
|---|---|---|
| Authentication boundary | HTTP smoke tests verify protected routes reject requests without a bearer token (see `app.test.ts`) | Invalid, expired, malformed and revoked access-token cases need explicit HTTP coverage |
| Organization membership | Middleware resolves an active membership for the requested organization | Valid-token non-member and suspended-membership tests are needed |
| Tenant isolation | Organization-scoped query filters are implemented across catalog, lineage, quality, contracts and access-review workflows | Cross-tenant read/write regression tests with two seeded organizations are not yet demonstrated |
| Role authorization | Route handlers use server-side `allowRoles` checks | A role-by-route matrix with authenticated users is needed |
| Refresh sessions | Opaque refresh tokens are hashed at rest and rotated/revoked in the auth implementation | Rotation replay, cookie flags, expiry and revocation HTTP tests need explicit coverage |
| Input validation | Zod schemas and bounded sample payloads are used by route handlers | Add adversarial boundary and malformed identifier tests for every workflow |
| Auditability | Mutations emit tenant-scoped audit events by application convention | Assert append-only behavior, actor attribution and absence of raw sample values |
| Operational controls | Helmet, CORS, JSON body limits and API rate limiting are configured | Add focused header, CORS, payload-limit and rate-limit integration tests |

## Route groups covered by missing-token smoke tests

- `GET /api/auth/me`
- Organization members and audit events
- Assets, lineage and quality rules
- Quality profile history
- Data contracts and contract-check history
- Governance requests
- Access-review campaigns and campaign detail

These checks assert HTTP 401 before protected handlers execute. They do not exercise database-backed authorization decisions.

## Prioritized follow-up

### P0 — tenant and authorization boundaries
1. Seed two organizations and users with distinct memberships; assert every list, detail, update and decision path cannot read or mutate the other tenant's records.
2. Exercise each protected write route with every role and assert the documented allow/deny matrix.
3. Verify organization membership status changes immediately affect access.

### P1 — session and workflow integrity
1. Test refresh-token rotation, replay rejection, logout revocation, expiry and cookie attributes.
2. Test concurrent contract revision conflicts and one-time access-review decisions.
3. Assert audit events are attributed to the authenticated actor and never contain raw profiling/contract sample values.

### P2 — hardening and operability
1. Verify CORS origin/credentials behavior, security headers, body-size limits and rate-limit responses.
2. Add invalid ObjectId, oversized payload, duplicate key and pagination-boundary tests.
3. Add structured error-response contract tests for validation, not-found, conflict and forbidden cases.

## Validation commands

Run from the repository root:

```sh
npm run typecheck
npm test
npm audit --omit=dev --audit-level=high
npm run build
```

Coverage claims should be updated only when the corresponding automated tests are committed and passing in CI.
