import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ClipboardCheck, RefreshCw } from "lucide-react";
type Asset={_id:string;qualifiedName:string;displayName:string};
type Campaign={_id:string;code:string;title:string;scopeDescription:string;status:string;dueDate:string;entryCount:number;reviewedCount:number;periodStart:string;periodEnd:string};
type Entry={_id:string;assetId:Asset|string;principalType:string;principalReference:string;accessLevel:string;justification:string;decision:string;decisionNote?:string};
type Props={organizationId:string;token:string;role:string};
const today=()=>new Date().toISOString().slice(0,10);
const sampleEntries='[\n  { "assetId": "REPLACE_WITH_ASSET_ID", "principalType": "user", "principalReference": "analyst@example.com", "accessLevel": "read", "justification": "Monthly reporting access" }\n]';
export default function AccessReviewPanel({organizationId,token,role}:Props){
 const [assets,setAssets]=useState<Asset[]>([]);const [campaigns,setCampaigns]=useState<Campaign[]>([]);const [selectedId,setSelectedId]=useState("");
 const [entries,setEntries]=useState<Entry[]>([]);const [summary,setSummary]=useState<Record<string,number>>({});
 const [code,setCode]=useState("");const [title,setTitle]=useState("");const [scope,setScope]=useState("Quarterly review of access to governed data assets.");const [periodStart,setPeriodStart]=useState(today());const [periodEnd,setPeriodEnd]=useState(today());const [dueDate,setDueDate]=useState("");
 const [entryJson,setEntryJson]=useState(sampleEntries);const [notes,setNotes]=useState<Record<string,string>>({});
 const [busy,setBusy]=useState(false);const [error,setError]=useState("");const [notice,setNotice]=useState("");
 const canManage=["owner","admin","data_steward"].includes(role);const canReview=["owner","admin","data_steward","reviewer"].includes(role);
 const headers={Authorization:`Bearer ${token}`,"Content-Type":"application/json"};
 const loadCampaigns=useCallback(async()=>{
  const [a,c]=await Promise.all([fetch(`/api/organizations/${organizationId}/assets?limit=100`,{headers}),fetch(`/api/organizations/${organizationId}/access-review-campaigns?limit=100`,{headers})]);
  const [ad,cd]=await Promise.all([a.json(),c.json()]);if(!a.ok||!c.ok)throw new Error(ad.error?.message??cd.error?.message??"Could not load access reviews");
  setAssets(ad.items??[]);setCampaigns(cd.items??[]);if(!selectedId&&cd.items?.length)setSelectedId(cd.items[0]._id);
 },[organizationId,token,selectedId]);
 const loadDetail=useCallback(async(id:string)=>{
  if(!id){setEntries([]);setSummary({});return;}
  const r=await fetch(`/api/organizations/${organizationId}/access-review-campaigns/${id}`,{headers});const d=await r.json();if(!r.ok)throw new Error(d.error?.message??d.error?.code??"Could not load campaign");
  setEntries(d.entries??[]);setSummary(d.summary??{});
 },[organizationId,token]);
 useEffect(()=>{loadCampaigns().catch(e=>setError(e instanceof Error?e.message:"Could not load access reviews"));},[loadCampaigns]);
 useEffect(()=>{loadDetail(selectedId).catch(e=>setError(e instanceof Error?e.message:"Could not load campaign"));},[loadDetail,selectedId]);
 async function createCampaign(event:FormEvent){
  event.preventDefault();setBusy(true);setError("");setNotice("");
  try{const parsedEntries=JSON.parse(entryJson);if(!Array.isArray(parsedEntries))throw new Error("Entries must be a JSON array.");
   const body={code,title,scopeDescription:scope,periodStart:new Date(periodStart+"T00:00:00.000Z").toISOString(),periodEnd:new Date(periodEnd+"T23:59:59.999Z").toISOString(),dueDate:new Date(dueDate+"T23:59:59.999Z").toISOString(),entries:parsedEntries};
   const r=await fetch(`/api/organizations/${organizationId}/access-review-campaigns`,{method:"POST",headers,body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw new Error(d.error?.message??d.error?.code??"Could not create campaign");
   setNotice("Access review campaign created as a draft.");setCode("");setTitle("");await loadCampaigns();setSelectedId(d.item._id);
  }catch(e){setError(e instanceof Error?e.message:"Could not create campaign");}finally{setBusy(false);}
 }
 async function campaignStatus(status:string){
  if(!selectedId)return;setBusy(true);setError("");setNotice("");
  try{const r=await fetch(`/api/organizations/${organizationId}/access-review-campaigns/${selectedId}/status`,{method:"PATCH",headers,body:JSON.stringify({status})});const d=await r.json();if(!r.ok)throw new Error(d.error?.message??d.error?.code??"Could not update campaign");setNotice(`Campaign status: ${d.item.status}.`);await loadCampaigns();await loadDetail(selectedId);}
  catch(e){setError(e instanceof Error?e.message:"Could not update campaign");}finally{setBusy(false);}
 }
 async function decide(entry:Entry,decision:string){
  setBusy(true);setError("");setNotice("");
  try{const decisionNote=notes[entry._id]??"Reviewed by the data governance team.";
   const r=await fetch(`/api/organizations/${organizationId}/access-review-campaigns/${selectedId}/entries/${entry._id}/decision`,{method:"PATCH",headers,body:JSON.stringify({decision,decisionNote})});const d=await r.json();if(!r.ok)throw new Error(d.error?.message??d.error?.code??"Could not save review decision");
   setNotice(`Decision recorded: ${decision}.`);await loadCampaigns();await loadDetail(selectedId);
  }catch(e){setError(e instanceof Error?e.message:"Could not save decision");}finally{setBusy(false);}
 }
 const selected=campaigns.find(c=>c._id===selectedId);
 return <section className="access-review">
  <div className="access-heading"><div><div className="eyebrow"><ClipboardCheck size={15}/> GOVERNANCE ASSURANCE</div><h2>Access review & certification</h2><p>Run periodic reviews of declared access grants, record reviewer decisions and retain an auditable certification history. Revoke decisions are recommendations only; no external identity or data-platform permissions are changed.</p></div><button className="icon-button" onClick={()=>loadCampaigns().catch(e=>setError(e.message))} aria-label="Refresh access reviews"><RefreshCw size={16}/></button></div>
  {error&&<div className="error-message">{error}</div>}{notice&&<div className="quality-notice">{notice}</div>}
  {canManage&&<form className="access-create" onSubmit={createCampaign}><h3>Create review campaign</h3><div className="access-form-grid">
   <label>Campaign code<input required minLength={3} value={code} onChange={e=>setCode(e.target.value)} placeholder="Q4-ACCESS-2026"/></label>
   <label>Title<input required minLength={3} value={title} onChange={e=>setTitle(e.target.value)} placeholder="Quarterly analytics access review"/></label>
   <label>Period start<input type="date" required value={periodStart} onChange={e=>setPeriodStart(e.target.value)}/></label>
   <label>Period end<input type="date" min={periodStart} required value={periodEnd} onChange={e=>setPeriodEnd(e.target.value)}/></label>
   <label>Due date<input type="date" min={today()} required value={dueDate} onChange={e=>setDueDate(e.target.value)}/></label>
   <label className="access-wide">Scope description<input required minLength={10} value={scope} onChange={e=>setScope(e.target.value)}/></label>
   <label className="access-wide">Access entries (JSON)<textarea rows={5} value={entryJson} onChange={e=>setEntryJson(e.target.value)} spellCheck={false}/></label>
  </div><p className="access-help">Add 1–100 entries. Each entry requires assetId, principalType (user/service_account/group/role), principalReference, accessLevel and justification. Available asset IDs:</p><div className="access-assets">{assets.map(a=><span key={a._id}><strong>{a.displayName}</strong> <code>{a._id}</code></span>)}</div><button className="primary-button compact" disabled={busy||!assets.length}>Create draft campaign</button></form>}
  <div className="access-workspace"><aside className="access-campaign-list"><h3>Campaigns</h3>{campaigns.map(c=><button key={c._id} className={selectedId===c._id?"access-campaign active":"access-campaign"} onClick={()=>setSelectedId(c._id)}><strong>{c.title}</strong><small>{c.code} · Due {new Date(c.dueDate).toLocaleDateString()}</small><span className={`access-status ${c.status}`}>{c.status}</span><small>{c.reviewedCount}/{c.entryCount} reviewed</small></button>)}{campaigns.length===0&&<p className="access-help">No campaigns yet.</p>}</aside>
   <div className="access-detail">{selected?<><div className="access-detail-head"><div><span className="access-code">{selected.code}</span><h3>{selected.title}</h3><p>{selected.scopeDescription}</p></div><span className={`access-status ${selected.status}`}>{selected.status}</span></div>
    <div className="access-summary"><span>{summary.pending??0} pending</span><span>{summary.retained??0} retained</span><span>{summary.revokeRecommended??0} revoke recommended</span><span>{summary.exceptions??0} exceptions</span></div>
    {canManage&&selected.status==="draft"&&<button className="primary-button compact" disabled={busy} onClick={()=>campaignStatus("active")}>Start campaign</button>}
    {canManage&&selected.status==="active"&&<button className="primary-button compact" disabled={busy||(summary.pending??0)>0} onClick={()=>campaignStatus("completed")}>Complete certification</button>}
    <div className="access-entries">{entries.map(entry=>{const asset=typeof entry.assetId==="string"?assets.find(a=>a._id===entry.assetId):entry.assetId;return <article className="access-entry" key={entry._id}><div className="access-entry-top"><div><strong>{entry.principalReference}</strong><small>{asset?.displayName??"Governed asset"} · {entry.principalType} · {entry.accessLevel}</small></div><span className={`access-status ${entry.decision}`}>{entry.decision}</span></div><p>{entry.justification}</p>{entry.decisionNote&&<p className="access-note">Reviewer note: {entry.decisionNote}</p>}
      {canReview&&selected.status==="active"&&entry.decision==="pending"&&<div className="access-decision"><input value={notes[entry._id]??""} onChange={e=>setNotes(old=>({...old,[entry._id]:e.target.value}))} placeholder="Decision rationale (required)"/><div><button disabled={busy} onClick={()=>decide(entry,"retain")}>Retain</button><button disabled={busy} onClick={()=>decide(entry,"revoke")}>Recommend revoke</button><button disabled={busy} onClick={()=>decide(entry,"exception")}>Exception</button></div></div>}
     </article>;})}</div>
   </>:<div className="empty-state">Select a campaign to inspect its access entries and decisions.</div>}</div>
  </div>
 </section>;
}
