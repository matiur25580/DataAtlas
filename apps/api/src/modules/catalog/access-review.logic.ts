export type AccessReviewCampaignStatus = "draft" | "active" | "completed" | "cancelled";
export type AccessReviewDecision = "pending" | "retain" | "revoke" | "exception";
const campaignTransitions: Record<AccessReviewCampaignStatus, AccessReviewCampaignStatus[]> = {
  draft: ["active", "cancelled"],
  active: ["completed", "cancelled"],
  completed: [],
  cancelled: [],
};
export function canTransitionAccessReviewCampaign(from: AccessReviewCampaignStatus, to: AccessReviewCampaignStatus): boolean {
  return campaignTransitions[from]?.includes(to) ?? false;
}
export function canDecideAccessReviewEntry(campaignStatus: AccessReviewCampaignStatus, currentDecision: AccessReviewDecision, nextDecision: AccessReviewDecision): boolean {
  return campaignStatus === "active" && currentDecision === "pending" && ["retain", "revoke", "exception"].includes(nextDecision);
}
export function summarizeAccessReviewDecisions(decisions: AccessReviewDecision[]) {
  return {
    total: decisions.length,
    pending: decisions.filter(value => value === "pending").length,
    retained: decisions.filter(value => value === "retain").length,
    revokeRecommended: decisions.filter(value => value === "revoke").length,
    exceptions: decisions.filter(value => value === "exception").length,
  };
}
