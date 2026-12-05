# DataAtlas

DataAtlas is an enterprise data governance platform for discovering, classifying, and managing information across teams. It connects a searchable data catalog with ownership, lineage, quality, access review, and policy workflows.

## Technology
- React, TypeScript, Vite
- Node.js, Express, TypeScript
- MongoDB, Mongoose
- Zod 4 configuration validation
- Helmet, CORS, rate limiting, Pino structured logging
- Vitest, Supertest, Docker Compose, GitHub Actions

## Prerequisites
- Node.js 22+
- npm 10+
- Docker Desktop (optional)

## Local development
1. Copy .env.example to .env.
2. Start MongoDB locally, or run docker compose up -d mongo.
3. Install dependencies with npm install.
4. Start the API and web application with npm run dev.

Web: http://localhost:5175
API: http://localhost:4200

## Quality commands
- npm run typecheck
- npm test
- npm audit --omit=dev --audit-level=high
- npm run build
- npm run lint
- npm run format:check

## API health
- GET /api/health/live checks process liveness.
- GET /api/health reports API and MongoDB readiness.

## Milestone 1
Establishes the TypeScript monorepo, React governance workspace shell, Express API, MongoDB connection lifecycle, validated environment configuration, baseline security middleware, structured logging, health endpoints, API tests, Dockerfiles, Compose services, and CI.

Identity, tenant isolation, data catalog models, lineage, classification, quality rules, and governance workflows are reserved for Milestone 2.
