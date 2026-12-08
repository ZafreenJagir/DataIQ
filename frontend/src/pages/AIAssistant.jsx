
import { useState } from "react";
import {
  Bot,
  Send,
  Sparkles,
  User,
  Database,
  MessageSquare,
  Trash2,
  LoaderCircle
} from "lucide-react";

import { sendChatMessage } from "../service/api";

export default function AIAssistant({ result }) {
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(false);

  const suggestions = [
    "Explain the missing values in my dataset",
    "Which columns have potential quality issues?",
    "How should I handle outliers?",
    "Suggest suitable missing-value treatment methods"
  ];

  const hasDataset = Boolean(result?.datasetId);

  async function sendMessage(text = message) {
    const question = text.trim();

    if (!question || loading) return;

    setMessages((previous) => [
      ...previous,
      {
        id: Date.now(),
        role: "user",
        content: question
      }
    ]);

    setMessage("");
    setLoading(true);

    try {
      const response = await sendChatMessage(
        question,
        result?.datasetId || null
      );

      setMessages((previous) => [
        ...previous,
        {
          id: Date.now() + 1,
          role: "assistant",
          content: response.answer || "No response received from Gemini."
        }
      ]);

    } catch (error) {
      console.error("Gemini chat error:", error);

      setMessages((previous) => [
        ...previous,
        {
          id: Date.now() + 1,
          role: "assistant",
          content:
            error.response?.data?.error ||
            "Unable to connect to Gemini. Please check the backend and try again."
        }
      ]);

    } finally {
      setLoading(false);
    }
  }

  function clearChat() {
    if (!loading) {
      setMessages([]);
    }
  }

  return (
    <div className="quality-page ai-assistant-page">

      <div className="quality-page-heading">
        <div>
          <p className="page-eyebrow">AI INTELLIGENCE</p>
          <h1>AI Assistant</h1>
          <p className="page-subtitle">
            Ask questions and explore dataset quality insights using Gemini AI.
          </p>
        </div>

        <button
          className="issue-clear-button"
          onClick={clearChat}
          disabled={loading}
        >
          <Trash2 size={16} />
          Clear Chat
        </button>
      </div>

      <div className="ai-assistant-layout">

        <div className="ai-chat-card">

          <div className="ai-chat-header">
            <div className="ai-chat-avatar">
              <Bot size={23} />
            </div>

            <div>
              <h3>DataIQ Intelligence</h3>
              <p>
                <span className="ai-status-dot"></span>
                Gemini AI Assistant
              </p>
            </div>

            <div className="ai-model-label">
              <Sparkles size={14} />
              Gemini AI
            </div>
          </div>

          <div className="ai-chat-messages">

            {messages.length === 0 ? (
              <div className="ai-welcome">

                <div className="ai-welcome-icon">
                  <Sparkles size={30} />
                </div>

                <h2>How can I help with your data?</h2>

                <p>
                  Ask me about missing values, inconsistencies,
                  outliers and survey data correction strategies.
                </p>

                <div className="ai-suggestions">
                  {suggestions.map((suggestion) => (
                    <button
                      key={suggestion}
                      onClick={() => sendMessage(suggestion)}
                      disabled={loading}
                    >
                      <MessageSquare size={15} />
                      {suggestion}
                    </button>
                  ))}
                </div>

              </div>
            ) : (
              messages.map((item) => (
                <div
                  key={item.id}
                  className={`ai-message ${item.role}`}
                >
                  <div className="ai-message-avatar">
                    {item.role === "user" ? (
                      <User size={17} />
                    ) : (
                      <Bot size={17} />
                    )}
                  </div>

                  <div className="ai-message-content">
                    <span>
                      {item.role === "user" ? "You" : "DataIQ AI"}
                    </span>

                    <p style={{ whiteSpace: "pre-wrap" }}>
                      {item.content}
                    </p>
                  </div>
                </div>
              ))
            )}

            {loading && (
              <div className="ai-message assistant">
                <div className="ai-message-avatar">
                  <Bot size={17} />
                </div>

                <div className="ai-message-content">
                  <span>DataIQ AI</span>
                  <p>
                    <LoaderCircle
                      size={15}
                      style={{
                        display: "inline",
                        verticalAlign: "middle",
                        marginRight: "8px",
                        animation: "spin 1s linear infinite"
                      }}
                    />
                    Thinking...
                  </p>
                </div>
              </div>
            )}

          </div>

          <form
            className="ai-chat-input-area"
            onSubmit={(event) => {
              event.preventDefault();
              sendMessage();
            }}
          >
            <input
              type="text"
              placeholder="Ask anything about your dataset..."
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              disabled={loading}
            />

            <button
              type="submit"
              disabled={!message.trim() || loading}
              aria-label="Send message"
            >
              <Send size={18} />
            </button>
          </form>

          <p className="ai-chat-disclaimer">
            AI-generated recommendations require researcher review
            before applying corrections.
          </p>

        </div>

        <div className="ai-context-card">

          <div className="ai-context-heading">
            <Database size={19} />
            <h3>Dataset Context</h3>
          </div>

          {hasDataset ? (
            <div className="ai-context-info">

              <strong>
                {result.datasetName || "Selected Dataset"}
              </strong>

              <p>
                {result.totalRows ?? 0} rows ·{" "}
                {result.totalColumns ?? 0} columns
              </p>

              <div className="ai-context-stats">
                <p>
                  Total Issues: <strong>{result.totalIssues ?? 0}</strong>
                </p>
                <p>
                  Missing Values: <strong>{result.missingValues ?? 0}</strong>
                </p>
                <p>
                  Duplicate Rows: <strong>{result.duplicateRows ?? 0}</strong>
                </p>
                <p>
                  Invalid Values: <strong>{result.invalidValues ?? 0}</strong>
                </p>
                <p>
                  Outliers: <strong>{result.outliers ?? 0}</strong>
                </p>
              </div>

              <p className="quality-note">
                Latest assessment is retrieved by the backend using
                the selected dataset ID.
              </p>

            </div>
          ) : (
            <div className="ai-context-empty">
              <Database size={30} />
              <strong>No assessment connected</strong>
              <p>
                Run a quality assessment and select a dataset
                to provide context to the AI Assistant.
              </p>
            </div>
          )}

          <div className="ai-context-info">
            <strong>What can I help with?</strong>
            <ul>
              <li>Missing-value analysis</li>
              <li>Duplicate investigation</li>
              <li>Outlier explanations</li>
              <li>Correction recommendations</li>
              <li>Survey data interpretation</li>
            </ul>
          </div>

        </div>

      </div>
    </div>
  );
}
