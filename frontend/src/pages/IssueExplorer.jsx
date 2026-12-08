
import { useEffect, useMemo, useState } from "react";
import {
  Search,
  Filter,
  Database,
  FileWarning,
  ShieldCheck,
  AlertTriangle,
  RefreshCw
} from "lucide-react";

import {
  getAllDatasets,
  getQualityAssessmentHistory,
  getSavedIssues
} from "../service/api";

export default function IssueExplorer({ result }) {
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("All");
  const [columnFilter, setColumnFilter] = useState("All");

  const [savedResult, setSavedResult] = useState(result || null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let cancelled = false;

    async function loadIssues() {
      setLoading(true);
      setError("");

      try {
        let datasetId = result?.datasetId;
        let assessment = result || null;

        // If the page was refreshed, find the latest assessed dataset.
        if (!datasetId) {
          const datasets = await getAllDatasets();

          let latestAssessment = null;
          let latestDatasetId = null;

          for (const dataset of datasets || []) {
            const history = await getQualityAssessmentHistory(dataset.id);

            if (Array.isArray(history) && history.length > 0) {
              const latest = history[0];

              if (
                !latestAssessment ||
                new Date(latest.assessedAt) >
                  new Date(latestAssessment.assessedAt)
              ) {
                latestAssessment = latest;
                latestDatasetId = dataset.id;
              }
            }
          }

          datasetId = latestDatasetId;
          assessment = latestAssessment;
        }

        if (!datasetId) {
          if (!cancelled) setSavedResult(null);
          return;
        }

        // Retrieve issue details saved in PostgreSQL.
        const savedData = await getSavedIssues(datasetId);

        if (cancelled) return;

        if (!savedData || !savedData.assessmentId) {
          setSavedResult(null);
          return;
        }

        setSavedResult({
          ...(assessment || {}),
          ...(result || {}),
          ...savedData,
          datasetId,
          issues: Array.isArray(savedData.issues)
            ? savedData.issues
            : []
        });
      } catch (err) {
        console.error("Unable to load saved issues:", err);

        if (!cancelled) {
          if (result) {
            setSavedResult(result);
          } else {
            setError(
              "Unable to retrieve saved issues. Please check your backend."
            );
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadIssues();

    return () => {
      cancelled = true;
    };
  }, [result]);

  const issues = Array.isArray(savedResult?.issues)
    ? savedResult.issues
    : [];

  const issueTypes = [
    ...new Set(issues.map((issue) => issue.issueType).filter(Boolean))
  ].sort();

  const issueColumns = [
    ...new Set(issues.map((issue) => issue.column).filter(Boolean))
  ].sort();

  const filteredIssues = useMemo(() => {
    const searchText = search.toLowerCase();

    return issues.filter((issue) => {
      const matchesType =
        typeFilter === "All" || issue.issueType === typeFilter;

      const matchesColumn =
        columnFilter === "All" || issue.column === columnFilter;

      const searchableText = [
        issue.rowNumber,
        issue.column,
        issue.originalValue,
        issue.issueType,
        issue.explanation
      ]
        .map((value) => String(value ?? ""))
        .join(" ")
        .toLowerCase();

      return (
        matchesType &&
        matchesColumn &&
        searchableText.includes(searchText)
      );
    });
  }, [issues, search, typeFilter, columnFilter]);

  function getIssueClass(type) {
    switch (type) {
      case "Missing Value":
        return "issue-badge missing";
      case "Duplicate Row":
        return "issue-badge duplicate";
      case "Invalid Value":
        return "issue-badge invalid";
      case "Inconsistent Value":
        return "issue-badge inconsistent";
      case "Outlier":
        return "issue-badge outlier";
      case "Type Mismatch":
        return "issue-badge mismatch";
      default:
        return "issue-badge";
    }
  }

  function clearFilters() {
    setSearch("");
    setTypeFilter("All");
    setColumnFilter("All");
  }

  if (loading) {
    return (
      <div className="quality-page">
        <div className="quality-page-heading">
          <div>
            <p className="page-eyebrow">DATA QUALITY MODULE</p>
            <h1>Issue Explorer</h1>
            <p className="page-subtitle">
              Retrieving saved issue records from the database...
            </p>
          </div>
        </div>

        <div className="issue-explorer-card">
          <div className="issue-empty-state">
            <RefreshCw size={30} />
            <h3>Loading saved issues</h3>
            <p>Please wait while DataIQ retrieves your assessment.</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !savedResult) {
    return (
      <div className="quality-page">
        <div className="quality-page-heading">
          <div>
            <p className="page-eyebrow">DATA QUALITY MODULE</p>
            <h1>Issue Explorer</h1>
            <p className="page-subtitle">
              Inspect individual data quality issues.
            </p>
          </div>
        </div>

        <div className="issue-explorer-card">
          <div className="issue-empty-state">
            <ShieldCheck size={36} />
            <h3>
              {error
                ? "Unable to load assessment"
                : "No assessment results available"}
            </h3>
            <p>
              {error ||
                "Upload a dataset and run Quality Assessment first."}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const totalDetails =
    savedResult.issueDetailsTotal ?? issues.length;

  return (
    <div className="quality-page">
      <div className="quality-page-heading">
        <div>
          <p className="page-eyebrow">DATA QUALITY MODULE</p>
          <h1>Issue Explorer</h1>
          <p className="page-subtitle">
            Explore, search and investigate detected data quality issues.
          </p>
        </div>
      </div>

      <div className="quality-result-heading">
        <div>
          <p className="page-eyebrow">SELECTED DATASET</p>
          <h2>{savedResult.datasetName}</h2>
          <p>
            {savedResult.totalRows ?? "—"} rows ·{" "}
            {savedResult.totalColumns ?? "—"} columns
          </p>
        </div>

        <div className="quality-total-issues">
          <span>Total saved issue details</span>
          <strong>{totalDetails.toLocaleString()}</strong>
        </div>
      </div>

      <div className="issue-explorer-card">
        <div className="issue-explorer-heading">
          <div className="issue-explorer-title">
            <div className="issue-explorer-icon">
              <FileWarning size={21} />
            </div>

            <div>
              <h3>Detected Issues</h3>
              <p>
                Search and filter the records flagged by Quality Assessment.
              </p>
            </div>
          </div>

          <div className="issue-explorer-count">
            <strong>{filteredIssues.length.toLocaleString()}</strong>
            <span>Matching records</span>
          </div>
        </div>

        <div className="issue-filter-section">
          <div className="issue-search-box">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search row, column, value or explanation..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>

          <div className="issue-filter-control">
            <Filter size={16} />
            <select
              value={typeFilter}
              onChange={(event) => setTypeFilter(event.target.value)}
            >
              <option value="All">All Issue Types</option>
              {issueTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="issue-filter-control">
            <Database size={16} />
            <select
              value={columnFilter}
              onChange={(event) => setColumnFilter(event.target.value)}
            >
              <option value="All">All Columns</option>
              {issueColumns.map((column) => (
                <option key={column} value={column}>
                  {column}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="issue-table-summary">
          <span>
            Showing {filteredIssues.length} of {issues.length} returned details
          </span>

          {(search || typeFilter !== "All" || columnFilter !== "All") && (
            <button onClick={clearFilters}>Clear Filters</button>
          )}
        </div>

        <div className="issue-table-wrapper">
          {filteredIssues.length === 0 ? (
            <div className="issue-empty-state">
              <ShieldCheck size={30} />
              <h3>
                {issues.length === 0
                  ? "No quality issues detected"
                  : "No matching issues found"}
              </h3>
              <p>
                {issues.length === 0
                  ? "The saved assessment contains no issue details for this dataset."
                  : "Try changing your search or filters."}
              </p>
            </div>
          ) : (
            <table className="issue-table">
              <thead>
                <tr>
                  <th>Row</th>
                  <th>Column</th>
                  <th>Original Value</th>
                  <th>Issue Type</th>
                  <th>Explanation</th>
                </tr>
              </thead>

              <tbody>
                {filteredIssues.map((issue, index) => (
                  <tr
                    key={`${issue.rowNumber}-${issue.column}-${issue.issueType}-${index}`}
                  >
                    <td className="issue-row-number">
                      {issue.rowNumber}
                    </td>

                    <td className="issue-column-name">
                      {issue.column}
                    </td>

                    <td>
                      <span className="issue-original-value">
                        {issue.originalValue === ""
                          ? "Empty"
                          : String(issue.originalValue ?? "—")}
                      </span>
                    </td>

                    <td>
                      <span className={getIssueClass(issue.issueType)}>
                        {issue.issueType}
                      </span>
                    </td>

                    <td className="issue-explanation">
                      {issue.explanation || "No explanation provided"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {savedResult.issueDetailsTruncated && (
          <div className="issue-truncated-note">
            <AlertTriangle size={16} />
            Only the first {savedResult.issueDetailsLimit} issue details
            were saved for display.
          </div>
        )}
      </div>
    </div>
  );
}
