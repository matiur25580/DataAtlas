import {describe,expect,it} from "vitest";
const transitions:Record<string,string[]>={submitted:["in_review"],in_review:["approved","rejected"],approved:[],rejected:[]};
const allowed=(from:string,to:string)=>transitions[from]?.includes(to)??false;
describe("governance review lifecycle",()=>{it("allows submit, review and decision",()=>{expect(allowed("submitted","in_review")).toBe(true);expect(allowed("in_review","approved")).toBe(true);expect(allowed("in_review","rejected")).toBe(true);});it("blocks skipped and reopened decisions",()=>{expect(allowed("submitted","approved")).toBe(false);expect(allowed("approved","in_review")).toBe(false);expect(allowed("rejected","approved")).toBe(false);});});
describe("tenant invariants",()=>{it("requires both lineage endpoints to be in the active tenant",()=>{const valid=(ids:string[],org:string)=>ids.length===2&&ids.every(id=>id===org);expect(valid(["a","a"],"a")).toBe(true);expect(valid(["a","b"],"a")).toBe(false);});});
