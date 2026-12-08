
import { useEffect, useState } from "react";

import {
  ShieldCheck,
  AlertTriangle,
  Copy,
  XCircle,
  Tags,
  TrendingUp,
  Database,
  RefreshCw,
  Play,
  BarChart3
} from "lucide-react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

import {
  getAllDatasets,
  runQualityAssessment,
  getQualityAssessmentHistory
} from "../service/api";

export default function QualityAssessment({
  result,
  onResultChange
}) {
  const [datasets, setDatasets] = useState([]);
  const [selectedDataset, setSelectedDataset] = useState("");

  const [history, setHistory] = useState([]);

  const [loading, setLoading] = useState(false);
  const [pageLoading, setPageLoading] = useState(true);

  const [error, setError] = useState("");

  useEffect(() => {
    loadDatasets();
  }, []);

  // LOAD DATASETS
  async function loadDatasets() {
    try {
      setPageLoading(true);

      const data = await getAllDatasets();

      setDatasets(data);
    } catch (err) {
      setError(
        "Unable to load datasets. Check your backend connection."
      );
    } finally {
      setPageLoading(false);
    }
  }

  // DATASET SELECTION
  async function handleDatasetChange(datasetId) {
    setSelectedDataset(datasetId);

    onResultChange(null);
    setHistory([]);
    setError("");

    if (!datasetId) return;

    try {
      const data =
        await getQualityAssessmentHistory(datasetId);

      setHistory(data);
    } catch (err) {
      setError("Unable to retrieve assessment history.");
    }
  }

  // RUN QUALITY ASSESSMENT
  async function handleAssessment() {
    if (!selectedDataset) {
      setError("Please select a dataset first.");
      return;
    }

    try {
      setLoading(true);
      setError("");

      onResultChange(null);

      const data =
        await runQualityAssessment(selectedDataset);

      onResultChange(data);

      const previousHistory =
        await getQualityAssessmentHistory(selectedDataset);

      setHistory(previousHistory);
    } catch (err) {
      setError(
        err.response?.data ||
        "Quality assessment failed. Please check the backend."
      );
    } finally {
      setLoading(false);
    }
  }

  // STATISTICS
  const statCards = result
    ? [
        {
          title: "Missing Values",
          value: result.missingValues,
          icon: AlertTriangle
        },
        {
          title: "Duplicate Rows",
          value: result.duplicateRows,
          icon: Copy
        },
        {
          title: "Invalid Values",
          value: result.invalidValues,
          icon: XCircle
        },
        {
          title: "Inconsistent Values",
          value: result.inconsistentValues,
          icon: Tags
        },
        {
          title: "Outliers",
          value: result.outliers,
          icon: TrendingUp
        },
        {
          title: "Type Mismatches",
          value: result.typeMismatch,
          icon: Database
        }
      ]
    : [];

  // CHART DATA
  const chartData = result
    ? [
        {
          name: "Missing",
          issues: Number(result.missingValues) || 0
        },
        {
          name: "Duplicates",
          issues: Number(result.duplicateRows) || 0
        },
        {
          name: "Invalid",
          issues: Number(result.invalidValues) || 0
        },
        {
          name: "Inconsistent",
          issues: Number(result.inconsistentValues) || 0
        },
        {
          name: "Outliers",
          issues: Number(result.outliers) || 0
        },
        {
          name: "Type Mismatch",
          issues: Number(result.typeMismatch) || 0
        }
      ]
    : [];

  return (
    <div className="quality-page">

      {/* PAGE HEADING */}

      <div className="quality-page-heading">
        <div>
          <p className="page-eyebrow">
            DATA QUALITY MODULE
          </p>

          <h1>Quality Assessment</h1>

          <p className="page-subtitle">
            Identify missing values, duplicates, invalid data
            and other quality issues in your dataset.
          </p>
        </div>
      </div>

      {/* DATASET SELECTION */}

      <div className="quality-selector-card">
        <div className="quality-section-heading">
          <ShieldCheck size={22} />
          <h3>Assess Your Dataset</h3>
        </div>

        <label htmlFor="qualityDataset">
          Select Dataset
        </label>

        <select
          id="qualityDataset"
          value={selectedDataset}
          onChange={(e) =>
            handleDatasetChange(e.target.value)
          }
          disabled={pageLoading || loading}
        >
          <option value="">
            Choose a dataset
          </option>

          {datasets.map((dataset) => (
            <option
              key={dataset.id}
              value={dataset.id}
            >
              {dataset.originalName}
            </option>
          ))}
        </select>

        <button
          className="quality-run-button"
          onClick={handleAssessment}
          disabled={
            !selectedDataset ||
            loading ||
            pageLoading
          }
        >
          {loading ? (
            <>
              <RefreshCw
                size={17}
                className="spin-icon"
              />
              Assessing Dataset...
            </>
          ) : (
            <>
              <Play size={17} />
              Run Quality Assessment
            </>
          )}
        </button>

        {pageLoading && (
          <p>Loading datasets...</p>
        )}

        {!pageLoading && datasets.length === 0 && (
          <p>
            No uploaded datasets found.
            Upload a dataset first.
          </p>
        )}

        {error && (
          <div className="quality-error">
            {String(error)}
          </div>
        )}
      </div>

      {/* ASSESSMENT RESULTS */}

      {result && (
        <>
          <div className="quality-result-heading">
            <div>
              <p className="page-eyebrow">
                ASSESSMENT RESULTS
              </p>

              <h2>{result.datasetName}</h2>

              <p>
                {result.totalRows} rows ·
                {" "}{result.totalColumns} columns
              </p>
            </div>

            <div className="quality-total-issues">
              <span>Total Issues</span>
              <strong>{result.totalIssues}</strong>
            </div>
          </div>

          {/* STATISTICS */}

          <div className="quality-stat-grid">
            {statCards.map((card) => {
              const Icon = card.icon;

              return (
                <div
                  className="quality-stat-card"
                  key={card.title}
                >
                  <div className="quality-stat-icon">
                    <Icon size={21} />
                  </div>

                  <div>
                    <p>{card.title}</p>
                    <h2>{card.value ?? 0}</h2>
                  </div>
                </div>
              );
            })}
          </div>

          {/* CHART */}

          <div className="quality-chart-card">
            <div className="quality-chart-heading">
              <div>
                <h3>
                  Quality Issues Distribution
                </h3>

                <p>
                  Breakdown of detected issues by category
                </p>
              </div>

              <BarChart3 size={21} />
            </div>

            <div className="quality-chart-container">
              <ResponsiveContainer
                width="100%"
                height={280}
              >
                <BarChart
                  data={chartData}
                  margin={{
                    top: 15,
                    right: 15,
                    left: 0,
                    bottom: 10
                  }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#eceef4"
                  />

                  <XAxis
                    dataKey="name"
                    tick={{
                      fontSize: 10,
                      fill: "#858ba0"
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <YAxis
                    allowDecimals={false}
                    tick={{
                      fontSize: 10,
                      fill: "#858ba0"
                    }}
                    axisLine={false}
                    tickLine={false}
                  />

                  <Tooltip
                    contentStyle={{
                      border: "1px solid #eceef4",
                      borderRadius: "8px",
                      fontSize: "12px"
                    }}
                  />

                  <Bar
                    dataKey="issues"
                    name="Detected Issues"
                    fill="#7658e8"
                    radius={[5, 5, 0, 0]}
                    barSize={38}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <p className="quality-chart-footnote">
              Note: Issue categories may overlap.
              The chart displays category counts,
              not unique affected records.
            </p>
          </div>

          {/* ISSUE EXPLORER NAVIGATION */}

          <div className="issue-explorer-card">
            <div className="issue-explorer-heading">
              <div className="issue-explorer-title">
                <div className="issue-explorer-icon">
                  <AlertTriangle size={21} />
                </div>

                <div>
                  <h3>Issue Explorer</h3>
                  <p>
                    Individual issue details are now available
                    in the dedicated Issue Explorer module.
                  </p>
                </div>
              </div>

              <div className="issue-explorer-count">
                <strong>
                  {(
                    result.issueDetailsTotal ??
                    result.issues?.length ??
                    0
                  ).toLocaleString()}
                </strong>
                <span>Issue details</span>
              </div>
            </div>

            {result.issueDetailsTruncated && (
              <div className="issue-truncated-note">
                <AlertTriangle size={16} />
                Only the first {result.issueDetailsLimit}
                {" "}issue details are currently returned.
              </div>
            )}
          </div>

          {/* ORIGINAL DATA PROTECTION */}

          <div className="quality-note">
            <ShieldCheck size={20} />

            <p>
              Assessment completed. Your original dataset
              has not been modified.
            </p>
          </div>
        </>
      )}

      {/* ASSESSMENT HISTORY */}

      <div className="quality-history-section">
        <div className="quality-section-heading">
          <RefreshCw size={20} />
          <h3>Assessment History</h3>
        </div>

        {!selectedDataset ? (
          <p>
            Select a dataset to view its assessment history.
          </p>
        ) : history.length === 0 ? (
          <p>
            No previous assessments found for this dataset.
          </p>
        ) : (
          <div className="quality-history-list">
            {history.map((item) => (
              <div
                className="quality-history-card"
                key={item.id}
              >
                <div>
                  <strong>
                    {item.assessedAt
                      ? new Date(
                          item.assessedAt
                        ).toLocaleString()
                      : "Assessment"}
                  </strong>

                  <p>
                    {item.totalIssues ?? 0}
                    {" "}total issues detected
                  </p>
                </div>

                <span>
                  {item.totalIssues === 0
                    ? "No issues"
                    : "Issues detected"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
