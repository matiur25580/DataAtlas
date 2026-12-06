import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Activity, Play, RefreshCw } from "lucide-react";
type Asset = { _id: string; qualifiedName: string; displayName: string };
type Rule = { _id: string; name: string; dimension: string; expression: string; threshold: number; severity: string; lastResult: string; lastPassRate?: number; lastFailureCount?: number; assetId: string | Asset };
type Result = { ruleId: string; ruleName: string; dimension: string; severity: string; threshold: number; passRate: number; passedRows: number; failedRows: number; passed: boolean; message: string };
type Run = { _id: string; assetId: Asset | string; sampleCount: number; passedRules: number; failedRules: number; methodologyVersion: string; createdAt: string; results: Result[] };
type Props = { organizationId: string; token: string; role: string };
const example = '[\n  { "customer_id": "C-100", "email": "ops@example.com", "status": "active", "amount": 42 },\n  { "customer_id": "C-101", "email": "sales@example.com", "status": "active", "amount": 18 }\n]';
export default function QualityMonitorPanel({ organizationId, token, role }: Props) {
  const [assets,setAssets]=useState<Asset[]>([]); const [rules,setRules]=useState<Rule[]>([]); const [runs,setRuns]=useState<Run[]>([]);
  const [assetId,setAssetId]=useState(""); const [sampleText,setSampleText]=useState(example);
  const [ruleName,setRuleName]=useState(""); const [dimension,setDimension]=useState("completeness"); const [expression,setExpression]=useState("not_null:email"); const [threshold,setThreshold]=useState("100"); const [severity,setSeverity]=useState("medium");
  const [busy,setBusy]=useState(false); const [error,setError]=useState(""); const [notice,setNotice]=useState("");
  const canManage=["owner","admin","data_steward","data_engineer"].includes(role);
  const headers={Authorization:`Bearer ${token}`,"Content-Type":"application/json"};
  const load=useCallback(async()=>{
    const [a,r,p]=await Promise.all([
      fetch(`/api/organizations/${organizationId}/assets?limit=100`,{headers}),
      fetch(`/api/organizations/${organizationId}/quality-rules?limit=100`,{headers}),
      fetch(`/api/organizations/${organizationId}/quality-profile-runs?limit=50`,{headers}),
    ]);
    const [ad,rd,pd]=await Promise.all([a.json(),r.json(),p.json()]);
    if(!a.ok||!r.ok||!p.ok)throw new Error(ad.error?.message??rd.error?.message??pd.error?.message??"Could not load quality workspace");
    setAssets(ad.items??[]);setRules(rd.items??[]);setRuns(pd.items??[]);
    if(!assetId&&ad.items?.length)setAssetId(ad.items[0]._id);
  },[organizationId,token,assetId]);
  useEffect(()=>{load().catch(e=>setError(e instanceof Error?e.message:"Could not load quality workspace"));},[load]);
  async function createRule(event:FormEvent){
    event.preventDefault();setBusy(true);setError("");setNotice("");
    try{const r=await fetch(`/api/organizations/${organizationId}/quality-rules`,{method:"POST",headers,body:JSON.stringify({assetId,name:ruleName,dimension,expression,threshold:Number(threshold),severity})});const d=await r.json();if(!r.ok)throw new Error(d.error?.message??d.error?.code??"Could not create rule");setRuleName("");setNotice("Quality rule registered.");await load();}
    catch(e){setError(e instanceof Error?e.message:"Could not create rule");}finally{setBusy(false);}
  }
  async function runProfile(event:FormEvent){
    event.preventDefault();setBusy(true);setError("");setNotice("");
    try{const sampleRows=JSON.parse(sampleText);if(!Array.isArray(sampleRows))throw new Error("Sample input must be a JSON array of objects.");const r=await fetch(`/api/organizations/${organizationId}/quality-profile-runs`,{method:"POST",headers,body:JSON.stringify({assetId,sampleRows})});const d=await r.json();if(!r.ok)throw new Error(d.error?.message??d.error?.code??"Profile run failed");setNotice(`Profile completed: ${d.item.passedRules} rules passed, ${d.item.failedRules} failed.`);await load();}
    catch(e){setError(e instanceof Error?e.message:"Profile run failed");}finally{setBusy(false);}
  }
  const forAsset=rules.filter(r=>(typeof r.assetId==="string"?r.assetId:r.assetId._id)===assetId);
  return <section className="quality-monitor">
    <div className="quality-heading"><div><div className="eyebrow"><Activity size={15}/> DATA QUALITY INTELLIGENCE</div><h2>Quality profiling</h2><p>Run deterministic checks against bounded sample rows. Only aggregate results are retained; submitted sample values are processed in memory and not stored.</p></div><button className="icon-button" onClick={()=>load().catch(e=>setError(e.message))} aria-label="Refresh quality profiling"><RefreshCw size={16}/></button></div>
    {error&&<div className="error-message">{error}</div>}{notice&&<div className="quality-notice">{notice}</div>}
    <div className="quality-toolbar"><label>Data asset<select value={assetId} onChange={e=>setAssetId(e.target.value)}><option value="">Select asset</option>{assets.map(a=><option key={a._id} value={a._id}>{a.displayName} · {a.qualifiedName}</option>)}</select></label><span>{forAsset.length} active rules</span></div>
    {canManage&&<div className="quality-grid">
      <form className="quality-card" onSubmit={createRule}><h3>Register a quality rule</h3><label>Rule name<input required minLength={2} value={ruleName} onChange={e=>setRuleName(e.target.value)} placeholder="Email completeness"/></label><label>Dimension<select value={dimension} onChange={e=>{setDimension(e.target.value);setExpression(({completeness:"not_null:email",uniqueness:"unique:customer_id",validity:"allowed_values:status:active,inactive",freshness:"max_age_days:updated_at:30",consistency:"same_as:billing_email:contact_email"} as Record<string,string>)[e.target.value]);}}><option value="completeness">Completeness</option><option value="uniqueness">Uniqueness</option><option value="validity">Validity</option><option value="freshness">Freshness</option><option value="consistency">Consistency</option></select></label><label>Rule expression<input required value={expression} onChange={e=>setExpression(e.target.value)} placeholder="not_null:email"/></label><div className="quality-inline"><label>Pass threshold (%)<input type="number" min="0" max="100" value={threshold} onChange={e=>setThreshold(e.target.value)}/></label><label>Severity<select value={severity} onChange={e=>setSeverity(e.target.value)}><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option><option value="critical">Critical</option></select></label></div><button className="primary-button compact" disabled={busy||!assetId}>Save rule</button><p className="quality-help">DSL: not_null:field · unique:field · allowed_values:field:a,b · number_range:field:min:max · max_age_days:field:days · same_as:fieldA:fieldB</p></form>
      <form className="quality-card" onSubmit={runProfile}><h3>Run a profile</h3><label>Sample rows (JSON)<textarea required rows={11} value={sampleText} onChange={e=>setSampleText(e.target.value)} spellCheck={false}/></label><div className="quality-foot"><span>Maximum 500 rows · 100 scalar fields per row · 1 MB request limit</span><button className="primary-button compact" disabled={busy||!assetId||!forAsset.length}><Play size={14}/> {busy?"Running…":"Run profile"}</button></div><p className="quality-help">Use representative, non-sensitive samples. Raw rows are never persisted in profile-run documents.</p></form>
    </div>}
    <div className="quality-rules"><div className="panel-heading"><div><h2>Configured rules</h2><p>Rule health for the selected asset</p></div></div>{forAsset.length?forAsset.map(rule=><div className="quality-rule-row" key={rule._id}><div><strong>{rule.name}</strong><small>{rule.dimension} · {rule.expression} · {rule.severity}</small></div><span className={`quality-result ${rule.lastResult}`}>{rule.lastResult.replace("_"," ")}</span><span>{rule.lastPassRate===undefined?"—":`${rule.lastPassRate.toFixed(1)}%`}</span></div>):<div className="empty-state">No quality rules configured for this asset.</div>}</div>
    <div className="quality-runs"><div className="panel-heading"><div><h2>Recent profile runs</h2><p>Aggregate-only, versioned execution history</p></div></div>{runs.length?runs.map(run=><article className="quality-run" key={run._id}><div className="quality-run-top"><div><strong>{typeof run.assetId==="string"?"Data asset":run.assetId.displayName}</strong><small>{new Date(run.createdAt).toLocaleString()} · {run.sampleCount} sample rows · {run.methodologyVersion}</small></div><span className={run.failedRules?"quality-result failed":"quality-result passed"}>{run.passedRules} passed · {run.failedRules} failed</span></div><div className="quality-result-grid">{run.results.map(result=><div key={result.ruleId} className="quality-result-item"><strong>{result.ruleName}</strong><span>{result.passRate.toFixed(1)}% pass rate</span><small>{result.failedRows} failed rows · {result.severity}</small></div>)}</div></article>):<div className="empty-state">No profile runs yet. Register a rule and run the first sample.</div>}</div>
  </section>;
}
