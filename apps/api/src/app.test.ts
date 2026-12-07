import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "./app.js";

const organizationId = "507f1f77bcf86cd799439011";

describe("DataAtlas API", () => {
  it("exposes API metadata", async () => {
    const response = await request(app).get("/");
    expect(response.status).toBe(200);
    expect(response.body.name).toBe("DataAtlas API");
  });

  it.each([
    ["current-user profile", "/api/auth/me"],
    ["organization members", `/api/organizations/${organizationId}/members`],
    ["organization audit events", `/api/organizations/${organizationId}/audit-events`],
    ["data assets", `/api/organizations/${organizationId}/assets`],
    ["lineage", `/api/organizations/${organizationId}/lineage`],
    ["quality rules", `/api/organizations/${organizationId}/quality-rules`],
    ["quality profile runs", `/api/organizations/${organizationId}/quality-profile-runs`],
    ["data contracts", `/api/organizations/${organizationId}/data-contracts`],
    ["contract check history", `/api/organizations/${organizationId}/data-contract-checks`],
    ["governance requests", `/api/organizations/${organizationId}/governance-requests`],
    ["access review campaigns", `/api/organizations/${organizationId}/access-review-campaigns`],
    ["access review campaign detail", `/api/organizations/${organizationId}/access-review-campaigns/507f1f77bcf86cd799439012`],
  ])("rejects unauthenticated access to %s", async (_name, path) => {
    const response = await request(app).get(path);
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("UNAUTHENTICATED");
  });

  it("returns a stable not-found response", async () => {
    const response = await request(app).get("/not-a-route");
    expect(response.status).toBe(404);
  });
});
