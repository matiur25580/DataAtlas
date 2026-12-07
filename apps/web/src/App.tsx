import { useCallback, useEffect, useState } from "react";
import type { FormEvent } from "react";
import { Activity, Database, GitBranch, Layers3, LogIn, Plus, RefreshCw, Search, ShieldCheck, Tags, Users } from "lucide-react";
import QualityMonitorPanel from "./modules/QualityMonitorPanel.js";
import DataContractPanel from "./modules/DataContractPanel.js";
import AccessReviewPanel from "./modules/AccessReviewPanel.js";
type Organization = { id: string; name: string; slug: string; role: string };
type User = { id: string; fullName: string; email: string };
type Asset = { _id: string; qualifiedName: string; displayName: string; assetType: string; domain: string; classification: string; status: string; sourceSystem: string };
type ApiError = { error?: { code?: string; message?: string } };
export default function App() {
  const [token, setToken] = useState("");
  const [user, setUser] = useState<User | null>(null);
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [organizationId, setOrganizationId] = useState("");
  const [assets, setAssets] = useState<Asset[]>([]);
  const [query, setQuery] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [registerMode, setRegisterMode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [assetName, setAssetName] = useState("");
  const [qualifiedName, setQualifiedName] = useState("");
  const [assetType, setAssetType] = useState("table");
  const [domain, setDomain] = useState("Operations");
  const [sourceSystem, setSourceSystem] = useState("Enterprise warehouse");
  const [classification, setClassification] = useState("internal");
  const [refreshing, setRefreshing] = useState(false);
  const api = useCallback(async <T,>(path: string, init: RequestInit = {}, auth = true): Promise<T> => {
    const headers = new Headers(init.headers);
    if (init.body) headers.set("Content-Type", "application/json");
    if (auth && token) headers.set("Authorization", `Bearer ${token}`);
    const response = await fetch(path, { ...init, headers, credentials: "include" });
    if (!response.ok) { const body = await response.json().catch(() => ({})) as ApiError; throw new Error(body.error?.message || body.error?.code || `Request failed (${response.status})`); }
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
  }, [token]);
  const loadAssets = useCallback(async (orgId: string, accessToken = token, search = query) => {
    if (!orgId || !accessToken) return;
    const headers = { Authorization: `Bearer ${accessToken}` };
    const params = new URLSearchParams({ page: "1", limit: "50" });
    if (search.trim()) params.set("q", search.trim());
    const response = await fetch(`/api/organizations/${orgId}/assets?${params}`, { headers, credentials: "include" });
    const body = await response.json();
    if (!response.ok) throw new Error(body.error?.code || "Unable to load catalog");
    setAssets(body.items as Asset[]);
  }, [query, token]);
  const acceptSession = useCallback(async (accessToken: string, organizationsList?: Organization[], userValue?: User) => {
    setToken(accessToken);
    const profile = userValue && organizationsList ? { user: userValue, organizations: organizationsList } : await (async () => {
      const response = await fetch("/api/auth/me", { headers: { Authorization: `Bearer ${accessToken}` }, credentials: "include" });
      if (!response.ok) throw new Error("Session could not be restored");
      return response.json() as Promise<{ user: User; organizations: Organization[] }>;
    })();
    setUser(profile.user);
    setOrganizations(profile.organizations);
    const first = profile.organizations[0]?.id ?? "";
    setOrganizationId(first);
    if (first) await loadAssets(first, accessToken, "");
  }, [loadAssets]);
  useEffect(() => {
    let active = true;
    fetch("/api/auth/refresh", { method: "POST", credentials: "include" }).then(async response => {
      if (!response.ok) return null;
      return response.json() as Promise<{ accessToken: string }>;
    }).then(async result => { if (active && result?.accessToken) await acceptSession(result.accessToken); }).catch(() => undefined);
    return () => { active = false; };
  }, []);
  useEffect(() => { if (token && organizationId) loadAssets(organizationId).catch(e => setError(e.message)); }, [organizationId, token, loadAssets]);
  async function submitAuth(event: FormEvent) {
    event.preventDefault(); setLoading(true); setError("");
    try {
      const path = registerMode ? "/api/auth/register" : "/api/auth/login";
      const body = registerMode ? { fullName, email, password, organizationName } : { email, password };
      const response = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, credentials: "include", body: JSON.stringify(body) });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error?.code || "Authentication failed");
      await acceptSession(result.accessToken, result.organizations, result.user);
    } catch (e) { setError(e instanceof Error ? e.message : "Authentication failed"); } finally { setLoading(false); }
  }
  async function signOut() { try { await api("/api/auth/logout", { method: "POST" }); } catch { /* local sign-out still clears this in-memory access token */ } setToken(""); setUser(null); setOrganizations([]); setOrganizationId(""); setAssets([]); }
  async function createAsset(event: FormEvent) {
    event.preventDefault(); if (!organizationId) return; setLoading(true); setError("");
    try {
      await api(`/api/organizations/${organizationId}/assets`, { method: "POST", body: JSON.stringify({ qualifiedName, displayName: assetName, assetType, domain, sourceSystem, classification, tags: [], metadata: {} }) });
      setAssetName(""); setQualifiedName(""); setShowCreate(false); await loadAssets(organizationId);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not create asset"); } finally { setLoading(false); }
  }
  async function refreshCatalog() { setRefreshing(true); try { await loadAssets(organizationId); } catch (e) { setError(e instanceof Error ? e.message : "Refresh failed"); } finally { setRefreshing(false); } }
  const stats = [{ label: "Catalog assets", value: String(assets.length), icon: Database }, { label: "Data domains", value: String(new Set(assets.map(a => a.domain)).size), icon: Tags }, { label: "Restricted assets", value: String(assets.filter(a => ["confidential", "restricted"].includes(a.classification)).length), icon: ShieldCheck }, { label: "Lineage records", value: "—", icon: GitBranch }];
  if (!token || !user) return <main className="auth-shell"><div className="auth-brand"><span className="brand-mark"><Layers3 size={20}/></span><span>DataAtlas</span></div><section className="auth-card"><div className="eyebrow"><ShieldCheck size={15}/> ENTERPRISE DATA GOVERNANCE</div><h1>{registerMode ? "Create your workspace." : "Welcome back."}</h1><p>Discover, classify, and govern enterprise data with clear ownership and lineage.</p><form onSubmit={submitAuth}>{registerMode && <><label>Full name<input required minLength={2} value={fullName} onChange={e => setFullName(e.target.value)} placeholder="Your name"/></label><label>Organization name<input required minLength={2} value={organizationName} onChange={e => setOrganizationName(e.target.value)} placeholder="Acme Data Office"/></label></>}<label>Work email<input required type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@company.com"/></label><label>Password<input required type="password" minLength={registerMode ? 12 : 1} value={password} onChange={e => setPassword(e.target.value)} placeholder={registerMode ? "At least 12 characters" : "Your password"}/></label>{error && <div className="error-message">{error}</div>}<button className="primary-button" disabled={loading}>{loading ? "Please wait…" : registerMode ? "Create workspace" : "Sign in"} <LogIn size={16}/></button></form><button className="text-button" onClick={() => { setRegisterMode(!registerMode); setError(""); }}>{registerMode ? "Already have an account? Sign in" : "New to DataAtlas? Create a workspace"}</button></section><p className="auth-foot">Your organization data is isolated by membership and server-side authorization.</p></main>;
  return <main className="workspace"><header className="workspace-topbar"><a className="brand" href="/"><span className="brand-mark"><Layers3 size={19}/></span> DataAtlas</a><div className="workspace-user"><select value={organizationId} onChange={e => setOrganizationId(e.target.value)}>{organizations.map(o => <option key={o.id} value={o.id}>{o.name} · {o.role}</option>)}</select><span>{user.fullName}</span><button className="text-button" onClick={signOut}>Sign out</button></div></header><section className="workspace-heading"><div><div className="eyebrow"><Activity size={15}/> GOVERNANCE WORKSPACE</div><h1>Data catalog</h1><p>Discover assets, understand ownership, and apply consistent governance.</p></div><button className="primary-button compact" onClick={() => setShowCreate(!showCreate)}><Plus size={16}/> Add asset</button></section>{error && <div className="error-message">{error}</div>}<section className="stat-grid">{stats.map(({label,value,icon:Icon})=><article className="stat-card" key={label}><span><Icon size={18}/></span><p>{label}</p><strong>{value}</strong></article>)}</section><QualityMonitorPanel organizationId={organizationId} token={token} role={organizations.find(o=>o.id===organizationId)?.role ?? "analyst"} /><DataContractPanel organizationId={organizationId} token={token} role={organizations.find(o=>o.id===organizationId)?.role ?? "analyst"} /><AccessReviewPanel organizationId={organizationId} token={token} role={organizations.find(o=>o.id===organizationId)?.role ?? "analyst"} />{showCreate && <form className="asset-form" onSubmit={createAsset}><h2>Register a data asset</h2><div className="form-grid"><label>Display name<input required value={assetName} onChange={e => setAssetName(e.target.value)} placeholder="Customer master"/></label><label>Qualified name<input required value={qualifiedName} onChange={e => setQualifiedName(e.target.value)} placeholder="warehouse.crm.customer"/></label><label>Asset type<select value={assetType} onChange={e => setAssetType(e.target.value)}>{["database","schema","table","view","dashboard","report","file","stream","api"].map(x=><option key={x}>{x}</option>)}</select></label><label>Domain<input required value={domain} onChange={e => setDomain(e.target.value)}/></label><label>Source system<input required value={sourceSystem} onChange={e => setSourceSystem(e.target.value)}/></label><label>Classification<select value={classification} onChange={e => setClassification(e.target.value)}>{["public","internal","confidential","restricted"].map(x=><option key={x}>{x}</option>)}</select></label></div><div className="form-actions"><button type="button" className="text-button" onClick={() => setShowCreate(false)}>Cancel</button><button className="primary-button compact" disabled={loading}>Save asset</button></div></form>}<section className="catalog-panel"><div className="panel-heading"><div><h2>Registered assets</h2><p>Tenant-scoped catalog inventory</p></div><div className="catalog-tools"><label className="search-field"><Search size={16}/><input value={query} onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === "Enter") refreshCatalog(); }} placeholder="Search assets"/></label><button className="icon-button" onClick={refreshCatalog} aria-label="Refresh catalog"><RefreshCw size={16} className={refreshing ? "spin" : ""}/></button></div></div>{assets.length ? <div className="asset-table-wrap"><table className="asset-table"><thead><tr><th>Asset</th><th>Type</th><th>Domain</th><th>Classification</th><th>Status</th></tr></thead><tbody>{assets.map(asset=><tr key={asset._id}><td><strong>{asset.displayName}</strong><small>{asset.qualifiedName}</small></td><td>{asset.assetType}</td><td>{asset.domain}</td><td><span className={`classification ${asset.classification}`}>{asset.classification}</span></td><td>{asset.status}</td></tr>)}</tbody></table></div> : <div className="empty-state"><Database size={28}/><strong>No assets registered yet</strong><span>Add the first governed asset to start building your catalog.</span></div>}</section><footer className="workspace-footer"><span>DataAtlas · Governance workspace</span><span><Users size={13}/> Role-based organization access enabled</span></footer></main>;
}