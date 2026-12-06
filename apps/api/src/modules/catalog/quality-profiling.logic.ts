export type SampleValue = string | number | boolean | null;
export type SampleRow = Record<string, SampleValue>;
export type QualityRuleInput = { _id: unknown; name: string; dimension: string; expression: string; threshold: number; severity: string };
export type QualityRuleResult = { ruleId: string; ruleName: string; dimension: string; severity: string; threshold: number; passRate: number; passedRows: number; failedRows: number; passed: boolean; message: string };
function fieldName(value: string): boolean { return /^[A-Za-z_][A-Za-z0-9_.-]{0,99}$/.test(value); }
function getValue(row: SampleRow, field: string): SampleValue | undefined { return row[field]; }
function isPresent(value: SampleValue | undefined): boolean { return value !== undefined && value !== null && value !== ""; }
export function evaluateQualityRule(rule: QualityRuleInput, rows: SampleRow[], now = new Date()): QualityRuleResult {
  if (!rows.length) throw new Error("At least one sample row is required.");
  const parts = rule.expression.split(":");
  const operation = parts[0] ?? "";
  const first = parts[1] ?? "";
  const second = parts[2] ?? "";
  const third = parts[3] ?? "";
  let predicate: (row: SampleRow) => boolean;
  let description: string;
  const expectedDimension: Record<string,string> = { not_null:"completeness", unique:"uniqueness", allowed_values:"validity", number_range:"validity", max_age_days:"freshness", same_as:"consistency" };
  if (!expectedDimension[operation] || expectedDimension[operation] !== rule.dimension) throw new Error(`Rule "${rule.name}" uses an unsupported expression for the ${rule.dimension} dimension.`);
  if (operation === "not_null" && parts.length === 2 && fieldName(first)) {
    predicate = row => isPresent(getValue(row, first)); description = `${first} is present`;
  } else if (operation === "unique" && parts.length === 2 && fieldName(first)) {
    const seen = new Set<string>();
    predicate = row => { const value = getValue(row, first); if (!isPresent(value)) return false; const key = JSON.stringify(value); if (seen.has(key)) return false; seen.add(key); return true; };
    description = `${first} is unique`;
  } else if (operation === "allowed_values" && parts.length === 3 && fieldName(first) && second.split(",").filter(Boolean).length > 0) {
    const allowed = new Set(second.split(",").map(v => v.trim()).filter(Boolean));
    predicate = row => { const value = getValue(row, first); return typeof value === "string" && allowed.has(value); }; description = `${first} matches the configured allowed values`;
  } else if (operation === "number_range" && parts.length === 4 && fieldName(first) && Number.isFinite(Number(second)) && Number.isFinite(Number(third)) && Number(second) <= Number(third)) {
    const min = Number(second), max = Number(third);
    predicate = row => { const value = getValue(row, first); return typeof value === "number" && value >= min && value <= max; }; description = `${first} is between ${min} and ${max}`;
  } else if (operation === "max_age_days" && parts.length === 3 && fieldName(first) && Number.isInteger(Number(second)) && Number(second) > 0 && Number(second) <= 36500) {
    const days = Number(second), cutoff = now.getTime() - days * 86400000;
    predicate = row => { const value = getValue(row, first); if (typeof value !== "string") return false; const time = Date.parse(value); return Number.isFinite(time) && time <= now.getTime() && time >= cutoff; }; description = `${first} is no older than ${days} days`;
  } else if (operation === "same_as" && parts.length === 3 && fieldName(first) && fieldName(second)) {
    predicate = row => isPresent(getValue(row, first)) && JSON.stringify(getValue(row, first)) === JSON.stringify(getValue(row, second)); description = `${first} matches ${second}`;
  } else {
    throw new Error(`Rule "${rule.name}" has an invalid expression. Supported expressions: not_null:field, unique:field, allowed_values:field:value1,value2, number_range:field:min:max, max_age_days:field:days, same_as:fieldA:fieldB.`);
  }
  const passedRows = rows.filter(predicate).length;
  const failedRows = rows.length - passedRows;
  const passRate = Math.round((passedRows / rows.length) * 10000) / 100;
  return { ruleId: String(rule._id), ruleName: rule.name, dimension: rule.dimension, severity: rule.severity, threshold: rule.threshold, passRate, passedRows, failedRows, passed: passRate >= rule.threshold, message: description };
}
export function evaluateQualityProfile(rules: QualityRuleInput[], rows: SampleRow[], now = new Date()): QualityRuleResult[] {
  return rules.map(rule => evaluateQualityRule(rule, rows, now));
}
