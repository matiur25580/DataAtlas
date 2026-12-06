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
Production must supply a high-entropy JWT_ACCESS_SECRET from a secret manager and use HTTPS. Email invitations, SSO/MFA, external catalog scanners, automated data profiling, lineage ingestion, file storage, and real policy execution are not implemented or claimed.

## Milestones
- Milestone 1: MERN TypeScript foundation, API, MongoDB, health checks, Docker, tests and CI.
- Milestone 2: identity, tenant isolation, RBAC, data asset catalog, lineage, quality-rule registry, governance request lifecycle, and audit trail.
