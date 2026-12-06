declare global { namespace Express { interface Request { auth?: { userId: string }; organizationMembership?: { organizationId: string; role: string; membershipId: string }; } } }
export {};