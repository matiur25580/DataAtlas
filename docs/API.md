# DataAtlas API reference

Base URL: `http://localhost:4200/api`. JSON request/response bodies are used unless noted. Protected routes require `Authorization: Bearer <accessToken>`.

## Health and service metadata

| Method | Path | Access | Behavior |
|---|---|---|---|
| GET | `/` | Public | API name and version |
| GET | `/health` | Public | Readiness including database dependency (503 when unavailable) |
| GET | `/health/live` | Public | Process liveness |

## Authentication

| Method | Path | Access | Contract |
|---|---|---|---|
| POST | `/auth/register` | Public | `fullName, email, password, organizationName`; creates the first organization owner |
| POST | `/auth/login` | Public | `email, password`; returns access token and sets refresh cookie |
| POST | `/auth/refresh` | Refresh cookie | Rotates the opaque refresh session and returns a new access token |
| POST | `/auth/logout` | Bearer token | Revokes the current refresh session and clears its cookie |
| GET | `/auth/me` | Bearer token | Current user and active memberships |

Passwords are 12–128 characters. Passwords are hashed with Node.js scrypt and per-password random salts. Refresh tokens are random opaque values stored as SHA-256 digests and delivered in an HttpOnly cookie. Access tokens expire after 15 minutes.

## Organization-scoped routes

Every route below is mounted at `/organizations/:organizationId`. The API resolves an active membership for the authenticated user and requested organization before the catalog or access-review router executes. A caller cannot establish tenant context merely by supplying an organization ID. Resource queries are scoped by the resolved organization ID.

| Method | Relative path | Allowed roles / behavior |
|---|---|---|
| GET | `/members` | Active organization memberships |
| GET | `/audit-events` | owner, admin, data_steward, reviewer; latest audit events |
| GET | `/assets` | List with pagination and optional search/domain/type/classification/status filters |
| POST | `/assets` | owner, admin, data_steward, data_engineer; create catalog asset |
| PATCH | `/assets/:assetId` | owner, admin, data_steward, data_engineer; update asset |
| GET | `/lineage` | List lineage relationships, optionally filtered by asset |
| POST | `/lineage` | owner, admin, data_steward, data_engineer; create relationship between assets in the same tenant; self-links rejected |
| GET | `/quality-rules` | List quality rule metadata |
| POST | `/quality-rules` | owner, admin, data_steward, data_engineer; register a rule |
| GET | `/quality-profile-runs` | List tenant-scoped aggregate profile history; supports page, limit and assetId |
| POST | `/quality-profile-runs` | owner, admin, data_steward, data_engineer; execute active rules against bounded caller-supplied samples |
| GET | `/data-contracts` | List contracts; optional assetId and status filters |
| POST | `/data-contracts` | owner, admin, data_steward, data_engineer; create contract |
| PATCH | `/data-contracts/:contractId/revisions` | owner, admin, data_steward, data_engineer; create a version using expectedVersion |
| PATCH | `/data-contracts/:contractId/status` | owner, admin, data_steward; set draft, active or deprecated |
| POST | `/data-contracts/:contractId/checks` | owner, admin, data_steward, data_engineer; check bounded sample rows against an active contract |
| GET | `/data-contract-checks` | List aggregate contract-check history; optional contractId and assetId filters |
| GET | `/governance-requests` | List governance requests |
| POST | `/governance-requests` | Submit access, classification-change, ownership-change or policy-exception request |
| PATCH | `/governance-requests/:requestId/decision` | owner, admin, data_steward, reviewer; move to in_review, approved or rejected with decision note |
| GET | `/access-review-campaigns` | List campaigns; supports page, limit and status |
| POST | `/access-review-campaigns` | owner, admin, data_steward; create draft campaign with 1–100 declared entries |
| GET | `/access-review-campaigns/:campaignId` | Campaign, entries and decision summary |
| PATCH | `/access-review-campaigns/:campaignId/status` | owner, admin, data_steward; activate, complete or cancel subject to lifecycle rules |
| PATCH | `/access-review-campaigns/:campaignId/entries/:entryId/decision` | owner, admin, data_steward, reviewer; record retain, revoke or exception with rationale |

## Domain contracts

### Data assets, lineage and governance
Asset fields include `qualifiedName`, `displayName`, `description`, `assetType`, `sourceSystem`, `domain`, `ownerId`, `stewardId`, `classification`, `tags` and `metadata`. Asset types: database, schema, table, view, dashboard, report, file, stream and api. Classifications: public, internal, confidential and restricted. Asset list pagination accepts `page` and `limit` (maximum 100), with optional `q`, `domain`, `type`, `classification` and `status`.

Governance requests cover access, classification change, ownership change and policy exception. Decisions require a note. Mutations create tenant-scoped audit events.

### Quality profiling (Milestone 3)
Profile requests accept 1–500 sample objects with at most 100 scalar fields per row. Supported deterministic expressions are `not_null:field`, `unique:field`, `allowed_values:field:value1,value2`, `number_range:field:min:max`, `max_age_days:field:days` and `same_as:fieldA:fieldB`. The operation must match the registered rule dimension. Raw sample values are evaluated in memory and are not persisted; stored runs contain aggregate results, rule metadata and methodology version `dataatlas-profile-v1`. This is sample-based profiling, not a live connector or scheduled scanner.

### Data contracts and schema drift (Milestone 4)
Contracts define 1–100 unique fields with scalar types string, number, boolean or date, required flags and a compliance threshold. Revisions use `expectedVersion`; stale concurrent revisions return HTTP 409 and previous field definitions are retained in revision history. Checks accept 1–500 sample objects and report missing required, unexpected and type-mismatched fields. Raw sample values are processed in memory and not stored; check history records aggregate counts, compliance rate, drift metadata, contract version and actor.

### Access review and certification (Milestone 5)
Campaigns have an organization-scoped code, review period, due date and 1–100 declared access entries referencing active assets in the same tenant. Decisions are retain, revoke or exception and require rationale. A campaign cannot be completed while entries remain pending. A revoke decision is an auditable recommendation only; no external permissions are changed and no connector-based access discovery is claimed.

## Roles and error behavior

Roles are `owner`, `admin`, `data_steward`, `data_engineer`, `analyst` and `reviewer`. Authorization is enforced by the API; frontend visibility is not a security boundary. Missing/invalid bearer credentials return HTTP 401, disallowed roles return HTTP 403, and resources outside the active organization are generally reported as not found (HTTP 404). Invalid request bodies return HTTP 400; lifecycle and optimistic-concurrency conflicts return HTTP 409 where documented.

## Not implemented / integration boundaries

Email invitations, SSO/MFA, external catalog scanners, lineage ingestion, file storage, live source connectors, scheduled scanners and real policy execution are not implemented or claimed. Production must use HTTPS and inject a high-entropy `JWT_ACCESS_SECRET` from a managed secret store.
