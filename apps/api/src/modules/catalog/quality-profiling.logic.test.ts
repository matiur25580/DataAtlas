import { describe, expect, it } from "vitest";
import { evaluateQualityProfile, evaluateQualityRule, type SampleRow } from "./quality-profiling.logic.js";
const rows: SampleRow[] = [{ id:"A", email:"a@example.com", amount:12, state:"active", createdAt:"2026-12-01T00:00:00.000Z", left:"x", right:"x" }, { id:"B", email:"b@example.com", amount:20, state:"active", createdAt:"2026-12-02T00:00:00.000Z", left:"y", right:"y" }, { id:"B", email:"", amount:120, state:"unknown", createdAt:"2025-01-01T00:00:00.000Z", left:"z", right:"different" }];
const rule = (expression:string, dimension:string, threshold=100) => ({ _id:"rule-1", name:"test", dimension, expression, threshold, severity:"high" });
describe("deterministic quality profiling", () => {
  it("evaluates completeness, uniqueness and validity without retaining source rows", () => {
    expect(evaluateQualityRule(rule("not_null:email","completeness"),rows).passedRows).toBe(2);
    expect(evaluateQualityRule(rule("unique:id","uniqueness"),rows).failedRows).toBe(1);
    expect(evaluateQualityRule(rule("allowed_values:state:active,inactive","validity"),rows).passRate).toBe(66.67);
    expect(evaluateQualityRule(rule("number_range:amount:0:100","validity"),rows).failedRows).toBe(1);
  });
  it("evaluates freshness and consistency with a deterministic clock", () => {
    const now = new Date("2026-12-06T00:00:00.000Z");
    expect(evaluateQualityRule(rule("max_age_days:createdAt:30","freshness"),rows,now).failedRows).toBe(1);
    expect(evaluateQualityRule(rule("same_as:left:right","consistency"),rows,now).failedRows).toBe(1);
  });
  it("rejects unsupported, malformed and dimension-mismatched expressions", () => {
    expect(() => evaluateQualityRule(rule("exec:drop_table","validity"),rows)).toThrow();
    expect(() => evaluateQualityRule(rule("not_null:email","freshness"),rows)).toThrow();
    expect(() => evaluateQualityRule(rule("number_range:amount:10:0","validity"),rows)).toThrow();
  });
  it("evaluates all active rules and applies their thresholds", () => {
    const results = evaluateQualityProfile([rule("not_null:email","completeness",60),rule("unique:id","uniqueness",100)],rows);
    expect(results.map(r=>r.passed)).toEqual([true,false]);
  });
});
