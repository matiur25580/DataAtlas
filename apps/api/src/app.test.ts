import { describe, expect, it } from "vitest";
import request from "supertest";
import { app } from "./app.js";
describe("DataAtlas API", () => {
  it("exposes API metadata", async () => { const response = await request(app).get("/"); expect(response.status).toBe(200); expect(response.body.name).toBe("DataAtlas API"); });
  it("rejects organization access without authentication", async () => { const response = await request(app).get("/api/organizations/507f1f77bcf86cd799439011/assets"); expect(response.status).toBe(401); });
  it("returns a stable not-found response", async () => { const response = await request(app).get("/not-a-route"); expect(response.status).toBe(404); });
});