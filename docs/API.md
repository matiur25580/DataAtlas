# DataAtlas API

Base URL: http://localhost:4200/api. Protected organization routes require `Authorization: Bearer <accessToken>`.

## Authentication
- `POST /auth/register`: fullName, email, password (12–128 chars), organizationName; creates the first organization owner.
- `POST /auth/login`: email and password.
- `POST /auth/refresh`: rotates the HttpOnly refresh cookie and returns a new access token.
- `POST /auth/logout`: revokes the current refresh session.
- `GET /auth/me`: current user and active memberships.

## Organization endpoints
All endpoints below are tenant-scoped under `/organizations/:organizationId`.
- `GET /members`, `GET /audit-events`
- `GET/POST/PATCH /assets`
- `GET/POST /lineage`
- `GET/POST /quality-rules`
- `GET/POST /governance-requests`
- `PATCH /governance-requests/:requestId/decision`

Asset fields: qualifiedName, displayName, description, assetType, sourceSystem, domain, ownerId, stewardId, classification, tags, metadata. Asset types: database, schema, table, view, dashboard, report, file, stream, api. Classification: public, internal, confidential, restricted. Lists support page, limit (max 100), q, domain, type, classification, and status.

Lineage requires both endpoints to exist in the caller's organization and rejects self-links. Quality rules define a dimension (completeness, uniqueness, validity, freshness, consistency), expression, threshold and severity. These rules are stored as governance metadata; no external SQL execution or automated profiling engine is claimed.

Governance requests cover access, classification change, ownership change, and policy exception. They progress submitted → in_review → approved/rejected. Decisions require a note. Audit events record asset, lineage, quality-rule, and request actions.

Roles: owner, admin, data_steward, data_engineer, analyst, reviewer. API authorization is enforced server-side. A resource outside the active tenant is returned as not found.
