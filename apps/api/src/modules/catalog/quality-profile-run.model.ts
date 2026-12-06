import { Schema, model } from "mongoose";
const resultSchema = new Schema({
  ruleId: { type: Schema.Types.ObjectId, ref: "QualityRule", required: true },
  ruleName: { type: String, required: true },
  dimension: { type: String, required: true },
  severity: { type: String, required: true },
  threshold: { type: Number, required: true },
  passRate: { type: Number, required: true, min: 0, max: 100 },
  passedRows: { type: Number, required: true, min: 0 },
  failedRows: { type: Number, required: true, min: 0 },
  passed: { type: Boolean, required: true },
  message: { type: String, required: true },
}, { _id: false });
const qualityProfileRunSchema = new Schema({
  organizationId: { type: Schema.Types.ObjectId, required: true, index: true },
  assetId: { type: Schema.Types.ObjectId, ref: "DataAsset", required: true },
  sampleCount: { type: Number, required: true, min: 1, max: 500 },
  passedRules: { type: Number, required: true, min: 0 },
  failedRules: { type: Number, required: true, min: 0 },
  results: { type: [resultSchema], required: true },
  generatedBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  methodologyVersion: { type: String, required: true, default: "dataatlas-profile-v1" },
}, { timestamps: true, versionKey: false });
qualityProfileRunSchema.index({ organizationId: 1, assetId: 1, createdAt: -1 });
export const QualityProfileRun = model("QualityProfileRun", qualityProfileRunSchema);
