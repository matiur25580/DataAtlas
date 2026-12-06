import { describe, expect, it } from "vitest";
import { canDecideAccessReviewEntry, canTransitionAccessReviewCampaign, summarizeAccessReviewDecisions } from "./access-review.logic.js";
describe("access review campaign lifecycle", () => {
  it("supports draft activation, completion and cancellation only", () => {
    expect(canTransitionAccessReviewCampaign("draft","active")).toBe(true);
    expect(canTransitionAccessReviewCampaign("active","completed")).toBe(true);
    expect(canTransitionAccessReviewCampaign("completed","active")).toBe(false);
    expect(canTransitionAccessReviewCampaign("cancelled","completed")).toBe(false);
  });
  it("allows one decision for a pending entry only while its campaign is active", () => {
    expect(canDecideAccessReviewEntry("active","pending","retain")).toBe(true);
    expect(canDecideAccessReviewEntry("draft","pending","retain")).toBe(false);
    expect(canDecideAccessReviewEntry("active","retain","revoke")).toBe(false);
  });
  it("summarizes review outcomes without implying an external permission change", () => {
    expect(summarizeAccessReviewDecisions(["pending","retain","revoke","exception"])).toEqual({total:4,pending:1,retained:1,revokeRecommended:1,exceptions:1});
  });
});
