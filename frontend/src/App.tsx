import { useCallback, useEffect, useState } from "react";
import { Activity, ArrowUpRight, Database, Layers3, MapPin, Plus, RadioTower, RefreshCw, ShieldCheck } from "lucide-react";
import { api, Project, Summary } from "./api";

const emptySummary: Summary = {
  projects: 0, sites: 0, missions: 0, observations: 0, validated_observations: 0
};

function App() {
  const [summary, setSummary] = useState<Summary>(emptySummary);
  const [projects, setProjects] = useState<Project[]>([]);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [nextSummary, nextProjects] = await Promise.all([api.summary(), api.projects()]);
      setSummary(nextSummary);
      setProjects(nextProjects);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not connect to the API.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  async function createProject(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (name.trim().length < 2) {
      setError("Project name must contain at least two characters.");
      return;
    }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      await api.createProject(name.trim(), description.trim());
      setName("");
      setDescription("");
      setNotice("Investigation project created.");
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Project could not be created.");
    } finally {
      setSaving(false);
    }
  }

  const metrics = [
    { label: "Projects", value: summary.projects, icon: Layers3, tone: "blue" },
    { label: "Survey sites", value: summary.sites, icon: MapPin, tone: "teal" },
    { label: "Missions", value: summary.missions, icon: RadioTower, tone: "violet" },
    { label: "Observations", value: summary.observations, icon: Database, tone: "amber" }
  ];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark"><Activity size={21} /></div>
          <div><strong>GEOINTELLIGENCE</strong><span>UAV RESEARCH PLATFORM</span></div>
        </div>
        <div className="nav-label">WORKSPACE</div>
        <div className="nav-item active"><Layers3 size={17} /> Overview</div>
        <div className="nav-item"><MapPin size={17} /> Investigation sites <span className="soon">NEXT</span></div>
        <div className="nav-item"><RadioTower size={17} /> Flight missions <span className="soon">NEXT</span></div>
        <div className="nav-item"><Database size={17} /> Data & observations <span className="soon">NEXT</span></div>
        <div className="sidebar-bottom">
          <div className="status-dot" />
          <div><b>Local environment</b><span>Development mode · v0.1.0</span></div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <div><span className="eyebrow">RESEARCH WORKSPACE / OVERVIEW</span><h1>Environmental intelligence</h1></div>
          <button className="icon-button" onClick={() => void refresh()} title="Refresh data"><RefreshCw size={17} /></button>
        </header>

        <section className="hero">
          <div className="hero-copy">
            <div className="live-label"><span /> RESEARCH PLATFORM ONLINE</div>
            <h2>Understand the landscape.<br /><em>Reveal what lies beneath.</em></h2>
            <p>Bring UAV observations, geological information and groundwater measurements into one traceable intelligence workspace.</p>
            <div className="hero-tags"><span>UAV DATA</span><span>GEOAI</span><span>GROUNDWATER</span><span>DIGITAL TWIN</span></div>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="orbit orbit-one" /><div className="orbit orbit-two" />
            <div className="globe"><div className="globe-grid" /><div className="globe-core" /></div>
            <div className="coordinate coord-a">53.2000° N<br />3.0000° W</div>
            <div className="coordinate coord-b">SPATIAL DATA<br />ENGINE</div>
          </div>
        </section>

        {error && <div className="alert error">{error}</div>}
        {notice && <div className="alert success">{notice}</div>}

        <section className="section-heading">
          <div><span className="eyebrow">SYSTEM SNAPSHOT</span><h3>Research activity</h3></div>
          <span className="muted">{loading ? "Updating…" : "Live from local database"}</span>
        </section>
        <section className="metrics">
          {metrics.map((metric) => {
            const Icon = metric.icon;
            return <article className="metric-card" key={metric.label}>
              <div className={`metric-icon ${metric.tone}`}><Icon size={19} /></div>
              <span>{metric.label}</span><strong>{loading ? "—" : metric.value}</strong>
              <small>Recorded in this workspace</small>
            </article>;
          })}
        </section>

        <section className="content-grid">
          <article className="panel create-panel">
            <div className="panel-heading"><div><span className="eyebrow">GET STARTED</span><h3>New investigation</h3></div><div className="panel-symbol"><Plus size={18} /></div></div>
            <p className="panel-description">Create a research project to organise its survey sites, missions and environmental observations.</p>
            <form onSubmit={createProject}>
              <label htmlFor="project-name">Project name</label>
              <input id="project-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Dee Catchment Groundwater Study" maxLength={160} required />
              <label htmlFor="project-description">Description <span>OPTIONAL</span></label>
              <textarea id="project-description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Research question, location and intended outcomes…" rows={3} />
              <button className="primary-button" type="submit" disabled={saving}>{saving ? "Creating…" : "Create investigation"} <ArrowUpRight size={16} /></button>
            </form>
          </article>

          <article className="panel projects-panel">
            <div className="panel-heading"><div><span className="eyebrow">YOUR WORK</span><h3>Recent projects</h3></div><span className="count-pill">{projects.length} TOTAL</span></div>
            {projects.length === 0 && !loading ? (
              <div className="empty-state"><div><Layers3 size={22} /></div><b>No investigations yet</b><span>Create your first project to begin organising research data.</span></div>
            ) : (
              <div className="project-list">
                {projects.slice(0, 6).map((project) => (
                  <div className="project-row" key={project.id}>
                    <div className="project-icon"><MapPin size={17} /></div>
                    <div className="project-info"><b>{project.name}</b><span>{project.description || "No description added"}</span></div>
                    <span className="project-status">ACTIVE</span>
                  </div>
                ))}
              </div>
            )}
            <div className="panel-foot"><ShieldCheck size={15} /> Project records are stored in your local database.</div>
          </article>
        </section>

        <footer><span>GEOINTELLIGENCE UAV <b>v0.1.0</b></span><span>OPEN RESEARCH SOFTWARE · BUILT FOR REPRODUCIBILITY</span></footer>
      </main>
    </div>
  );
}

export default App;
