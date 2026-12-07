import mongoose, { Schema } from "mongoose";
const base = { timestamps: true, versionKey: false as const };
const campaignSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
  code: { type: String, required: true, uppercase: true, trim: true, maxlength: 40 },
  title: { type: String, required: true, trim: true, maxlength: 180 },
  scopeDescription: { type: String, required: true, trim: true, maxlength: 2000 },
  periodStart: { type: Date, required: true },
  periodEnd: { type: Date, required: true },
  dueDate: { type: Date, required: true },
  status: { type: String, enum: ["draft", "active", "completed", "cancelled"], default: "draft" },
  entryCount: { type: Number, required: true, min: 1, max: 100 },
  reviewedCount: { type: Number, default: 0, min: 0 },
  ownerId: { type: Schema.Types.ObjectId, required: true },
  createdBy: { type: Schema.Types.ObjectId, required: true },
  activatedAt: Date,
  completedAt: Date,
}, base);
campaignSchema.index({ organizationId: 1, code: 1 }, { unique: true });
campaignSchema.index({ organizationId: 1, status: 1, dueDate: 1 });
const entrySchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
  campaignId: { type: Schema.Types.ObjectId, ref: "AccessReviewCampaign", required: true },
  assetId: { type: Schema.Types.ObjectId, ref: "DataAsset", required: true },
  principalType: { type: String, enum: ["user", "service_account", "group", "role"], required: true },
  principalReference: { type: String, required: true, trim: true, maxlength: 254 },
  accessLevel: { type: String, required: true, trim: true, maxlength: 100 },
  justification: { type: String, required: true, trim: true, maxlength: 1000 },
  decision: { type: String, enum: ["pending", "retain", "revoke", "exception"], default: "pending" },
  decisionNote: { type: String, trim: true, maxlength: 2000 },
  reviewedBy: { type: Schema.Types.ObjectId },
  decidedAt: Date,
}, base);
entrySchema.index({ organizationId: 1, campaignId: 1, decision: 1 });
entrySchema.index({ organizationId: 1, campaignId: 1, assetId: 1, principalReference: 1, accessLevel: 1 }, { unique: true });
export const AccessReviewCampaign = (mongoose.models.AccessReviewCampaign as mongoose.Model<any> | undefined) ?? mongoose.model<any>("AccessReviewCampaign", campaignSchema);
export const AccessReviewEntry = (mongoose.models.AccessReviewEntry as mongoose.Model<any> | undefined) ?? mongoose.model<any>("AccessReviewEntry", entrySchema);
