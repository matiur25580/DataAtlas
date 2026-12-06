export type ContractType = "string" | "number" | "boolean" | "date";
export type ContractField = { name: string; type: ContractType; required: boolean };
export type ContractRow = Record<string, string | number | boolean | null>;
export type ContractDrift = { field: string; kind: "missing_required" | "unexpected" | "type_mismatch"; expectedType?: ContractType; actualType?: string };
export type ContractCheck = { sampleCount: number; compliantRows: number; nonCompliantRows: number; complianceRate: number; drift: ContractDrift[]; passed: boolean };
function matches(value: unknown,type:ContractType):boolean { if(type==="string")return typeof value==="string";if(type==="number")return typeof value==="number"&&Number.isFinite(value);if(type==="boolean")return typeof value==="boolean";return typeof value==="string"&&Number.isFinite(Date.parse(value)); }
export function evaluateContract(fields:ContractField[],rows:ContractRow[],threshold=100):ContractCheck {
 if(!fields.length)throw new Error("A contract must define at least one field.");if(!rows.length)throw new Error("At least one sample row is required.");if(rows.length>500)throw new Error("A contract check accepts at most 500 sample rows.");
 const names=new Set<string>();for(const field of fields){if(!/^[A-Za-z_][A-Za-z0-9_.-]{0,99}$/.test(field.name))throw new Error("Contract field names must be valid identifiers.");if(names.has(field.name))throw new Error("Contract field names must be unique.");names.add(field.name);}
 const drift=new Map<string,ContractDrift>();let compliantRows=0;
 for(const row of rows){let compliant=true;for(const field of fields){const value=row[field.name];if((value===undefined||value===null||value==="")&&field.required){compliant=false;drift.set(`missing:${field.name}`,{field:field.name,kind:"missing_required",expectedType:field.type});}else if(value!==undefined&&value!==null&&value!==""&&!matches(value,field.type)){compliant=false;drift.set(`type:${field.name}`,{field:field.name,kind:"type_mismatch",expectedType:field.type,actualType:typeof value});}}
 for(const key of Object.keys(row)){if(!names.has(key)){compliant=false;drift.set(`extra:${key}`,{field:key,kind:"unexpected",actualType:typeof row[key]});}}if(compliant)compliantRows++;}
 const nonCompliantRows=rows.length-compliantRows;const complianceRate=Math.round((compliantRows/rows.length)*10000)/100;return{sampleCount:rows.length,compliantRows,nonCompliantRows,complianceRate,drift:[...drift.values()].sort((a,b)=>a.field.localeCompare(b.field)||a.kind.localeCompare(b.kind)),passed:complianceRate>=threshold};
}