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

## Data quality profiling — Milestone 3

- `GET /organizations/:organizationId/quality-profile-runs?page=1&limit=25&assetId=:assetId` — list tenant-scoped aggregate profile history.
- `POST /organizations/:organizationId/quality-profile-runs` — execute active rules for an asset. Body: `{ "assetId": "...", "sampleRows": [{ "email": "a@example.com", "status": "active" }] }`.
- The API accepts 1–500 sample objects, each with at most 100 scalar fields. Raw sample values are processed in memory only and are never included in stored run documents or audit metadata.
- Supported deterministic expressions: `not_null:field`, `unique:field`, `allowed_values:field:value1,value2`, `number_range:field:min:max`, `max_age_days:field:days`, `same_as:fieldA:fieldB`. The expression operation must match the registered rule dimension.
- Pass rate is successful sample rows divided by sample count. A rule passes when its pass rate meets or exceeds its configured threshold. Run records include per-rule pass rate, passed/failed row counts, severity and methodology version `dataatlas-profile-v1`.
- Only owner, admin, data_steward and data_engineer roles can execute a profile. Reads require active organization membership. A profile cannot be run against an asset or rules from another organization.

## Data contracts and schema drift — Milestone 4

- `GET /organizations/:organizationId/data-contracts?assetId=:assetId&status=active` — list contracts for the active tenant.
- `POST /organizations/:organizationId/data-contracts` — create a contract with `assetId`, `name`, `fields` (1–100 entries of `{name,type,required}`), `passThreshold` and optional draft/active status.
- `PATCH /organizations/:organizationId/data-contracts/:contractId/revisions` — create a new version using `expectedVersion`, a complete replacement `fields` list, and optional threshold/description. Previous field definitions are preserved in the contract revision history; stale versions receive HTTP 409.
- `PATCH /organizations/:organizationId/data-contracts/:contractId/status` — set draft, active or deprecated.
- `POST /organizations/:organizationId/data-contracts/:contractId/checks` — validate 1–500 sample objects against an active contract. Types are string, number, boolean and date. Reports missing required, unexpected and type-mismatched fields.
- `GET /organizations/:organizationId/data-contract-checks?contractId=:id&assetId=:id` — list aggregate check history.
- Raw sample values are processed in memory and not stored. Check history records contract version, sample counts, compliance rate, drift metadata and actor. Writes require owner/admin/data_steward/data_engineer (status changes: owner/admin/data_steward); all queries are tenant-scoped and audited.


## Access review and certification — Milestone 5

- `GET/POST /organizations/:organizationId/access-review-campaigns` — list campaigns or create a draft with a unique organization-scoped code, review period, due date and 1–100 declared access entries.
- Entries identify a user, service account, group or role, access level and business justification against active assets in the same tenant.
- `GET /organizations/:organizationId/access-review-campaigns/:campaignId` — retrieve the campaign, its entries and decision summary.
- `PATCH /organizations/:organizationId/access-review-campaigns/:campaignId/status` — activate, complete or cancel a campaign. Completion is blocked while entries remain pending.
- `PATCH /organizations/:organizationId/access-review-campaigns/:campaignId/entries/:entryId/decision` — record a one-time retain, revoke-recommended or exception decision with mandatory rationale.
- Campaign management requires owner/admin/data_steward; decisions require owner/admin/data_steward/reviewer. Every read and write is organization-scoped; mutations are audited.
- A revoke decision is an auditable recommendation only. No external access discovery or permission revocation is performed.
