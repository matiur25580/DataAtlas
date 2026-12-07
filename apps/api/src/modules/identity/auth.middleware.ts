import type { RequestHandler } from "express";
import { Membership, Organization } from "./models.js";
import { verifyAccessToken } from "./security.js";

export function extractBearerToken(header?: string): string | null {
  const match = /^Bearer\s+(\S+)$/i.exec(header?.trim() ?? "");
  return match?.[1] ?? null;
}

export const authenticate: RequestHandler = async (req, res, next) => {
  try {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) { res.status(401).json({ error: { code: "UNAUTHENTICATED" } }); return; }
    const payload = verifyAccessToken(token);
    if (!payload) { res.status(401).json({ error: { code: "INVALID_ACCESS_TOKEN" } }); return; }
    req.auth = { userId: payload.userId };
    next();
  } catch (error) { next(error); }
};

export const requireOrganization: RequestHandler = async (req, res, next) => {
  try {
    if (!req.auth) { res.status(401).json({ error: { code: "UNAUTHENTICATED" } }); return; }
    const [membershipResult, organization] = await Promise.all([
      Membership.findOne({ organizationId: req.params.organizationId, userId: req.auth.userId, status: "active" }).lean(),
      Organization.exists({ _id: req.params.organizationId, status: "active" })
    ]);
    const membership = membershipResult as unknown as { organizationId: unknown; role: string; _id: unknown } | null;
    if (!membership || !organization) { res.status(404).json({ error: { code: "ORGANIZATION_NOT_FOUND" } }); return; }
    req.organizationMembership = { organizationId: String(membership.organizationId), role: membership.role, membershipId: String(membership._id) };
    next();
  } catch (error) { next(error); }
};

export function allowRoles(...roles: string[]): RequestHandler {
  return (req, res, next) => {
    if (!req.organizationMembership || !roles.includes(req.organizationMembership.role)) { res.status(403).json({ error: { code: "FORBIDDEN" } }); return; }
    next();
  };
}
