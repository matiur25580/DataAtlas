# DataAtlas — Enterprise Data Governance & Intelligence

DataAtlas helps enterprise data teams discover, understand, and govern information across business domains. It connects a technical catalog to accountable owners and stewards, lineage relationships, sensitivity classification, quality expectations, and auditable governance decisions.

## Stack
React + TypeScript + Vite · Node.js + Express + TypeScript · MongoDB + Mongoose · Zod · Pino · Vitest/Supertest · Docker Compose · GitHub Actions.

## Local setup
1. Use Node.js 22+ and npm 10+.
2. Copy `.env.example` to `.env`; set a unique `JWT_ACCESS_SECRET` (at least 32 characters).
3. Start MongoDB locally or run `docker compose up -d mongo`.
4. Run `npm install`, then `npm run dev`.
5. Web: http://localhost:5175 · API: http://localhost:4200.

## Quality checks
`npm run typecheck` · `npm test` · `npm audit --omit=dev --audit-level=high` · `npm run build` · `npm run lint` · `npm run format:check`.

## Security
Registration creates a user, organization, and owner membership. Passwords use salted Node.js scrypt. Access tokens are short-lived HMAC-signed JWTs; opaque refresh tokens are stored as SHA-256 digests, rotated on use, and delivered only in HttpOnly cookies. Organization routes resolve active membership server-side. Roles: owner, admin, data_steward, data_engineer, analyst, reviewer.

## Governance capabilities
- Data catalog for databases, schemas, tables, views, dashboards, reports, files, streams, and APIs.
- Qualified names, source systems, business domains, owner/steward accountability, tags, and public/internal/confidential/restricted classification.
- Tenant-scoped upstream/downstream lineage relationships.
- Data-quality rule definitions for completeness, uniqueness, validity, freshness, and consistency, with expression, threshold, and severity.
- Access, classification, ownership, and policy-exception requests with reviewer workflow and required decision notes.
- Append-only audit events for governance operations.

## Milestones
- Milestone 1: TypeScript monorepo, React/API shells, MongoDB lifecycle, baseline security, health checks, tests, containers, CI.
- Milestone 2: identity, tenant isolation, RBAC, data catalog, ownership, classification, lineage, quality-rule definitions, governance review, audit trail, and workspace UI.

## Integration boundaries
Warehouse connectors, automated profiling/execution of quality rules, lineage extraction agents, enterprise SSO/SCIM, document evidence storage, and policy-engine integrations are not included. Quality rules are stored governance definitions until an execution adapter is integrated.
