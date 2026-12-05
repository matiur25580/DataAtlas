# DataAtlas API
Base URL: `http://localhost:4200/api`. Organization endpoints require `Authorization: Bearer <access-token>`; refresh tokens use an HttpOnly cookie.

## Auth
- `POST /auth/register`: fullName, email, password (12–128 chars), organizationName.
- `POST /auth/login`: email, password.
- `POST /auth/refresh`: rotate refresh session and issue new access token.
- `POST /auth/logout`: revoke current refresh session.
- `GET /auth/me`: current user and memberships.

## Catalog
- `GET/POST /organizations/:organizationId/assets`; `PATCH /assets/:assetId`.
- Asset fields: qualifiedName, displayName, assetType, sourceSystem, domain, classification, ownerId, stewardId, tags, metadata, description.
- Filters: q, domain, type, classification, status, page, limit (maximum 100).

## Lineage
- `GET/POST /organizations/:organizationId/lineage`.
- Create body: upstreamAssetId, downstreamAssetId, relationship (transforms, copies, aggregates, publishes, feeds), optional description.
- Both endpoints must belong to the active tenant. Self-edges are rejected.

## Quality rules
- `GET/POST /organizations/:organizationId/quality-rules`.
- Fields: assetId, name, dimension (completeness, uniqueness, validity, freshness, consistency), expression, threshold (0–100), severity.
- Definitions are stored; no external warehouse query runner is included.

## Governance requests
- `GET/POST /organizations/:organizationId/governance-requests`.
- Create body: assetId, requestType (access, classification_change, ownership_change, policy_exception), title, justification.
- `PATCH /governance-requests/:requestId/decision`: status (in_review, approved, rejected), decisionNote.
- Transitions: submitted → in_review → approved/rejected. Final decisions require a note.

## Audit and team
- `GET /organizations/:organizationId/audit-events` (owner, admin, data_steward, reviewer).
- `GET /organizations/:organizationId/members`.

## Roles
Owner/admin/steward/engineer can manage assets, lineage, and quality definitions. Analysts can view and submit governance requests. Reviewers can decide requests and read audit history. API authorization is enforced independently of frontend visibility.
