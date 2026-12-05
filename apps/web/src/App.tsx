import { Activity, Database, Tags, GitBranch, ShieldCheck, Search, Users, FileCheck2, Layers3 } from "lucide-react";
const capabilities = [
  { title: "Data catalog", detail: "Discover datasets, tables, reports, and business-critical data assets.", icon: Database },
  { title: "Classification & glossary", detail: "Apply consistent sensitivity labels and business definitions.", icon: Tags },
  { title: "Lineage & impact", detail: "Understand how data moves and which downstream assets depend on it.", icon: GitBranch },
  { title: "Ownership & stewardship", detail: "Assign accountable owners and stewards to governed assets.", icon: Users },
  { title: "Quality governance", detail: "Define quality expectations and route data issues to accountable teams.", icon: ShieldCheck },
  { title: "Access & policy reviews", detail: "Coordinate evidence-backed access reviews and policy attestations.", icon: FileCheck2 },
];
const principles = ["Discover before governing", "Make ownership explicit", "Preserve lineage context", "Audit policy decisions"];
export default function App() {
  return <main className="shell">
    <header className="topbar"><a className="brand" href="/"><span className="brand-mark"><Layers3 size={19}/></span> DataAtlas</a><span className="environment"><span /> GOVERNANCE WORKSPACE FOUNDATION</span></header>
    <section className="hero"><div className="eyebrow"><Activity size={15}/> ENTERPRISE DATA GOVERNANCE</div><h1>Know your data.<br/><span>Trust what it tells you.</span></h1><p className="intro">A governed view of enterprise information. Discover data assets, understand ownership and lineage, apply consistent classification, and connect quality and access policies to accountable teams.</p><div className="hero-actions"><span className="status-dot"/> Data governance platform foundation initialized</div></section>
    <section className="search-preview"><div className="search-icon"><Search size={19}/></div><div><strong>One catalog. Shared context.</strong><p>Searchable discovery and governed metadata will connect technical assets with business meaning and accountability.</p></div><span className="preview-tag">FOUNDATION PREVIEW</span></section>
    <section className="capability-grid" aria-label="Governance capabilities">{capabilities.map(({title,detail,icon:Icon},index)=><article className="capability-card" key={title}><div className="capability-icon"><Icon size={20}/></div><span className="number">0{index+1}</span><h2>{title}</h2><p>{detail}</p></article>)}</section>
    <section className="principles"><div className="principle-heading"><span className="principle-icon"><ShieldCheck size={19}/></span><div><strong>Governance principles</strong><p>Build trust through clear accountability and evidence.</p></div></div><div className="principle-list">{principles.map((item,index)=><div key={item}><span>0{index+1}</span>{item}</div>)}</div></section>
    <footer><span>DataAtlas</span><span>Enterprise data governance · Foundation milestone</span></footer>
  </main>;
}
