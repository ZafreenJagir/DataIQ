
import { useEffect, useState } from "react";

import {
  FileText,
  Download,
  FileSpreadsheet,
  FileCheck2,
  Database,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
  ShieldCheck
} from "lucide-react";

import {
  getAllDatasets,
  downloadOriginalDataset,
  downloadResearchReport,
  downloadQualityAssessmentReport,
  downloadCorrectionHistoryReport
} from "../service/api";

import "./Reports.css";

export default function Reports({ datasetId }) {

  const [datasets, setDatasets] = useState([]);
  const [selectedId, setSelectedId] = useState(datasetId || "");
  const [loading, setLoading] = useState(false);
  const [activeExport, setActiveExport] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    loadDatasets();
  }, []);

  useEffect(() => {
    if (datasetId) {
      setSelectedId(datasetId);
    }
  }, [datasetId]);

  async function loadDatasets() {
    try {
      const data = await getAllDatasets();
      setDatasets(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Dataset loading error:", err);
      setError("Unable to load datasets. Please try again.");
    }
  }

  const selectedDataset = datasets.find(
    (item) => String(item.id) === String(selectedId)
  );

  function downloadBlob(blob, fileName) {
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = fileName;

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.URL.revokeObjectURL(url);
  }

  async function handleExport(format) {

    setError("");
    setSuccess("");

    if (!selectedId) {
      setError("Please select a dataset first.");
      return;
    }

    try {
      setLoading(true);
      setActiveExport(format);

      let blob;
      let fileName;
      let successMessage;

      if (format === "Dataset") {
        blob = await downloadOriginalDataset(selectedId);

        fileName =
          selectedDataset?.originalName ||
          selectedDataset?.fileName ||
          selectedDataset?.name ||
          "dataset.csv";

        successMessage = "Original dataset downloaded successfully.";
      }

      else if (format === "PDF") {
        blob = await downloadResearchReport(selectedId);
        fileName = "DataIQ_Research_Report.pdf";
        successMessage = "Research report PDF downloaded successfully.";
      }

      else if (format === "Quality Assessment") {
        blob = await downloadQualityAssessmentReport(selectedId);
        fileName = "DataIQ_Quality_Assessment_Report.pdf";
        successMessage = "Quality assessment report downloaded successfully.";
      }

      else if (format === "Correction History") {
        blob = await downloadCorrectionHistoryReport(selectedId);
        fileName = "DataIQ_Correction_History_Report.pdf";
        successMessage = "Correction history report downloaded successfully.";
      }

      downloadBlob(blob, fileName);
      setSuccess(successMessage);

    } catch (err) {
      console.error(`${format} export error:`, err);

      setError(
        `Unable to export ${format}. Please check the backend and try again.`
      );

    } finally {
      setLoading(false);
      setActiveExport("");
    }
  }

  return (
    <div className="reports-page">

      <div className="reports-header">
        <div>
          <span className="reports-eyebrow">
            RESEARCH & OUTPUT
          </span>

          <h1>Reports</h1>

          <p>
            Generate, review and export research reports for your datasets.
          </p>
        </div>

        <div className="reports-header-icon">
          <FileText size={28} />
        </div>
      </div>

      <section className="reports-dataset-card">

        <div className="reports-section-heading">
          <div className="reports-icon-box">
            <Database size={20} />
          </div>

          <div>
            <h2>Dataset Selection</h2>
            <p>
              Select a dataset to prepare its research report.
            </p>
          </div>
        </div>

        <label htmlFor="report-dataset">
          Choose dataset
        </label>

        <select
          id="report-dataset"
          value={selectedId}
          onChange={(e) => {
            setSelectedId(e.target.value);
            setError("");
            setSuccess("");
          }}
        >
          <option value="">
            Select a dataset
          </option>

          {datasets.map((dataset) => (
            <option key={dataset.id} value={dataset.id}>
              {dataset.originalName ||
                dataset.fileName ||
                dataset.name ||
                dataset.id}
            </option>
          ))}
        </select>

        {selectedDataset && (
          <div className="reports-selected-info">
            <CheckCircle2 size={17} />
            <span>
              Dataset selected and ready for report preparation.
            </span>
          </div>
        )}

      </section>

      <div className="reports-section-title">
        <div>
          <h2>Report & Export</h2>
          <p>
            Choose an output format for your research documentation.
          </p>
        </div>
      </div>

      <div className="reports-export-grid">

        <article className="reports-export-card">
          <div className="export-card-icon pdf-icon">
            <FileText size={25} />
          </div>

          <h3>PDF Research Report</h3>

          <p>
            A structured report containing dataset details,
            quality findings, assessment summary and researcher decisions.
          </p>

          <button
            onClick={() => handleExport("PDF")}
            disabled={loading}
          >
            <Download size={16} />
            {activeExport === "PDF" ? "Generating PDF..." : "Export PDF"}
          </button>
        </article>

        <article className="reports-export-card">
          <div className="export-card-icon csv-icon">
            <FileSpreadsheet size={25} />
          </div>

          <h3>Dataset Export</h3>

          <p>
            Download the original uploaded dataset in its
            existing CSV, XLSX or XLS format.
          </p>

          <button
            onClick={() => handleExport("Dataset")}
            disabled={loading}
          >
            <Download size={16} />
            {activeExport === "Dataset" ? "Downloading..." : "Export Dataset"}
          </button>
        </article>

        <article className="reports-export-card">
          <div className="export-card-icon summary-icon">
            <BarChart3 size={25} />
          </div>

          <h3>Quality Assessment Report</h3>

          <p>
            Document missing values, duplicates, inconsistencies
            and other detected data quality issues.
          </p>

          <button
            onClick={() => handleExport("Quality Assessment")}
            disabled={loading}
          >
            <Download size={16} />
            {activeExport === "Quality Assessment"
              ? "Generating Report..."
              : "Export Report"}
          </button>
        </article>

        <article className="reports-export-card">
          <div className="export-card-icon decision-icon">
            <FileCheck2 size={25} />
          </div>

          <h3>Correction History Report</h3>

          <p>
            Maintain a record of researcher approvals,
            rejections and correction decisions.
          </p>

          <button
            onClick={() => handleExport("Correction History")}
            disabled={loading}
          >
            <Download size={16} />
            {activeExport === "Correction History"
              ? "Generating History..."
              : "Export History"}
          </button>
        </article>

      </div>

      {error && (
        <div className="reports-message">
          <AlertTriangle size={17} />
          {error}
        </div>
      )}

      {success && (
        <div className="reports-selected-info">
          <CheckCircle2 size={17} />
          {success}
        </div>
      )}

      <section className="reports-note">
        <ShieldCheck size={21} />

        <div>
          <h3>Research Data Integrity</h3>
          <p>
            Reports are intended to document analysis and researcher
            decisions. The original uploaded dataset remains unchanged.
          </p>
        </div>
      </section>

    </div>
  );
}
