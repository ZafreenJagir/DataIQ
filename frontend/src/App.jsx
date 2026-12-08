
import { useState } from "react";
import MainLayout from "./layouts/MainLayout";

import Dashboard from "./pages/Dashboard";
import DatasetManagement from "./pages/DatasetManagement";
import DatasetProfiling from "./pages/DatasetProfiling";
import QualityAssessment from "./pages/QualityAssessment";
import IssueExplorer from "./pages/IssueExplorer";
import AIRecommendations from "./pages/AIRecommendations";
import AIAssistant from "./pages/AIAssistant";
import ReviewApproval from "./pages/ReviewApproval";
import Reports from "./pages/Reports";
import CorrectionHistory from "./pages/CorrectionHistory";
import "./App.css";

export default function App() {
  const [activePage, setActivePage] = useState("Dashboard");

  const [assessmentResult, setAssessmentResult] = useState(null);
  const [recommendations, setRecommendations] = useState("");

  // Shared selected dataset
  const [selectedDatasetId, setSelectedDatasetId] = useState(
    () => localStorage.getItem("dataiq_selected_dataset") || ""
  );

  function handleDatasetSelect(datasetId) {
    setSelectedDatasetId(datasetId);

    if (datasetId) {
      localStorage.setItem("dataiq_selected_dataset", datasetId);
    } else {
      localStorage.removeItem("dataiq_selected_dataset");
    }
  }

  function renderPage() {
    switch (activePage) {
      case "Dashboard":
        return <Dashboard />;

      case "Dataset Management":
        return <DatasetManagement />;

      case "Dataset Profiling":
        return (
          <DatasetProfiling
            selectedDatasetId={selectedDatasetId}
            onDatasetSelect={handleDatasetSelect}
          />
        );

      case "Quality Assessment":
        return (
          <QualityAssessment
            result={assessmentResult}
            onResultChange={setAssessmentResult}
          />
        );
      case "Reports":
  return <Reports datasetId={selectedDatasetId} />;
      case "Issue Explorer":
        return <IssueExplorer result={assessmentResult} />;

      case "AI Recommendations":
  return (
    <AIRecommendations
      result={assessmentResult}
      datasetId={selectedDatasetId}
      recommendations={recommendations}
      onRecommendationsChange={setRecommendations}
    />
  );

      case "AI Assistant":
        return <AIAssistant result={assessmentResult} />;
      
      case "Correction History":
  return (
    <CorrectionHistory
      datasetId={selectedDatasetId}
    />
  );
      

      case "Review & Approval":
  return (
    <ReviewApproval
      datasetId={selectedDatasetId}
      recommendations={recommendations}
    />
  );

      default:
        return (
          <div className="page-heading">
            <div>
              <p className="page-eyebrow">DATAIQ RESEARCH EDITION</p>
              <h1>{activePage}</h1>
              <p className="page-subtitle">
                This module will be implemented in the next development steps.
              </p>
            </div>
          </div>
        );
    }
  }

  return (
    <MainLayout
      activePage={activePage}
      onNavigate={setActivePage}
    >
      {renderPage()}
    </MainLayout>
  );
}
