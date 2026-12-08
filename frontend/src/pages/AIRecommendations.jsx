
import { useState } from "react";

import {
  BrainCircuit,
  Sparkles,
  RefreshCw,
  AlertTriangle,
  ShieldCheck,
  LoaderCircle,
  Database,
  FileWarning,
  Eye,
  Lightbulb,
  ShieldAlert,
  ClipboardCheck,
  ChevronDown,
  CheckCircle2,
  Activity,
  Target
} from "lucide-react";

import { generateAIRecommendations } from "../service/api";

// ---------------------------------------------
// TEXT UTILITIES
// ---------------------------------------------

function cleanText(text = "") {
  return text
    .replace(/\\\*/g, "")
    .replace(/\\#/g, "")
    .replace(/\\_/g, "")
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .replace(/`/g, "")
    .replace(/&nbsp;/g, " ")
    .trim();
}

function normalizeKey(value = "") {
  return cleanText(value)
    .toLowerCase()
    .replace(/[?:]/g, "")
    .replace(/^\d+\.\s*/, "")
    .trim();
}

// ---------------------------------------------
// PARSE GEMINI RESPONSE
// ---------------------------------------------

function parseIssues(content = "") {
  if (!content) return [];

  const headingRegex =
    /^\s*#{1,6}\s*Issue\s*(\d+)\s*[:.)-]\s*(.+?)\s*$/gim;

  const headings = [...content.matchAll(headingRegex)];

  return headings.map((heading, index) => {
    const start = heading.index + heading[0].length;
    const end =
      index + 1 < headings.length
        ? headings[index + 1].index
        : content.length;

    const body = content.slice(start, end);

    const issue = {
      id: Number(heading[1]) || index + 1,
      title: cleanText(heading[2]),
      location: "",
      currentValue: "",
      issueType: "",
      evidence: "",
      whyItMatters: "",
      suggestedCorrection: "",
      risks: "",
      confidence: "Not specified",
      confidenceReason: "",
      researcherReview: []
    };

    let currentSection = "";

    const lines = body.split("\n");

    lines.forEach((line) => {
      const text = cleanText(line);

      if (!text || /^[-_]{3,}$/.test(text)) return;

      // Direct issue metadata
      const metadataMatch = text.match(
        /^(Location|Current Value|Value|Issue Type|Evidence)\s*:\s*(.*)$/i
      );

      if (metadataMatch) {
        const key = normalizeKey(metadataMatch[1]);
        const value = metadataMatch[2];

        if (key === "location") issue.location = value;
        if (key === "current value" || key === "value") {
          issue.currentValue = value;
        }
        if (key === "issue type") issue.issueType = value;
        if (key === "evidence") issue.evidence = value;

        currentSection = key;
        return;
      }

      // Numbered explanation sections
      const numberedMatch = text.match(
        /^(?:\d+\.\s*)?(Why this issue matters|Suggested possible correction|Suggested correction|Risks of applying that correction|Risks of the correction|Risks of correction|Confidence Level|Why this confidence level was assigned|What the researcher should review before approval)\s*:\s*(.*)$/i
      );

      if (numberedMatch) {
        const key = normalizeKey(numberedMatch[1]);
        const value = numberedMatch[2];

        if (key === "why this issue matters") {
          issue.whyItMatters = value;
          currentSection = "why";
        } else if (
          key.includes("suggested") &&
          key.includes("correction")
        ) {
          issue.suggestedCorrection = value;
          currentSection = "correction";
        } else if (key.includes("risks")) {
          issue.risks = value;
          currentSection = "risks";
        } else if (key === "confidence level") {
          issue.confidence = value;
          currentSection = "confidence";
        } else if (key.includes("why this confidence")) {
          issue.confidenceReason = value;
          currentSection = "confidenceReason";
        } else if (key.includes("what the researcher")) {
          if (value) issue.researcherReview.push(value);
          currentSection = "researcher";
        }

        return;
      }

      // Additional confidence explanation
      const confidenceReasonMatch = text.match(
        /^(?:Why this confidence level was assigned)\s*:\s*(.*)$/i
      );

      if (confidenceReasonMatch) {
        issue.confidenceReason = confidenceReasonMatch[1];
        currentSection = "confidenceReason";
        return;
      }

      // Append multiline content to the active section
      if (currentSection === "evidence") {
        issue.evidence += " " + text;
      } else if (currentSection === "why") {
        issue.whyItMatters += " " + text;
      } else if (currentSection === "correction") {
        issue.suggestedCorrection += " " + text;
      } else if (currentSection === "risks") {
        issue.risks += " " + text;
      } else if (currentSection === "confidenceReason") {
        issue.confidenceReason += " " + text;
      } else if (currentSection === "researcher") {
        issue.researcherReview.push(text);
      }
    });

    return issue;
  });
}

// ---------------------------------------------
// CONFIDENCE
// ---------------------------------------------

function getConfidenceClass(level = "") {
  const value = level.toLowerCase();

  if (value.includes("high")) return "confidence-high";
  if (value.includes("medium")) return "confidence-medium";

  return "confidence-low";
}

// ---------------------------------------------
// ISSUE CARD
// ---------------------------------------------

function RecommendationCard({ issue }) {
  const [expanded, setExpanded] = useState(true);

  const sections = [
    {
      title: "Why this issue matters",
      icon: AlertTriangle,
      text: issue.whyItMatters
    },
    {
      title: "Suggested correction",
      icon: Lightbulb,
      text: issue.suggestedCorrection
    },
    {
      title: "Risks to consider",
      icon: ShieldAlert,
      text: issue.risks
    },
    {
      title: "Researcher verification",
      icon: ClipboardCheck,
      text: issue.researcherReview.join(" ")
    },
    {
      title: "Confidence explanation",
      icon: Target,
      text: issue.confidenceReason
    }
  ];

  return (
    <article className="ai-recommendation-card">

      <div className="ai-recommendation-card-header">

        <div className="ai-recommendation-heading-left">

          <div className="ai-recommendation-issue-icon">
            <FileWarning size={21} />
          </div>

          <div>
            <span className="ai-recommendation-eyebrow">
              RECOMMENDATION {String(issue.id).padStart(2, "0")}
            </span>

            <h3>{issue.title}</h3>

            <div className="ai-recommendation-tags">
              {issue.issueType && (
                <span>{issue.issueType}</span>
              )}

              {issue.location && (
                <span>{issue.location}</span>
              )}
            </div>
          </div>

        </div>

        <span
          className={`ai-confidence ${getConfidenceClass(issue.confidence)}`}
        >
          {issue.confidence}
        </span>

      </div>

      <div className="ai-recommendation-detected">

        <div>
          <span>DETECTED VALUE / LOCATION</span>
          <strong>
            {issue.currentValue || issue.location || "See evidence"}
          </strong>
        </div>

        <div className="ai-recommendation-detected-icon">
          <Activity size={20} />
        </div>

      </div>

      {issue.evidence && (
        <div className="ai-recommendation-evidence">

          <div className="ai-section-heading">
            <Eye size={17} />
            <strong>Supporting evidence</strong>
          </div>

          <p>{issue.evidence}</p>

        </div>
      )}

      <button
        type="button"
        className="ai-expand-button"
        onClick={() => setExpanded(!expanded)}
      >
        <span>
          {expanded ? "Hide detailed explanation" : "View detailed explanation"}
        </span>

        <ChevronDown
          size={18}
          className={expanded ? "ai-chevron-open" : ""}
        />
      </button>

      {expanded && (
        <div className="ai-recommendation-details">

          {sections.map((section) => {
            if (!section.text?.trim()) return null;

            const Icon = section.icon;

            return (
              <div
                className="ai-detail-section"
                key={section.title}
              >
                <div className="ai-detail-icon">
                  <Icon size={18} />
                </div>

                <div>
                  <h4>{section.title}</h4>
                  <p>{section.text}</p>
                </div>
              </div>
            );
          })}

        </div>
      )}

    </article>
  );
}

// ---------------------------------------------
// MAIN PAGE
// ---------------------------------------------

export default function AIRecommendations({
  result,
  datasetId,
  recommendations = "",
  onRecommendationsChange
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const activeDatasetId =
    datasetId || result?.datasetId;

  const datasetName =
    result?.datasetName ||
    result?.fileName ||
    "Selected dataset";

  // -------------------------------------------
  // GENERATE RECOMMENDATIONS
  // -------------------------------------------

  const handleGenerate = async () => {
    if (!activeDatasetId) {
      setError(
        "Please select a dataset in Dataset Profiling before generating recommendations."
      );
      return;
    }

    try {
      setLoading(true);
      setError("");

      onRecommendationsChange?.("");

      const response = await generateAIRecommendations(
        activeDatasetId
      );

      const generatedText =
        response?.recommendations || "";

      if (!generatedText.trim()) {
        setError(
          "The AI returned an empty response. Please try again."
        );
        return;
      }

      onRecommendationsChange?.(generatedText);

    } catch (err) {
      console.error("AI recommendation error:", err);

      setError(
        err.response?.data?.error ||
        "Unable to generate recommendations. Please try again."
      );

    } finally {
      setLoading(false);
    }
  };

  // -------------------------------------------
  // PARSE RESULTS
  // -------------------------------------------

  const issues = parseIssues(recommendations);

  const totalIssues = issues.length;

  const highConfidence = issues.filter(
    (issue) => issue.confidence.toLowerCase().includes("high")
  ).length;

  const pendingReview = totalIssues;

  // -------------------------------------------
  // UI
  // -------------------------------------------

  return (
    <div className="quality-page ai-recommendations-page">

      {/* PAGE HEADER */}

      <div className="quality-page-heading">
        <div>
          <h1>AI Recommendations</h1>

          <p>
            Explainable AI-powered insights and
            researcher-controlled data quality improvements.
          </p>
        </div>
      </div>

      {/* ENGINE CARD */}

      <div className="ai-engine-card">

        <div className="ai-engine-header">

          <div className="ai-engine-icon">
            <BrainCircuit size={27} />
          </div>

          <div>
            <span className="ai-recommendation-eyebrow">
              INTELLIGENT ANALYSIS
            </span>

            <h2>Intelligent Recommendation Engine</h2>

            <p>
              Gemini analyses your saved quality assessment
              and recommends possible improvements.
            </p>
          </div>

        </div>

        <div className="ai-dataset-connection">

          <div className="ai-dataset-icon">
            <Database size={21} />
          </div>

          <div className="ai-dataset-details">
            <strong>{datasetName}</strong>

            <span>
              {activeDatasetId
                ? `Dataset ID: ${activeDatasetId}`
                : "No dataset selected"}
            </span>
          </div>

          <span
            className={`ai-connection-status ${
              activeDatasetId ? "connected" : "disconnected"
            }`}
          >
            {activeDatasetId ? "Connected" : "Not connected"}
          </span>

        </div>

        <button
          type="button"
          className="primary-button ai-generate-button"
          onClick={handleGenerate}
          disabled={loading || !activeDatasetId}
        >
          {loading ? (
            <>
              <LoaderCircle size={18} className="spin" />
              Generating recommendations...
            </>
          ) : (
            <>
              <Sparkles size={18} />
              {recommendations
                ? "Generate New Recommendations"
                : "Generate AI Recommendations"}
            </>
          )}
        </button>

      </div>

      {/* ERROR */}

      {error && (
        <div className="quality-note ai-error">
          <AlertTriangle size={19} />
          <span>{error}</span>
        </div>
      )}

      {/* LOADING */}

      {loading && (
        <div className="ai-loading-card">

          <LoaderCircle size={34} className="spin" />

          <h3>Analysing your dataset</h3>

          <p>
            Gemini is examining the detected issues and
            preparing explainable recommendations.
          </p>

        </div>
      )}

      {/* RESULTS */}

      {!loading && recommendations && (
        <div className="ai-results-container">

          <div className="ai-results-heading">

            <div>
              <span className="ai-recommendation-eyebrow">
                <CheckCircle2 size={14} />
                AI ANALYSIS COMPLETE
              </span>

              <h2>Research Recommendations</h2>

              <p>
                Review each identified issue and its
                proposed correction before making changes.
              </p>
            </div>

            <button
              type="button"
              className="issue-clear-button"
              onClick={handleGenerate}
              disabled={loading}
            >
              <RefreshCw size={16} />
              Regenerate
            </button>

          </div>

          {/* SUMMARY CARDS */}

          <div className="ai-summary-grid">

            <div className="ai-summary-card">
              <div className="ai-summary-icon">
                <FileWarning size={20} />
              </div>

              <strong>{totalIssues}</strong>
              <span>Issues identified</span>
            </div>

            <div className="ai-summary-card">
              <div className="ai-summary-icon">
                <ShieldCheck size={20} />
              </div>

              <strong>{highConfidence}</strong>
              <span>High confidence</span>
            </div>

            <div className="ai-summary-card">
              <div className="ai-summary-icon">
                <ClipboardCheck size={20} />
              </div>

              <strong>{pendingReview}</strong>
              <span>Awaiting review</span>
            </div>

          </div>

          {/* ISSUE CARDS */}

          {issues.length > 0 ? (
            <div className="ai-issues-list">

              {issues.map((issue) => (
                <RecommendationCard
                  key={issue.id}
                  issue={issue}
                />
              ))}

            </div>
          ) : (
            <div className="ai-no-issues">
              <AlertTriangle size={23} />

              <h3>Unable to identify structured recommendations</h3>

              <p>
                The AI returned a response, but its issue headings
                could not be recognised. Please regenerate the
                recommendations or check the original AI response.
              </p>
            </div>
          )}

          {/* PROTECTION NOTICE */}

          <div className="ai-protection-notice">

            <div className="ai-protection-icon">
              <ShieldCheck size={23} />
            </div>

            <div>
              <strong>Human-in-the-Loop Protection</strong>

              <p>
                These are AI-generated recommendations, not
                automatic corrections. The researcher retains
                control over every decision. Your original
                dataset remains unchanged.
              </p>
            </div>

          </div>

        </div>
      )}

    </div>
  );
}
