
import { useEffect, useMemo, useState } from "react";

import {
  ClipboardCheck,
  CheckCircle2,
  XCircle,
  Clock,
  ShieldCheck,
  MessageSquare,
  AlertTriangle,
  Lightbulb,
  Eye,
  LoaderCircle
} from "lucide-react";

import {
  saveReviewDecision,
  getReviewDecisions
} from "../service/api";

import "./ReviewApproval.css";

// Remove Markdown formatting
function cleanText(text = "") {
  return String(text)
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .replace(/`/g, "")
    .replace(/^\s*[-*]\s*/, "")
    .trim();
}

function normaliseField(field = "") {
  return field
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function getField(fields, possibleNames) {
  for (const name of possibleNames) {
    const key = Object.keys(fields).find(
      (item) => normaliseField(item) === normaliseField(name)
    );

    if (key && fields[key]) {
      return fields[key];
    }
  }

  return "";
}

// Parse Gemini's issue headings and fields
function parseIssues(content = "") {
  if (!content.trim()) return [];

  const headingRegex =
    /^\s*#{1,6}\s*Issue\s*(\d+)\s*[:.)-]\s*(.+?)\s*$/gim;

  const headings = [...content.matchAll(headingRegex)];

  if (headings.length === 0) return [];

  return headings.map((heading, index) => {
    const start = heading.index + heading[0].length;

    const end =
      index < headings.length - 1
        ? headings[index + 1].index
        : content.length;

    const section = content.slice(start, end);
    const lines = section.split("\n");

    const fields = {};
    let currentField = "";

    lines.forEach((line) => {
      const match = line.match(
        /^\s*(?:[-*]\s*)?\*\*([^*]+)\*\*\s*:\s*(.*)$/
      );

      if (match) {
        currentField = cleanText(match[1]);
        fields[currentField] = cleanText(match[2]);
        return;
      }

      if (currentField && line.trim()) {
        fields[currentField] += " " + cleanText(line);
      }
    });

    return {
      id: String(Number(heading[1]) || index + 1),
      title: cleanText(heading[2]),
      fields
    };
  });
}

export default function ReviewApproval({
  datasetId,
  recommendations = ""
}) {
  const [decisions, setDecisions] = useState({});
  const [comments, setComments] = useState({});
  const [saving, setSaving] = useState({});
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const issues = useMemo(
    () => parseIssues(recommendations),
    [recommendations]
  );

  // Restore decisions previously saved in the backend
  useEffect(() => {
    let cancelled = false;

    async function loadSavedDecisions() {
      if (!datasetId) {
        setDecisions({});
        setComments({});
        return;
      }

      try {
        setLoadingHistory(true);
        setError("");

        const response = await getReviewDecisions(datasetId);

        if (cancelled) return;

        const records = Array.isArray(response)
          ? response
          : response?.decisions || response?.data || [];

        const savedDecisions = {};
        const savedComments = {};

        records.forEach((record) => {
          const id = String(record.issueId);

          savedDecisions[id] = record.decision;
          savedComments[id] = record.researcherComment || "";
        });

        setDecisions(savedDecisions);
        setComments(savedComments);

      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.error ||
            "Unable to load previously saved decisions."
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingHistory(false);
        }
      }
    }

    loadSavedDecisions();

    return () => {
      cancelled = true;
    };
  }, [datasetId]);

  const pending = issues.filter(
    (issue) => !decisions[issue.id]
  ).length;

  const approved = issues.filter(
    (issue) => decisions[issue.id] === "APPROVED"
  ).length;

  const rejected = issues.filter(
    (issue) => decisions[issue.id] === "REJECTED"
  ).length;

  const getEvidence = (fields) =>
    getField(fields, [
      "Dataset Evidence",
      "Evidence",
      "Observed Evidence"
    ]);

  const getCorrection = (fields) =>
    getField(fields, [
      "Suggested Correction",
      "Recommended Correction",
      "Proposed Correction"
    ]);

  const getRisks = (fields) =>
    getField(fields, [
      "Risks of the Correction",
      "Risks of Correction",
      "Correction Risks"
    ]);

  const getResearcherReview = (fields) =>
    getField(fields, [
      "What the researcher should review before approval",
      "Researcher Review",
      "What the researcher should verify",
      "Researcher Recommendation"
    ]);

  const getWhyItMatters = (fields) =>
    getField(fields, [
      "Why this issue matters",
      "Why It Matters"
    ]);

  // Save decision to backend
  async function handleDecision(issue, status) {
    const issueId = String(issue.id);

    if (!datasetId) {
      setError("Please select a dataset before recording a decision.");
      return;
    }

    if (saving[issueId] || decisions[issueId]) return;

    try {
      setError("");
      setSuccess("");

      setSaving((previous) => ({
        ...previous,
        [issueId]: true
      }));

      const evidence = getEvidence(issue.fields);
      const correction = getCorrection(issue.fields);
      const risks = getRisks(issue.fields);
      const researcherReview = getResearcherReview(issue.fields);

      const decisionData = {
        issueId,
        issueTitle: issue.title,
        evidence,
        suggestedCorrection: correction,
        risks,
        researcherReview,
        decision: status,
        researcherComment: comments[issueId] || ""
      };

      await saveReviewDecision(datasetId, decisionData);

      // Update the UI only after backend confirms saving
      setDecisions((previous) => ({
        ...previous,
        [issueId]: status
      }));

      setSuccess(`Issue ${issueId} successfully ${status.toLowerCase()}.`);

    } catch (err) {
      setError(
        err.response?.data?.error ||
        `Unable to save the ${status.toLowerCase()} decision. Please try again.`
      );
    } finally {
      setSaving((previous) => ({
        ...previous,
        [issueId]: false
      }));
    }
  }

  // Empty state
  if (!recommendations.trim()) {
    return (
      <div className="review-page">
        <div className="review-heading">
          <span className="review-eyebrow">
            CORRECTION MANAGEMENT
          </span>

          <h1>Review & Approval</h1>

          <p>
            Researcher-controlled review of AI recommendations.
          </p>
        </div>

        <div className="review-empty">
          <ClipboardCheck size={45} />

          <h2>No recommendations available</h2>

          <p>
            Generate AI recommendations first. They will
            appear here for researcher review.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="review-page">

      <div className="review-heading">
        <span className="review-eyebrow">
          CORRECTION MANAGEMENT
        </span>

        <h1>Review & Approval</h1>

        <p>
          Evaluate AI recommendations and make the final
          correction decision.
        </p>

        {datasetId && (
          <span className="review-dataset">
            Dataset ID: {datasetId}
          </span>
        )}
      </div>

      <div className="review-stats">

        <div className="review-stat">
          <Clock size={22} />
          <div>
            <strong>{pending}</strong>
            <span>Pending Review</span>
          </div>
        </div>

        <div className="review-stat">
          <CheckCircle2 size={22} />
          <div>
            <strong>{approved}</strong>
            <span>Approved</span>
          </div>
        </div>

        <div className="review-stat">
          <XCircle size={22} />
          <div>
            <strong>{rejected}</strong>
            <span>Rejected</span>
          </div>
        </div>

      </div>

      <div className="review-notice">
        <ShieldCheck size={22} />
        <p>
          Approval records a researcher's decision only.
          No dataset values are changed at this stage.
          The original dataset remains unchanged.
        </p>
      </div>

      {loadingHistory && (
        <p>
          <LoaderCircle size={16} /> Loading previous decisions...
        </p>
      )}

      {error && (
        <div className="upload-error">
          <AlertTriangle size={17} />
          {error}
        </div>
      )}

      {success && (
        <div className="review-decision APPROVED">
          <CheckCircle2 size={17} />
          {success}
        </div>
      )}

      <div className="review-list-heading">
        <div>
          <h2>Recommendations for Review</h2>
          <p>
            Examine the evidence, proposed correction and
            associated risks before making a decision.
          </p>
        </div>

        <span>{issues.length} recommendations</span>
      </div>

      {issues.length === 0 ? (

        <div className="review-empty">
          <AlertTriangle size={38} />
          <h2>Could not identify structured issues</h2>
          <p>
            The AI response is available, but its issue
            headings could not be recognised.
          </p>

          <details className="review-raw-response">
            <summary>View original AI response</summary>
            <pre>{recommendations}</pre>
          </details>
        </div>

      ) : (

        issues.map((issue) => {
          const status = decisions[issue.id];
          const isSaving = saving[issue.id];

          const evidence = getEvidence(issue.fields);
          const correction = getCorrection(issue.fields);
          const risks = getRisks(issue.fields);
          const researcherReview =
            getResearcherReview(issue.fields);
          const whyItMatters = getWhyItMatters(issue.fields);

          return (
            <div className="review-card" key={issue.id}>

              <div className="review-card-top">
                <div>
                  <span className="review-issue-label">
                    ISSUE {issue.id}
                  </span>

                  <h3>{issue.title}</h3>
                </div>

                <span className={`review-status ${status || "PENDING"}`}>
                  {status || "PENDING"}
                </span>
              </div>

              <div className="review-detail">
                <div className="review-detail-title">
                  <Eye size={17} />
                  <strong>Dataset Evidence</strong>
                </div>
                <p>{evidence || "Evidence not provided."}</p>
              </div>

              {whyItMatters && (
                <div className="review-detail">
                  <div className="review-detail-title">
                    <AlertTriangle size={17} />
                    <strong>Why This Issue Matters</strong>
                  </div>
                  <p>{whyItMatters}</p>
                </div>
              )}

              <div className="review-detail">
                <div className="review-detail-title">
                  <Lightbulb size={17} />
                  <strong>Suggested Correction</strong>
                </div>
                <p>{correction || "No correction provided."}</p>
              </div>

              <div className="review-detail">
                <div className="review-detail-title">
                  <AlertTriangle size={17} />
                  <strong>Risks of Correction</strong>
                </div>
                <p>{risks || "No risks specified."}</p>
              </div>

              <div className="review-detail">
                <div className="review-detail-title">
                  <ClipboardCheck size={17} />
                  <strong>Researcher Review</strong>
                </div>
                <p>
                  {researcherReview ||
                    "Review the evidence and correction carefully before deciding."}
                </p>
              </div>

              <div className="review-comment">
                <label>
                  <MessageSquare size={16} />
                  Researcher Comment
                </label>

                <textarea
                  value={comments[issue.id] || ""}
                  onChange={(event) =>
                    setComments((previous) => ({
                      ...previous,
                      [issue.id]: event.target.value
                    }))
                  }
                  placeholder="Enter your reason or review notes..."
                  disabled={!!status || isSaving}
                />
              </div>

              {!status ? (

                <div className="review-actions">

                  <button
                    className="review-approve"
                    disabled={isSaving || !datasetId || loadingHistory}
                    onClick={() => handleDecision(issue, "APPROVED")}
                  >
                    {isSaving ? (
                      <LoaderCircle size={17} />
                    ) : (
                      <CheckCircle2 size={17} />
                    )}
                    {isSaving ? "Saving..." : "Approve"}
                  </button>

                  <button
                    className="review-reject"
                    disabled={isSaving || !datasetId || loadingHistory}
                    onClick={() => handleDecision(issue, "REJECTED")}
                  >
                    {isSaving ? (
                      <LoaderCircle size={17} />
                    ) : (
                      <XCircle size={17} />
                    )}
                    {isSaving ? "Saving..." : "Reject"}
                  </button>

                </div>

              ) : (

                <div className={`review-decision ${status}`}>
                  <CheckCircle2 size={18} />
                  Decision saved successfully: {status}
                </div>

              )}

            </div>
          );
        })

      )}

      <div className="review-footer-notice">
        <ShieldCheck size={21} />

        <div>
          <strong>Researcher remains in control</strong>
          <p>
            These decisions do not automatically modify
            the original dataset. Corrections will be handled
            separately after the review process.
          </p>
        </div>
      </div>

    </div>
  );
}
