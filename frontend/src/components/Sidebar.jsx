
import {
  LayoutDashboard,
  Database,
  ScanSearch,
  ShieldCheck,
  Bug,
  Lightbulb,
  Bot,
  ClipboardCheck,
  History,
  FileBarChart,
  BrainCircuit
} from "lucide-react";

const menuGroups = [
  {
    title: "WORKSPACE",
    items: [
      { label: "Dashboard", icon: LayoutDashboard },
      { label: "Dataset Management", icon: Database }
    ]
  },
  {
    title: "DATA QUALITY",
    items: [
      { label: "Dataset Profiling", icon: ScanSearch },
      { label: "Quality Assessment", icon: ShieldCheck },
      { label: "Issue Explorer", icon: Bug }
    ]
  },
  {
    title: "AI INTELLIGENCE",
    items: [
      { label: "AI Recommendations", icon: Lightbulb },
      { label: "AI Assistant", icon: Bot }
    ]
  },
  {
    title: "CORRECTION MANAGEMENT",
    items: [
      { label: "Review & Approval", icon: ClipboardCheck },
      { label: "Correction History", icon: History }
    ]
  },
  {
    title: "RESEARCH & OUTPUT",
    items: [
      { label: "Reports", icon: FileBarChart }
    ]
  }
];

export default function Sidebar({ activePage, onNavigate }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-icon">
          <BrainCircuit size={25} />
        </div>

        <div>
          <h2>DataIQ</h2>
          <span>DATA QUALITY INTELLIGENCE</span>
        </div>
      </div>

      <div className="sidebar-workspace">
        <span className="workspace-dot" />
        Research Workspace
      </div>

      <nav className="sidebar-nav">
        {menuGroups.map((group) => (
          <div className="nav-group" key={group.title}>
            <p className="nav-group-title">{group.title}</p>

            {group.items.map((item) => {
              const Icon = item.icon;

              return (
                <button
                  key={item.label}
                  className={`nav-item ${
                    activePage === item.label ? "active" : ""
                  }`}
                  onClick={() => onNavigate(item.label)}
                >
                  <Icon size={18} strokeWidth={1.8} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      <div className="sidebar-bottom">
        <div className="sidebar-version">
          <span className="version-dot" />
          DataIQ Research Edition
          <span className="version-number">v1.0</span>
        </div>
      </div>
    </aside>
  );
}
