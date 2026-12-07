# DataAtlas

DataAtlas is an enterprise data governance platform for discovering, classifying, and managing information across teams. It connects a searchable data catalog with ownership, lineage, quality, access review, and policy workflows.

## Technology
- React, TypeScript, Vite
- Node.js, Express, TypeScript
- MongoDB, Mongoose
- Zod 4 validation, Helmet, CORS, rate limiting, Pino
- Scrypt password hashing, short-lived signed access tokens, rotating opaque refresh sessions
- Vitest, Supertest, Docker Compose, GitHub Actions

## Local development
1. Copy .env.example to .env and replace JWT_ACCESS_SECRET with a random secret of at least 32 characters.
2. Start MongoDB locally or run docker compose up -d mongo.
3. Run npm install and npm run dev.

Web: http://localhost:5175 · API: http://localhost:4200

## API overview

- [Detailed API reference](docs/API.md)
- [Security test matrix and prioritized coverage gaps](docs/security-test-matrix.md)
- POST /api/auth/register, /login, /refresh, /logout; GET /api/auth/me
- GET /api/organizations/:organizationId/members and /audit-events
- GET/POST/PATCH /api/organizations/:organizationId/assets
- GET/POST /api/organizations/:organizationId/lineage
- GET/POST /api/organizations/:organizationId/quality-rules
- GET/POST /api/organizations/:organizationId/governance-requests
- PATCH /api/organizations/:organizationId/governance-requests/:requestId/decision

All organization routes require a bearer access token and active membership. Organization IDs supplied in the URL are verified against the authenticated user's active membership. Data queries include the resolved organization ID; clients cannot select a tenant by sending an arbitrary organization ID.

## Roles
owner, admin, data_steward, data_engineer, analyst, reviewer. Write operations are role-gated in the API; the frontend is not a security boundary.

## Security and operational boundaries
Refresh tokens are random opaque values stored only as SHA-256 digests and delivered in HttpOnly cookies. Access tokens expire after 15 minutes. Passwords use Node.js scrypt with per-password random salts. Audit records are append-only by application convention.
Production must supply a high-entropy JWT_ACCESS_SECRET from a secret manager and use HTTPS. Email invitations, SSO/MFA, external catalog scanners, lineage ingestion, file storage, and real policy execution are not implemented or claimed.

## Milestones
- Milestone 1: MERN TypeScript foundation, API, MongoDB, health checks, Docker, tests and CI.
- Milestone 2: identity, tenant isolation, RBAC, data asset catalog, lineage, quality-rule registry, governance request lifecycle, and audit trail.

## Milestone 3 — Data quality profiling and monitoring

- Execute deterministic, versioned quality checks against caller-submitted sample rows for completeness, uniqueness, validity, freshness and consistency.
- Supported safe rule expressions: `not_null:field`, `unique:field`, `allowed_values:field:value1,value2`, `number_range:field:min:max`, `max_age_days:field:days`, and `same_as:fieldA:fieldB`.
- Profile requests are bounded to 500 rows and 100 scalar fields per row. Raw sample values are evaluated in memory and are not persisted; profile runs store aggregate pass/fail counts, rates, rule metadata and methodology version.
- Quality rules retain their latest aggregate result and profile history is tenant-scoped and audit logged. This is sample-based profiling, not a live connector or scheduled scanner.

## Milestone 4 — Data contracts and schema drift governance

- Register versioned field contracts against tenant-owned catalog assets with required/optional fields, scalar data types and compliance thresholds.
- Create immutable prior-version snapshots when revising a contract, using expected-version checks to prevent lost concurrent updates.
- Run bounded sample checks against active contracts to identify missing required fields, unexpected fields and type mismatches.
- Store only aggregate conformance counts, compliance rates, drift field/type metadata, contract version and actor; sample values are processed in memory and are not retained.
- Contract lifecycle supports draft, active and deprecated states. Checks and changes are tenant-scoped, RBAC-protected and audit logged. No live source connector or automated schema scanner is claimed.


## Milestone 5 — Data access review and certification

- Create tenant-scoped access review campaigns with a defined review period, due date and 1–100 declared access entries tied to active catalog assets.
- Record user, service-account, group or role access references, access levels and business justifications.
- Reviewers record retain, revoke-recommended or exception decisions with mandatory rationale. Campaign completion requires every entry to be decided.
- Campaigns, entries and decisions are tenant-scoped, role-gated and audit logged. Revoke is a recommendation only; no external permissions are changed and no connector-based access discovery is claimed.


---

## Enterprise project guide

### Product positioning
Data governance teams discover assets, assign stewardship, track lineage and quality, manage contracts and coordinate access review and certification.

### Capability map
- Data governance command center
- Enterprise data asset catalog
- Business glossary and ownership
- Data lineage explorer
- Quality rule library
- Quality profiling results
- Data contract registry
- Schema drift review
- Access review campaigns
- Certification decision workspace
- Policy exception tracking
- Governance audit explorer

### Architecture and engineering approach
Build on the repository's existing React, TypeScript, Express and MongoDB/Mongoose foundation. Keep domain rules and authorization in the API, validate untrusted input at boundaries, and preserve tenant scope and auditable workflow decisions where implemented.

### Security and operational guidance
- Keep production secrets outside source control; use managed secret injection and HTTPS.
- Apply least privilege, bounded pagination, validated lifecycle transitions and server-side authorization.
- Treat the frontend as a user-experience layer, not a security boundary.
- The feature and integration boundaries documented in the milestone notes remain authoritative.

### Quality gates
Run the repository's documented typecheck, test, lint/format and build commands before release. Verify CI against the exact commit being reviewed.

### Industry-aligned roadmap candidates
Potential future investments include SSO/MFA, lifecycle-based provisioning, event-driven integrations with retry/idempotency contracts, richer observability and service objectives, accessibility verification, retention controls, recovery exercises and threat-model review. These are candidates, not claims of delivered functionality.

## Illustrative dashboard gallery
The 12 dashboard concepts below are arranged in a **single vertical column**. All records, counts and chart values are fictional sample data. These are illustrative mockups, not captured product screenshots, live metrics or proof that every pictured workflow is implemented.

![DataAtlas — 12 illustrative dashboard concepts](docs/assets/dashboard-gallery.svg)

1. **Data governance command center** — A concept view showing the workflow context, operational signals and review priorities for data governance command center.
2. **Enterprise data asset catalog** — A concept view showing the workflow context, operational signals and review priorities for enterprise data asset catalog.
3. **Business glossary and ownership** — A concept view showing the workflow context, operational signals and review priorities for business glossary and ownership.
4. **Data lineage explorer** — A concept view showing the workflow context, operational signals and review priorities for data lineage explorer.
5. **Quality rule library** — A concept view showing the workflow context, operational signals and review priorities for quality rule library.
6. **Quality profiling results** — A concept view showing the workflow context, operational signals and review priorities for quality profiling results.
7. **Data contract registry** — A concept view showing the workflow context, operational signals and review priorities for data contract registry.
8. **Schema drift review** — A concept view showing the workflow context, operational signals and review priorities for schema drift review.
9. **Access review campaigns** — A concept view showing the workflow context, operational signals and review priorities for access review campaigns.
10. **Certification decision workspace** — A concept view showing the workflow context, operational signals and review priorities for certification decision workspace.
11. **Policy exception tracking** — A concept view showing the workflow context, operational signals and review priorities for policy exception tracking.
12. **Governance audit explorer** — A concept view showing the workflow context, operational signals and review priorities for governance audit explorer.
