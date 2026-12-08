
import { useEffect, useState } from "react";
import {
  History,
  CheckCircle2,
  XCircle,
  Clock,
  RefreshCw,
  FileText,
  MessageSquare,
  ShieldCheck
} from "lucide-react";

import { getReviewDecisions } from "../service/api";
import "./CorrectionHistory.css";

export default function CorrectionHistory({ datasetId }) {
  const [records, setRecords] = useState([]);
  const [filter, setFilter] = useState("ALL");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!datasetId) {
      setRecords([]);
      return;
    }

    loadHistory();
  }, [datasetId]);

  async function loadHistory() {
    try {
      setLoading(true);
      setError("");

      const response = await getReviewDecisions(datasetId);

      const data = Array.isArray(response)
        ? response
        : response?.decisions || response?.data || [];

      setRecords(data);
    } catch (err) {
      console.error("Correction history error:", err);
      setError(
        err.response?.data?.message ||
        "Unable to load correction history. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  const filteredRecords = records.filter((record) => {
    if (filter === "ALL") return true;
    return record.decision === filter;
  });

  const approved = records.filter(
    (record) => record.decision === "APPROVED"
  ).length;

  const rejected = records.filter(
    (record) => record.decision === "REJECTED"
  ).length;

  function formatDate(dateValue) {
    if (!dateValue) return "Date unavailable";

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return "Date unavailable";
    }

    return date.toLocaleString();
  }

  if (!datasetId) {
    return (
      <div className="history-page">
        <div className="history-header">
          <span className="history-eyebrow">CORRECTION MANAGEMENT</span>
          <h1>Correction History</h1>
          <p>View previously recorded researcher decisions.</p>
        </div>

        <div className="history-empty">
          <History size={42} />
          <h2>No dataset selected</h2>
          <p>Select a dataset to view its correction history.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="history-page">
      <div className="history-header">
        <div>
          <span className="history-eyebrow">
            CORRECTION MANAGEMENT
          </span>
          <h1>Correction History</h1>
          <p>
            Review previously approved and rejected AI recommendations.
            All decisions are retrieved from the database.
          </p>
        </div>

        <button
          className="history-refresh"
          onClick={loadHistory}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Refresh
        </button>
      </div>

      <div className="history-stats">
        <div className="history-stat">
          <div className="history-stat-icon total">
            <History size={21} />
          </div>
          <div>
            <strong>{records.length}</strong>
            <span>Total Decisions</span>
          </div>
        </div>

        <div className="history-stat">
          <div className="history-stat-icon approved">
            <CheckCircle2 size={21} />
          </div>
          <div>
            <strong>{approved}</strong>
            <span>Approved</span>
          </div>
        </div>

        <div className="history-stat">
          <div className="history-stat-icon rejected">
            <XCircle size={21} />
          </div>
          <div>
            <strong>{rejected}</strong>
            <span>Rejected</span>
          </div>
        </div>
      </div>

      <div className="history-toolbar">
        <div>
          <h2>Decision Records</h2>
          <p>Saved researcher review decisions for this dataset.</p>
        </div>

        <div className="history-filters">
          {["ALL", "APPROVED", "REJECTED"].map((item) => (
            <button
              key={item}
              className={filter === item ? "active" : ""}
              onClick={() => setFilter(item)}
            >
              {item === "ALL"
                ? "All"
                : item === "APPROVED"
                ? "Approved"
                : "Rejected"}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="history-empty">
          <RefreshCw className="history-spinner" size={32} />
          <h2>Loading correction history</h2>
          <p>Retrieving saved decisions...</p>
        </div>
      ) : error ? (
        <div className="history-error">
          <XCircle size={22} />
          <p>{error}</p>
          <button onClick={loadHistory}>Try again</button>
        </div>
      ) : filteredRecords.length === 0 ? (
        <div className="history-empty">
          <FileText size={40} />
          <h2>
            {records.length === 0
              ? "No correction decisions yet"
              : "No records found"}
          </h2>
          <p>
            {records.length === 0
              ? "Approved or rejected recommendations will appear here after they are saved."
              : "There are no records for the selected filter."}
          </p>
        </div>
      ) : (
        <div className="history-list">
          {filteredRecords.map((record, index) => {
            const isApproved = record.decision === "APPROVED";

            return (
              <article
                className="history-card"
                key={record.id || `${record.issueId}-${index}`}
              >
                <div className="history-card-header">
                  <div className="history-card-title">
                    <span className="history-issue-label">
                      ISSUE {record.issueId || index + 1}
                    </span>
                    <h3>{record.issueTitle || "Untitled issue"}</h3>
                  </div>

                  <span
                    className={`history-status ${
                      isApproved ? "approved" : "rejected"
                    }`}
                  >
                    {isApproved ? (
                      <CheckCircle2 size={15} />
                    ) : (
                      <XCircle size={15} />
                    )}
                    {record.decision || "UNKNOWN"}
                  </span>
                </div>

                <div className="history-detail-grid">
                  <div className="history-detail">
                    <strong>Dataset Evidence</strong>
                    <p>{record.evidence || "Not provided."}</p>
                  </div>

                  <div className="history-detail">
                    <strong>Suggested Correction</strong>
                    <p>
                      {record.suggestedCorrection || "Not provided."}
                    </p>
                  </div>

                  <div className="history-detail">
                    <strong>Risks</strong>
                    <p>{record.risks || "Not specified."}</p>
                  </div>

                  <div className="history-detail">
                    <strong>Researcher Review</strong>
                    <p>
                      {record.researcherReview || "Not provided."}
                    </p>
                  </div>
                </div>

                <div className="history-comment">
                  <MessageSquare size={16} />
                  <div>
                    <strong>Researcher Comment</strong>
                    <p>
                      {record.researcherComment ||
                        "No comment added."}
                    </p>
                  </div>
                </div>

                <div className="history-card-footer">
                  <span>
                    <Clock size={15} />
                    {formatDate(record.decidedAt)}
                  </span>

                  <span>
                    <ShieldCheck size={16} />
                    Researcher decision
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <div className="history-notice">
        <ShieldCheck size={20} />
        <p>
          This page displays recorded review decisions. It does not
          modify the original dataset or apply corrections.
        </p>
      </div>
    </div>
  );
}
