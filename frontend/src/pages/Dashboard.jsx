
import {
  Database,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  Upload,
  ArrowUpRight,
  FileSearch,
  Sparkles
} from "lucide-react";

import StatCard from "../components/StatCard";
import QualityChart from "../components/QualityChart";

export default function Dashboard() {
  const hasDataset = false;

  const stats = [
    {
      title: "Active Datasets",
      value: hasDataset ? "1" : "0",
      description: "Currently in your workspace",
      icon: Database,
      accent: "purple"
    },
    {
      title: "Quality Score",
      value: "—",
      description: "Awaiting dataset analysis",
      icon: ShieldCheck,
      accent: "green"
    },
    {
      title: "Issues Detected",
      value: "—",
      description: "No assessment available",
      icon: AlertTriangle,
      accent: "orange"
    },
    {
      title: "Corrections Approved",
      value: "—",
      description: "No review history available",
      icon: CheckCircle2,
      accent: "blue"
    }
  ];

  return (
    <div className="dashboard">
      <div className="dashboard-welcome">
        <div>
          <p className="page-eyebrow">RESEARCH WORKSPACE</p>
          <h1>Dashboard Overview</h1>
          <p>Monitor, understand and improve your survey data quality.</p>
        </div>

        <button className="primary-button" onClick={() => window.location.href = "#dataset-upload"}>
          <Upload size={17} />
          Upload Dataset
        </button>
      </div>

      <div className="active-dataset-banner">
        <div className="dataset-banner-icon">
          <Database size={19} />
        </div>
        <div className="dataset-banner-content">
          <strong>Active Dataset</strong>
          <span>
            {hasDataset
              ? "Your latest dataset is ready"
              : "No dataset uploaded yet. Upload a dataset to begin."}
          </span>
        </div>
        <span className="dataset-status">
          {hasDataset ? "ACTIVE" : "EMPTY"}
        </span>
      </div>

      <div className="stats-grid">
        {stats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>

      <div className="dashboard-main-grid">
        <div className="quality-overview-card">
          <div className="section-heading">
            <div>
              <h3>Overall Data Quality</h3>
              <p>Current dataset quality assessment</p>
            </div>
            <ShieldCheck size={19} className="muted-icon" />
          </div>

          <div className="quality-score-area">
            <div className="quality-circle">
              <span>—</span>
              <small>/ 100</small>
            </div>
            <div className="quality-score-info">
              <strong>Not assessed</strong>
              <span>Upload a dataset to calculate its quality score.</span>
            </div>
          </div>

          <div className="quality-progress-label">
            <span>Quality indicators</span>
            <span>Pending</span>
          </div>
          <div className="quality-progress-track" />
        </div>

        <QualityChart data={[]} />
      </div>

      <div className="dashboard-bottom-grid">
        <div className="content-card">
          <div className="section-heading">
            <div>
              <h3>Issues by Category</h3>
              <p>Distribution of identified data quality issues</p>
            </div>
            <ArrowUpRight size={18} className="muted-icon" />
          </div>

          <div className="issue-empty">
            <FileSearch size={25} />
            <strong>No issues to display</strong>
            <span>Run a quality assessment to explore issues.</span>
          </div>
        </div>

        <div className="content-card">
          <div className="section-heading">
            <div>
              <h3>Top Problematic Columns</h3>
              <p>Columns requiring attention</p>
            </div>
          </div>

          <div className="table-empty">
            <Database size={23} />
            <span>Dataset analysis is required.</span>
          </div>
        </div>
      </div>

      <div className="content-card recent-findings-card">
        <div className="section-heading">
          <div>
            <h3>Recent Findings</h3>
            <p>Latest data quality observations and recommendations</p>
          </div>
          <button className="text-button">View all</button>
        </div>

        <div className="findings-empty">
          <div className="findings-icon">
            <Sparkles size={22} />
          </div>
          <div>
            <strong>Your research findings will appear here</strong>
            <p>Upload and analyse a survey dataset to get started.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
