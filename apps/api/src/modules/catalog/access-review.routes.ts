import { Router, type Request } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { requireOrganization, allowRoles } from "../identity/auth.middleware.js";
import { AuditEvent } from "../identity/models.js";
import { DataAsset } from "./catalog.models.js";
import { AccessReviewCampaign, AccessReviewEntry } from "./access-review.models.js";
import { canDecideAccessReviewEntry, canTransitionAccessReviewCampaign, summarizeAccessReviewDecisions, type AccessReviewCampaignStatus, type AccessReviewDecision } from "./access-review.logic.js";

const router = Router({ mergeParams: true });
router.use(requireOrganization);
const org = (req: Request) => req.organizationMembership!.organizationId;
const actor = (req: Request) => req.auth!.userId;
async function audit(req: Request, action: string, type: string, id: string, details: Record<string, unknown> = {}) {
  await AuditEvent.create({ organizationId: org(req), actorId: actor(req), action, resourceType: type, resourceId: id, details });
}
const entryInput = z.object({
  assetId: z.string().refine(mongoose.isValidObjectId),
  principalType: z.enum(["user", "service_account", "group", "role"]),
  principalReference: z.string().trim().min(3).max(254),
  accessLevel: z.string().trim().min(2).max(100),
  justification: z.string().trim().min(5).max(1000),
});
const campaignInput = z.object({
  code: z.string().trim().min(3).max(40).regex(/^[a-zA-Z0-9_-]+$/),
  title: z.string().trim().min(3).max(180),
  scopeDescription: z.string().trim().min(10).max(2000),
  periodStart: z.string().datetime(),
  periodEnd: z.string().datetime(),
  dueDate: z.string().datetime(),
  entries: z.array(entryInput).min(1).max(100),
}).superRefine((value, ctx) => {
  if (new Date(value.periodEnd) < new Date(value.periodStart)) ctx.addIssue({ code: "custom", message: "Review period end must be on or after its start.", path: ["periodEnd"] });
  if (new Date(value.dueDate) <= new Date()) ctx.addIssue({ code: "custom", message: "Campaign due date must be in the future.", path: ["dueDate"] });
  const keys = value.entries.map(item => `${item.assetId}:${item.principalReference.toLowerCase()}:${item.accessLevel.toLowerCase()}`);
  if (new Set(keys).size !== keys.length) ctx.addIssue({ code: "custom", message: "Duplicate asset, principal and access-level entries are not allowed.", path: ["entries"] });
});
router.get("/access-review-campaigns", async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1), limit = Math.min(100, Math.max(1, Number(req.query.limit) || 25));
    const filter: mongoose.FilterQuery<any> = { organizationId: org(req) };
    if (typeof req.query.status === "string" && ["draft","active","completed","cancelled"].includes(req.query.status)) filter.status = req.query.status;
    const [items,total] = await Promise.all([
      AccessReviewCampaign.find(filter).sort({ dueDate: 1, createdAt: -1 }).skip((page-1)*limit).limit(limit).populate("ownerId","fullName email").lean(),
      AccessReviewCampaign.countDocuments(filter),
    ]);
    res.json({ items, pagination: { page, limit, total, pages: Math.ceil(total/limit) } });
  } catch(error) { next(error); }
});
router.post("/access-review-campaigns", allowRoles("owner","admin","data_steward"), async (req,res,next) => {
  try {
    const parsed = campaignInput.safeParse(req.body);
    if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",issues:parsed.error.issues}});return;}
    const organizationId = org(req);
    const assetIds = [...new Set(parsed.data.entries.map(item=>item.assetId))];
    const assetCount = await DataAsset.countDocuments({ _id: { $in: assetIds }, organizationId, status: "active" });
    if(assetCount !== assetIds.length){res.status(404).json({error:{code:"REVIEW_ASSET_NOT_FOUND",message:"Every reviewed asset must be active and belong to this organization."}});return;}
    const campaign = await AccessReviewCampaign.create({
      organizationId, code:parsed.data.code, title:parsed.data.title, scopeDescription:parsed.data.scopeDescription,
      periodStart:new Date(parsed.data.periodStart), periodEnd:new Date(parsed.data.periodEnd), dueDate:new Date(parsed.data.dueDate),
      status:"draft", entryCount:parsed.data.entries.length, ownerId:actor(req), createdBy:actor(req),
    });
    try {
      await AccessReviewEntry.insertMany(parsed.data.entries.map(entry=>({...entry,organizationId,campaignId:campaign._id})));
    } catch(error) {
      await AccessReviewCampaign.deleteOne({ _id:campaign._id, organizationId });
      throw error;
    }
    await audit(req,"governance.access_review.created","access_review_campaign",String(campaign._id),{code:campaign.code,entryCount:campaign.entryCount});
    res.status(201).json({item:campaign});
  } catch(error) { next(error); }
});
router.get("/access-review-campaigns/:campaignId", async (req,res,next) => {
  try {
    const organizationId = org(req);
    const campaign = await AccessReviewCampaign.findOne({_id:req.params.campaignId,organizationId}).populate("ownerId","fullName email").lean();
    if(!campaign){res.status(404).json({error:{code:"ACCESS_REVIEW_NOT_FOUND"}});return;}
    const entries = await AccessReviewEntry.find({organizationId,campaignId:req.params.campaignId}).populate("assetId","qualifiedName displayName classification").populate("reviewedBy","fullName email").sort({createdAt:1}).lean();
    const summary = summarizeAccessReviewDecisions(entries.map((entry:any)=>entry.decision as AccessReviewDecision));
    res.json({item:campaign,entries,summary});
  } catch(error) { next(error); }
});
router.patch("/access-review-campaigns/:campaignId/status", allowRoles("owner","admin","data_steward"), async (req,res,next) => {
  try {
    const parsed=z.object({status:z.enum(["active","completed","cancelled"])}).safeParse(req.body);
    if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",issues:parsed.error.issues}});return;}
    const organizationId=org(req);
    const campaign=await AccessReviewCampaign.findOne({_id:req.params.campaignId,organizationId});
    if(!campaign){res.status(404).json({error:{code:"ACCESS_REVIEW_NOT_FOUND"}});return;}
    const nextStatus=parsed.data.status as AccessReviewCampaignStatus;
    if(!canTransitionAccessReviewCampaign(campaign.status as AccessReviewCampaignStatus,nextStatus)){res.status(409).json({error:{code:"INVALID_CAMPAIGN_TRANSITION"}});return;}
    if(nextStatus==="completed"){
      const pending=await AccessReviewEntry.countDocuments({organizationId,campaignId:campaign._id,decision:"pending"});
      if(pending>0){res.status(409).json({error:{code:"REVIEWS_PENDING",message:`${pending} access entries still need a decision.`}});return;}
      campaign.completedAt=new Date();
    }
    if(nextStatus==="active")campaign.activatedAt=new Date();
    campaign.status=nextStatus;await campaign.save();
    await audit(req,"governance.access_review.status_changed","access_review_campaign",String(campaign._id),{status:campaign.status});
    res.json({item:campaign});
  } catch(error) { next(error); }
});
router.patch("/access-review-campaigns/:campaignId/entries/:entryId/decision", allowRoles("owner","admin","data_steward","reviewer"), async (req,res,next) => {
  try {
    const parsed=z.object({decision:z.enum(["retain","revoke","exception"]),decisionNote:z.string().trim().min(5).max(2000)}).safeParse(req.body);
    if(!parsed.success){res.status(400).json({error:{code:"VALIDATION_ERROR",issues:parsed.error.issues}});return;}
    const organizationId=org(req);
    const campaign=await AccessReviewCampaign.findOne({_id:req.params.campaignId,organizationId});
    if(!campaign){res.status(404).json({error:{code:"ACCESS_REVIEW_NOT_FOUND"}});return;}
    const entry=await AccessReviewEntry.findOne({_id:req.params.entryId,campaignId:campaign._id,organizationId});
    if(!entry){res.status(404).json({error:{code:"ACCESS_REVIEW_ENTRY_NOT_FOUND"}});return;}
    if(!canDecideAccessReviewEntry(campaign.status as AccessReviewCampaignStatus,entry.decision as AccessReviewDecision,parsed.data.decision as AccessReviewDecision)){res.status(409).json({error:{code:"ENTRY_NOT_REVIEWABLE",message:"Only pending entries in an active campaign can be decided."}});return;}
    entry.decision=parsed.data.decision;entry.decisionNote=parsed.data.decisionNote;entry.reviewedBy=actor(req) as never;entry.decidedAt=new Date();await entry.save();
    const reviewedCount=await AccessReviewEntry.countDocuments({organizationId,campaignId:campaign._id,decision:{$ne:"pending"}});
    campaign.reviewedCount=reviewedCount;await campaign.save();
    await audit(req,"governance.access_review.entry_decided","access_review_entry",String(entry._id),{campaignId:String(campaign._id),decision:entry.decision});
    res.json({item:entry});
  } catch(error) { next(error); }
});
export { router as accessReviewRouter };
